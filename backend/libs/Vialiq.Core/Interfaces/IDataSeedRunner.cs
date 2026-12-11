namespace Vialiq.Core.Interfaces;

using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Models.Database;

public sealed record SeedRunSummary(
    int ExecutedCount,
    int SkippedCount,
    IReadOnlyList<string> BlockedDevelopmentSeeders,
    IReadOnlyList<SeedStepResult> Results);

/// <summary>
/// Executes registered <see cref="IDataSeeder"/> instances in tier/order sequence while enforcing
/// environment isolation for <see cref="SeedTier.DevelopmentFixture"/>.
/// </summary>
public interface IDataSeedRunner
{
    Task<Result<SeedRunSummary, SeedError>> RunAsync(
        IMongoDatabase database,
        bool isDevelopment,
        string environmentName,
        SeedTier? maxTier = null,
        CancellationToken cancellationToken = default);
}
