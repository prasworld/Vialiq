namespace Vialiq.Core.Models.Database;

/// <summary>
/// Typed domain error returned by <c>IDatabaseMigrationRunner</c>.
/// </summary>
public sealed record MigrationError(string Code, string Message, string? MigrationId = null);

/// <summary>
/// Typed domain error returned by <c>IDataSeedRunner</c> and <c>IDataSeeder</c>.
/// </summary>
public sealed record SeedError(string Code, string Message, string? SeederId = null);
