namespace Vialiq.Core.Entities;

using System;
using MongoDB.Bson.Serialization.Attributes;
using Vialiq.Core.Models.Database;

/// <summary>
/// Immutable ledger entry stored in <c>__system_seeds</c> recording idempotent seed executions.
/// </summary>
public sealed record SystemSeedRecord
{
    [BsonId]
    public string SeederId { get; init; } = string.Empty;

    public SeedTier Tier { get; init; }

    public string EnvironmentName { get; init; } = string.Empty;

    public DateTime LastAppliedAtUtc { get; init; }

    public string Summary { get; init; } = string.Empty;
}
