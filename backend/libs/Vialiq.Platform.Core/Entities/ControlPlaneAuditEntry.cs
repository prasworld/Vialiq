namespace Vialiq.Platform.Core.Entities;

using System;
using System.Security.Cryptography;
using System.Text.Json;

/// <summary>
/// Immutable, hash-chained audit ledger entry in <c>vialiq_control_plane.control_plane_audit</c> (FTS-004).
/// </summary>
public sealed record ControlPlaneAuditEntry
{
    public const string GenesisPreviousHash = "0000000000000000000000000000000000000000000000000000000000000000";

    public string Id { get; init; } = string.Empty;

    public string EventType { get; init; } = string.Empty;

    public string ActorId { get; init; } = string.Empty;

    public string TargetEntityId { get; init; } = string.Empty;

    public string ReasonForChange { get; init; } = string.Empty;

    public string Details { get; init; } = string.Empty;

    public string PreviousHash { get; init; } = GenesisPreviousHash;

    public string EntryHash { get; init; } = string.Empty;

    public DateTime TimestampUtc { get; init; }

    /// <summary>
    /// Normalizes a UTC timestamp to MongoDB BSON millisecond precision so stored and recomputed hashes match.
    /// </summary>
    public static DateTime NormalizeTimestamp(DateTime timestampUtc)
    {
        var utc = timestampUtc.Kind == DateTimeKind.Utc
            ? timestampUtc
            : timestampUtc.ToUniversalTime();
        return new DateTime(utc.Ticks - (utc.Ticks % TimeSpan.TicksPerMillisecond), DateTimeKind.Utc);
    }

    /// <summary>
    /// Pure deterministic SHA-256 chain hash computation for tamper detection.
    /// </summary>
    public static string ComputeEntryHash(
        string id,
        string eventType,
        string actorId,
        string targetEntityId,
        string reasonForChange,
        string details,
        string previousHash,
        DateTime timestampUtc)
    {
        var normalizedTimestamp = NormalizeTimestamp(timestampUtc);
        var payload = JsonSerializer.SerializeToUtf8Bytes(new
        {
            id,
            eventType,
            actorId,
            targetEntityId,
            reasonForChange,
            details,
            previousHash,
            timestampUtc = normalizedTimestamp.ToString("O")
        });
        var bytes = SHA256.HashData(payload);
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
