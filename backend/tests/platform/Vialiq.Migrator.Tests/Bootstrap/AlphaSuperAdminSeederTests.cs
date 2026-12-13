namespace Vialiq.Migrator.Tests.Bootstrap;

using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using MongoDB.Driver;
using Vialiq.Core.Constants;
using Vialiq.Core.Models.Database;
using Vialiq.Migrator.Bootstrap;
using Vialiq.Platform.Core.Entities;
using Vialiq.Platform.Core.Options;
using Vialiq.Platform.Core.Security;
using Xunit;

public class AlphaSuperAdminSeederTests
{
    [Fact]
    public async Task SeedAsync_InProductionWithConfiguredEmail_PersistsPendingAlphaAndHashChainedAudit()
    {
        var db = InMemoryControlPlaneFactory.CreateDatabase();
        var seeder = CreateSeeder(
            environmentName: Environments.Production,
            options: new AlphaBootstrapOptions
            {
                AlphaEmail = "alpha@clinical-sponsor.org",
                AlphaDisplayName = "Primary Alpha",
                ActivationTokenTtlHours = 48
            });

        Assert.True(await seeder.ShouldRunAsync(db.Database));

        var outcome = await seeder.SeedAsync(db.Database);

        Assert.True(outcome.IsSuccess);
        Assert.True(outcome.Value.Changed);
        Assert.Equal("tier1-alpha-super-admin", outcome.Value.SeederId);
        Assert.Equal(SeedTier.SystemBootstrap, outcome.Value.Tier);

        var operators = db.GetStore<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators);
        var alpha = Assert.Single(operators);
        Assert.Equal(AlphaSuperAdminSeeder.AlphaOperatorId, alpha.Id);
        Assert.Equal("alpha@clinical-sponsor.org", alpha.Email);
        Assert.Equal("ALPHA@CLINICAL-SPONSOR.ORG", alpha.NormalizedEmail);
        Assert.Equal(PlatformOperatorRoles.AlphaAdmin, alpha.Role);
        Assert.Equal(PlatformOperatorStatuses.PendingActivation, alpha.Status);
        Assert.True(alpha.IsAlpha);
        Assert.True(alpha.MfaRequired);
        Assert.False(alpha.MfaEnrolled);
        Assert.False(string.IsNullOrWhiteSpace(alpha.ActivationTokenHash));
        Assert.Equal(64, alpha.ActivationTokenHash!.Length);
        Assert.NotNull(alpha.ActivationTokenExpiresAtUtc);

        // Idempotency check: ShouldRunAsync must return false once Alpha exists.
        Assert.False(await seeder.ShouldRunAsync(db.Database));

