namespace Vialiq.Migrator.Tests.Bootstrap;

using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Constants;
using Vialiq.Core.Entities;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;
using Vialiq.Migrator.Bootstrap;
using Vialiq.Platform.Core.Constants;
using Vialiq.Platform.Core.Entities;
using Vialiq.Platform.Core.Options;
using Xunit;

public class ControlPlaneBootstrapRunnerTests
{
    private static readonly string[] ExpectedFirstAttemptLog =
    {
        "ControlPlane:vialiq_control_plane",
        "StudyDatabase:study_001_us_prod",
        "StudyDatabase:study_002_eu_prod"
    };

    private static readonly string[] ExpectedResumedLog =
    {
        "StudyDatabase:study_002_eu_prod"
    };

    private static readonly string[] ExpectedPendingCp = { "0004_PendingControlPlane" };
    private static readonly string[] ExpectedPendingStudy = { "0005_PendingStudy" };
    private static readonly string[] ExpectedLeaseLostMig = { "m-1" };

    [Fact]
    public async Task ExecuteOrchestratedRunAsync_UpgradesControlPlaneFirst_ThenActiveStudiesOneByOne_AndSupportsResumeAndAbort()
    {
        var cluster = new InMemoryClusterManager();
        var controlPlaneDb = cluster.GetOrCreateDatabase("rs-admin", MongoClusterConstants.DatabaseNames.ControlPlane);
        var executionLog = new List<string>();

        controlPlaneDb.GetStore<StudyRegistryEntity>(MongoSystemCollections.StudyRegistry).AddRange(new[]
        {
            new StudyRegistryEntity
            {
                StudyId = "study-001-us",
                TenantId = "ten-acme",
                ClusterId = "rs-prod-us-01",
                DatabaseName = "study_001_us_prod",
                Zone = "ZONE_US",
                IsActive = true
            },
            new StudyRegistryEntity
            {
                StudyId = "study-002-eu",
                TenantId = "ten-acme",
                ClusterId = "rs-prod-eu-01",
                DatabaseName = "study_002_eu_prod",
                Zone = "ZONE_EU",
                IsActive = true
            },
            new StudyRegistryEntity
            {
                StudyId = "study-003-archived",
                TenantId = "ten-acme",
                ClusterId = "rs-prod-us-01",
                DatabaseName = "study_archived_us_prod",
                Zone = "ZONE_US",
                IsActive = false
            }
        });

        var failStudy2 = true;
        var migrationRunner = new FakeMigrationRunner(
            (db, scope) =>
            {
                var dbName = db.DatabaseNamespace.DatabaseName;
                executionLog.Add($"{scope}:{dbName}");

                if (scope == MigrationScope.StudyDatabase && dbName == "study_002_eu_prod" && failStudy2)
                {
                    return new MigrationError(
                        MigrationConstants.ErrorCodes.TransactionAborted,
                        "Simulated transient failure on EU study.");
                }

                return new MigrationRunSummary(1, 0, new[] { $"mig-{scope}" });
            },
            (_, scope) => scope == MigrationScope.ControlPlane ? ExpectedPendingCp : ExpectedPendingStudy);

        var seedRunner = new FakeSeedRunner(() =>
            new SeedRunSummary(1, 0, Array.Empty<string>(), Array.Empty<SeedStepResult>()));

        using var fakeLock = new InMemoryDistributedLock();
        var runner = new ControlPlaneBootstrapRunner(
            cluster.Manager,
            migrationRunner,
            seedRunner,
            fakeLock,
            Array.Empty<IDataSeeder>(),
            new StubHostEnvironment(Environments.Production),
            Options.Create(new AlphaBootstrapOptions { RunOnStartup = true }),
            Options.Create(new MongoMultiClusterOptions()),
            NullLogger<ControlPlaneBootstrapRunner>.Instance);

        // 1. Dry-run preview returns pending Control Plane and active studies without mutating runs.
        var dryRun = await runner.PreviewDryRunAsync(controlPlaneDb.Database);
        Assert.True(dryRun.IsSuccess);
        Assert.Equal(ExpectedPendingCp, dryRun.Value.PendingControlPlaneMigrations);
        Assert.Equal(2, dryRun.Value.StudyPreviews.Count);
        Assert.Empty(controlPlaneDb.GetStore<MigrationRunRecord>(MongoSystemCollections.MigrationRuns));

        // 2. Initial run: Control Plane completes, study-001-us completes, study-002-eu fails.
        var firstAttempt = await runner.ExecuteOrchestratedRunAsync(controlPlaneDb.Database);

        Assert.True(firstAttempt.IsFailure);
        Assert.Equal(ExpectedFirstAttemptLog, executionLog);

        var runRecord = Assert.Single(controlPlaneDb.GetStore<MigrationRunRecord>(MongoSystemCollections.MigrationRuns));
        Assert.True(runRecord.ControlPlaneCompleted);
        Assert.Equal(MigrationConstants.RunStatuses.Failed, runRecord.Status);
        Assert.Equal(2, runRecord.Targets.Count);
        Assert.Equal(MigrationConstants.TargetStatuses.Completed, runRecord.Targets[0].Status);
        Assert.Equal(MigrationConstants.TargetStatuses.Failed, runRecord.Targets[1].Status);

        // 3. Resume run after fixing failure: skips ControlPlane and study-001-us, completing study-002-eu.
        executionLog.Clear();
        failStudy2 = false;

        var resumedOutcome = await runner.ExecuteOrchestratedRunAsync(controlPlaneDb.Database, runRecord.RunId);

        Assert.True(resumedOutcome.IsSuccess);
        Assert.Equal(1, resumedOutcome.Value.StudiesCompleted);
        Assert.Equal(1, resumedOutcome.Value.StudiesSkipped);
        Assert.Equal(ExpectedResumedLog, executionLog);

        var listRuns = await ControlPlaneBootstrapRunner.ListRunsAsync(controlPlaneDb.Database);
        Assert.Single(listRuns);
        var status = await ControlPlaneBootstrapRunner.GetRunStatusAsync(controlPlaneDb.Database, runRecord.RunId);
        Assert.True(status.IsSuccess);
        Assert.Equal(MigrationConstants.RunStatuses.Completed, status.Value.Status);

        // 4. Explicit abort prevents resumption and writes audit record.
        var abortOutcome = await runner.AbortRunAsync(controlPlaneDb.Database, runRecord.RunId, "Rollback test");
        Assert.True(abortOutcome.IsSuccess);
        Assert.Equal(MigrationConstants.RunStatuses.Aborted, abortOutcome.Value.Status);

        var resumeAborted = await runner.ExecuteOrchestratedRunAsync(controlPlaneDb.Database, runRecord.RunId);
        Assert.True(resumeAborted.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.RunAborted, resumeAborted.Error.Code);

        var audits = controlPlaneDb.GetStore<ControlPlaneAuditEntry>(MongoSystemCollections.ControlPlaneAudit);
        Assert.Contains(audits, a => a.EventType == ControlPlaneConstants.AuditEvents.MigrationRunAborted);
    }

