namespace Vialiq.Platform.Core.Entities;

using System;

/// <summary>
/// Canonical platform operator roles in the Vialiq Control Plane (FTS-004).
/// </summary>
public static class PlatformOperatorRoles
{
    public const string AlphaAdmin = "platform-alpha-admin";
    public const string Operator = "platform-operator";
    public const string SupportReadOnly = "platform-support-readonly";
}

/// <summary>
/// Lifecycle statuses for platform operators (FTS-004 FR-1).
/// </summary>
public static class PlatformOperatorStatuses
{
    public const string PendingActivation = "PENDING_ACTIVATION";
    public const string Active = "ACTIVE";
    public const string Suspended = "SUSPENDED";
}

/// <summary>
/// Immutable Control Plane operator persisted in <c>vialiq_control_plane.platform_operators</c>.
/// </summary>
public sealed record PlatformOperatorEntity
{
    public string Id { get; init; } = string.Empty;

    public string Email { get; init; } = string.Empty;

    public string NormalizedEmail { get; init; } = string.Empty;

    public string DisplayName { get; init; } = string.Empty;

    public string Role { get; init; } = PlatformOperatorRoles.Operator;

    public string Status { get; init; } = PlatformOperatorStatuses.PendingActivation;

    public bool IsAlpha { get; init; }

    public bool MfaRequired { get; init; } = true;

    public bool MfaEnrolled { get; init; }

    /// <summary>
    /// SHA-256 hex digest of the single-use activation token (never store plaintext).
    /// </summary>
    public string? ActivationTokenHash { get; init; }

    public DateTime? ActivationTokenExpiresAtUtc { get; init; }

    public string? KeycloakSubjectId { get; init; }

    /// <summary>
    /// PBKDF2-HMAC-SHA256 password hash (<c>pbkdf2-sha256$iterations$salt$hash</c>) for Direct auth mode.
    /// </summary>
    public string? PasswordHash { get; init; }

    public int FailedLoginAttempts { get; init; }

    public DateTime? LockedUntilUtc { get; init; }

    public DateTime? LastLoginAtUtc { get; init; }

    public DateTime CreatedAtUtc { get; init; }

    public DateTime UpdatedAtUtc { get; init; }

    public DateTime? ActivatedAtUtc { get; init; }
}
