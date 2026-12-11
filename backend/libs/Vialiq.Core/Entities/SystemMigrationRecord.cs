namespace Vialiq.Core.Entities;

using System;
using MongoDB.Bson.Serialization.Attributes;

/// <summary>
/// Immutable ledger entry stored in <c>__system_migrations</c> to track applied schema/index migrations.
/// </summary>
public sealed record SystemMigrationRecord
{
    [BsonId]
    public string MigrationId { get; init; } = string.Empty;

    public string Description { get; init; } = string.Empty;

    public string Checksum { get; init; } = string.Empty;

    public DateTime AppliedAtUtc { get; init; }

    public long DurationMs { get; init; }
}