    [Fact]
    public async Task ExecuteOrchestratedRunAsync_BlocksConcurrentExecutionWhenLockHeld_AndEnforcesHeartbeatRecovery()
    {
        var cluster = new InMemoryClusterManager();
        var controlPlaneDb = cluster.GetOrCreateDatabase("rs-admin", MongoClusterConstants.DatabaseNames.ControlPlane);
        using var lockService = new InMemoryDistributedLock { ForceHeld = true };

        var runner = new ControlPlaneBootstrapRunner(
            cluster.Manager,
            new FakeMigrationRunner((_, _) => new MigrationRunSummary(0, 0, Array.Empty<string>()), (_, _) => Array.Empty<string>()),
            new FakeSeedRunner(() => new SeedRunSummary(0, 0, Array.Empty<string>(), Array.Empty<SeedStepResult>())),
            lockService,
            Array.Empty<IDataSeeder>(),
            new StubHostEnvironment(Environments.Production),
            Options.Create(new AlphaBootstrapOptions { RunOnStartup = true, StaleHeartbeatSeconds = 300 }),
            Options.Create(new MongoMultiClusterOptions()),
            NullLogger<ControlPlaneBootstrapRunner>.Instance);

        // 1. Concurrent run must fail fast with MIGRATION_LOCK_HELD.
        var blocked = await runner.ExecuteOrchestratedRunAsync(controlPlaneDb.Database);
        Assert.True(blocked.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.LockHeld, blocked.Error.Code);

        // 2. Live heartbeat on RUNNING run must prevent unsafe resume.
        lockService.ForceHeld = false;
        var runs = controlPlaneDb.GetStore<MigrationRunRecord>(MongoSystemCollections.MigrationRuns);
        runs.Add(new MigrationRunRecord
        {
            RunId = "run-live-hb",
            Status = MigrationConstants.RunStatuses.Running,
            OwnerInstanceId = "other-pod",
            HeartbeatAtUtc = DateTime.UtcNow,
            StartedAtUtc = DateTime.UtcNow.AddMinutes(-1),
            UpdatedAtUtc = DateTime.UtcNow
        });

        var liveResume = await runner.ExecuteOrchestratedRunAsync(controlPlaneDb.Database, "run-live-hb");
        Assert.True(liveResume.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.LiveHeartbeatActive, liveResume.Error.Code);

        // 3. Stale heartbeat (crashed SIGKILL run) must allow safe recovery.
        runs.Clear();
        runs.Add(new MigrationRunRecord
        {
            RunId = "run-stale-hb",
            Status = MigrationConstants.RunStatuses.Running,
            OwnerInstanceId = "dead-pod",
            HeartbeatAtUtc = DateTime.UtcNow.AddMinutes(-15),
            StartedAtUtc = DateTime.UtcNow.AddMinutes(-20),
            UpdatedAtUtc = DateTime.UtcNow.AddMinutes(-15)
        });

        var recovered = await runner.ExecuteOrchestratedRunAsync(controlPlaneDb.Database, "run-stale-hb");
        Assert.True(recovered.IsSuccess);
    }

