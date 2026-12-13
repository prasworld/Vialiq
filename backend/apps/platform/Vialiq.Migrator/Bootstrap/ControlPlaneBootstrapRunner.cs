namespace Vialiq.Migrator.Bootstrap;

using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Constants;
using Vialiq.Core.Entities;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;
using Vialiq.Platform.Core.Constants;
using Vialiq.Platform.Core.Entities;
using Vialiq.Platform.Core.Options;
using Vialiq.Platform.Core.Security;

public sealed record BootstrapOutcome(
    string RunId,
    MigrationRunSummary ControlPlaneMigrations,
    SeedRunSummary ControlPlaneSeeds,
    int StudiesCompleted,
    int StudiesSkipped);

public sealed record StudyDryRunPreview(
    string StudyId,
    string ClusterId,
    string DatabaseName,
    IReadOnlyList<string> PendingMigrationIds);

public sealed record MigrationDryRunReport(
    string ControlPlaneDatabase,
    IReadOnlyList<string> PendingControlPlaneMigrations,
    IReadOnlyList<string> PendingSeeders,
    IReadOnlyList<StudyDryRunPreview> StudyPreviews);

/// <summary>
/// Fault-tolerant two-phase migration orchestrator protected by <see cref="IMigrationDistributedLock"/>:
/// <list type="number">
/// <item><description>Upgrades and seeds <c>vialiq_control_plane</c> first.</description></item>
/// <item><description>Reads active studies from <c>study_registry</c> and upgrades each study DB one by one, checkpointing heartbeat &amp; progress in <c>__migration_runs</c> with resume, abort, dry-run, and status inspection.</description></item>
/// </list>
/// </summary>
public sealed class ControlPlaneBootstrapRunner
{
    private readonly IConnectionPoolManager _connectionPoolManager;
    private readonly IDatabaseMigrationRunner _migrationRunner;
    private readonly IDataSeedRunner _seedRunner;
    private readonly IMigrationDistributedLock _distributedLock;
    private readonly IEnumerable<IDataSeeder> _seeders;
    private readonly IHostEnvironment _environment;
    private readonly IOptions<AlphaBootstrapOptions> _bootstrapOptions;
    private readonly IOptions<MongoMultiClusterOptions> _mongoOptions;
    private readonly ILogger<ControlPlaneBootstrapRunner> _logger;

