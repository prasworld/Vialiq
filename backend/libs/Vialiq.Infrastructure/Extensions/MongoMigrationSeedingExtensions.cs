namespace Vialiq.Infrastructure.Extensions;

using System;
using System.IO;
using System.Linq;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Vialiq.Core.Interfaces;
using Vialiq.Infrastructure.Data;

/// <summary>
/// DI registration helpers for the MongoDB migration and 3-tier seeding framework.
/// </summary>
public static class MongoMigrationSeedingExtensions
{
    private const string JsonSearchPattern = "*.json";

    public static IServiceCollection AddMongoMigrationAndSeeding(this IServiceCollection services)
    {
        services.TryAddScoped<IDatabaseMigrationRunner, MongoDatabaseMigrationRunner>();
        services.TryAddScoped<IDataSeedRunner, MongoDataSeedRunner>();
        services.TryAddSingleton<IMigrationDistributedLock, MongoMigrationDistributedLock>();
        return services;
    }

    /// <summary>
    /// Discovers declarative <c>*.json</c> index migrations and seed manifests under
    /// <paramref name="baseDirectory"/> and registers them with DI.
    /// </summary>
    public static IServiceCollection AddJsonMigrationsAndSeeds(
        this IServiceCollection services,
        string? baseDirectory = null,
        string migrationsRelativePath = "migrations",
        string seedsRelativePath = "seeds")
    {
        var root = string.IsNullOrWhiteSpace(baseDirectory)
            ? AppContext.BaseDirectory
            : baseDirectory;

        var migrationsDir = Path.Combine(root, migrationsRelativePath);
        if (Directory.Exists(migrationsDir))
        {
            foreach (var file in Directory.GetFiles(migrationsDir, JsonSearchPattern, SearchOption.AllDirectories)
                         .OrderBy(f => f, StringComparer.Ordinal))
            {
                services.AddScoped<IDatabaseMigrationStep>(_ => new JsonIndexMigrationStep(file));
            }
        }

        var seedsDir = Path.Combine(root, seedsRelativePath);
        if (Directory.Exists(seedsDir))
        {
            foreach (var file in Directory.GetFiles(seedsDir, JsonSearchPattern, SearchOption.AllDirectories)
                         .OrderBy(f => f, StringComparer.Ordinal))
            {
                services.AddScoped<IDataSeeder>(_ => new JsonCollectionSeeder(file));
            }
        }

        return services;
    }
}