    [Fact]
    public async Task ExecuteOrchestratedRunAsync_HaltsImmediatelyWithLeaseLost_WhenLeaseLostTokenFiresMidRun()
    {
        var cluster = new InMemoryClusterManager();
        var controlPlaneDb = cluster.GetOrCreateDatabase("rs-admin", MongoClusterConstants.DatabaseNames.ControlPlane);
        controlPlaneDb.GetStore<StudyRegistryEntity>(MongoSystemCollections.StudyRegistry).AddRange(new[]
        {
            new StudyRegistryEntity { StudyId = "s-1", ClusterId = "rs-dev", DatabaseName = "study_1_dev", IsActive = true },
            new StudyRegistryEntity { StudyId = "s-2", ClusterId = "rs-dev", DatabaseName = "study_2_dev", IsActive = true }
        });

        using var lockService = new InMemoryDistributedLock();
        var upgradedStudies = new List<string>();
        var runner = new ControlPlaneBootstrapRunner(
            cluster.Manager,
            new FakeMigrationRunner((db, scope) =>
            {
                if (scope == MigrationScope.StudyDatabase)
                {
                    upgradedStudies.Add(db.DatabaseNamespace.DatabaseName);
                    // Simulate lease loss during the first study upgrade.
                    lockService.TriggerLeaseLoss();
                }

                return new MigrationRunSummary(1, 0, ExpectedLeaseLostMig);
            }, (_, _) => Array.Empty<string>()),
            new FakeSeedRunner(() => new SeedRunSummary(0, 0, Array.Empty<string>(), Array.Empty<SeedStepResult>())),
            lockService,
            Array.Empty<IDataSeeder>(),
            new StubHostEnvironment(Environments.Production),
            Options.Create(new AlphaBootstrapOptions { RunOnStartup = true }),
            Options.Create(new MongoMultiClusterOptions()),
            NullLogger<ControlPlaneBootstrapRunner>.Instance);

        var outcome = await runner.ExecuteOrchestratedRunAsync(controlPlaneDb.Database);

        Assert.True(outcome.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.LeaseLost, outcome.Error.Code);
        Assert.Single(upgradedStudies); // s-2 must NOT execute after lease loss.
        Assert.Equal("study_1_dev", upgradedStudies[0]);
    }

