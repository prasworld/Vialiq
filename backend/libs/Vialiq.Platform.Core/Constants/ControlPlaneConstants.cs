namespace Vialiq.Platform.Core.Constants;

/// <summary>
/// Canonical constants for the Control Plane: routes, auth modes, error codes/messages,
/// JWT claims, audit events, index names, and bootstrap identifiers.
/// Eliminates bare string literals across Control Plane projects.
/// </summary>
public static class ControlPlaneConstants
{
    public static class CorsPolicies
    {
        public const string LocalSuperAdmin = "LocalSuperAdmin";
    }

    public static class AuthModes
    {
        public const string DirectPassword = "DirectPassword";
        public const string DirectMfa = "DirectMfa";
        public const string FederatedSso = "FederatedSso";
    }

    public static class Hashing
    {
        public const string Pbkdf2Sha256Prefix = "pbkdf2-sha256";
        public const char Delimiter = '$';
    }

    public static class Jwt
    {
        public const string AlgorithmHs256 = "HS256";
        public const string TokenType = "JWT";
        public const string SigningKeyConfigPath = "Jwt:SigningKey";
        public const string SigningKeyEnvVar = "JWT_SIGNING_KEY";
        public const string AccessTokenMinutesConfigPath = "Jwt:AccessTokenMinutes";
        public const string IssuerConfigPath = "Jwt:Issuer";
        public const string AudienceConfigPath = "Jwt:Audience";
        public const string DefaultIssuer = "vialiq-super-admin-api";
        public const string DefaultAudience = "vialiq-super-admin-ui";
        public const string DevFallbackSigningKey = "vialiq-dev-only-super-admin-jwt-signing-key-2026-32bytes!";

        public const string ClaimAlg = "alg";
        public const string ClaimTyp = "typ";
        public const string ClaimSub = "sub";
        public const string ClaimEmail = "email";
        public const string ClaimName = "name";
        public const string ClaimRoles = "roles";
        public const string ClaimIsAlpha = "is_alpha";
        public const string ClaimJti = "jti";
        public const string ClaimIss = "iss";
        public const string ClaimAud = "aud";
        public const string ClaimIat = "iat";
        public const string ClaimExp = "exp";
    }

    public static class AuditEvents
    {
        public const string AlphaBootstrapped = "ALPHA_OPERATOR_BOOTSTRAPPED";
        public const string OperatorActivated = "OPERATOR_ACTIVATED";
        public const string OperatorUpdated = "OPERATOR_UPDATED";
        public const string LoginSucceeded = "LOGIN_SUCCEEDED";
        public const string LoginFailed = "LOGIN_FAILED";
        public const string MigrationRunCompleted = "MIGRATION_RUN_COMPLETED";
        public const string MigrationRunFailed = "MIGRATION_RUN_FAILED";
        public const string MigrationRunAborted = "MIGRATION_RUN_ABORTED";
    }

    public static class AuditReasons
    {
        public const string AlphaBootstrapped = "Initial zero-trust Alpha Super-Admin bootstrap (FTS-004 FR-1).";
        public const string OperatorActivated = "Operator completed zero-trust activation and set PBKDF2 credentials.";
        public const string OperatorUpdated = "Operator profile updated via Control Plane.";
        public const string LoginSucceeded = "Operator authenticated via Direct credentials.";
        public const string LoginFailed = "Invalid password supplied during Control Plane login.";
        public const string MigrationRunCompleted = "Orchestrated Control Plane and active Study DB migration run completed.";
        public const string MigrationRunFailed = "Orchestrated migration run halted due to failure.";
        public const string MigrationRunAborted = "Orchestrated migration run aborted by operator or cancellation.";
    }

    public static class Actors
    {
        public const string SystemBootstrap = "system:bootstrap";
        public const string SystemMigrator = "system:migrator";
    }