        var auditEntries = db.GetStore<ControlPlaneAuditEntry>(MongoSystemCollections.ControlPlaneAudit);
        var audit = Assert.Single(auditEntries);
        Assert.Equal("ALPHA_OPERATOR_BOOTSTRAPPED", audit.EventType);
        Assert.Equal(alpha.Id, audit.TargetEntityId);
        Assert.Equal(ControlPlaneAuditEntry.GenesisPreviousHash, audit.PreviousHash);
        Assert.Equal(
            ControlPlaneAuditEntry.ComputeEntryHash(
                audit.Id,
                audit.EventType,
                audit.ActorId,
                audit.TargetEntityId,
                audit.ReasonForChange,
                audit.Details,
                audit.PreviousHash,
                audit.TimestampUtc),
            audit.EntryHash);
    }

    [Fact]
    public async Task SeedAsync_InProductionWithoutConfiguredEmail_SkipsSafelyWithoutHardcodedEmail()
    {
        var db = InMemoryControlPlaneFactory.CreateDatabase();
        var seeder = CreateSeeder(
            environmentName: Environments.Production,
            options: new AlphaBootstrapOptions { AlphaEmail = string.Empty });

        var outcome = await seeder.SeedAsync(db.Database);

        Assert.True(outcome.IsSuccess);
        Assert.False(outcome.Value.Changed);
        Assert.Empty(db.GetStore<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators));
        Assert.Empty(db.GetStore<ControlPlaneAuditEntry>(MongoSystemCollections.ControlPlaneAudit));
    }

    [Fact]
    public async Task SeedAsync_WithoutConfiguredDisplayName_DerivesFromEmailLocalPart()
    {
        var db = InMemoryControlPlaneFactory.CreateDatabase();
        var seeder = CreateSeeder(
            environmentName: Environments.Development,
            options: new AlphaBootstrapOptions { AlphaEmail = "alpha-admin@vialiq.local", AlphaDisplayName = string.Empty });

        var outcome = await seeder.SeedAsync(db.Database);

        Assert.True(outcome.IsSuccess);
        Assert.True(outcome.Value.Changed);
        var alpha = Assert.Single(db.GetStore<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators));
        Assert.Equal("alpha-admin", alpha.DisplayName);
    }

    [Fact]
    public async Task SeedAsync_InDevelopmentWithAlphaPassword_CreatesActiveReadyToLoginOperator()
    {
        var db = InMemoryControlPlaneFactory.CreateDatabase();
        var hasher = new Pbkdf2PasswordHasher();
        var seeder = CreateSeeder(
            environmentName: Environments.Development,
            options: new AlphaBootstrapOptions
            {
                AlphaEmail = "alpha-admin@vialiq.local",
                AlphaPassword = "VialiqAlpha2026!"
            },
            hasher: hasher);

        var outcome = await seeder.SeedAsync(db.Database);

        Assert.True(outcome.IsSuccess);
        Assert.True(outcome.Value.Changed);
        var alpha = Assert.Single(db.GetStore<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators));
        Assert.Equal(PlatformOperatorStatuses.Active, alpha.Status);
        Assert.NotNull(alpha.ActivatedAtUtc);
        Assert.Null(alpha.ActivationTokenHash);
        Assert.False(string.IsNullOrWhiteSpace(alpha.PasswordHash));
        var verified = hasher.VerifyPassword("VialiqAlpha2026!", alpha.PasswordHash!);
        Assert.True(verified.IsSuccess && verified.Value);
    }

    [Fact]
    public async Task SeedAsync_InProduction_IgnoresAlphaPasswordAndEnforcesPendingActivation()
    {
        var db = InMemoryControlPlaneFactory.CreateDatabase();
        var seeder = CreateSeeder(
            environmentName: Environments.Production,
            options: new AlphaBootstrapOptions
            {
                AlphaEmail = "alpha@clinical-sponsor.org",
                AlphaPassword = "ShouldBeIgnoredInProd!"
            });

        var outcome = await seeder.SeedAsync(db.Database);

        Assert.True(outcome.IsSuccess);
        var alpha = Assert.Single(db.GetStore<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators));
        Assert.Equal(PlatformOperatorStatuses.PendingActivation, alpha.Status);
        Assert.Null(alpha.PasswordHash);
        Assert.NotNull(alpha.ActivationTokenHash);
    }

    [Fact]
    public async Task SeedAsync_RollsBackOperatorAndAudit_WhenTokenDispatchFails_AllowingSafeRetry()
    {
        var db = InMemoryControlPlaneFactory.CreateDatabase();
        var dispatcher = new FailingOnceDispatcher();
        var seeder = CreateSeeder(
            environmentName: Environments.Production,
            options: new AlphaBootstrapOptions
            {
                AlphaEmail = "alpha@clinical-sponsor.org",
                ActivationTokenTtlHours = 24
            },
            dispatcher: dispatcher);

        var failedOutcome = await seeder.SeedAsync(db.Database);

        Assert.True(failedOutcome.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.SeedExecutionFailed, failedOutcome.Error.Code);
        Assert.Equal(1, db.AbortCount);
        Assert.Equal(0, db.CommitCount);
        Assert.Empty(db.GetStore<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators));
        Assert.Empty(db.GetStore<ControlPlaneAuditEntry>(MongoSystemCollections.ControlPlaneAudit));
        Assert.True(await seeder.ShouldRunAsync(db.Database));

        // Retry after dispatcher recovers must succeed without permanent lockout.
        var retryOutcome = await seeder.SeedAsync(db.Database);
        Assert.True(retryOutcome.IsSuccess);
        Assert.True(retryOutcome.Value.Changed);
        Assert.Equal(1, db.CommitCount);
        Assert.Single(db.GetStore<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators));
        Assert.Single(db.GetStore<ControlPlaneAuditEntry>(MongoSystemCollections.ControlPlaneAudit));
        Assert.False(await seeder.ShouldRunAsync(db.Database));
    }

    [Fact]
    public async Task SeedAsync_RollsBackOperator_WhenAuditWriteFailsMidTransaction()
    {
        var db = InMemoryControlPlaneFactory.CreateDatabase();
        db.FailNextAuditInsert = true;
        var seeder = CreateSeeder(
            environmentName: Environments.Production,
            options: new AlphaBootstrapOptions { AlphaEmail = "alpha@clinical-sponsor.org" });

        var failedOutcome = await seeder.SeedAsync(db.Database);

        Assert.True(failedOutcome.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.SeedExecutionFailed, failedOutcome.Error.Code);
        Assert.Equal(1, db.AbortCount);
        Assert.Empty(db.GetStore<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators));
        Assert.Empty(db.GetStore<ControlPlaneAuditEntry>(MongoSystemCollections.ControlPlaneAudit));
    }

    private static AlphaSuperAdminSeeder CreateSeeder(
        string environmentName,
        AlphaBootstrapOptions options,
        Dictionary<string, string?>? configValues = null,
        IPasswordHasher? hasher = null,
        IActivationTokenDispatcher? dispatcher = null)
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(configValues ?? new Dictionary<string, string?>())
            .Build();

        return new AlphaSuperAdminSeeder(
            Options.Create(options),
            config,
            new StubHostEnvironment(environmentName),
            hasher ?? new Pbkdf2PasswordHasher(),
            dispatcher ?? new NoOpActivationTokenDispatcher(),
            NullLogger<AlphaSuperAdminSeeder>.Instance);
    }

    private sealed class NoOpActivationTokenDispatcher : IActivationTokenDispatcher
    {
        public Task DispatchAsync(ActivationTokenDispatchPayload payload, CancellationToken cancellationToken = default) =>
            Task.CompletedTask;
    }

    private sealed class FailingOnceDispatcher : IActivationTokenDispatcher
    {
        private bool _failedOnce;

        public Task DispatchAsync(ActivationTokenDispatchPayload payload, CancellationToken cancellationToken = default)
        {
            if (!_failedOnce)
            {
                _failedOnce = true;
                throw new IOException("Simulated unwritable handoff target.");
            }

            return Task.CompletedTask;
        }
    }

    [Fact]
    public async Task ActivationTokenDispatcher_WritesHandoffJsonFileWithRestrictedPermissions_WhenConfiguredInProduction()
    {
        var tempDir = Path.Combine(Path.GetTempPath(), $"vialiq-alpha-dir-{Guid.NewGuid():N}");
        var tempFile = Path.Combine(tempDir, "alpha-handoff.json");
        try
        {
            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>()).Build();
            var dispatcher = new ActivationTokenDispatcher(
                Options.Create(new AlphaBootstrapOptions { ActivationOutputFilePath = tempFile }),
                config,
                new StubHostEnvironment(Environments.Production),
                NullLogger<ActivationTokenDispatcher>.Instance);

            var expires = DateTime.UtcNow.AddHours(48);
            await dispatcher.DispatchAsync(new ActivationTokenDispatchPayload(
                AlphaSuperAdminSeeder.AlphaOperatorId,
                "alpha@clinical-sponsor.org",
                "tok-abc-123",
                expires,
                Environments.Production));

            Assert.True(File.Exists(tempFile));
            var json = await File.ReadAllTextAsync(tempFile);
            Assert.Contains("tok-abc-123", json, StringComparison.Ordinal);
            Assert.Contains("alpha@clinical-sponsor.org", json, StringComparison.Ordinal);

            // Verify zero leftover temporary files and strict 0600/0700 POSIX permissions.
            var filesInDir = Directory.GetFiles(tempDir);
            Assert.Single(filesInDir);

            if (!OperatingSystem.IsWindows())
            {
                var fileMode = File.GetUnixFileMode(tempFile);
                Assert.Equal(UnixFileMode.UserRead | UnixFileMode.UserWrite, fileMode);

                var dirMode = File.GetUnixFileMode(tempDir);
                Assert.Equal(
                    UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute,
                    dirMode);
            }
        }
        finally
        {
            if (Directory.Exists(tempDir))
            {
                Directory.Delete(tempDir, recursive: true);
            }
        }
    }

    [Fact]
    public async Task ActivationTokenDispatcher_ThrowsInvalidOperationException_WhenUnconfiguredInProduction()
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>()).Build();
        var dispatcher = new ActivationTokenDispatcher(
            Options.Create(new AlphaBootstrapOptions()),
            config,
            new StubHostEnvironment(Environments.Production),
            NullLogger<ActivationTokenDispatcher>.Instance);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            dispatcher.DispatchAsync(new ActivationTokenDispatchPayload(
                AlphaSuperAdminSeeder.AlphaOperatorId,
                "alpha@clinical-sponsor.org",
                "tok-abc-123",
                DateTime.UtcNow.AddHours(48),
                Environments.Production)));
    }

    private sealed class StubHostEnvironment(string environmentName) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = environmentName;
        public string ApplicationName { get; set; } = "Vialiq.Migrator";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private static class InMemoryControlPlaneFactory
    {
        public static DatabaseHandle CreateDatabase()
        {
            var stores = new ConcurrentDictionary<string, object>(StringComparer.Ordinal);
            var handle = new DatabaseHandle(stores);
            var proxy = DispatchProxy.Create<IMongoDatabase, DatabaseProxy>();
            ((DatabaseProxy)(object)proxy).Stores = stores;
            ((DatabaseProxy)(object)proxy).Handle = handle;
            handle.SetDatabase(proxy);
            return handle;
        }

        public sealed class DatabaseHandle(ConcurrentDictionary<string, object> stores)
        {
            private readonly List<Action> _pendingRollbacks = new();
            public IMongoDatabase Database { get; private set; } = default!;
            public int CommitCount { get; set; }
            public int AbortCount { get; set; }
            public bool FailNextAuditInsert { get; set; }
            internal void SetDatabase(IMongoDatabase db) => Database = db;
            public List<T> GetStore<T>(string name) => (List<T>)stores.GetOrAdd(name, _ => new List<T>());

            internal void TrackRollback(Action rollback) => _pendingRollbacks.Add(rollback);

            internal void CommitTransaction()
            {
                CommitCount++;
                _pendingRollbacks.Clear();
            }

            internal void AbortTransaction()
            {
                AbortCount++;
                for (var i = _pendingRollbacks.Count - 1; i >= 0; i--)
                {
                    _pendingRollbacks[i]();
                }

                _pendingRollbacks.Clear();
            }
        }

#pragma warning disable CA1852
        public class DatabaseProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public ConcurrentDictionary<string, object> Stores { get; set; } = new();
            public DatabaseHandle Handle { get; set; } = default!;

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
            {
                if (targetMethod?.Name == "get_Client")
                {
                    var clientProxy = DispatchProxy.Create<IMongoClient, ClientProxy>();
                    ((ClientProxy)(object)clientProxy).Handle = Handle;
                    return clientProxy;
                }

                if (targetMethod?.Name == nameof(IMongoDatabase.ListCollectionNamesAsync))
                {
                    IAsyncCursor<string> cursor = new Cursor<string>(Stores.Keys.ToList());
                    return Task.FromResult(cursor);
                }

                if (targetMethod?.Name == nameof(IMongoDatabase.CreateCollectionAsync))
                {
                    var name = (string)args![0]!;
                    Stores.TryAdd(name, new List<object>());
                    return Task.CompletedTask;
                }

                if (targetMethod?.Name == nameof(IMongoDatabase.GetCollection))
                {
                    var docType = targetMethod.GetGenericArguments()[0];
                    var name = (string)args![0]!;
                    var store = Stores.GetOrAdd(name, _ => Activator.CreateInstance(typeof(List<>).MakeGenericType(docType))!);
                    var method = typeof(DatabaseProxy)
                        .GetMethod(nameof(CreateCollection), BindingFlags.NonPublic | BindingFlags.Static)!
                        .MakeGenericMethod(docType);
                    return method.Invoke(null, new object[] { store, Handle, name });
                }

                throw new NotSupportedException($"IMongoDatabase.{targetMethod?.Name} is not stubbed.");
            }

            private static IMongoCollection<T> CreateCollection<T>(List<T> store, DatabaseHandle handle, string collectionName)
            {
                var proxy = DispatchProxy.Create<IMongoCollection<T>, CollectionProxy<T>>();
                var instance = (CollectionProxy<T>)(object)proxy;
                instance.Store = store;
                instance.Handle = handle;
                instance.CollectionName = collectionName;
                return proxy;
            }
        }