    [Fact]
    public async Task ExecuteOrchestratedRunAsync_MarksRunAndTargetFailed_WhenUnhandledExceptionOccursMidRun()
    {
        var cluster = new InMemoryClusterManager();
        var controlPlaneDb = cluster.GetOrCreateDatabase("rs-admin", MongoClusterConstants.DatabaseNames.ControlPlane);
        controlPlaneDb.GetStore<StudyRegistryEntity>(MongoSystemCollections.StudyRegistry).AddRange(new[]
        {
            new StudyRegistryEntity { StudyId = "s-1", ClusterId = "rs-dev", DatabaseName = "study_1_dev", IsActive = true },
            new StudyRegistryEntity { StudyId = "s-2", ClusterId = "rs-prod", DatabaseName = "study_2_prod", IsActive = true }
        });

        using var lockService = new InMemoryDistributedLock();
        var runner = new ControlPlaneBootstrapRunner(
            cluster.Manager,
            new FakeMigrationRunner((db, scope) =>
            {
                if (scope == MigrationScope.StudyDatabase && db.DatabaseNamespace.DatabaseName == "study_2_prod")
                {
                    throw new InvalidOperationException("Simulated unhandled study driver failure.");
                }

                return new MigrationRunSummary(1, 0, ExpectedLeaseLostMig);
            }, (_, _) => Array.Empty<string>()),
            new FakeSeedRunner(() => new SeedRunSummary(1, 0, Array.Empty<string>(), Array.Empty<SeedStepResult>())),
            lockService,
            Array.Empty<IDataSeeder>(),
            new StubHostEnvironment(Environments.Production),
            Options.Create(new AlphaBootstrapOptions { RunOnStartup = true }),
            Options.Create(new MongoMultiClusterOptions()),
            NullLogger<ControlPlaneBootstrapRunner>.Instance);

        var outcome = await runner.ExecuteOrchestratedRunAsync(controlPlaneDb.Database);

        Assert.True(outcome.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.ExecutionFailed, outcome.Error.Code);
        Assert.Contains("Simulated unhandled study driver failure.", outcome.Error.Message, StringComparison.Ordinal);

        var runRecord = Assert.Single(controlPlaneDb.GetStore<MigrationRunRecord>(MongoSystemCollections.MigrationRuns));
        Assert.Equal(MigrationConstants.RunStatuses.Failed, runRecord.Status);
        Assert.Contains("Simulated unhandled study driver failure.", runRecord.FailureReason, StringComparison.Ordinal);
        Assert.Equal(MigrationConstants.TargetStatuses.Completed, runRecord.Targets[0].Status);
        Assert.Equal(MigrationConstants.TargetStatuses.Failed, runRecord.Targets[1].Status);

        var audits = controlPlaneDb.GetStore<ControlPlaneAuditEntry>(MongoSystemCollections.ControlPlaneAudit);
        Assert.Contains(audits, a => a.EventType == ControlPlaneConstants.AuditEvents.MigrationRunFailed);
    }

