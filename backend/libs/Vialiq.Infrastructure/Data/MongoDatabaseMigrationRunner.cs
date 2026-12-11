namespace Vialiq.Infrastructure.Data;

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Constants;
using Vialiq.Core.Entities;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;

/// <summary>
/// Deterministic, additive-only MongoDB migration runner backed by <c>__system_migrations</c>.
/// Verifies SHA-256 checksums, supports <see cref="MigrationScope"/> filtering, and executes
/// transactional steps inside explicit ACID MongoDB transactions (<see cref="IClientSessionHandle"/>).
/// </summary>
public sealed class MongoDatabaseMigrationRunner : IDatabaseMigrationRunner
{
    private readonly IReadOnlyList<IDatabaseMigrationStep> _steps;
    private readonly ILogger<MongoDatabaseMigrationRunner> _logger;

    public MongoDatabaseMigrationRunner(
        IEnumerable<IDatabaseMigrationStep> steps,
        ILogger<MongoDatabaseMigrationRunner> logger)
    {
        ArgumentNullException.ThrowIfNull(steps);
        ArgumentNullException.ThrowIfNull(logger);

        _steps = steps
            .OrderBy(s => s.MigrationId, StringComparer.Ordinal)
            .ToArray();

        var duplicateId = _steps
            .GroupBy(s => s.MigrationId, StringComparer.Ordinal)
            .FirstOrDefault(g => g.Count() > 1)?.Key;
        if (duplicateId is not null)
        {
            throw new ArgumentException($"Duplicate migration step ID detected: '{duplicateId}'.", nameof(steps));
        }

        foreach (var step in _steps)
        {
            if (!Enum.IsDefined(step.Scope))
            {
                throw new ArgumentOutOfRangeException(nameof(steps), $"Migration '{step.MigrationId}' has invalid scope '{step.Scope}'.");
            }
        }

        _logger = logger;
    }

    public Task<Result<MigrationRunSummary, MigrationError>> RunAsync(
        IMongoDatabase database,
        CancellationToken cancellationToken = default) =>
        RunAsync(database, scope: null, cancellationToken);

    public async Task<Result<IReadOnlyList<string>, MigrationError>> GetPendingMigrationIdsAsync(
        IMongoDatabase database,
        MigrationScope? scope = null,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(database);
        if (scope.HasValue && !Enum.IsDefined(scope.Value))
        {
            throw new ArgumentOutOfRangeException(nameof(scope), scope, "Invalid MigrationScope.");
        }

        var scopedSteps = scope.HasValue
            ? _steps.Where(s => s.Scope == scope.Value).ToArray()
            : _steps;

        try
        {
            var collection = database.GetCollection<SystemMigrationRecord>(
                MongoSystemCollections.SystemMigrations);

            var existingRecords = await collection
                .Find(FilterDefinition<SystemMigrationRecord>.Empty)
                .ToListAsync(cancellationToken)
                .ConfigureAwait(false);

            var appliedById = existingRecords.ToDictionary(
                r => r.MigrationId,
                StringComparer.Ordinal);

            var pending = new List<string>();
            foreach (var step in scopedSteps)
            {
                if (appliedById.TryGetValue(step.MigrationId, out var existing))
                {
                    if (!string.Equals(existing.Checksum, step.Checksum, StringComparison.OrdinalIgnoreCase))
                    {
                        return new MigrationError(
                            MigrationConstants.ErrorCodes.ChecksumMismatch,
                            $"Migration checksum mismatch for '{step.MigrationId}'. Expected '{existing.Checksum}', got '{step.Checksum}'.",
                            step.MigrationId);
                    }

                    continue;
                }

                pending.Add(step.MigrationId);
            }

            return pending;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            var databaseName = database.DatabaseNamespace.DatabaseName;
            _logger.LogError(ex, MigrationConstants.LogTemplates.ExecutionFailed, databaseName, ex.Message);
            return new MigrationError(
                MigrationConstants.ErrorCodes.ExecutionFailed,
                $"Failed to inspect pending migrations on database '{databaseName}': {ex.Message}");
        }
    }