    public static class IndexNames
    {
        public const string OperatorsNormalizedEmailUnique = "ix_platform_operators_normalized_email_unique";
        public const string OperatorsSingleAlphaUnique = "ix_platform_operators_single_alpha_unique";
        public const string AuditTimestampDesc = "ix_control_plane_audit_timestamp_desc";
        public const string AuditTargetEntity = "ix_control_plane_audit_target_entity";
        public const string AuditPreviousHashUnique = "ix_control_plane_audit_previous_hash_unique";
        public const string StudyRegistryActiveCluster = "ix_study_registry_active_cluster";
        public const string StudyRegistryClusterDatabaseUnique = "ix_study_registry_cluster_db_unique";
        public const string MigrationRunsStatusStartedDesc = "ix_migration_runs_status_started_desc";
    }

    public static class Bootstrap
    {
        public const string AlphaMigrationId = "0001_ControlPlaneOperatorsAndAuditIndexes";
        public const string AlphaMigrationDescription = "Create unique indexes on platform_operators and audit indexes on control_plane_audit.";
        public const string AlphaMigrationDefinition = "0001:platform_operators(NormalizedEmail unique, IsAlpha==true partial unique);control_plane_audit(TimestampUtc desc, TargetEntityId asc)";
        public const string OrchestrationMigrationId = "0002_ControlPlaneStudyRegistryAndRunsIndexes";
        public const string OrchestrationMigrationDescription = "Create indexes on study_registry and __migration_runs in vialiq_control_plane.";
        public const string OrchestrationMigrationDefinition = "0002:study_registry(IsActive,ClusterId,DatabaseName unique);__migration_runs(Status,StartedAtUtc desc)";
        public const string LockMigrationId = "0003_ControlPlaneMigrationLocksIndexes";
        public const string LockMigrationDescription = "Create TTL index on __migration_locks.ExpiresAtUtc in vialiq_control_plane.";
        public const string LockMigrationDefinition = "0003:__migration_locks(ExpiresAtUtc ttl=0)";
        public const string AlphaSeederId = "tier1-alpha-super-admin";
        public const string AlphaOperatorId = "op-alpha-super-admin";
        public const string SkippedMissingEmail = "Alpha Super-Admin bootstrap skipped: neither Bootstrap:AlphaEmail nor BOOTSTRAP_ALPHA_EMAIL is configured.";
        public const string StudyDeactivatedReason = "Study was deactivated or removed from active study_registry before run completion.";
        public const string DefaultOperatorAbortReason = "Operator-requested abort.";
    }

    public static class StatusFallbacks
    {
        public const string Uninitialized = "UNINITIALIZED";
    }

    public static class AuthErrorCodes
    {
        public const string ValidationError = "AUTH_VALIDATION_ERROR";
        public const string InvalidCredentials = "AUTH_INVALID_CREDENTIALS";
        public const string InvalidActivationToken = "AUTH_INVALID_ACTIVATION_TOKEN";
        public const string ActivationExpired = "AUTH_ACTIVATION_EXPIRED";
        public const string AccountPendingActivation = "AUTH_ACCOUNT_PENDING_ACTIVATION";
        public const string AccountSuspended = "AUTH_ACCOUNT_SUSPENDED";
        public const string AccountLocked = "AUTH_ACCOUNT_LOCKED";
        public const string MalformedCredentialHash = "AUTH_MALFORMED_CREDENTIAL_HASH";
        public const string JwtConfigurationMissing = "AUTH_JWT_CONFIGURATION_MISSING";
        public const string MfaEnrollmentRequired = "AUTH_MFA_ENROLLMENT_REQUIRED";
        public const string MfaCodeRequired = "AUTH_MFA_CODE_REQUIRED";
        public const string InvalidMfaCode = "AUTH_INVALID_MFA_CODE";
    }