    [Fact]
    public async Task ExecuteOrchestratedRunAsync_MarksRunFailed_WhenHostCancellationOccursMidRun()
    {
        var cluster = new InMemoryClusterManager();
        var controlPlaneDb = cluster.GetOrCreateDatabase("rs-admin", MongoClusterConstants.DatabaseNames.ControlPlane);
        using var lockService = new InMemoryDistributedLock();
        using var hostCts = new CancellationTokenSource();

        var runner = new ControlPlaneBootstrapRunner(
            cluster.Manager,
            new FakeMigrationRunner((_, _) =>
            {
                hostCts.Cancel();
                hostCts.Token.ThrowIfCancellationRequested();
                return new MigrationRunSummary(1, 0, ExpectedLeaseLostMig);
            }, (_, _) => Array.Empty<string>()),
            new FakeSeedRunner(() => new SeedRunSummary(0, 0, Array.Empty<string>(), Array.Empty<SeedStepResult>())),
            lockService,
            Array.Empty<IDataSeeder>(),
            new StubHostEnvironment(Environments.Production),
            Options.Create(new AlphaBootstrapOptions { RunOnStartup = true }),
            Options.Create(new MongoMultiClusterOptions()),
            NullLogger<ControlPlaneBootstrapRunner>.Instance);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(
            () => runner.ExecuteOrchestratedRunAsync(controlPlaneDb.Database, cancellationToken: hostCts.Token));

        var runRecord = Assert.Single(controlPlaneDb.GetStore<MigrationRunRecord>(MongoSystemCollections.MigrationRuns));
        Assert.Equal(MigrationConstants.RunStatuses.Failed, runRecord.Status);
        Assert.Contains("interrupted by cancellation", runRecord.FailureReason, StringComparison.Ordinal);

        var audits = controlPlaneDb.GetStore<ControlPlaneAuditEntry>(MongoSystemCollections.ControlPlaneAudit);
        Assert.Contains(audits, a => a.EventType == ControlPlaneConstants.AuditEvents.MigrationRunFailed);
    }