    public ControlPlaneBootstrapRunner(
        IConnectionPoolManager connectionPoolManager,
        IDatabaseMigrationRunner migrationRunner,
        IDataSeedRunner seedRunner,
        IMigrationDistributedLock distributedLock,
        IEnumerable<IDataSeeder> seeders,
        IHostEnvironment environment,
        IOptions<AlphaBootstrapOptions> bootstrapOptions,
        IOptions<MongoMultiClusterOptions> mongoOptions,
        ILogger<ControlPlaneBootstrapRunner> logger)
    {
        _connectionPoolManager = connectionPoolManager ?? throw new ArgumentNullException(nameof(connectionPoolManager));
        _migrationRunner = migrationRunner ?? throw new ArgumentNullException(nameof(migrationRunner));
        _seedRunner = seedRunner ?? throw new ArgumentNullException(nameof(seedRunner));
        _distributedLock = distributedLock ?? throw new ArgumentNullException(nameof(distributedLock));
        _seeders = seeders ?? throw new ArgumentNullException(nameof(seeders));
        _environment = environment ?? throw new ArgumentNullException(nameof(environment));
        _bootstrapOptions = bootstrapOptions ?? throw new ArgumentNullException(nameof(bootstrapOptions));
        _mongoOptions = mongoOptions ?? throw new ArgumentNullException(nameof(mongoOptions));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public async Task<Result<BootstrapOutcome, MigrationError>> InitializeControlPlaneAsync(
        string? resumeRunId = null,
        CancellationToken cancellationToken = default)
    {
        if (!_bootstrapOptions.Value.RunOnStartup)
        {
            _logger.LogInformation(ControlPlaneConstants.LogTemplates.BootstrapDisabled);
            return new BootstrapOutcome(
                string.Empty,
                new MigrationRunSummary(0, 0, Array.Empty<string>()),
                new SeedRunSummary(0, 0, Array.Empty<string>(), Array.Empty<SeedStepResult>()),
                0,
                0);
        }

        var controlPlaneDb = await GetControlPlaneDatabaseAsync(cancellationToken).ConfigureAwait(false);
        return await ExecuteOrchestratedRunAsync(controlPlaneDb, resumeRunId, cancellationToken)
            .ConfigureAwait(false);
    }

    public async Task<Result<BootstrapOutcome, MigrationError>> ExecuteOrchestratedRunAsync(
        IMongoDatabase controlPlaneDb,
        string? resumeRunId = null,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(controlPlaneDb);

        var ownerId = $"{Environment.MachineName}:{Environment.ProcessId}:{Guid.NewGuid().ToString("N")[..6]}";
        var leaseSeconds = _bootstrapOptions.Value.RunLockTtlSeconds > 0
            ? _bootstrapOptions.Value.RunLockTtlSeconds
            : 300;

        var lockOutcome = await _distributedLock
            .AcquireAsync(
                controlPlaneDb,
                MigrationConstants.LockDefaults.ControlPlaneLockId,
                ownerId,
                TimeSpan.FromSeconds(leaseSeconds),
                cancellationToken)
            .ConfigureAwait(false);

        if (lockOutcome.IsFailure)
        {
            return lockOutcome.Error;
        }

        await using var lease = lockOutcome.Value;
        using var linkedCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, lease.LeaseLostToken);
        var fencedCt = linkedCts.Token;
        MigrationRunRecord? activeRun = null;

        try
        {
            var runOutcome = await LoadOrCreateRunAsync(controlPlaneDb, ownerId, resumeRunId, fencedCt)
                .ConfigureAwait(false);

            if (runOutcome.IsFailure)
            {
                return runOutcome.Error;
            }

            var run = runOutcome.Value;
            activeRun = run;
            var cpMigrations = new MigrationRunSummary(0, 0, Array.Empty<string>());
            var cpSeeds = new SeedRunSummary(0, 0, Array.Empty<string>(), Array.Empty<SeedStepResult>());

            // Phase 1: Upgrade Control Plane first before touching any study DB.
            if (!run.ControlPlaneCompleted)
            {
                var cpOutcome = await ExecuteControlPlanePhaseAsync(controlPlaneDb, fencedCt)
                    .ConfigureAwait(false);

                if (cpOutcome.IsFailure)
                {
                    await TryMarkRunFailedSafelyAsync(controlPlaneDb, run, cpOutcome.Error.Message, lease.LeaseLostToken)
                        .ConfigureAwait(false);
                    return lease.LeaseLostToken.IsCancellationRequested
                        ? CreateLeaseLostError(run.RunId)
                        : cpOutcome.Error;
                }

                cpMigrations = cpOutcome.Value.Migrations;
                cpSeeds = cpOutcome.Value.Seeds;
                var now = DateTime.UtcNow;
                run = run with
                {
                    ControlPlaneCompleted = true,
                    HeartbeatAtUtc = now,
                    UpdatedAtUtc = now
                };
                activeRun = run;
                if (!await SaveRunIfNotAbortedAsync(controlPlaneDb, run, fencedCt).ConfigureAwait(false))
                {
                    return CreateAbortedError(run.RunId);
                }
            }

            // Phase 2: Read active studies from study_registry and upgrade one by one.
            var activeStudies = await controlPlaneDb
                .GetCollection<StudyRegistryEntity>(MongoSystemCollections.StudyRegistry)
                .Find(Builders<StudyRegistryEntity>.Filter.Eq(s => s.IsActive, true))
                .SortBy(s => s.StudyId)
                .ToListAsync(fencedCt)
                .ConfigureAwait(false);

            var targets = MergeTargets(run.Targets, activeStudies);
            var planNow = DateTime.UtcNow;
            run = run with { Targets = targets, HeartbeatAtUtc = planNow, UpdatedAtUtc = planNow };
            activeRun = run;
            if (!await SaveRunIfNotAbortedAsync(controlPlaneDb, run, fencedCt).ConfigureAwait(false))
            {
                return CreateAbortedError(run.RunId);
            }

            var completedCount = 0;
            var skippedCount = 0;

            for (var i = 0; i < targets.Count; i++)
            {
                var target = targets[i];

                if (lease.LeaseLostToken.IsCancellationRequested)
                {
                    return CreateLeaseLostError(run.RunId, $"before study '{target.StudyId}'");
                }

                if (await IsRunAbortedAsync(controlPlaneDb, run.RunId, fencedCt).ConfigureAwait(false) ||
                    cancellationToken.IsCancellationRequested)
                {
                    var abortError = new MigrationError(
                        MigrationConstants.ErrorCodes.RunAborted,
                        $"Migration run '{run.RunId}' was aborted before study '{target.StudyId}'.");
                    await MarkRunAbortedAsync(controlPlaneDb, run, abortError.Message, CancellationToken.None)
                        .ConfigureAwait(false);
                    return abortError;
                }

                if (string.Equals(target.Status, MigrationConstants.TargetStatuses.Completed, StringComparison.Ordinal) ||
                    string.Equals(target.Status, MigrationConstants.TargetStatuses.Skipped, StringComparison.Ordinal))
                {
                    if (string.Equals(target.Status, MigrationConstants.TargetStatuses.Skipped, StringComparison.Ordinal))
                    {
                        _logger.LogInformation(
                            ControlPlaneConstants.LogTemplates.StudyUpgradeSkipped,
                            run.RunId,
                            target.StudyId,
                            target.DatabaseName,
                            target.Status);
                    }

                    skippedCount++;
                    continue;
                }

                _logger.LogInformation(
                    ControlPlaneConstants.LogTemplates.StudyUpgradeStarting,
                    run.RunId,
                    target.StudyId,
                    target.ClusterId,
                    target.DatabaseName);

                var studyOutcome = await UpgradeSingleStudyAsync(target, fencedCt).ConfigureAwait(false);
                if (studyOutcome.IsFailure)
                {
                    targets[i] = target with
                    {
                        Status = MigrationConstants.TargetStatuses.Failed,
                        ErrorMessage = studyOutcome.Error.Message
                    };
                    run = run with { Targets = targets };
                    activeRun = run;
                    await TryMarkRunFailedSafelyAsync(controlPlaneDb, run, studyOutcome.Error.Message, lease.LeaseLostToken)
                        .ConfigureAwait(false);

                    _logger.LogError(
                        ControlPlaneConstants.LogTemplates.StudyUpgradeFailed,
                        run.RunId,
                        target.StudyId,
                        target.ClusterId,
                        target.DatabaseName,
                        studyOutcome.Error.Message);

                    return lease.LeaseLostToken.IsCancellationRequested
                        ? CreateLeaseLostError(run.RunId, $"during study '{target.StudyId}'")
                        : studyOutcome.Error;
                }

                var applied = studyOutcome.Value;
                var stepNow = DateTime.UtcNow;
                targets[i] = target with
                {
                    Status = MigrationConstants.TargetStatuses.Completed,
                    AppliedMigrationIds = applied.AppliedMigrationIds,
                    CompletedAtUtc = stepNow,
                    ErrorMessage = null
                };
                run = run with { Targets = targets, HeartbeatAtUtc = stepNow, UpdatedAtUtc = stepNow };
                activeRun = run;
                if (!await SaveRunIfNotAbortedAsync(controlPlaneDb, run, fencedCt).ConfigureAwait(false))
                {
                    return CreateAbortedError(run.RunId, $"during study '{target.StudyId}'");
                }

                completedCount++;
                _logger.LogInformation(
                    ControlPlaneConstants.LogTemplates.StudyUpgradeCompleted,
                    run.RunId,
                    target.StudyId,
                    target.DatabaseName,
                    applied.AppliedCount,
                    applied.SkippedCount);
            }

            if (lease.LeaseLostToken.IsCancellationRequested)
            {
                return CreateLeaseLostError(run.RunId, "before finalizing completion");
            }

            var completedAt = DateTime.UtcNow;
            run = run with
            {
                Status = MigrationConstants.RunStatuses.Completed,
                HeartbeatAtUtc = completedAt,
                UpdatedAtUtc = completedAt,
                CompletedAtUtc = completedAt
            };
            activeRun = run;
            if (!await SaveRunIfNotAbortedAsync(controlPlaneDb, run, fencedCt).ConfigureAwait(false))
            {
                return CreateAbortedError(run.RunId, "before finalizing completion");
            }
            await AppendRunAuditAsync(
                controlPlaneDb,
                ControlPlaneConstants.AuditEvents.MigrationRunCompleted,
                run.RunId,
                ControlPlaneConstants.AuditReasons.MigrationRunCompleted,
                $"studiesCompleted={completedCount};studiesSkipped={skippedCount}",
                fencedCt).ConfigureAwait(false);

            _logger.LogInformation(
                ControlPlaneConstants.LogTemplates.BootstrapFinished,
                controlPlaneDb.DatabaseNamespace.DatabaseName,
                cpMigrations.AppliedCount,
                cpMigrations.SkippedCount,
                cpSeeds.ExecutedCount,
                cpSeeds.SkippedCount,
                cpSeeds.BlockedDevelopmentSeeders.Count);

            return new BootstrapOutcome(run.RunId, cpMigrations, cpSeeds, completedCount, skippedCount);
        }
        catch (OperationCanceledException) when (lease.LeaseLostToken.IsCancellationRequested && !cancellationToken.IsCancellationRequested)
        {
            return new MigrationError(
                MigrationConstants.ErrorCodes.LeaseLost,
                $"Migration execution for owner '{ownerId}' halted because distributed lock ownership was lost.");
        }
        catch (OperationCanceledException)
        {
            if (activeRun is not null && !lease.LeaseLostToken.IsCancellationRequested)
            {
                await TryMarkRunFailedSafelyAsync(
                        controlPlaneDb,
                        activeRun,
                        $"Migration run '{activeRun.RunId}' was interrupted by cancellation.",
                        lease.LeaseLostToken)
                    .ConfigureAwait(false);
            }

            throw;
        }
        catch (Exception ex)
        {
            if (lease.LeaseLostToken.IsCancellationRequested)
            {
                return new MigrationError(
                    MigrationConstants.ErrorCodes.LeaseLost,
                    $"Migration execution for owner '{ownerId}' halted after losing distributed lock ownership: {ex.Message}");
            }

            var runIdentifier = activeRun?.RunId ?? ownerId;
            _logger.LogError(ex, ControlPlaneConstants.LogTemplates.RunUnhandledException, runIdentifier, ex.Message);

            if (activeRun is not null)
            {
                await TryMarkRunFailedSafelyAsync(controlPlaneDb, activeRun, ex.Message, lease.LeaseLostToken)
                    .ConfigureAwait(false);
            }

            return new MigrationError(
                MigrationConstants.ErrorCodes.ExecutionFailed,
                $"Migration execution failed for run '{runIdentifier}': {ex.Message}");
        }
    }

