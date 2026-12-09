namespace Vialiq.Infrastructure.Data;

using System;
using System.Collections.Generic;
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
/// Stratified 3-tier MongoDB seeder runner enforcing <see cref="SeedTier.DevelopmentFixture"/>
/// isolation outside Development environments via Railway-Oriented <see cref="Result{TValue, TError}"/>.
/// </summary>
public sealed class MongoDataSeedRunner : IDataSeedRunner
{
    private readonly IReadOnlyList<IDataSeeder> _seeders;
    private readonly ILogger<MongoDataSeedRunner> _logger;

    public MongoDataSeedRunner(
        IEnumerable<IDataSeeder> seeders,
        ILogger<MongoDataSeedRunner> logger)
    {
        ArgumentNullException.ThrowIfNull(seeders);
        ArgumentNullException.ThrowIfNull(logger);

        _seeders = seeders
            .OrderBy(s => (int)s.Tier)
            .ThenBy(s => s.Order)
            .ThenBy(s => s.SeederId, StringComparer.Ordinal)
            .ToArray();

        var duplicateId = _seeders
            .GroupBy(s => s.SeederId, StringComparer.Ordinal)
            .FirstOrDefault(g => g.Count() > 1)?.Key;
        if (duplicateId is not null)
        {
            throw new ArgumentException($"Duplicate seeder ID detected: '{duplicateId}'.", nameof(seeders));
        }

        _logger = logger;
    }

    public async Task<Result<SeedRunSummary, SeedError>> RunAsync(
        IMongoDatabase database,
        bool isDevelopment,
        string environmentName,
        SeedTier? maxTier = null,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(database);
        ArgumentException.ThrowIfNullOrWhiteSpace(environmentName);
        if (maxTier.HasValue && !Enum.IsDefined(maxTier.Value))
        {
            throw new ArgumentOutOfRangeException(nameof(maxTier), maxTier, "Invalid SeedTier.");
        }

        var isEnvironmentDevelopment = string.Equals(
            environmentName.Trim(),
            MigrationConstants.Environments.Development,
            StringComparison.OrdinalIgnoreCase);

        if (isDevelopment && !isEnvironmentDevelopment)
        {
            return new SeedError(
                MigrationConstants.ErrorCodes.SeedExecutionFailed,
                $"Refusing to enable DevelopmentFixture seeders when environmentName is '{environmentName}'.");
        }

        var seedLedger = database.GetCollection<SystemSeedRecord>(
            MongoSystemCollections.SystemSeeds);

        var results = new List<SeedStepResult>();
        var blockedDevSeeders = new List<string>();
        var executedCount = 0;
        var skippedCount = 0;

        foreach (var seeder in _seeders)
        {
            if (!Enum.IsDefined(seeder.Tier))
            {
                return new SeedError(
                    MigrationConstants.ErrorCodes.SeedExecutionFailed,
                    $"Seeder '{seeder.SeederId}' has an undefined SeedTier '{seeder.Tier}'.",
                    seeder.SeederId);
            }

            if (seeder.Tier == SeedTier.DevelopmentFixture && !isDevelopment)
            {
                _logger.LogWarning(
                    MigrationConstants.LogTemplates.BlockedDevSeeder,
                    seeder.SeederId,
                    environmentName);
                blockedDevSeeders.Add(seeder.SeederId);
                skippedCount++;
                continue;
            }

            if (maxTier.HasValue)
            {
                if (seeder.Tier > maxTier.Value)
                {
                    skippedCount++;
                    continue;
                }
            }
            else if (seeder.Tier == SeedTier.TenantProvisioning)
            {
                skippedCount++;
                continue;
            }

            try
            {
                var shouldRun = await seeder
                    .ShouldRunAsync(database, cancellationToken)
                    .ConfigureAwait(false);

                if (!shouldRun)
                {
                    skippedCount++;
                    continue;
                }

                var stepOutcome = await seeder
                    .SeedAsync(database, cancellationToken)
                    .ConfigureAwait(false);

                if (stepOutcome.IsFailure)
                {
                    return stepOutcome.Error;
                }

                var stepResult = stepOutcome.Value;
                results.Add(stepResult);
                executedCount++;

                if (stepResult.Changed)
                {
                    var record = new SystemSeedRecord
                    {
                        SeederId = seeder.SeederId,
                        Tier = seeder.Tier,
                        EnvironmentName = environmentName,
                        LastAppliedAtUtc = DateTime.UtcNow,
                        Summary = stepResult.Summary
                    };

                    await seedLedger.ReplaceOneAsync(
                        Builders<SystemSeedRecord>.Filter.Eq(r => r.SeederId, seeder.SeederId),
                        record,
                        new ReplaceOptions { IsUpsert = true },
                        cancellationToken).ConfigureAwait(false);
                }

                _logger.LogInformation(
                    MigrationConstants.LogTemplates.CompletedSeeder,
                    stepResult.SeederId,
                    stepResult.Tier,
                    stepResult.Changed,
                    stepResult.Summary);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(
                    ex,
                    MigrationConstants.LogTemplates.SeederExecutionFailed,
                    seeder.SeederId,
                    ex.Message);

                return new SeedError(
                    MigrationConstants.ErrorCodes.SeedExecutionFailed,
                    $"Seeder '{seeder.SeederId}' threw an unhandled exception: {ex.Message}",
                    seeder.SeederId);
            }
        }

        return new SeedRunSummary(executedCount, skippedCount, blockedDevSeeders, results);
    }
}
