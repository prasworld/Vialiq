namespace Vialiq.Infrastructure.Tests.Data;

using System;
using System.Collections.Generic;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging.Abstractions;
using MongoDB.Bson;
using MongoDB.Driver;
using Vialiq.Core.Constants;
using Vialiq.Core.Entities;
using Vialiq.Infrastructure.Data;
using Xunit;

public class MongoMigrationDistributedLockTests
{
    [Fact]
    public async Task AcquireAsync_UsesServerClock_BlocksContender_AndRenewsLeaseInBackground()
    {
        var serverClock = new DateTime(2030, 1, 1, 12, 0, 0, DateTimeKind.Utc);
        var db = InMemoryLockDatabase.Create(() => serverClock);
        var renewedTcs = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        db.OnRenewed = () => renewedTcs.TrySetResult();

        var lockService = new MongoMigrationDistributedLock(NullLogger<MongoMigrationDistributedLock>.Instance);

        var lease1 = await lockService.AcquireAsync(
            db.Database,
            MigrationConstants.LockDefaults.ControlPlaneLockId,
            "owner-a",
            TimeSpan.FromMilliseconds(900));

        Assert.True(lease1.IsSuccess);
        var initialRecord = Assert.Single(db.Locks);
        Assert.Equal("owner-a", initialRecord.OwnerId);
        Assert.Equal(serverClock.AddMilliseconds(900), initialRecord.ExpiresAtUtc);

        // Competing owner must be blocked while server clock is before ExpiresAtUtc.
        var contender = await lockService.AcquireAsync(
            db.Database,
            MigrationConstants.LockDefaults.ControlPlaneLockId,
            "owner-b",
            TimeSpan.FromMinutes(1));

        Assert.True(contender.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.LockHeld, contender.Error.Code);

        // Advance server clock slightly and deterministically await the background renewal signal.
        serverClock = serverClock.AddMilliseconds(100);
        await renewedTcs.Task.WaitAsync(TimeSpan.FromSeconds(5));

        Assert.False(lease1.Value.LeaseLostToken.IsCancellationRequested);
        var renewedRecord = Assert.Single(db.Locks);
        Assert.True(renewedRecord.ExpiresAtUtc > initialRecord.ExpiresAtUtc);

        await lease1.Value.DisposeAsync();
        Assert.Empty(db.Locks);
    }

    [Fact]
    public async Task Renewal_CancelsLeaseLostToken_WhenOwnershipIsLostOrExpired()
    {
        var serverClock = new DateTime(2030, 1, 1, 12, 0, 0, DateTimeKind.Utc);
        var db = InMemoryLockDatabase.Create(() => serverClock);
        var lockService = new MongoMigrationDistributedLock(NullLogger<MongoMigrationDistributedLock>.Instance);

        var lease = await lockService.AcquireAsync(
            db.Database,
            MigrationConstants.LockDefaults.ControlPlaneLockId,
            "owner-a",
            TimeSpan.FromMilliseconds(180));

        Assert.True(lease.IsSuccess);

        // Simulate lock stolen/deleted on MongoDB server.
        db.Locks.Clear();
        await Task.Delay(180);

        Assert.True(lease.Value.LeaseLostToken.IsCancellationRequested);
        await lease.Value.DisposeAsync();
    }

    [Fact]
    public async Task AcquireAsync_AllowsTakeoverOnceServerClockPassesExpiry()
    {
        var serverClock = new DateTime(2030, 1, 1, 12, 0, 0, DateTimeKind.Utc);
        var db = InMemoryLockDatabase.Create(() => serverClock);
        var lockService = new MongoMigrationDistributedLock(NullLogger<MongoMigrationDistributedLock>.Instance);

        var lease1 = await lockService.AcquireAsync(
            db.Database,
            MigrationConstants.LockDefaults.ControlPlaneLockId,
            "owner-a",
            TimeSpan.FromSeconds(30));

        Assert.True(lease1.IsSuccess);

        // Advance authoritative MongoDB server clock past 30s expiry.
        serverClock = serverClock.AddSeconds(31);

        var lease2 = await lockService.AcquireAsync(
            db.Database,
            MigrationConstants.LockDefaults.ControlPlaneLockId,
            "owner-b",
            TimeSpan.FromSeconds(30));

        Assert.True(lease2.IsSuccess);
        var current = Assert.Single(db.Locks);
        Assert.Equal("owner-b", current.OwnerId);

        await lease2.Value.DisposeAsync();
        await lease1.Value.DisposeAsync();
    }

