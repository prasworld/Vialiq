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
/// Migration 0003: Creates a TTL index on <c>__migration_locks.ExpiresAtUtc</c>
/// so crashed migrator leases automatically expire without blocking future deploys.
/// </summary>
public sealed class ControlPlaneLockIndexesMigrationStep : IDatabaseMigrationStep
{
    public string MigrationId => ControlPlaneConstants.Bootstrap.LockMigrationId;

    public string Description => ControlPlaneConstants.Bootstrap.LockMigrationDescription;

    public string Checksum { get; } = Convert.ToHexString(
        SHA256.HashData(Encoding.UTF8.GetBytes(ControlPlaneConstants.Bootstrap.LockMigrationDefinition))).ToLowerInvariant();

    public MigrationScope Scope => MigrationScope.ControlPlane;

    public async Task ExecuteAsync(IMongoDatabase database, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(database);

        var locks = database.GetCollection<MigrationLockRecord>(MongoSystemCollections.MigrationLocks);
        var ttlIndex = new CreateIndexModel<MigrationLockRecord>(
            Builders<MigrationLockRecord>.IndexKeys.Ascending(l => l.ExpiresAtUtc),
            new CreateIndexOptions
            {
                Name = MigrationConstants.LockDefaults.ExpiresAtIndexName,
                ExpireAfter = TimeSpan.Zero
            });

        await locks.Indexes.CreateOneAsync(ttlIndex, cancellationToken: cancellationToken).ConfigureAwait(false);
    }
}
