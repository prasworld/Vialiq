namespace Vialiq.Core.Models.Database;

/// <summary>
/// Stratified seeding tiers per VIALIQ-ARCH-API-006.
/// </summary>
public enum SeedTier
{
    /// <summary>
    /// Tier 1: Mandatory baseline system bootstrap (runs in all environments; strictly idempotent).
    /// </summary>
    SystemBootstrap = 1,

    /// <summary>
    /// Tier 2: Tenant or study template provisioning (runs on explicit provisioning workflows).
    /// </summary>
    TenantProvisioning = 2,

    /// <summary>
    /// Tier 3: Local development fixtures (strictly guarded by IHostEnvironment.IsDevelopment()).
    /// </summary>
    DevelopmentFixture = 3
}
