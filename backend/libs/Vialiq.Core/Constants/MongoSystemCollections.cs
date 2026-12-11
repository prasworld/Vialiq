namespace Vialiq.Core.Constants;

/// <summary>
/// Canonical MongoDB collection names used by the migration/seeding engine and control plane.
/// </summary>
public static class MongoSystemCollections
{
    public const string SystemMigrations = "__system_migrations";
    public const string SystemSeeds = "__system_seeds";
    public const string MigrationRuns = "__migration_runs";
    public const string MigrationLocks = "__migration_locks";
    public const string PlatformOperators = "platform_operators";
    public const string StudyRegistry = "study_registry";
    public const string ControlPlaneAudit = "control_plane_audit";
}