    [Fact]
    public async Task ExpiredLeaseDisposal_DoesNotDeleteNewLeaseWithSameOwnerId_AndStalledRenewalCancelsAtDeadline()
    {
        var serverClock = new DateTime(2030, 1, 1, 12, 0, 0, DateTimeKind.Utc);
        var db = InMemoryLockDatabase.Create(() => serverClock);
        var lockService = new MongoMigrationDistributedLock(NullLogger<MongoMigrationDistributedLock>.Instance);

        var lease1 = await lockService.AcquireAsync(
            db.Database,
            MigrationConstants.LockDefaults.ControlPlaneLockId,
            "owner-a",
            TimeSpan.FromSeconds(30));
        Assert.True(lease1.IsSuccess);
        var token1 = Assert.Single(db.Locks).LeaseToken;

        // Server clock passes expiry; same ownerId acquires a new lease with a distinct LeaseToken.
        serverClock = serverClock.AddSeconds(31);
        var lease2 = await lockService.AcquireAsync(
            db.Database,
            MigrationConstants.LockDefaults.ControlPlaneLockId,
            "owner-a",
            TimeSpan.FromSeconds(30));
        Assert.True(lease2.IsSuccess);
        var token2 = Assert.Single(db.Locks).LeaseToken;
        Assert.NotEqual(token1, token2);

        // Disposing expired lease1 MUST NOT delete lease2's lock even though OwnerId matches.
        await lease1.Value.DisposeAsync();
        Assert.Single(db.Locks);
        Assert.Equal(token2, db.Locks[0].LeaseToken);
        await lease2.Value.DisposeAsync();
        Assert.Empty(db.Locks);

        // Stalled renewal call: deadline timer must still cancel LeaseLostToken by leaseDuration.
        db.RenewalDelayMs = 600;
        var stalledLease = await lockService.AcquireAsync(
            db.Database,
            MigrationConstants.LockDefaults.ControlPlaneLockId,
            "owner-stalled",
            TimeSpan.FromMilliseconds(180));
        Assert.True(stalledLease.IsSuccess);

        await Task.Delay(280);
        Assert.True(stalledLease.Value.LeaseLostToken.IsCancellationRequested);
        await stalledLease.Value.DisposeAsync();
    }

    [Fact]
    public async Task AcquireAsync_RejectsDuplicateOwnerWhileActive_AndRejectsTooShortDuration()
    {
        var serverClock = new DateTime(2030, 1, 1, 12, 0, 0, DateTimeKind.Utc);
        var db = InMemoryLockDatabase.Create(() => serverClock);
        var lockService = new MongoMigrationDistributedLock(NullLogger<MongoMigrationDistributedLock>.Instance);

        await Assert.ThrowsAsync<ArgumentOutOfRangeException>(() =>
            lockService.AcquireAsync(
                db.Database,
                MigrationConstants.LockDefaults.ControlPlaneLockId,
                "owner-a",
                TimeSpan.FromMilliseconds(20)));

        var lease1 = await lockService.AcquireAsync(
            db.Database,
            MigrationConstants.LockDefaults.ControlPlaneLockId,
            "owner-a",
            TimeSpan.FromSeconds(30));
        Assert.True(lease1.IsSuccess);

        var duplicateSameOwner = await lockService.AcquireAsync(
            db.Database,
            MigrationConstants.LockDefaults.ControlPlaneLockId,
            "owner-a",
            TimeSpan.FromSeconds(30));
        Assert.True(duplicateSameOwner.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.LockHeld, duplicateSameOwner.Error.Code);

        await lease1.Value.DisposeAsync();
    }

    private static class InMemoryLockDatabase
    {
        public static Handle Create(Func<DateTime> serverUtcNow)
        {
            var handle = new Handle(serverUtcNow);
            var proxy = DispatchProxy.Create<IMongoDatabase, DbProxy>();
            ((DbProxy)(object)proxy).Handle = handle;
            handle.Database = proxy;
            return handle;
        }

