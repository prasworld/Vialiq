namespace Vialiq.Core.Interfaces;

using System.Threading;
using System.Threading.Tasks;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Models.Database;

public sealed record SeedStepResult(
    string SeederId,
    SeedTier Tier,
    bool Changed,
    string Summary);

/// <summary>
/// Represents an idempotent, tier-classified data seeder.
/// </summary>
public interface IDataSeeder
{
    string SeederId { get; }

    SeedTier Tier { get; }

    int Order { get; }

    Task<bool> ShouldRunAsync(IMongoDatabase database, CancellationToken cancellationToken = default);

    Task<Result<SeedStepResult, SeedError>> SeedAsync(IMongoDatabase database, CancellationToken cancellationToken = default);
}