    public static class AuthErrorMessages
    {
        public const string IdentifierRequired = "Identifier is required.";
        public const string ActivationFieldsRequired = "Email, activationToken, and password are required.";
        public const string PasswordTooShort = "Password must be at least 12 characters long.";
        public const string CredentialsRequired = "Username and password are required.";
        public const string InvalidCredentials = "Invalid credentials.";
        public const string NotPendingActivation = "Operator is not pending activation.";
        public const string ActivationExpired = "Activation token has expired.";
        public const string InvalidActivationToken = "Invalid activation token.";
        public const string AccountLocked = "Account is temporarily locked due to repeated failed attempts.";
        public const string AccountPendingActivation = "Account is pending activation. Activate with your single-use token first.";
        public const string AccountSuspended = "Account is suspended.";
        public const string MalformedCredentialHashFormat = "Stored credential hash format is invalid.";
        public const string MalformedCredentialHashBase64 = "Stored credential hash contains invalid Base64.";
        public const string MalformedCredentialHashLengths = "Stored credential hash contains invalid salt or hash length.";
        public const string MissingProductionJwtKey = "Jwt:SigningKey (or JWT_SIGNING_KEY) must be configured in non-development environments.";
        public const string WeakProductionJwtKey = "Jwt:SigningKey (or JWT_SIGNING_KEY) must be at least 32 bytes (256 bits) in non-development environments.";
        public const string MfaEnrollmentRequired = "Operator activated. Complete MFA enrollment before signing in.";
        public const string MfaCodeRequired = "A valid TOTP code is required for this account.";
        public const string InvalidMfaCode = "Invalid or unverified MFA TOTP code.";
    }

    public static class LogTemplates
    {
        public const string BootstrapDisabled = "Control Plane migrations and seeding are disabled (Bootstrap:RunOnStartup=false).";
        public const string BootstrapFinished = "Control Plane initialization finished for {Database}: Migrations(Applied={Applied}, Skipped={Skipped}), Seeds(Executed={Executed}, Skipped={SkippedSeeds}, BlockedDev={BlockedDev}).";
        public const string MigrationFailed = "Migration failed [{Code}]: {Message}";
        public const string SeedingFailed = "Seeding failed [{Code}]: {Message}";
        public const string DevAlphaSeeded = "Development Alpha Super-Admin seeded ({Email}) in PENDING_ACTIVATION state. Single-use activation token: {Token}";
        public const string DevAlphaActiveSeeded = "Development Alpha Super-Admin seeded ({Email}) in ACTIVE state (ready for local login).";
        public const string AlphaSeeded = "Alpha Super-Admin seeded ({Email}) in PENDING_ACTIVATION state (token expires at {ExpiresAtUtc:O}).";
        public const string AlphaSeedTransactionAborted = "Aborted Alpha Super-Admin bootstrap transaction due to persistence or dispatch failure: {Error}";
        public const string AlphaSeedAbortFailed = "Failed to cleanly abort Alpha Super-Admin bootstrap transaction: {Error}";
        public const string ActivationTokenFileWritten = "Alpha Super-Admin activation handoff written to secure file {OutputFile} (expires {ExpiresAtUtc:O}).";
        public const string ActivationTokenDispatcherUnconfigured = "Alpha Super-Admin ({Email}) seeded in PENDING_ACTIVATION until {ExpiresAtUtc:O}, but neither Bootstrap:ActivationOutputFilePath nor BOOTSTRAP_ACTIVATION_OUTPUT_FILE is configured; token not written to stdout.";
        public const string ActivationTempFileCleanupFailed = "Failed to delete temporary activation handoff file {TempFile}: {Error}";
        public const string StudyUpgradeStarting = "Migration run {RunId}: upgrading study {StudyId} ({ClusterId}/{DatabaseName}).";
        public const string StudyUpgradeCompleted = "Migration run {RunId}: completed study {StudyId} ({DatabaseName}). Applied={Applied}, Skipped={Skipped}.";
        public const string StudyUpgradeSkipped = "Migration run {RunId}: skipped study {StudyId} ({DatabaseName}). Status={Status}.";
        public const string StudyUpgradeFailed = "Migration run {RunId}: failed study {StudyId} ({ClusterId}/{DatabaseName}): {Error}";
        public const string RunAborted = "Migration run {RunId} aborted: {Reason}";
        public const string RunUnhandledException = "Migration run {RunId} failed with an unhandled exception: {Error}";
        public const string MarkRunFailedError = "Failed to persist FAILED state for migration run {RunId}: {Error}";
    }
}
