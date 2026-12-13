namespace Vialiq.Migrator.Bootstrap;

using System;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using MongoDB.Driver;
using Vialiq.Core.Constants;
using Vialiq.Core.Interfaces;
using Vialiq.Platform.Core.Constants;
using Vialiq.Platform.Core.Entities;

/// <summary>
/// Migration 0001: Ensures unique and audit-query indexes for <c>platform_operators</c>
/// and <c>control_plane_audit</c> in <c>vialiq_control_plane</c>.
/// </summary>
public sealed class ControlPlaneIndexesMigrationStep : IDatabaseMigrationStep
{
    public string MigrationId => ControlPlaneConstants.Bootstrap.AlphaMigrationId;

    public string Description => ControlPlaneConstants.Bootstrap.AlphaMigrationDescription;

    public string Checksum { get; } = Convert.ToHexString(
        SHA256.HashData(Encoding.UTF8.GetBytes(ControlPlaneConstants.Bootstrap.AlphaMigrationDefinition))).ToLowerInvariant();

    public async Task ExecuteAsync(IMongoDatabase database, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(database);

        var operators = database.GetCollection<PlatformOperatorEntity>(
            MongoSystemCollections.PlatformOperators);

        var normalizedEmailIndex = new CreateIndexModel<PlatformOperatorEntity>(
            Builders<PlatformOperatorEntity>.IndexKeys.Ascending(o => o.NormalizedEmail),
            new CreateIndexOptions
            {
                Name = ControlPlaneConstants.IndexNames.OperatorsNormalizedEmailUnique,
                Unique = true
            });

        var singleAlphaIndex = new CreateIndexModel<PlatformOperatorEntity>(
            Builders<PlatformOperatorEntity>.IndexKeys.Ascending(o => o.IsAlpha),
            new CreateIndexOptions<PlatformOperatorEntity>
            {
                Name = ControlPlaneConstants.IndexNames.OperatorsSingleAlphaUnique,
                Unique = true,
                PartialFilterExpression = Builders<PlatformOperatorEntity>.Filter.Eq(o => o.IsAlpha, true)
            });

        await operators.Indexes
            .CreateManyAsync(new[] { normalizedEmailIndex, singleAlphaIndex }, cancellationToken)
            .ConfigureAwait(false);

        var audit = database.GetCollection<ControlPlaneAuditEntry>(
            MongoSystemCollections.ControlPlaneAudit);

        var timestampIndex = new CreateIndexModel<ControlPlaneAuditEntry>(
            Builders<ControlPlaneAuditEntry>.IndexKeys.Descending(a => a.TimestampUtc),
            new CreateIndexOptions { Name = ControlPlaneConstants.IndexNames.AuditTimestampDesc });

        var targetIndex = new CreateIndexModel<ControlPlaneAuditEntry>(
            Builders<ControlPlaneAuditEntry>.IndexKeys.Ascending(a => a.TargetEntityId),
            new CreateIndexOptions { Name = ControlPlaneConstants.IndexNames.AuditTargetEntity });

        var previousHashUniqueIndex = new CreateIndexModel<ControlPlaneAuditEntry>(
            Builders<ControlPlaneAuditEntry>.IndexKeys.Ascending(a => a.PreviousHash),
            new CreateIndexOptions
            {
                Name = ControlPlaneConstants.IndexNames.AuditPreviousHashUnique,
                Unique = true
            });

        await audit.Indexes
            .CreateManyAsync(new[] { timestampIndex, targetIndex, previousHashUniqueIndex }, cancellationToken)
            .ConfigureAwait(false);
    }
}