    public async Task<Result<MigrationRunSummary, MigrationError>> RunAsync(
        IMongoDatabase database,
        MigrationScope? scope,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(database);
        if (scope.HasValue && !Enum.IsDefined(scope.Value))
        {
            throw new ArgumentOutOfRangeException(nameof(scope), scope, "Invalid MigrationScope.");
        }

        var scopedSteps = scope.HasValue
            ? _steps.Where(s => s.Scope == scope.Value).ToArray()
            : _steps;

        try
        {
            var collection = database.GetCollection<SystemMigrationRecord>(
                MongoSystemCollections.SystemMigrations);

            var existingRecords = await collection
                .Find(FilterDefinition<SystemMigrationRecord>.Empty)
                .ToListAsync(cancellationToken)
                .ConfigureAwait(false);

            var appliedById = existingRecords.ToDictionary(
                r => r.MigrationId,
                StringComparer.Ordinal);

            var appliedIds = new List<string>();
            var skippedCount = 0;

            foreach (var step in scopedSteps)
            {
                if (appliedById.TryGetValue(step.MigrationId, out var existing))
                {
                    if (!string.Equals(existing.Checksum, step.Checksum, StringComparison.OrdinalIgnoreCase))
                    {
                        return new MigrationError(
                            MigrationConstants.ErrorCodes.ChecksumMismatch,
                            $"Migration checksum mismatch for '{step.MigrationId}'. Expected '{existing.Checksum}', got '{step.Checksum}'.",
                            step.MigrationId);
                    }

                    skippedCount++;
                    continue;
                }

                _logger.LogInformation(
                    MigrationConstants.LogTemplates.ApplyingMigration,
                    step.MigrationId,
                    step.Description);

                var outcome = step.RequiresTransaction
                    ? await ExecuteTransactionalStepAsync(database, collection, step, cancellationToken).ConfigureAwait(false)
                    : await ExecuteNonTransactionalStepAsync(database, collection, step, cancellationToken).ConfigureAwait(false);

                if (outcome.IsFailure)
                {
                    return outcome.Error;
                }

                appliedIds.Add(step.MigrationId);
            }

            return new MigrationRunSummary(appliedIds.Count, skippedCount, appliedIds);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            var databaseName = database.DatabaseNamespace.DatabaseName;
            _logger.LogError(ex, MigrationConstants.LogTemplates.ExecutionFailed, databaseName, ex.Message);
            return new MigrationError(
                MigrationConstants.ErrorCodes.ExecutionFailed,
                $"Migration execution failed on database '{databaseName}': {ex.Message}");
        }
    }

    private async Task<Result<bool, MigrationError>> ExecuteNonTransactionalStepAsync(
        IMongoDatabase database,
        IMongoCollection<SystemMigrationRecord> collection,
        IDatabaseMigrationStep step,
        CancellationToken cancellationToken)
    {
        try
        {
            var sw = Stopwatch.StartNew();
            await step.ExecuteAsync(database, cancellationToken).ConfigureAwait(false);
            sw.Stop();

            var record = new SystemMigrationRecord
            {
                MigrationId = step.MigrationId,
                Description = step.Description,
                Checksum = step.Checksum,
                AppliedAtUtc = DateTime.UtcNow,
                DurationMs = sw.ElapsedMilliseconds
            };

            await collection
                .InsertOneAsync(record, cancellationToken: cancellationToken)
                .ConfigureAwait(false);

            _logger.LogInformation(
                MigrationConstants.LogTemplates.AppliedMigration,
                step.MigrationId,
                sw.ElapsedMilliseconds);

            return true;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _logger.LogError(
                ex,
                MigrationConstants.LogTemplates.StepExecutionFailed,
                step.MigrationId,
                ex.Message);

            return new MigrationError(
                MigrationConstants.ErrorCodes.ExecutionFailed,
                $"Migration step '{step.MigrationId}' failed: {ex.Message}",
                step.MigrationId);
        }
    }