    [Fact]
    public async Task ExecuteOrchestratedRunAsync_MarksDeactivatedPendingOrFailedStudySkipped_OnResume()
    {
        var cluster = new InMemoryClusterManager();
        var controlPlaneDb = cluster.GetOrCreateDatabase("rs-admin", MongoClusterConstants.DatabaseNames.ControlPlane);
        var registryStore = controlPlaneDb.GetStore<StudyRegistryEntity>(MongoSystemCollections.StudyRegistry);
        registryStore.AddRange(new[]
        {
            new StudyRegistryEntity { StudyId = "s-1", ClusterId = "rs-prod", DatabaseName = "study_1", IsActive = true },
            new StudyRegistryEntity { StudyId = "s-2", ClusterId = "rs-prod", DatabaseName = "study_2", IsActive = true },
            new StudyRegistryEntity { StudyId = "s-3", ClusterId = "rs-prod", DatabaseName = "study_3", IsActive = true }
        });

        var failS2 = true;
        var executed = new List<string>();
        using var lockService = new InMemoryDistributedLock();
        var runner = new ControlPlaneBootstrapRunner(
            cluster.Manager,
            new FakeMigrationRunner((db, scope) =>
            {
                var dbName = db.DatabaseNamespace.DatabaseName;
                if (scope == MigrationScope.StudyDatabase)
                {
                    executed.Add(dbName);
                    if (dbName == "study_2" && failS2)
                    {
                        return new MigrationError(MigrationConstants.ErrorCodes.ExecutionFailed, "Transient failure on s-2");
                    }
                }

                return new MigrationRunSummary(1, 0, ExpectedLeaseLostMig);
            }, (_, _) => Array.Empty<string>()),
            new FakeSeedRunner(() => new SeedRunSummary(0, 0, Array.Empty<string>(), Array.Empty<SeedStepResult>())),
            lockService,
            Array.Empty<IDataSeeder>(),
            new StubHostEnvironment(Environments.Production),
            Options.Create(new AlphaBootstrapOptions { RunOnStartup = true }),
            Options.Create(new MongoMultiClusterOptions()),
            NullLogger<ControlPlaneBootstrapRunner>.Instance);

        var firstAttempt = await runner.ExecuteOrchestratedRunAsync(controlPlaneDb.Database);
        Assert.True(firstAttempt.IsFailure);

        var runRecord = Assert.Single(controlPlaneDb.GetStore<MigrationRunRecord>(MongoSystemCollections.MigrationRuns));
        Assert.Equal(MigrationConstants.TargetStatuses.Completed, runRecord.Targets[0].Status);
        Assert.Equal(MigrationConstants.TargetStatuses.Failed, runRecord.Targets[1].Status);
        Assert.Equal(MigrationConstants.TargetStatuses.Pending, runRecord.Targets[2].Status);

        // Deactivate s-3 before resuming and allow s-2 to succeed.
        registryStore[2] = registryStore[2] with { IsActive = false };
        failS2 = false;
        executed.Clear();

        var resumed = await runner.ExecuteOrchestratedRunAsync(controlPlaneDb.Database, runRecord.RunId);
        Assert.True(resumed.IsSuccess);
        Assert.Equal(1, resumed.Value.StudiesCompleted); // Only s-2 ran.
        Assert.Equal(2, resumed.Value.StudiesSkipped);   // s-1 (COMPLETED) + s-3 (SKIPPED).
        Assert.Single(executed);
        Assert.Equal("study_2", executed[0]);

        var updatedRun = Assert.Single(controlPlaneDb.GetStore<MigrationRunRecord>(MongoSystemCollections.MigrationRuns));
        Assert.Equal(MigrationConstants.RunStatuses.Completed, updatedRun.Status);
        Assert.Equal(MigrationConstants.TargetStatuses.Completed, updatedRun.Targets[0].Status);
        Assert.Equal(MigrationConstants.TargetStatuses.Completed, updatedRun.Targets[1].Status);
        Assert.Equal(MigrationConstants.TargetStatuses.Skipped, updatedRun.Targets[2].Status);
        Assert.Equal(ControlPlaneConstants.Bootstrap.StudyDeactivatedReason, updatedRun.Targets[2].ErrorMessage);
    }

    private sealed class InMemoryDistributedLock : IMigrationDistributedLock, IDisposable
    {
        private readonly CancellationTokenSource _leaseLostCts = new();
        public bool ForceHeld { get; set; }

        public void TriggerLeaseLoss() => _leaseLostCts.Cancel();

        public void Dispose() => _leaseLostCts.Dispose();

        public Task<Result<IMigrationDistributedLockLease, MigrationError>> AcquireAsync(
            IMongoDatabase controlPlaneDatabase,
            string lockId,
            string ownerId,
            TimeSpan leaseDuration,
            CancellationToken cancellationToken = default)
        {
            if (ForceHeld)
            {
                return Task.FromResult(Result<IMigrationDistributedLockLease, MigrationError>.Failure(
                    new MigrationError(MigrationConstants.ErrorCodes.LockHeld, "Lock held")));
            }

            IMigrationDistributedLockLease lease = new FakeLease(lockId, ownerId, _leaseLostCts.Token);
            return Task.FromResult(Result<IMigrationDistributedLockLease, MigrationError>.Success(lease));
        }

        private sealed class FakeLease(string lockId, string ownerId, CancellationToken leaseLostToken)
            : IMigrationDistributedLockLease
        {
            public string LockId => lockId;
            public string OwnerId => ownerId;
            public CancellationToken LeaseLostToken => leaseLostToken;
            public ValueTask DisposeAsync() => ValueTask.CompletedTask;
        }
    }

