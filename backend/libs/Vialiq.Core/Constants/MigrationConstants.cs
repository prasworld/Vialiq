namespace Vialiq.Core.Constants;

/// <summary>
/// Canonical error codes, status discriminators, and structured log templates for database migrations and seeding.
/// </summary>
public static class MigrationConstants
{
    public static class ErrorCodes
    {
        public const string ChecksumMismatch = "MIGRATION_CHECKSUM_MISMATCH";
        public const string ExecutionFailed = "MIGRATION_EXECUTION_FAILED";
        public const string TransactionAborted = "MIGRATION_TRANSACTION_ABORTED";
        public const string RunAborted = "MIGRATION_RUN_ABORTED";
        public const string RunNotFound = "MIGRATION_RUN_NOT_FOUND";
        public const string LockHeld = "MIGRATION_LOCK_HELD";
        public const string LeaseLost = "MIGRATION_LEASE_LOST";
        public const string LiveHeartbeatActive = "MIGRATION_LIVE_HEARTBEAT_ACTIVE";
        public const string SeedExecutionFailed = "SEED_EXECUTION_FAILED";
    }

    public static class Environments
    {
        public const string Development = "Development";
        public const string Staging = "Staging";
        public const string Production = "Production";
    }

    public static class LockDefaults
    {
        public const string ControlPlaneLockId = "vialiq-control-plane-migrator";
        public const string ExpiresAtIndexName = "ix_migration_locks_expires_ttl";
    }

    public static class RunStatuses
    {
        public const string Running = "RUNNING";
        public const string Completed = "COMPLETED";
        public const string Failed = "FAILED";
        public const string Aborted = "ABORTED";
    }

    public static class TargetStatuses
    {
        public const string Pending = "PENDING";
        public const string Completed = "COMPLETED";
        public const string Failed = "FAILED";
        public const string Skipped = "SKIPPED";
    }

    public static class LogTemplates
    {
        public const string ApplyingMigration = "Applying MongoDB migration {MigrationId}: {Description}";
        public const string AppliedMigration = "Applied MongoDB migration {MigrationId} in {DurationMs} ms.";
        public const string StepExecutionFailed = "Migration step {MigrationId} threw an unexpected exception: {Error}";
        public const string CommittedTransaction = "Committed MongoDB transaction for migration {MigrationId}.";
        public const string AbortedTransaction = "Aborted MongoDB transaction for migration {MigrationId}: {Reason}";
        public const string TransactionAbortFailed = "Failed to cleanly abort MongoDB transaction for migration {MigrationId}: {Error}";
        public const string ExecutionFailed = "Database migration execution failed on {Database}: {Error}";
        public const string LockAcquired = "Acquired migration distributed lock {LockId} for owner {OwnerId} until {ExpiresAtUtc:O}.";
        public const string LockRenewed = "Renewed migration distributed lock {LockId} for owner {OwnerId} until {ExpiresAtUtc:O}.";
        public const string LockLeaseLost = "Lost ownership of migration distributed lock {LockId} for owner {OwnerId}; signalling cancellation.";
        public const string LockRenewalTransientFailure = "Transient failure renewing migration lock {LockId} for owner {OwnerId}: {Error}";
        public const string LockReleased = "Released migration distributed lock {LockId} for owner {OwnerId}.";
        public const string BlockedDevSeeder = "Blocked DevelopmentFixture seeder {SeederId} in non-development environment {Environment}.";
        public const string CompletedSeeder = "Seeder {SeederId} (Tier={Tier}) completed. Changed={Changed}. {Summary}";
        public const string SeederExecutionFailed = "Seeder {SeederId} threw an unexpected exception: {Error}";
    }
}