    public async Task<Result<MigrationDryRunReport, MigrationError>> PreviewDryRunAsync(
        CancellationToken cancellationToken = default)
    {
        var controlPlaneDb = await GetControlPlaneDatabaseAsync(cancellationToken).ConfigureAwait(false);
        return await PreviewDryRunAsync(controlPlaneDb, cancellationToken).ConfigureAwait(false);
    }

    public async Task<Result<MigrationDryRunReport, MigrationError>> PreviewDryRunAsync(
        IMongoDatabase controlPlaneDb,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(controlPlaneDb);

        var cpPending = await _migrationRunner
            .GetPendingMigrationIdsAsync(controlPlaneDb, MigrationScope.ControlPlane, cancellationToken)
            .ConfigureAwait(false);

        if (cpPending.IsFailure)
        {
            return cpPending.Error;
        }

        var maxTier = _environment.IsDevelopment()
            ? SeedTier.DevelopmentFixture
            : SeedTier.SystemBootstrap;

        var pendingSeeders = new List<string>();
        foreach (var seeder in _seeders
                     .Where(s => s.Tier <= maxTier)
                     .OrderBy(s => (int)s.Tier)
                     .ThenBy(s => s.Order)
                     .ThenBy(s => s.SeederId, StringComparer.Ordinal))
        {
            if (await seeder.ShouldRunAsync(controlPlaneDb, cancellationToken).ConfigureAwait(false))
            {
                pendingSeeders.Add(seeder.SeederId);
            }
        }

        var activeStudies = await controlPlaneDb
            .GetCollection<StudyRegistryEntity>(MongoSystemCollections.StudyRegistry)
            .Find(Builders<StudyRegistryEntity>.Filter.Eq(s => s.IsActive, true))
            .SortBy(s => s.StudyId)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);