    private sealed class FakeMigrationRunner(
        Func<IMongoDatabase, MigrationScope?, Result<MigrationRunSummary, MigrationError>> handler,
        Func<IMongoDatabase, MigrationScope?, IReadOnlyList<string>> pendingHandler) : IDatabaseMigrationRunner
    {
        public Task<Result<MigrationRunSummary, MigrationError>> RunAsync(
            IMongoDatabase database,
            MigrationScope? scope,
            CancellationToken cancellationToken = default) =>
            Task.FromResult(handler(database, scope));

        public Task<Result<IReadOnlyList<string>, MigrationError>> GetPendingMigrationIdsAsync(
            IMongoDatabase database,
            MigrationScope? scope = null,
            CancellationToken cancellationToken = default) =>
            Task.FromResult(Result<IReadOnlyList<string>, MigrationError>.Success(pendingHandler(database, scope)));
    }

    private sealed class FakeSeedRunner(Func<Result<SeedRunSummary, SeedError>> handler) : IDataSeedRunner
    {
        public Task<Result<SeedRunSummary, SeedError>> RunAsync(
            IMongoDatabase database,
            bool isDevelopment,
            string environmentName,
            SeedTier? maxTier = null,
            CancellationToken cancellationToken = default) =>
            Task.FromResult(handler());
    }

    private sealed class StubHostEnvironment(string environmentName) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = environmentName;
        public string ApplicationName { get; set; } = "Vialiq.Migrator";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private sealed class InMemoryClusterManager
    {
        private readonly ConcurrentDictionary<string, IMongoClient> _clients = new(StringComparer.OrdinalIgnoreCase);
        private readonly ConcurrentDictionary<string, DatabaseHandle> _dbs = new(StringComparer.OrdinalIgnoreCase);

        public IConnectionPoolManager Manager { get; }

        public InMemoryClusterManager()
        {
            var proxy = DispatchProxy.Create<IConnectionPoolManager, PoolProxy>();
            ((PoolProxy)(object)proxy).Owner = this;
            Manager = proxy;
        }

        public DatabaseHandle GetOrCreateDatabase(string clusterId, string dbName)
        {
            var key = $"{clusterId}:{dbName}";
            return _dbs.GetOrAdd(key, _ => DatabaseHandle.Create(dbName));
        }

        public Task<IMongoClient> GetClientAsync(string clusterId)
        {
            var client = _clients.GetOrAdd(clusterId, cid =>
            {
                var proxy = DispatchProxy.Create<IMongoClient, ClusterClientProxy>();
                ((ClusterClientProxy)(object)proxy).ClusterId = cid;
                ((ClusterClientProxy)(object)proxy).Manager = this;
                return proxy;
            });
            return Task.FromResult(client);
        }

#pragma warning disable CA1852
        public class PoolProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public InMemoryClusterManager Owner { get; set; } = default!;

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args) =>
                targetMethod?.Name switch
                {
                    nameof(IConnectionPoolManager.GetClientAsync) when args?[0] is string clusterId =>
                        Owner.GetClientAsync(clusterId),
                    nameof(IConnectionPoolManager.GetAdminClusterClientAsync) =>
                        Owner.GetClientAsync(MongoClusterConstants.CanonicalClusterIds.Admin),
                    _ => throw new NotSupportedException($"IConnectionPoolManager.{targetMethod?.Name} is not stubbed.")
                };
        }

#pragma warning disable CA1852
        public class ClusterClientProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public string ClusterId { get; set; } = string.Empty;
            public InMemoryClusterManager Manager { get; set; } = default!;

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
            {
                if (targetMethod?.Name == nameof(IMongoClient.GetDatabase))
                {
                    return Manager.GetOrCreateDatabase(ClusterId, (string)args![0]!).Database;
                }

                throw new NotSupportedException($"IMongoClient.{targetMethod?.Name} is not stubbed.");
            }
        }

        public sealed class DatabaseHandle
        {
            private readonly ConcurrentDictionary<string, object> _stores = new(StringComparer.Ordinal);
            public IMongoDatabase Database { get; private set; } = default!;

            public static DatabaseHandle Create(string dbName)
            {
                var handle = new DatabaseHandle();
                var proxy = DispatchProxy.Create<IMongoDatabase, DbProxy>();
                ((DbProxy)(object)proxy).DbName = dbName;
                ((DbProxy)(object)proxy).Stores = handle._stores;
                handle.Database = proxy;
                return handle;
            }

            public List<T> GetStore<T>(string name) =>
                (List<T>)_stores.GetOrAdd(name, _ => new List<T>());
        }