#pragma warning disable CA1852
        public class ClientProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public DatabaseHandle Handle { get; set; } = default!;

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
            {
                if (targetMethod?.Name == nameof(IMongoClient.StartSessionAsync))
                {
                    var sessionProxy = DispatchProxy.Create<IClientSessionHandle, SessionProxy>();
                    ((SessionProxy)(object)sessionProxy).Handle = Handle;
                    return Task.FromResult(sessionProxy);
                }

                throw new NotSupportedException($"IMongoClient.{targetMethod?.Name} is not stubbed.");
            }
        }

#pragma warning disable CA1852
        public class SessionProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public DatabaseHandle Handle { get; set; } = default!;

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args) =>
                targetMethod?.Name switch
                {
                    nameof(IClientSessionHandle.StartTransaction) => null,
                    nameof(IClientSessionHandle.CommitTransactionAsync) => Commit(),
                    nameof(IClientSessionHandle.AbortTransactionAsync) => Abort(),
                    nameof(IDisposable.Dispose) => null,
                    _ => throw new NotSupportedException($"IClientSessionHandle.{targetMethod?.Name} is not stubbed.")
                };

            private Task Commit()
            {
                Handle.CommitTransaction();
                return Task.CompletedTask;
            }

            private Task Abort()
            {
                Handle.AbortTransaction();
                return Task.CompletedTask;
            }
        }