        var previews = new List<StudyDryRunPreview>();
        foreach (var study in activeStudies)
        {
            var client = await _connectionPoolManager
                .GetClientAsync(study.ClusterId, cancellationToken)
                .ConfigureAwait(false);
            var studyDb = client.GetDatabase(study.DatabaseName);

            var studyPending = await _migrationRunner
                .GetPendingMigrationIdsAsync(studyDb, MigrationScope.StudyDatabase, cancellationToken)
                .ConfigureAwait(false);

            if (studyPending.IsFailure)
            {
                return studyPending.Error;
            }

            previews.Add(new StudyDryRunPreview(
                study.StudyId,
                study.ClusterId,
                study.DatabaseName,
                studyPending.Value));
        }

        return new MigrationDryRunReport(
            controlPlaneDb.DatabaseNamespace.DatabaseName,
            cpPending.Value,
            pendingSeeders,
            previews);
    }

    public async Task<IReadOnlyList<MigrationRunRecord>> ListRunsAsync(
        int limit = 20,
        CancellationToken cancellationToken = default)
    {
        var controlPlaneDb = await GetControlPlaneDatabaseAsync(cancellationToken).ConfigureAwait(false);
        return await ListRunsAsync(controlPlaneDb, limit, cancellationToken).ConfigureAwait(false);
    }

    public static async Task<IReadOnlyList<MigrationRunRecord>> ListRunsAsync(
        IMongoDatabase controlPlaneDb,
        int limit = 20,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(controlPlaneDb);

        var bounded = Math.Clamp(limit, 1, 100);
        return await controlPlaneDb
            .GetCollection<MigrationRunRecord>(MongoSystemCollections.MigrationRuns)
            .Find(FilterDefinition<MigrationRunRecord>.Empty)
            .SortByDescending(r => r.StartedAtUtc)
            .Limit(bounded)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);
    }

    public async Task<Result<MigrationRunRecord, MigrationError>> GetRunStatusAsync(
        string runId,
        CancellationToken cancellationToken = default)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(runId);

        var controlPlaneDb = await GetControlPlaneDatabaseAsync(cancellationToken).ConfigureAwait(false);
        return await GetRunStatusAsync(controlPlaneDb, runId, cancellationToken).ConfigureAwait(false);
    }

    public static async Task<Result<MigrationRunRecord, MigrationError>> GetRunStatusAsync(
        IMongoDatabase controlPlaneDb,
        string runId,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(controlPlaneDb);
        ArgumentException.ThrowIfNullOrWhiteSpace(runId);

        var record = await controlPlaneDb
            .GetCollection<MigrationRunRecord>(MongoSystemCollections.MigrationRuns)
            .Find(Builders<MigrationRunRecord>.Filter.Eq(r => r.RunId, runId))
            .FirstOrDefaultAsync(cancellationToken)
            .ConfigureAwait(false);

        return record is null
            ? new MigrationError(MigrationConstants.ErrorCodes.RunNotFound, $"Migration run '{runId}' was not found.")
            : record;
    }

    public async Task<Result<MigrationRunRecord, MigrationError>> AbortRunAsync(
        string runId,
        string reason,
        CancellationToken cancellationToken = default)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(runId);

        var controlPlaneDb = await GetControlPlaneDatabaseAsync(cancellationToken).ConfigureAwait(false);
        return await AbortRunAsync(controlPlaneDb, runId, reason, cancellationToken).ConfigureAwait(false);
    }

    public async Task<Result<MigrationRunRecord, MigrationError>> AbortRunAsync(
        IMongoDatabase controlPlaneDb,
        string runId,
        string reason,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(controlPlaneDb);
        ArgumentException.ThrowIfNullOrWhiteSpace(runId);

        var runs = controlPlaneDb.GetCollection<MigrationRunRecord>(MongoSystemCollections.MigrationRuns);
        var existing = await runs
            .Find(Builders<MigrationRunRecord>.Filter.Eq(r => r.RunId, runId))
            .FirstOrDefaultAsync(cancellationToken)
            .ConfigureAwait(false);

        if (existing is null)
        {
            return new MigrationError(MigrationConstants.ErrorCodes.RunNotFound, $"Migration run '{runId}' was not found.");
        }

        var now = DateTime.UtcNow;
        var aborted = existing with
        {
            Status = MigrationConstants.RunStatuses.Aborted,
            AbortReason = reason,
            AbortedAtUtc = now,
            HeartbeatAtUtc = now,
            UpdatedAtUtc = now
        };

        await runs
            .ReplaceOneAsync(
                Builders<MigrationRunRecord>.Filter.Eq(r => r.RunId, runId),
                aborted,
                cancellationToken: cancellationToken)
            .ConfigureAwait(false);

        await AppendRunAuditAsync(
            controlPlaneDb,
            ControlPlaneConstants.AuditEvents.MigrationRunAborted,
            runId,
            ControlPlaneConstants.AuditReasons.MigrationRunAborted,
            reason,
            cancellationToken).ConfigureAwait(false);

        _logger.LogWarning(ControlPlaneConstants.LogTemplates.RunAborted, runId, reason);
        return aborted;
    }

    private async Task<IMongoDatabase> GetControlPlaneDatabaseAsync(CancellationToken cancellationToken)
    {
        var adminClient = await _connectionPoolManager
            .GetAdminClusterClientAsync(cancellationToken)
            .ConfigureAwait(false);

        var databaseName = string.IsNullOrWhiteSpace(_mongoOptions.Value.Admin.DefaultDatabaseName)
            ? MongoClusterConstants.DatabaseNames.ControlPlane
            : _mongoOptions.Value.Admin.DefaultDatabaseName;

        return adminClient.GetDatabase(databaseName);
    }

    private async Task<Result<(MigrationRunSummary Migrations, SeedRunSummary Seeds), MigrationError>> ExecuteControlPlanePhaseAsync(
        IMongoDatabase controlPlaneDb,
        CancellationToken cancellationToken)
    {
        try
        {
            var migrationResult = await _migrationRunner
                .RunAsync(controlPlaneDb, MigrationScope.ControlPlane, cancellationToken)
                .ConfigureAwait(false);

            if (migrationResult.IsFailure)
            {
                _logger.LogError(
                    ControlPlaneConstants.LogTemplates.MigrationFailed,
                    migrationResult.Error.Code,
                    migrationResult.Error.Message);
                return migrationResult.Error;
            }

            var seedResult = await _seedRunner
                .RunAsync(
                    controlPlaneDb,
                    _environment.IsDevelopment(),
                    _environment.EnvironmentName,
                    maxTier: _environment.IsDevelopment()
                        ? SeedTier.DevelopmentFixture
                        : SeedTier.SystemBootstrap,
                    cancellationToken: cancellationToken)
                .ConfigureAwait(false);

            if (seedResult.IsFailure)
            {
                _logger.LogError(
                    ControlPlaneConstants.LogTemplates.SeedingFailed,
                    seedResult.Error.Code,
                    seedResult.Error.Message);
                return new MigrationError(seedResult.Error.Code, seedResult.Error.Message, seedResult.Error.SeederId);
            }

            return (migrationResult.Value, seedResult.Value);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _logger.LogError(
                ex,
                ControlPlaneConstants.LogTemplates.MigrationFailed,
                MigrationConstants.ErrorCodes.ExecutionFailed,
                ex.Message);
            return new MigrationError(
                MigrationConstants.ErrorCodes.ExecutionFailed,
                $"Unexpected exception during Control Plane migration/seeding phase: {ex.Message}");
        }
    }

    private async Task<Result<MigrationRunSummary, MigrationError>> UpgradeSingleStudyAsync(
        StudyMigrationTargetProgress target,
        CancellationToken cancellationToken)
    {
        try
        {
            var client = await _connectionPoolManager
                .GetClientAsync(target.ClusterId, cancellationToken)
                .ConfigureAwait(false);

            var studyDb = client.GetDatabase(target.DatabaseName);
            return await _migrationRunner
                .RunAsync(studyDb, MigrationScope.StudyDatabase, cancellationToken)
                .ConfigureAwait(false);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            return new MigrationError(
                MigrationConstants.ErrorCodes.ExecutionFailed,
                $"Unexpected exception upgrading study '{target.StudyId}' ({target.ClusterId}/{target.DatabaseName}): {ex.Message}");
        }
    }

    private async Task<Result<MigrationRunRecord, MigrationError>> LoadOrCreateRunAsync(
        IMongoDatabase controlPlaneDb,
        string ownerId,
        string? resumeRunId,
        CancellationToken cancellationToken)
    {
        var runs = controlPlaneDb.GetCollection<MigrationRunRecord>(MongoSystemCollections.MigrationRuns);
        var now = DateTime.UtcNow;

        if (!string.IsNullOrWhiteSpace(resumeRunId))
        {
            var existing = await runs
                .Find(Builders<MigrationRunRecord>.Filter.Eq(r => r.RunId, resumeRunId))
                .FirstOrDefaultAsync(cancellationToken)
                .ConfigureAwait(false);

            if (existing is null)
            {
                return new MigrationError(
                    MigrationConstants.ErrorCodes.RunNotFound,
                    $"Migration run '{resumeRunId}' does not exist.");
            }

            if (string.Equals(existing.Status, MigrationConstants.RunStatuses.Aborted, StringComparison.Ordinal))
            {
                return new MigrationError(
                    MigrationConstants.ErrorCodes.RunAborted,
                    $"Migration run '{resumeRunId}' is marked ABORTED and cannot be resumed.");
            }

            if (string.Equals(existing.Status, MigrationConstants.RunStatuses.Running, StringComparison.Ordinal))
            {
                var staleSeconds = _bootstrapOptions.Value.StaleHeartbeatSeconds > 0
                    ? _bootstrapOptions.Value.StaleHeartbeatSeconds
                    : 300;
                var cutoff = now.AddSeconds(-staleSeconds);

                if (existing.HeartbeatAtUtc > cutoff)
                {
                    return new MigrationError(
                        MigrationConstants.ErrorCodes.LiveHeartbeatActive,
                        $"Migration run '{resumeRunId}' has an active heartbeat from '{existing.OwnerInstanceId}' ({existing.HeartbeatAtUtc:O}).");
                }
            }

            var resumed = existing with
            {
                Status = MigrationConstants.RunStatuses.Running,
                OwnerInstanceId = ownerId,
                HeartbeatAtUtc = now,
                UpdatedAtUtc = now,
                FailureReason = null
            };
            if (!await SaveRunIfNotAbortedAsync(controlPlaneDb, resumed, cancellationToken).ConfigureAwait(false))
            {
                return new MigrationError(
                    MigrationConstants.ErrorCodes.RunAborted,
                    $"Migration run '{resumeRunId}' is marked ABORTED and cannot be resumed.");
            }
            return resumed;
        }

        var run = new MigrationRunRecord
        {
            RunId = $"run-{now:yyyyMMddHHmmss}-{Guid.NewGuid().ToString("N")[..8]}",
            EnvironmentName = _environment.EnvironmentName,
            Status = MigrationConstants.RunStatuses.Running,
            OwnerInstanceId = ownerId,
            HeartbeatAtUtc = now,
            StartedAtUtc = now,
            UpdatedAtUtc = now
        };

        await runs.InsertOneAsync(run, cancellationToken: cancellationToken).ConfigureAwait(false);
        return run;
    }

    private static List<StudyMigrationTargetProgress> MergeTargets(
        IReadOnlyList<StudyMigrationTargetProgress> existingTargets,
        IReadOnlyList<StudyRegistryEntity> activeStudies)
    {
        var activeIds = activeStudies.Select(s => s.StudyId).ToHashSet(StringComparer.Ordinal);
        var byStudy = new Dictionary<string, StudyMigrationTargetProgress>(existingTargets.Count, StringComparer.Ordinal);
        var merged = new List<StudyMigrationTargetProgress>(existingTargets.Count + activeStudies.Count);

        foreach (var existing in existingTargets)
        {
            var isCompleted = string.Equals(existing.Status, MigrationConstants.TargetStatuses.Completed, StringComparison.Ordinal);
            var isSkipped = string.Equals(existing.Status, MigrationConstants.TargetStatuses.Skipped, StringComparison.Ordinal);
            var isActive = activeIds.Contains(existing.StudyId);

            var reconciled = (isActive, isCompleted, isSkipped) switch
            {
                (false, false, _) => existing with
                {
                    Status = MigrationConstants.TargetStatuses.Skipped,
                    ErrorMessage = ControlPlaneConstants.Bootstrap.StudyDeactivatedReason
                },
                (true, false, true) => existing with
                {
                    Status = MigrationConstants.TargetStatuses.Pending,
                    ErrorMessage = null
                },
                _ => existing
            };

            byStudy[reconciled.StudyId] = reconciled;
            merged.Add(reconciled);
        }

        foreach (var study in activeStudies)
        {
            if (!byStudy.ContainsKey(study.StudyId))
            {
                merged.Add(new StudyMigrationTargetProgress
                {
                    StudyId = study.StudyId,
                    ClusterId = study.ClusterId,
                    DatabaseName = study.DatabaseName,
                    Status = MigrationConstants.TargetStatuses.Pending
                });
            }
        }

        return merged;
    }

    private static async Task<bool> IsRunAbortedAsync(
        IMongoDatabase controlPlaneDb,
        string runId,
        CancellationToken cancellationToken)
    {
        var latest = await controlPlaneDb
            .GetCollection<MigrationRunRecord>(MongoSystemCollections.MigrationRuns)
            .Find(Builders<MigrationRunRecord>.Filter.Eq(r => r.RunId, runId))
            .FirstOrDefaultAsync(cancellationToken)
            .ConfigureAwait(false);

        return latest is not null &&
               string.Equals(latest.Status, MigrationConstants.RunStatuses.Aborted, StringComparison.Ordinal);
    }

    private static async Task<bool> SaveRunIfNotAbortedAsync(
        IMongoDatabase controlPlaneDb,
        MigrationRunRecord run,
        CancellationToken cancellationToken)
    {
        var filter = Builders<MigrationRunRecord>.Filter.And(
            Builders<MigrationRunRecord>.Filter.Eq(r => r.RunId, run.RunId),
            Builders<MigrationRunRecord>.Filter.Ne(r => r.Status, MigrationConstants.RunStatuses.Aborted));

        var result = await controlPlaneDb
            .GetCollection<MigrationRunRecord>(MongoSystemCollections.MigrationRuns)
            .ReplaceOneAsync(filter, run, cancellationToken: cancellationToken)
            .ConfigureAwait(false);

        return result.MatchedCount > 0;
    }

    private static MigrationError CreateAbortedError(string runId, string? phase = null) =>
        new(
            MigrationConstants.ErrorCodes.RunAborted,
            string.IsNullOrEmpty(phase)
                ? $"Migration run '{runId}' was aborted."
                : $"Migration run '{runId}' was aborted {phase}.");

    private async Task TryMarkRunFailedSafelyAsync(
        IMongoDatabase controlPlaneDb,
        MigrationRunRecord run,
        string reason,
        CancellationToken leaseLostToken)
    {
        if (leaseLostToken.IsCancellationRequested)
        {
            return;
        }

        try
        {
            using var persistCts = CancellationTokenSource.CreateLinkedTokenSource(leaseLostToken);
            persistCts.CancelAfter(TimeSpan.FromSeconds(10));
            await MarkRunFailedAsync(controlPlaneDb, run, reason, persistCts.Token).ConfigureAwait(false);
        }
        catch (OperationCanceledException) when (leaseLostToken.IsCancellationRequested)
        {
            // Lease ownership was lost while trying to record failure; stop mutating __migration_runs immediately.
        }
        catch (Exception markEx)
        {
            _logger.LogError(
                markEx,
                ControlPlaneConstants.LogTemplates.MarkRunFailedError,
                run.RunId,
                markEx.Message);
        }
    }

    private static MigrationError CreateLeaseLostError(string runId, string? phase = null) =>
        new(
            MigrationConstants.ErrorCodes.LeaseLost,
            string.IsNullOrEmpty(phase)
                ? $"Migration run '{runId}' halted: distributed lock lease was lost."
                : $"Migration run '{runId}' halted: distributed lock lease was lost {phase}.");

    private static async Task MarkRunFailedAsync(
        IMongoDatabase controlPlaneDb,
        MigrationRunRecord run,
        string reason,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var failed = run with
        {
            Status = MigrationConstants.RunStatuses.Failed,
            FailureReason = reason,
            HeartbeatAtUtc = now,
            UpdatedAtUtc = now
        };
        await SaveRunIfNotAbortedAsync(controlPlaneDb, failed, cancellationToken).ConfigureAwait(false);
        await AppendRunAuditAsync(
            controlPlaneDb,
            ControlPlaneConstants.AuditEvents.MigrationRunFailed,
            run.RunId,
            ControlPlaneConstants.AuditReasons.MigrationRunFailed,
            reason,
            cancellationToken).ConfigureAwait(false);
    }

    private static async Task<MigrationRunRecord> MarkRunAbortedAsync(
        IMongoDatabase controlPlaneDb,
        MigrationRunRecord run,
        string reason,
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var aborted = run with
        {
            Status = MigrationConstants.RunStatuses.Aborted,
            AbortReason = reason,
            AbortedAtUtc = now,
            HeartbeatAtUtc = now,
            UpdatedAtUtc = now
        };
        await controlPlaneDb
            .GetCollection<MigrationRunRecord>(MongoSystemCollections.MigrationRuns)
            .ReplaceOneAsync(
                Builders<MigrationRunRecord>.Filter.And(
                    Builders<MigrationRunRecord>.Filter.Eq(r => r.RunId, run.RunId),
                    Builders<MigrationRunRecord>.Filter.Ne(r => r.Status, MigrationConstants.RunStatuses.Completed)),
                aborted,
                new ReplaceOptions { IsUpsert = true },
                cancellationToken)
            .ConfigureAwait(false);
        await AppendRunAuditAsync(
            controlPlaneDb,
            ControlPlaneConstants.AuditEvents.MigrationRunAborted,
            run.RunId,
            ControlPlaneConstants.AuditReasons.MigrationRunAborted,
            reason,
            cancellationToken).ConfigureAwait(false);
        return aborted;
    }

    private static Task AppendRunAuditAsync(
        IMongoDatabase controlPlaneDb,
        string eventType,
        string runId,
        string reason,
        string details,
        CancellationToken cancellationToken) =>
        ControlPlaneAuditWriter.AppendAsync(
            controlPlaneDb,
            eventType,
            ControlPlaneConstants.Actors.SystemMigrator,
            runId,
            reason,
            details,
            cancellationToken);
}
