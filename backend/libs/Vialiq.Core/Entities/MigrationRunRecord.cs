namespace Vialiq.Core.Entities;

using System;
using System.Collections.Generic;
using MongoDB.Bson.Serialization.Attributes;
using Vialiq.Core.Constants;

/// <summary>
/// Immutable routing pointer in <c>vialiq_control_plane.study_registry</c> identifying
/// a study database and its assigned MongoDB cluster. Contains zero clinical or PHI data.
/// </summary>
public sealed record StudyRegistryEntity
{
    [BsonId]
    public string StudyId { get; init; } = string.Empty;

    public string TenantId { get; init; } = string.Empty;

    public string ClusterId { get; init; } = string.Empty;

    public string DatabaseName { get; init; } = string.Empty;

    public string Zone { get; init; } = string.Empty;

    public bool IsActive { get; init; } = true;
}

/// <summary>
/// Per-study upgrade progress tracked inside <c>MigrationRunRecord.Targets</c>.
/// </summary>
public sealed record StudyMigrationTargetProgress
{
    public string StudyId { get; init; } = string.Empty;

    public string ClusterId { get; init; } = string.Empty;

    public string DatabaseName { get; init; } = string.Empty;

    public string Status { get; init; } = MigrationConstants.TargetStatuses.Pending;

    public IReadOnlyList<string> AppliedMigrationIds { get; init; } = Array.Empty<string>();

    public DateTime? CompletedAtUtc { get; init; }

    public string? ErrorMessage { get; init; }
}

/// <summary>
/// Fault-tolerant orchestration checkpoint persisted in <c>vialiq_control_plane.__migration_runs</c>.
/// Supports ordered Control Plane -> Study DB rollout, completed-item logging, resume, and abort.
/// </summary>
public sealed record MigrationRunRecord
{
    [BsonId]
    public string RunId { get; init; } = string.Empty;

    public string EnvironmentName { get; init; } = string.Empty;

    public string Status { get; init; } = MigrationConstants.RunStatuses.Running;

    public bool ControlPlaneCompleted { get; init; }

    public string OwnerInstanceId { get; init; } = string.Empty;

    public DateTime HeartbeatAtUtc { get; init; }

    public IReadOnlyList<StudyMigrationTargetProgress> Targets { get; init; } =
        Array.Empty<StudyMigrationTargetProgress>();

    public DateTime StartedAtUtc { get; init; }

    public DateTime UpdatedAtUtc { get; init; }

    public DateTime? CompletedAtUtc { get; init; }

    public DateTime? AbortedAtUtc { get; init; }

    public string? AbortReason { get; init; }

    public string? FailureReason { get; init; }
}
