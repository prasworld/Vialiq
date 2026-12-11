namespace Vialiq.Infrastructure.Data;

using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;
using MongoDB.Bson;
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
    private const double MinLeaseDurationMs = 150;
    private static readonly BsonDocument HelloCommand = new("hello", 1);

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
        ArgumentOutOfRangeException.ThrowIfLessThan(leaseDuration, TimeSpan.FromMilliseconds(MinLeaseDurationMs));

        var locks = controlPlaneDatabase.GetCollection<MigrationLockRecord>(MongoSystemCollections.MigrationLocks);
        var leaseToken = Guid.NewGuid().ToString("N");
        var attemptStarted = false;

        try
        {
            var serverNow = await GetServerUtcNowAsync(controlPlaneDatabase, cancellationToken).ConfigureAwait(false);
            var serverClockOffset = serverNow - DateTime.UtcNow;
            var expiresAt = serverNow.Add(leaseDuration);

            var filter = Builders<MigrationLockRecord>.Filter.And(
                Builders<MigrationLockRecord>.Filter.Eq(l => l.LockId, lockId),
                Builders<MigrationLockRecord>.Filter.Lte(l => l.ExpiresAtUtc, serverNow));

            var update = Builders<MigrationLockRecord>.Update
                .Set(l => l.OwnerId, ownerId)
                .Set(l => l.LeaseToken, leaseToken)
                .Set(l => l.AcquiredAtUtc, serverNow)
                .Set(l => l.ExpiresAtUtc, expiresAt)
                .SetOnInsert(l => l.LockId, lockId);

            attemptStarted = true;
            var acquired = await locks.FindOneAndUpdateAsync(
                filter,
                update,
                new FindOneAndUpdateOptions<MigrationLockRecord>
                {
                    IsUpsert = true,
                    ReturnDocument = ReturnDocument.After
                },
                cancellationToken).ConfigureAwait(false);

            if (acquired is null ||
                !string.Equals(acquired.OwnerId, ownerId, StringComparison.Ordinal) ||
                !string.Equals(acquired.LeaseToken, leaseToken, StringComparison.Ordinal))
            {
                return new MigrationError(
                    MigrationConstants.ErrorCodes.LockHeld,
                    $"Migration lock '{lockId}' is currently held by another active migrator.");
            }

            var remaining = expiresAt - (DateTime.UtcNow + serverClockOffset);
            if (remaining <= TimeSpan.Zero)
            {
                await TryReleaseByTokenAsync(locks, lockId, ownerId, leaseToken).ConfigureAwait(false);
                return new MigrationError(
                    MigrationConstants.ErrorCodes.ExecutionFailed,
                    $"Migration lock '{lockId}' expired before acquisition completed.");
            }

            _logger.LogInformation(
                MigrationConstants.LogTemplates.LockAcquired,
                lockId,
                ownerId,
                expiresAt);

            IMigrationDistributedLockLease lease = new LockLeaseHandle(
                controlPlaneDatabase,
                locks,
                lockId,
                ownerId,
                leaseToken,
                leaseDuration,
                remaining,
                expiresAt,
                serverClockOffset,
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
        catch (OperationCanceledException)
        {
            if (attemptStarted)
            {
                await TryReleaseByTokenAsync(locks, lockId, ownerId, leaseToken).ConfigureAwait(false);
            }

            throw;
        }
        catch (Exception ex)
        {
            if (attemptStarted)
            {
                await TryReleaseByTokenAsync(locks, lockId, ownerId, leaseToken).ConfigureAwait(false);
            }

            return new MigrationError(
                MigrationConstants.ErrorCodes.ExecutionFailed,
                $"Failed to acquire migration lock '{lockId}': {ex.Message}");
        }
    }

    private async Task TryReleaseByTokenAsync(
        IMongoCollection<MigrationLockRecord> locks,
        string lockId,
        string ownerId,
        string leaseToken)
    {
        try
        {
            var filter = Builders<MigrationLockRecord>.Filter.And(
                Builders<MigrationLockRecord>.Filter.Eq(l => l.LockId, lockId),
                Builders<MigrationLockRecord>.Filter.Eq(l => l.OwnerId, ownerId),
                Builders<MigrationLockRecord>.Filter.Eq(l => l.LeaseToken, leaseToken));

            await locks.DeleteOneAsync(filter, CancellationToken.None).ConfigureAwait(false);
        }
        catch (Exception cleanupEx)
        {
            _logger.LogWarning(
                cleanupEx,
                MigrationConstants.LogTemplates.LockRenewalTransientFailure,
                lockId,
                ownerId,
                cleanupEx.Message);
        }
    }

    private static async Task<DateTime> GetServerUtcNowAsync(
        IMongoDatabase database,
        CancellationToken cancellationToken)
    {
        var hello = await database
            .RunCommandAsync<BsonDocument>(HelloCommand, cancellationToken: cancellationToken)
            .ConfigureAwait(false);

        if (hello is not null &&
            hello.TryGetValue("localTime", out var localTime) &&
            localTime.IsValidDateTime)
        {
            return localTime.ToUniversalTime();
        }

        return DateTime.UtcNow;
    }

    private sealed class LockLeaseHandle : IMigrationDistributedLockLease
    {
        private readonly IMongoDatabase _database;
        private readonly IMongoCollection<MigrationLockRecord> _locks;
        private readonly string _leaseToken;
        private readonly TimeSpan _leaseDuration;
        private readonly ILogger<MongoMigrationDistributedLock> _logger;
        private readonly CancellationTokenSource _disposeCts = new();
        private readonly CancellationTokenSource _leaseLostCts = new();
        private readonly Timer _deadlineTimer;
        private readonly Task _renewalTask;
        private DateTime _knownExpiresAtUtc;
        private TimeSpan _serverClockOffset;
        private int _disposed;

        public LockLeaseHandle(
            IMongoDatabase database,
            IMongoCollection<MigrationLockRecord> locks,
            string lockId,
            string ownerId,
            string leaseToken,
            TimeSpan leaseDuration,
            TimeSpan initialRemaining,
            DateTime initialExpiresAtUtc,
            TimeSpan serverClockOffset,
            ILogger<MongoMigrationDistributedLock> logger)
        {
            _database = database;
            _locks = locks;
            LockId = lockId;
            OwnerId = ownerId;
            _leaseToken = leaseToken;
            _leaseDuration = leaseDuration;
            _knownExpiresAtUtc = initialExpiresAtUtc;
            _serverClockOffset = serverClockOffset;
            _logger = logger;

            _deadlineTimer = new Timer(
                static state =>
                {
                    var handle = (LockLeaseHandle)state!;
                    if (Volatile.Read(ref handle._disposed) == 1)
                    {
                        return;
                    }

                    handle._logger.LogWarning(MigrationConstants.LogTemplates.LockLeaseLost, handle.LockId, handle.OwnerId);
                    handle._leaseLostCts.Cancel();
                },
                this,
                initialRemaining > TimeSpan.Zero ? initialRemaining : TimeSpan.Zero,
                Timeout.InfiniteTimeSpan);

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
            try
            {
                var serverNow = await GetServerUtcNowAsync(_database, _disposeCts.Token).ConfigureAwait(false);
                _serverClockOffset = serverNow - DateTime.UtcNow;
                var nextExpiresAt = serverNow.Add(_leaseDuration);

                var ownershipFilter = Builders<MigrationLockRecord>.Filter.And(
                    Builders<MigrationLockRecord>.Filter.Eq(l => l.LockId, LockId),
                    Builders<MigrationLockRecord>.Filter.Eq(l => l.OwnerId, OwnerId),
                    Builders<MigrationLockRecord>.Filter.Eq(l => l.LeaseToken, _leaseToken),
                    Builders<MigrationLockRecord>.Filter.Gt(l => l.ExpiresAtUtc, serverNow));

                var update = Builders<MigrationLockRecord>.Update
                    .Set(l => l.ExpiresAtUtc, nextExpiresAt);

                var updated = await _locks.FindOneAndUpdateAsync(
                    ownershipFilter,
                    update,
                    new FindOneAndUpdateOptions<MigrationLockRecord>
                    {
                        IsUpsert = false,
                        ReturnDocument = ReturnDocument.After
                    },
                    _disposeCts.Token).ConfigureAwait(false);

                if (updated is null ||
                    !string.Equals(updated.OwnerId, OwnerId, StringComparison.Ordinal) ||
                    !string.Equals(updated.LeaseToken, _leaseToken, StringComparison.Ordinal))
                {
                    return false;
                }

                _knownExpiresAtUtc = updated.ExpiresAtUtc;
                var remaining = _knownExpiresAtUtc - (DateTime.UtcNow + _serverClockOffset);
                _deadlineTimer.Change(
                    remaining > TimeSpan.Zero ? remaining : TimeSpan.Zero,
                    Timeout.InfiniteTimeSpan);
                _logger.LogDebug(MigrationConstants.LogTemplates.LockRenewed, LockId, OwnerId, _knownExpiresAtUtc);
                return true;
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogWarning(ex, MigrationConstants.LogTemplates.LockRenewalTransientFailure, LockId, OwnerId, ex.Message);
                // Keep lease alive only while estimated server time hasn't passed known expiration.
                return (DateTime.UtcNow + _serverClockOffset) < _knownExpiresAtUtc;
            }
        }

        public async ValueTask DisposeAsync()
        {
            Interlocked.Exchange(ref _disposed, 1);
            await _deadlineTimer.DisposeAsync().ConfigureAwait(false);
            await _disposeCts.CancelAsync().ConfigureAwait(false);
            await _renewalTask.ConfigureAwait(false);

            try
            {
                var filter = Builders<MigrationLockRecord>.Filter.And(
                    Builders<MigrationLockRecord>.Filter.Eq(l => l.LockId, LockId),
                    Builders<MigrationLockRecord>.Filter.Eq(l => l.OwnerId, OwnerId),
                    Builders<MigrationLockRecord>.Filter.Eq(l => l.LeaseToken, _leaseToken));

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
