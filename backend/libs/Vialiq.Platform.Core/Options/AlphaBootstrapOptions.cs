namespace Vialiq.Platform.Core.Options;

/// <summary>
/// Immutable configuration options for Alpha Super-Admin zero-trust bootstrap (FTS-004 FR-1).
/// Bound from <c>Bootstrap</c> section or <c>BOOTSTRAP_ALPHA_EMAIL</c> environment variable.
/// </summary>
public sealed record AlphaBootstrapOptions
{
    public const string SectionName = "Bootstrap";
    public const string EnvAlphaEmailKey = "BOOTSTRAP_ALPHA_EMAIL";
    public const string EnvAlphaPasswordKey = "BOOTSTRAP_ALPHA_PASSWORD";
    public const string EnvActivationOutputFileKey = "BOOTSTRAP_ACTIVATION_OUTPUT_FILE";

    public string AlphaEmail { get; init; } = string.Empty;

    public string AlphaDisplayName { get; init; } = string.Empty;

    /// <summary>
    /// Optional initial password used ONLY in Development to create an immediately active Alpha user.
    /// Ignored in non-development environments (which always enforce PENDING_ACTIVATION + activation token).
    /// </summary>
    public string AlphaPassword { get; init; } = string.Empty;

    /// <summary>
    /// Optional secure file path for single-use activation handoff payload in non-development initial setup.
    /// </summary>
    public string? ActivationOutputFilePath { get; init; }

    public int ActivationTokenTtlHours { get; init; } = 48;

    public int RunLockTtlSeconds { get; init; } = 300;

    public int StaleHeartbeatSeconds { get; init; } = 300;

    /// <summary>
    /// Enables automatic startup migrations and seeding when true.
    /// </summary>
    public bool RunOnStartup { get; init; } = true;
}