    private async Task<Result<bool, MigrationError>> ExecuteTransactionalStepAsync(
        IMongoDatabase database,
        IMongoCollection<SystemMigrationRecord> collection,
        IDatabaseMigrationStep step,
        CancellationToken cancellationToken)
    {
        IClientSessionHandle? session = null;
        var transactionActive = false;

        try
        {
            // MongoDB requires target collections to exist before writing inside multi-document ACID transactions.
            await EnsureCollectionExistsAsync(database, MongoSystemCollections.SystemMigrations, cancellationToken)
                .ConfigureAwait(false);

            foreach (var targetCollection in step.TargetCollections
                         .Where(c => !string.IsNullOrWhiteSpace(c))
                         .Distinct(StringComparer.Ordinal))
            {
                if (string.Equals(targetCollection, MongoSystemCollections.SystemMigrations, StringComparison.Ordinal))
                {
                    continue;
                }

                await EnsureCollectionExistsAsync(database, targetCollection, cancellationToken)
                    .ConfigureAwait(false);
            }

            session = await database.Client
                .StartSessionAsync(cancellationToken: cancellationToken)
                .ConfigureAwait(false);

            session.StartTransaction();
            transactionActive = true;
            var sw = Stopwatch.StartNew();

            await step.ExecuteAsync(database, session, cancellationToken).ConfigureAwait(false);
            sw.Stop();

            var record = new SystemMigrationRecord
            {
                MigrationId = step.MigrationId,
                Description = step.Description,
                Checksum = step.Checksum,
                AppliedAtUtc = DateTime.UtcNow,
                DurationMs = sw.ElapsedMilliseconds
            };

            await collection
                .InsertOneAsync(session, record, cancellationToken: cancellationToken)
                .ConfigureAwait(false);

            await session.CommitTransactionAsync(cancellationToken).ConfigureAwait(false);
            transactionActive = false;

            _logger.LogInformation(
                MigrationConstants.LogTemplates.CommittedTransaction,
                step.MigrationId);
            _logger.LogInformation(
                MigrationConstants.LogTemplates.AppliedMigration,
                step.MigrationId,
                sw.ElapsedMilliseconds);

            return true;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            if (session is not null && transactionActive)
            {
                await TryAbortTransactionAsync(session, step.MigrationId).ConfigureAwait(false);
            }

            _logger.LogError(
                ex,
                MigrationConstants.LogTemplates.AbortedTransaction,
                step.MigrationId,
                ex.Message);

            return new MigrationError(
                MigrationConstants.ErrorCodes.TransactionAborted,
                $"Transaction aborted for migration '{step.MigrationId}': {ex.Message}",
                step.MigrationId);
        }
        finally
        {
            session?.Dispose();
        }
    }

    private async Task TryAbortTransactionAsync(IClientSessionHandle session, string migrationId)
    {
        try
        {
            await session.AbortTransactionAsync(CancellationToken.None).ConfigureAwait(false);
        }
        catch (Exception abortEx)
        {
            _logger.LogWarning(
                abortEx,
                MigrationConstants.LogTemplates.TransactionAbortFailed,
                migrationId,
                abortEx.Message);
        }
    }

    private static async Task EnsureCollectionExistsAsync(
        IMongoDatabase database,
        string collectionName,
        CancellationToken cancellationToken)
    {
        using var cursor = await database
            .ListCollectionNamesAsync(
                new ListCollectionNamesOptions
                {
                    Filter = new MongoDB.Bson.BsonDocument("name", collectionName)
                },
                cancellationToken)
            .ConfigureAwait(false);

        var existing = await cursor.FirstOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        if (existing is null)
        {
            await database.CreateCollectionAsync(collectionName, cancellationToken: cancellationToken)
                .ConfigureAwait(false);
        }
    }
}