#pragma warning disable CA1852
        public class DbProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public string DbName { get; set; } = string.Empty;
            public ConcurrentDictionary<string, object> Stores { get; set; } = new();

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
            {
                if (targetMethod?.Name == "get_DatabaseNamespace")
                {
                    return new DatabaseNamespace(DbName);
                }

                if (targetMethod?.Name == nameof(IMongoDatabase.GetCollection))
                {
                    var docType = targetMethod.GetGenericArguments()[0];
                    var colName = (string)args![0]!;
                    var store = Stores.GetOrAdd(colName, _ => Activator.CreateInstance(typeof(List<>).MakeGenericType(docType))!);
                    var method = typeof(DbProxy).GetMethod(nameof(CreateCol), BindingFlags.NonPublic | BindingFlags.Static)!.MakeGenericMethod(docType);
                    return method.Invoke(null, new[] { store });
                }

                throw new NotSupportedException($"IMongoDatabase.{targetMethod?.Name} is not stubbed.");
            }

            private static IMongoCollection<T> CreateCol<T>(List<T> store)
            {
                var proxy = DispatchProxy.Create<IMongoCollection<T>, ColProxy<T>>();
                ((ColProxy<T>)(object)proxy).Store = store;
                return proxy;
            }
        }

#pragma warning disable CA1852
        public class ColProxy<T> : DispatchProxy
#pragma warning restore CA1852
        {
            public List<T> Store { get; set; } = new();

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
            {
                switch (targetMethod?.Name)
                {
                    case nameof(IMongoCollection<T>.InsertOneAsync):
                        Store.Add((T)args![0]!);
                        return Task.CompletedTask;

                    case nameof(IMongoCollection<T>.ReplaceOneAsync):
                        var replacement = (T)args![1]!;
                        if (replacement is MigrationRunRecord runRec)
                        {
                            Store.RemoveAll(x => x is MigrationRunRecord r && r.RunId == runRec.RunId);
                        }
                        Store.Add(replacement);
                        return Task.FromResult<ReplaceOneResult>(new AckReplaceOne());

                    case nameof(IMongoCollection<T>.FindAsync):
                        IEnumerable<T> items = Store.ToList();
                        if (typeof(T) == typeof(StudyRegistryEntity))
                        {
                            items = items.Cast<StudyRegistryEntity>().Where(s => s.IsActive).OrderBy(s => s.StudyId).Cast<T>().ToList();
                        }
                        IAsyncCursor<T> cursor = new Cursor<T>(items.ToList());
                        return Task.FromResult(cursor);

                    default:
                        throw new NotSupportedException($"IMongoCollection.{targetMethod?.Name} is not stubbed.");
                }
            }
        }

        private sealed class AckReplaceOne : ReplaceOneResult
        {
            public override bool IsAcknowledged => true;
            public override bool IsModifiedCountAvailable => true;
            public override long MatchedCount => 1;
            public override long ModifiedCount => 1;
            public override MongoDB.Bson.BsonValue? UpsertedId => null;
        }

        private sealed class Cursor<T>(IReadOnlyList<T> items) : IAsyncCursor<T>
        {
            private bool _moved;
            public IEnumerable<T> Current => _moved ? items : Array.Empty<T>();
            public bool MoveNext(CancellationToken cancellationToken = default)
            {
                if (_moved) return false;
                _moved = true;
                return items.Count > 0;
            }
            public Task<bool> MoveNextAsync(CancellationToken cancellationToken = default) =>
                Task.FromResult(MoveNext(cancellationToken));
            public void Dispose() { }
        }
    }
}