#pragma warning disable CA1852
        public class CollectionProxy<T> : DispatchProxy
#pragma warning restore CA1852
        {
            public List<T> Store { get; set; } = new();
            public DatabaseHandle Handle { get; set; } = default!;
            public string CollectionName { get; set; } = string.Empty;

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
            {
                switch (targetMethod?.Name)
                {
                    case nameof(IMongoCollection<T>.CountDocumentsAsync):
                        return Task.FromResult((long)Store.Count);

                    case nameof(IMongoCollection<T>.InsertOneAsync):
                        if (CollectionName == MongoSystemCollections.ControlPlaneAudit && Handle.FailNextAuditInsert)
                        {
                            Handle.FailNextAuditInsert = false;
                            throw new InvalidOperationException("Simulated audit collection insert failure.");
                        }

                        var hasSession = args![0] is IClientSessionHandle;
                        var item = (T)(hasSession ? args[1]! : args[0]!);
                        Store.Add(item);
                        if (hasSession)
                        {
                            Handle.TrackRollback(() => Store.Remove(item));
                        }

                        return Task.CompletedTask;

                    case nameof(IMongoCollection<T>.FindAsync):
                        IAsyncCursor<T> cursor = new Cursor<T>(Store.ToList());
                        return Task.FromResult(cursor);

                    default:
                        throw new NotSupportedException($"IMongoCollection.{targetMethod?.Name} is not stubbed.");
                }
            }
        }

        private sealed class Cursor<T>(IReadOnlyList<T> items) : IAsyncCursor<T>
        {
            private bool _moved;
            public IEnumerable<T> Current => _moved ? items : Array.Empty<T>();
            public bool MoveNext(CancellationToken cancellationToken = default)
            {
                if (_moved) return false;
                _moved = true;
                return items.Count > 0;
            }
            public Task<bool> MoveNextAsync(CancellationToken cancellationToken = default) =>
                Task.FromResult(MoveNext(cancellationToken));
            public void Dispose() { }
        }
    }
}