        public sealed class Handle(Func<DateTime> serverUtcNow)
        {
            public IMongoDatabase Database { get; set; } = default!;
            public List<MigrationLockRecord> Locks { get; } = new();
            public int RenewalDelayMs { get; set; }
            public Action? OnRenewed { get; set; }
            public DateTime GetServerUtcNow() => serverUtcNow();
        }

#pragma warning disable CA1852
        public class DbProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public Handle Handle { get; set; } = default!;

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
            {
                if (targetMethod?.Name == nameof(IMongoDatabase.RunCommandAsync))
                {
                    var doc = new BsonDocument("localTime", Handle.GetServerUtcNow());
                    return Task.FromResult(doc);
                }

                if (targetMethod?.Name == nameof(IMongoDatabase.GetCollection))
                {
                    var proxy = DispatchProxy.Create<IMongoCollection<MigrationLockRecord>, LockCollectionProxy>();
                    ((LockCollectionProxy)(object)proxy).Handle = Handle;
                    return proxy;
                }

                throw new NotSupportedException($"IMongoDatabase.{targetMethod?.Name} is not stubbed.");
            }
        }

#pragma warning disable CA1852
        public class LockCollectionProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public Handle Handle { get; set; } = default!;

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
            {
                switch (targetMethod?.Name)
                {
                    case nameof(IMongoCollection<MigrationLockRecord>.FindOneAndUpdateAsync):
                    {
                        var filter = args![0] as FilterDefinition<MigrationLockRecord>;
                        var update = args[1] as UpdateDefinition<MigrationLockRecord>;
                        var options = args[2] as FindOneAndUpdateOptions<MigrationLockRecord>;
                        var serializer = MongoDB.Bson.Serialization.BsonSerializer.SerializerRegistry.GetSerializer<MigrationLockRecord>();
                        var renderArgs = new RenderArgs<MigrationLockRecord>(serializer, MongoDB.Bson.Serialization.BsonSerializer.SerializerRegistry);
                        var renderedFilter = filter!.Render(renderArgs).AsBsonDocument;
                        var renderedUpdate = update!.Render(renderArgs).AsBsonDocument;

                        var setDoc = renderedUpdate["$set"].AsBsonDocument;
                        var ownerId = setDoc.TryGetValue("OwnerId", out var o) ? o.AsString : null;
                        var leaseToken = setDoc.TryGetValue("LeaseToken", out var lt) ? lt.AsString : null;
                        var expiresAt = setDoc["ExpiresAtUtc"].ToUniversalTime();
                        var serverNow = Handle.GetServerUtcNow();

                        if (options?.IsUpsert != true && Handle.RenewalDelayMs > 0)
                        {
                            var ct = args.Length > 3 && args[3] is CancellationToken token ? token : CancellationToken.None;
                            return SlowRenewAsync(renderedFilter, expiresAt, serverNow, ct);
                        }

                        lock (Handle.Locks)
                        {
                            var existing = Handle.Locks.Count > 0 ? Handle.Locks[0] : null;
                            if (options?.IsUpsert == true)
                            {
                                var lockId = renderedUpdate["$setOnInsert"]["_id"].AsString;
                                var acquiredAt = setDoc["AcquiredAtUtc"].ToUniversalTime();
                                if (existing is null)
                                {
                                    var inserted = new MigrationLockRecord
                                    {
                                        LockId = lockId,
                                        OwnerId = ownerId!,
                                        LeaseToken = leaseToken!,
                                        AcquiredAtUtc = acquiredAt,
                                        ExpiresAtUtc = expiresAt
                                    };
                                    Handle.Locks.Add(inserted);
                                    return Task.FromResult(inserted);
                                }

                                if (existing.ExpiresAtUtc <= serverNow)
                                {
                                    var updated = existing with
                                    {
                                        OwnerId = ownerId!,
                                        LeaseToken = leaseToken!,
                                        AcquiredAtUtc = acquiredAt,
                                        ExpiresAtUtc = expiresAt
                                    };
                                    Handle.Locks[0] = updated;
                                    return Task.FromResult(updated);
                                }

                                return Task.FromResult<MigrationLockRecord>(null!);
                            }

                            return Task.FromResult(TryApplyRenewal(renderedFilter, expiresAt, serverNow));
                        }
                    }

                    case nameof(IMongoCollection<MigrationLockRecord>.DeleteOneAsync):
                    {
                        var filter = args![0] as FilterDefinition<MigrationLockRecord>;
                        var serializer = MongoDB.Bson.Serialization.BsonSerializer.SerializerRegistry.GetSerializer<MigrationLockRecord>();
                        var renderedFilter = filter!.Render(new RenderArgs<MigrationLockRecord>(serializer, MongoDB.Bson.Serialization.BsonSerializer.SerializerRegistry)).AsBsonDocument;
                        var targetToken = renderedFilter.TryGetValue("LeaseToken", out var t) ? t.AsString : null;

                        long deleted = 0;
                        lock (Handle.Locks)
                        {
                            if (Handle.Locks.Count > 0 && string.Equals(Handle.Locks[0].LeaseToken, targetToken, StringComparison.Ordinal))
                            {
                                Handle.Locks.Clear();
                                deleted = 1;
                            }
                        }

                        return Task.FromResult<DeleteResult>(new AcknowledgedDeleteResult(deleted));
                    }

                    default:
                        throw new NotSupportedException($"IMongoCollection.{targetMethod?.Name} is not stubbed.");
                }
            }

            private async Task<MigrationLockRecord> SlowRenewAsync(
                BsonDocument renderedFilter,
                DateTime expiresAt,
                DateTime serverNow,
                CancellationToken ct)
            {
                await Task.Delay(Handle.RenewalDelayMs, ct).ConfigureAwait(false);
                lock (Handle.Locks)
                {
                    return TryApplyRenewal(renderedFilter, expiresAt, serverNow);
                }
            }

            private MigrationLockRecord TryApplyRenewal(BsonDocument renderedFilter, DateTime expiresAt, DateTime serverNow)
            {
                var existing = Handle.Locks.Count > 0 ? Handle.Locks[0] : null;
                var filterToken = renderedFilter.TryGetValue("LeaseToken", out var ft) ? ft.AsString : null;
                if (existing is null ||
                    existing.ExpiresAtUtc <= serverNow ||
                    !string.Equals(existing.LeaseToken, filterToken, StringComparison.Ordinal))
                {
                    return null!;
                }

                var renewed = existing with { ExpiresAtUtc = expiresAt };
                Handle.Locks[0] = renewed;
                Handle.OnRenewed?.Invoke();
                return renewed;
            }
        }

        private sealed class AcknowledgedDeleteResult(long deleted) : DeleteResult
        {
            public override long DeletedCount => deleted;
            public override bool IsAcknowledged => true;
        }
    }
}
