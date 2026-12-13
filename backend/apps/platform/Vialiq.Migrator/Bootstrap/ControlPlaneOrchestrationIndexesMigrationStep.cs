namespace Vialiq.Migrator.Bootstrap;

using System;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using MongoDB.Driver;
using Vialiq.Core.Constants;
using Vialiq.Core.Entities;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;
using Vialiq.Platform.Core.Constants;

/// <summary>
/// Migration 0002: Ensures indexes for <c>study_registry</c> and <c>__migration_runs</c>
/// in <c>vialiq_control_plane</c>.
/// </summary>
public sealed class ControlPlaneOrchestrationIndexesMigrationStep : IDatabaseMigrationStep
{
    public string MigrationId => ControlPlaneConstants.Bootstrap.OrchestrationMigrationId;

    public string Description => ControlPlaneConstants.Bootstrap.OrchestrationMigrationDescription;

    public string Checksum { get; } = Convert.ToHexString(
        SHA256.HashData(Encoding.UTF8.GetBytes(ControlPlaneConstants.Bootstrap.OrchestrationMigrationDefinition))).ToLowerInvariant();

    public MigrationScope Scope => MigrationScope.ControlPlane;

    public async Task ExecuteAsync(IMongoDatabase database, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(database);

        var registry = database.GetCollection<StudyRegistryEntity>(MongoSystemCollections.StudyRegistry);
        var activeIdx = new CreateIndexModel<StudyRegistryEntity>(
            Builders<StudyRegistryEntity>.IndexKeys
                .Ascending(s => s.IsActive)
                .Ascending(s => s.ClusterId),
            new CreateIndexOptions { Name = ControlPlaneConstants.IndexNames.StudyRegistryActiveCluster });

        var targetDbUniqueIdx = new CreateIndexModel<StudyRegistryEntity>(
            Builders<StudyRegistryEntity>.IndexKeys
                .Ascending(s => s.ClusterId)
                .Ascending(s => s.DatabaseName),
            new CreateIndexOptions
            {
                Name = ControlPlaneConstants.IndexNames.StudyRegistryClusterDatabaseUnique,
                Unique = true
            });

        await registry.Indexes
            .CreateManyAsync(new[] { activeIdx, targetDbUniqueIdx }, cancellationToken)
            .ConfigureAwait(false);

        var runs = database.GetCollection<MigrationRunRecord>(MongoSystemCollections.MigrationRuns);
        var runStatusIdx = new CreateIndexModel<MigrationRunRecord>(
            Builders<MigrationRunRecord>.IndexKeys
                .Ascending(r => r.Status)
                .Descending(r => r.StartedAtUtc),
            new CreateIndexOptions { Name = ControlPlaneConstants.IndexNames.MigrationRunsStatusStartedDesc });

        await runs.Indexes.CreateOneAsync(runStatusIdx, cancellationToken: cancellationToken).ConfigureAwait(false);
    }
}
