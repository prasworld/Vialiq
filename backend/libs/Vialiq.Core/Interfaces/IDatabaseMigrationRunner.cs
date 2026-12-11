namespace Vialiq.Core.Interfaces;

using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Models.Database;

public sealed record MigrationRunSummary(
    int AppliedCount,
    int SkippedCount,
    IReadOnlyList<string> AppliedMigrationIds);

/// <summary>
/// Executes ordered <see cref="IDatabaseMigrationStep"/> instances against a MongoDB database
/// and records them in <c>__system_migrations</c> with checksum verification and transaction support.
/// </summary>
public interface IDatabaseMigrationRunner
{
    Task<Result<MigrationRunSummary, MigrationError>> RunAsync(
        IMongoDatabase database,
        CancellationToken cancellationToken = default) =>
        RunAsync(database, scope: null, cancellationToken);

    Task<Result<MigrationRunSummary, MigrationError>> RunAsync(
        IMongoDatabase database,
        MigrationScope? scope,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<string>, MigrationError>> GetPendingMigrationIdsAsync(
        IMongoDatabase database,
        MigrationScope? scope = null,
        CancellationToken cancellationToken = default);
}
