namespace Vialiq.Core.Models.Database;

/// <summary>
/// Target database plane for a migration step.
/// </summary>
public enum MigrationScope
{
    /// <summary>
    /// Layer 1 global Control Plane database (<c>vialiq_control_plane</c> on <c>rs-admin</c>).
    /// </summary>
    ControlPlane = 1,

    /// <summary>
    /// Isolated per-study databases (<c>study_{id}_dev</c> on <c>rs-dev</c> or <c>study_{id}_{zone}_prod</c> on <c>rs-prod-*</c>).
    /// </summary>
    StudyDatabase = 2
}
