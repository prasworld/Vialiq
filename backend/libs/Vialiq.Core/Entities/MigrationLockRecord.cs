namespace Vialiq.Core.Entities;

using System;
using MongoDB.Bson.Serialization.Attributes;

/// <summary>
/// Distributed lease record stored in <c>vialiq_control_plane.__migration_locks</c>
/// preventing concurrent migrator pipelines from executing simultaneously.
/// </summary>
public sealed record MigrationLockRecord
{
    [BsonId]
    public string LockId { get; init; } = string.Empty;

    public string OwnerId { get; init; } = string.Empty;

    public string LeaseToken { get; init; } = string.Empty;

    public DateTime AcquiredAtUtc { get; init; }

    public DateTime ExpiresAtUtc { get; init; }
}
