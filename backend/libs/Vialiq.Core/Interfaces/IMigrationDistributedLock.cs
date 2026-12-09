namespace Vialiq.Core.Interfaces;

using System;
using System.Threading;
using System.Threading.Tasks;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Models.Database;

/// <summary>
/// Active distributed lock lease handle that renews in the background and exposes
/// <see cref="LeaseLostToken"/> to fence callers immediately if lease ownership is lost.
/// </summary>
public interface IMigrationDistributedLockLease : IAsyncDisposable
{
    string LockId { get; }

    string OwnerId { get; }

    /// <summary>
    /// Cancelled automatically if background renewal detects that this owner lost the lease.
    /// </summary>
    CancellationToken LeaseLostToken { get; }
}

/// <summary>
/// Distributed mutually-exclusive lease guarding database migration orchestration.
/// </summary>
public interface IMigrationDistributedLock
{
    Task<Result<IMigrationDistributedLockLease, MigrationError>> AcquireAsync(
        IMongoDatabase controlPlaneDatabase,
        string lockId,
        string ownerId,
        TimeSpan leaseDuration,
        CancellationToken cancellationToken = default);
}
