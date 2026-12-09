namespace Vialiq.Infrastructure.Data;

using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Constants;
using Vialiq.Core.Entities;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;

/// <summary>
/// Atomic MongoDB-backed distributed lease in <c>__migration_locks</c> with background
/// <see cref="PeriodicTimer"/> renewal and fencing cancellation (<see cref="IMigrationDistributedLockLease.LeaseLostToken"/>).
/// </summary>
public sealed class MongoMigrationDistributedLock : IMigrationDistributedLock
{
    private const double MinRenewalIntervalMs = 50;

    private readonly ILogger<MongoMigrationDistributedLock> _logger;

    public MongoMigrationDistributedLock(ILogger<MongoMigrationDistributedLock> logger)
    {
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public async Task<Result<IMigrationDistributedLockLease, MigrationError>> AcquireAsync(
        IMongoDatabase controlPlaneDatabase,
        string lockId,
        string ownerId,
        TimeSpan leaseDuration,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(controlPlaneDatabase);
        ArgumentException.ThrowIfNullOrWhiteSpace(lockId);
        ArgumentException.ThrowIfNullOrWhiteSpace(ownerId);
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(leaseDuration, TimeSpan.Zero);

        var now = DateTime.UtcNow;
        var expiresAt = now.Add(leaseDuration);
        var locks = controlPlaneDatabase.GetCollection<MigrationLockRecord>(MongoSystemCollections.MigrationLocks);

        var filter = Builders<MigrationLockRecord>.Filter.And(
            Builders<MigrationLockRecord>.Filter.Eq(l => l.LockId, lockId),
            Builders<MigrationLockRecord>.Filter.Or(
                Builders<MigrationLockRecord>.Filter.Lte(l => l.ExpiresAtUtc, now),
                Builders<MigrationLockRecord>.Filter.Eq(l => l.OwnerId, ownerId)));

        var update = Builders<MigrationLockRecord>.Update
            .Set(l => l.OwnerId, ownerId)
            .Set(l => l.AcquiredAtUtc, now)
            .Set(l => l.ExpiresAtUtc, expiresAt)
            .SetOnInsert(l => l.LockId, lockId);

        try
        {
            var acquired = await locks.FindOneAndUpdateAsync(
                filter,
                update,
                new FindOneAndUpdateOptions<MigrationLockRecord>
                {
                    IsUpsert = true,
                    ReturnDocument = ReturnDocument.After
                },
                cancellationToken).ConfigureAwait(false);

            if (acquired is null || !string.Equals(acquired.OwnerId, ownerId, StringComparison.Ordinal))
            {
                return new MigrationError(
                    MigrationConstants.ErrorCodes.LockHeld,
                    $"Migration lock '{lockId}' is currently held by another active migrator.");
            }

            _logger.LogInformation(
                MigrationConstants.LogTemplates.LockAcquired,
                lockId,
                ownerId,
                expiresAt);

            IMigrationDistributedLockLease lease = new LockLeaseHandle(
                locks,
                lockId,
                ownerId,
                leaseDuration,
                expiresAt,
                _logger);

            return Result<IMigrationDistributedLockLease, MigrationError>.Success(lease);
        }
        catch (MongoCommandException ex) when (ex.Code == 11000)
        {
            return new MigrationError(
                MigrationConstants.ErrorCodes.LockHeld,
                $"Migration lock '{lockId}' is currently held by another active migrator.");
        }
        catch (MongoWriteException ex) when (ex.WriteError?.Category == ServerErrorCategory.DuplicateKey)
        {
            return new MigrationError(
                MigrationConstants.ErrorCodes.LockHeld,
                $"Migration lock '{lockId}' is currently held by another active migrator.");
        }
    }

    private sealed class LockLeaseHandle : IMigrationDistributedLockLease
    {
        private readonly IMongoCollection<MigrationLockRecord> _locks;
        private readonly TimeSpan _leaseDuration;
        private readonly ILogger<MongoMigrationDistributedLock> _logger;
        private readonly CancellationTokenSource _disposeCts = new();
        private readonly CancellationTokenSource _leaseLostCts = new();
        private readonly Task _renewalTask;
        private DateTime _knownExpiresAtUtc;

        public LockLeaseHandle(
            IMongoCollection<MigrationLockRecord> locks,
            string lockId,
            string ownerId,
            TimeSpan leaseDuration,
            DateTime initialExpiresAtUtc,
            ILogger<MongoMigrationDistributedLock> logger)
        {
            _locks = locks;
            LockId = lockId;
            OwnerId = ownerId;
            _leaseDuration = leaseDuration;
            _knownExpiresAtUtc = initialExpiresAtUtc;
            _logger = logger;

            var intervalMs = Math.Max(MinRenewalIntervalMs, leaseDuration.TotalMilliseconds / 3.0);
            _renewalTask = RunRenewalLoopAsync(TimeSpan.FromMilliseconds(intervalMs));
        }

        public string LockId { get; }

        public string OwnerId { get; }

        public CancellationToken LeaseLostToken => _leaseLostCts.Token;

        private async Task RunRenewalLoopAsync(TimeSpan interval)
        {
            using var timer = new PeriodicTimer(interval);
            try
            {
                while (await timer.WaitForNextTickAsync(_disposeCts.Token).ConfigureAwait(false))
                {
                    var renewed = await TryRenewOnceAsync().ConfigureAwait(false);
                    if (!renewed)
                    {
                        _logger.LogWarning(MigrationConstants.LogTemplates.LockLeaseLost, LockId, OwnerId);
                        await _leaseLostCts.CancelAsync().ConfigureAwait(false);
                        return;
                    }
                }
            }
            catch (OperationCanceledException) when (_disposeCts.IsCancellationRequested)
            {
                // Expected on clean disposal.
            }
        }

        private async Task<bool> TryRenewOnceAsync()
        {
            var now = DateTime.UtcNow;
            var nextExpiresAt = now.Add(_leaseDuration);

            var ownershipFilter = Builders<MigrationLockRecord>.Filter.And(
                Builders<MigrationLockRecord>.Filter.Eq(l => l.LockId, LockId),
                Builders<MigrationLockRecord>.Filter.Eq(l => l.OwnerId, OwnerId),
                Builders<MigrationLockRecord>.Filter.Gt(l => l.ExpiresAtUtc, now));

            var update = Builders<MigrationLockRecord>.Update
                .Set(l => l.ExpiresAtUtc, nextExpiresAt);

            try
            {
                var updated = await _locks.FindOneAndUpdateAsync(
                    ownershipFilter,
                    update,
                    new FindOneAndUpdateOptions<MigrationLockRecord>
                    {
                        IsUpsert = false,
                        ReturnDocument = ReturnDocument.After
                    },
                    _disposeCts.Token).ConfigureAwait(false);

                if (updated is null || !string.Equals(updated.OwnerId, OwnerId, StringComparison.Ordinal))
                {
                    return false;
                }

                _knownExpiresAtUtc = updated.ExpiresAtUtc;
                _logger.LogDebug(MigrationConstants.LogTemplates.LockRenewed, LockId, OwnerId, _knownExpiresAtUtc);
                return true;
            }
            catch (MongoException ex)
            {
                _logger.LogWarning(ex, MigrationConstants.LogTemplates.LockRenewalTransientFailure, LockId, OwnerId, ex.Message);
                // Keep lease alive only while known expiration hasn't elapsed; fence immediately once expired.
                return DateTime.UtcNow < _knownExpiresAtUtc;
            }
        }

        public async ValueTask DisposeAsync()
        {
            await _disposeCts.CancelAsync().ConfigureAwait(false);
            await _renewalTask.ConfigureAwait(false);

            try
            {
                var filter = Builders<MigrationLockRecord>.Filter.And(
                    Builders<MigrationLockRecord>.Filter.Eq(l => l.LockId, LockId),
                    Builders<MigrationLockRecord>.Filter.Eq(l => l.OwnerId, OwnerId));

                await _locks.DeleteOneAsync(filter, CancellationToken.None).ConfigureAwait(false);
                _logger.LogInformation(MigrationConstants.LogTemplates.LockReleased, LockId, OwnerId);
            }
            finally
            {
                _disposeCts.Dispose();
                _leaseLostCts.Dispose();
            }
        }
    }
}
