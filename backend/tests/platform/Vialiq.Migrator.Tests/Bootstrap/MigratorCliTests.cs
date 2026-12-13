namespace Vialiq.Migrator.Tests.Bootstrap;

using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Bson.Serialization;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Constants;
using Vialiq.Core.Entities;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;
using Vialiq.Migrator.Bootstrap;
using Vialiq.Platform.Core.Options;
using Xunit;

public sealed class MigratorCliTests
{
    private static readonly string[] ExpectedAppliedMigrations = { "0001_Init" };
    private static readonly string[] NormalRunArgs = Array.Empty<string>();
    private static readonly string[] AbortMissingIdArgs = { "--abort-run" };
    private static readonly string[] AbortFollowedByFlagArgs = { "--abort-run", "--reason", "Maintenance" };
    private static readonly string[] ResumeMissingIdArgs = { "--resume-run" };
    private static readonly string[] StatusMissingIdArgs = { "--status" };
    private static readonly string[] AbortMissingRunArgs = { "--abort-run", "run-does-not-exist", "--reason", "Closing window" };
    private static readonly string[] ResumeMissingRunArgs = { "--resume-run", "run-does-not-exist" };
    private static readonly string[] ListRunsArgs = { "--list-runs", "--limit", "5" };

    [Fact]
    public async Task ExecuteAsync_WritesErrorToStderrAndExits1_OnNormalRunLockHeld_AndResumeNotFound()
    {
        var cluster = new CliClusterManager();
        using var lockService = new CliDistributedLock { ForceHeld = true };
        var runner = CreateRunner(cluster, lockService);

        using var stdout = new StringWriter();
        using var stderr = new StringWriter();
        var exitCode = await MigratorCli.ExecuteAsync(runner, NormalRunArgs, stdout, stderr);

        Assert.Equal(1, exitCode);
        Assert.Contains($"[{MigrationConstants.ErrorCodes.LockHeld}]", stderr.ToString(), StringComparison.Ordinal);

        // Resume missing run writes MIGRATION_RUN_NOT_FOUND to stderr.
        lockService.ForceHeld = false;
        using var resumeOut = new StringWriter();
        using var resumeErr = new StringWriter();
        var resumeCode = await MigratorCli.ExecuteAsync(runner, ResumeMissingRunArgs, resumeOut, resumeErr);

        Assert.Equal(1, resumeCode);
        Assert.Contains($"[{MigrationConstants.ErrorCodes.RunNotFound}]", resumeErr.ToString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task ExecuteAsync_WritesJsonToStdout_AndErrorToStderr_OnAbortRun()
    {
        var cluster = new CliClusterManager();
        using var lockService = new CliDistributedLock();
        var runner = CreateRunner(cluster, lockService);

        // First execute a normal run so a real record exists.
        using var runOut = new StringWriter();
        using var runErr = new StringWriter();
        var runExit = await MigratorCli.ExecuteAsync(runner, NormalRunArgs, runOut, runErr);
        Assert.Equal(0, runExit);
        Assert.True(string.IsNullOrEmpty(runErr.ToString()));
        Assert.Contains("RunId", runOut.ToString(), StringComparison.Ordinal);

        var controlPlaneDb = cluster.GetOrCreateDatabase(
            MongoClusterConstants.CanonicalClusterIds.Admin,
            MongoClusterConstants.DatabaseNames.ControlPlane);
        var savedRun = Assert.Single(controlPlaneDb.GetStore<MigrationRunRecord>(MongoSystemCollections.MigrationRuns));

        // Abort existing run writes JSON record with ABORTED status to stdout.
        using var abortOut = new StringWriter();
        using var abortErr = new StringWriter();
        var abortExit = await MigratorCli.ExecuteAsync(
            runner,
            new[] { "--abort-run", savedRun.RunId, "--reason", "Maintenance complete" },
            abortOut,
            abortErr);

        Assert.Equal(0, abortExit);
        Assert.True(string.IsNullOrEmpty(abortErr.ToString()));
        Assert.Contains(MigrationConstants.RunStatuses.Aborted, abortOut.ToString(), StringComparison.Ordinal);
        Assert.Contains("Maintenance complete", abortOut.ToString(), StringComparison.Ordinal);

        // Abort missing run writes [MIGRATION_RUN_NOT_FOUND] to stderr.
        using var missingOut = new StringWriter();
        using var missingErr = new StringWriter();
        var missingExit = await MigratorCli.ExecuteAsync(runner, AbortMissingRunArgs, missingOut, missingErr);

        Assert.Equal(1, missingExit);
        Assert.Contains($"[{MigrationConstants.ErrorCodes.RunNotFound}]", missingErr.ToString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task ExecuteAsync_RejectsMissingOptionValues_WithoutFallingThroughToRun()
    {
        var cluster = new CliClusterManager();
        using var lockService = new CliDistributedLock();
        var runner = CreateRunner(cluster, lockService);

        foreach (var badArgs in new[] { AbortMissingIdArgs, AbortFollowedByFlagArgs, ResumeMissingIdArgs, StatusMissingIdArgs })
        {
            using var stdout = new StringWriter();
            using var stderr = new StringWriter();
            var exitCode = await MigratorCli.ExecuteAsync(runner, badArgs, stdout, stderr);

            Assert.Equal(1, exitCode);
            Assert.Contains("[CLI_INVALID_ARGUMENT]", stderr.ToString(), StringComparison.Ordinal);
        }

        // Verify no migration run was triggered accidentally.
        var controlPlaneDb = cluster.GetOrCreateDatabase(
            MongoClusterConstants.CanonicalClusterIds.Admin,
            MongoClusterConstants.DatabaseNames.ControlPlane);
        Assert.Empty(controlPlaneDb.GetStore<MigrationRunRecord>(MongoSystemCollections.MigrationRuns));
    }

    [Fact]
    public async Task ExecuteAsync_WritesUnhandledExceptionToStderr_WhenListRunsFails()
    {
        var cluster = new CliClusterManager { ThrowOnGetClient = true };
        using var lockService = new CliDistributedLock();
        var runner = CreateRunner(cluster, lockService);

        using var stdout = new StringWriter();
        using var stderr = new StringWriter();
        var exitCode = await MigratorCli.ExecuteAsync(runner, ListRunsArgs, stdout, stderr);

        Assert.Equal(1, exitCode);
        Assert.Contains("[MIGRATOR_UNHANDLED_EXCEPTION]", stderr.ToString(), StringComparison.Ordinal);
        Assert.Contains("Simulated admin cluster unreachable.", stderr.ToString(), StringComparison.Ordinal);
    }

    private static ControlPlaneBootstrapRunner CreateRunner(
        CliClusterManager cluster,
        CliDistributedLock lockService) =>
        new(
            cluster.Manager,
            new StubMigrationRunner(),
            new StubSeedRunner(),
            lockService,
            Array.Empty<IDataSeeder>(),
            new StubHostEnvironment(Environments.Production),
            Options.Create(new AlphaBootstrapOptions { RunOnStartup = true }),
            Options.Create(new MongoMultiClusterOptions()),
            NullLogger<ControlPlaneBootstrapRunner>.Instance);

    private sealed class CliDistributedLock : IMigrationDistributedLock, IDisposable
    {
        private readonly CancellationTokenSource _cts = new();
        public bool ForceHeld { get; set; }

        public void Dispose() => _cts.Dispose();

        public Task<Result<IMigrationDistributedLockLease, MigrationError>> AcquireAsync(
            IMongoDatabase controlPlaneDatabase,
            string lockId,
            string ownerId,
            TimeSpan leaseDuration,
            CancellationToken cancellationToken = default)
        {
            if (ForceHeld)
            {
                return Task.FromResult(Result<IMigrationDistributedLockLease, MigrationError>.Failure(
                    new MigrationError(MigrationConstants.ErrorCodes.LockHeld, "Lock held by another runner.")));
            }

            IMigrationDistributedLockLease lease = new FakeLease(lockId, ownerId, _cts.Token);
            return Task.FromResult(Result<IMigrationDistributedLockLease, MigrationError>.Success(lease));
        }

        private sealed class FakeLease(string lockId, string ownerId, CancellationToken token) : IMigrationDistributedLockLease
        {
            public string LockId => lockId;
            public string OwnerId => ownerId;
            public CancellationToken LeaseLostToken => token;
            public ValueTask DisposeAsync() => ValueTask.CompletedTask;
        }
    }

    private sealed class StubMigrationRunner : IDatabaseMigrationRunner
    {
        public Task<Result<MigrationRunSummary, MigrationError>> RunAsync(
            IMongoDatabase database,
            MigrationScope? scope,
            CancellationToken cancellationToken = default) =>
            Task.FromResult(Result<MigrationRunSummary, MigrationError>.Success(
                new MigrationRunSummary(1, 0, ExpectedAppliedMigrations)));

        public Task<Result<IReadOnlyList<string>, MigrationError>> GetPendingMigrationIdsAsync(
            IMongoDatabase database,
            MigrationScope? scope = null,
            CancellationToken cancellationToken = default) =>
            Task.FromResult(Result<IReadOnlyList<string>, MigrationError>.Success(Array.Empty<string>()));
    }

    private sealed class StubSeedRunner : IDataSeedRunner
    {
        public Task<Result<SeedRunSummary, SeedError>> RunAsync(
            IMongoDatabase database,
            bool isDevelopment,
            string environmentName,
            SeedTier? maxTier = null,
            CancellationToken cancellationToken = default) =>
            Task.FromResult(Result<SeedRunSummary, SeedError>.Success(
                new SeedRunSummary(0, 0, Array.Empty<string>(), Array.Empty<SeedStepResult>())));
    }

    private sealed class StubHostEnvironment(string environmentName) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = environmentName;
        public string ApplicationName { get; set; } = "Vialiq.Migrator";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private sealed class CliClusterManager
    {
        private readonly ConcurrentDictionary<string, IMongoClient> _clients = new(StringComparer.OrdinalIgnoreCase);
        private readonly ConcurrentDictionary<string, DatabaseHandle> _dbs = new(StringComparer.OrdinalIgnoreCase);
        public bool ThrowOnGetClient { get; set; }
        public IConnectionPoolManager Manager { get; }

        public CliClusterManager()
        {
            var proxy = DispatchProxy.Create<IConnectionPoolManager, PoolProxy>();
            ((PoolProxy)(object)proxy).Owner = this;
            Manager = proxy;
        }

        public DatabaseHandle GetOrCreateDatabase(string clusterId, string dbName) =>
            _dbs.GetOrAdd($"{clusterId}:{dbName}", _ => DatabaseHandle.Create(dbName));

        public Task<IMongoClient> GetClientAsync(string clusterId)
        {
            if (ThrowOnGetClient)
            {
                throw new InvalidOperationException("Simulated admin cluster unreachable.");
            }

            var client = _clients.GetOrAdd(clusterId, cid =>
            {
                var proxy = DispatchProxy.Create<IMongoClient, ClusterClientProxy>();
                ((ClusterClientProxy)(object)proxy).ClusterId = cid;
                ((ClusterClientProxy)(object)proxy).Manager = this;
                return proxy;
            });
            return Task.FromResult(client);
        }

#pragma warning disable CA1852
        public class PoolProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public CliClusterManager Owner { get; set; } = default!;

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args) =>
                targetMethod?.Name switch
                {
                    nameof(IConnectionPoolManager.GetClientAsync) when args?[0] is string clusterId =>
                        Owner.GetClientAsync(clusterId),
                    nameof(IConnectionPoolManager.GetAdminClusterClientAsync) =>
                        Owner.GetClientAsync(MongoClusterConstants.CanonicalClusterIds.Admin),
                    _ => throw new NotSupportedException($"IConnectionPoolManager.{targetMethod?.Name} is not stubbed.")
                };
        }

#pragma warning disable CA1852
        public class ClusterClientProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public string ClusterId { get; set; } = string.Empty;
            public CliClusterManager Manager { get; set; } = default!;

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args) =>
                targetMethod?.Name == nameof(IMongoClient.GetDatabase)
                    ? Manager.GetOrCreateDatabase(ClusterId, (string)args![0]!).Database
                    : throw new NotSupportedException($"IMongoClient.{targetMethod?.Name} is not stubbed.");
        }

        public sealed class DatabaseHandle
        {
            private readonly ConcurrentDictionary<string, object> _stores = new(StringComparer.Ordinal);
            public IMongoDatabase Database { get; private set; } = default!;

            public static DatabaseHandle Create(string dbName)
            {
                var handle = new DatabaseHandle();
                var proxy = DispatchProxy.Create<IMongoDatabase, DbProxy>();
                ((DbProxy)(object)proxy).DbName = dbName;
                ((DbProxy)(object)proxy).Stores = handle._stores;
                handle.Database = proxy;
                return handle;
            }

            public List<T> GetStore<T>(string name) =>
                (List<T>)_stores.GetOrAdd(name, _ => new List<T>());
        }

#pragma warning disable CA1852
        public class DbProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public string DbName { get; set; } = string.Empty;
            public ConcurrentDictionary<string, object> Stores { get; set; } = new();

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
            {
                if (targetMethod?.Name == "get_DatabaseNamespace")
                {
                    return new DatabaseNamespace(DbName);
                }

                if (targetMethod?.Name == nameof(IMongoDatabase.GetCollection))
                {
                    var docType = targetMethod.GetGenericArguments()[0];
                    var collectionName = (string)args![0]!;
                    var store = Stores.GetOrAdd(
                        collectionName,
                        _ => Activator.CreateInstance(typeof(List<>).MakeGenericType(docType))!);
                    var method = typeof(DbProxy)
                        .GetMethod(nameof(CreateCollectionProxy), BindingFlags.NonPublic | BindingFlags.Static)!
                        .MakeGenericMethod(docType);
                    return method.Invoke(null, new[] { store });
                }

                throw new NotSupportedException($"IMongoDatabase.{targetMethod?.Name} is not stubbed.");
            }

            private static IMongoCollection<T> CreateCollectionProxy<T>(List<T> store)
            {
                var proxy = DispatchProxy.Create<IMongoCollection<T>, CollectionProxy<T>>();
                ((CollectionProxy<T>)(object)proxy).Store = store;
                return proxy;
            }
        }

#pragma warning disable CA1852
        public class CollectionProxy<T> : DispatchProxy
#pragma warning restore CA1852
        {
            public List<T> Store { get; set; } = new();

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
            {
                switch (targetMethod?.Name)
                {
                    case nameof(IMongoCollection<T>.InsertOneAsync):
                        Store.Add((T)args![0]!);
                        return Task.CompletedTask;

                    case nameof(IMongoCollection<T>.ReplaceOneAsync):
                        var replacement = (T)args![1]!;
                        if (replacement is MigrationRunRecord rec)
                        {
                            Store.RemoveAll(x => x is MigrationRunRecord existing && existing.RunId == rec.RunId);
                        }

                        Store.Add(replacement);
                        return Task.FromResult<ReplaceOneResult>(new AckReplaceOneResult());

                    case nameof(IMongoCollection<T>.FindAsync):
                        var items = Store.ToList();
                        if (args?[0] is FilterDefinition<T> filter)
                        {
                            var serializer = BsonSerializer.SerializerRegistry.GetSerializer<T>();
                            var filterDoc = filter.Render(new RenderArgs<T>(serializer, BsonSerializer.SerializerRegistry));
                            if (filterDoc.ElementCount > 0)
                            {
                                items = items
                                    .Where(item =>
                                    {
                                        var doc = item.ToBsonDocument();
                                        return filterDoc.Elements.All(e =>
                                            doc.TryGetValue(e.Name, out var value) && Equals(value, e.Value));
                                    })
                                    .ToList();
                            }
                        }

                        if (typeof(T) == typeof(MigrationRunRecord))
                        {
                            items = items
                                .Cast<MigrationRunRecord>()
                                .OrderByDescending(r => r.StartedAtUtc)
                                .Cast<T>()
                                .ToList();
                        }

                        IAsyncCursor<T> cursor = new InMemCursor<T>(items);
                        return Task.FromResult(cursor);

                    default:
                        throw new NotSupportedException($"IMongoCollection.{targetMethod?.Name} is not stubbed.");
                }
            }
        }

        private sealed class AckReplaceOneResult : ReplaceOneResult
        {
            public override bool IsAcknowledged => true;
            public override bool IsModifiedCountAvailable => true;
            public override long MatchedCount => 1;
            public override long ModifiedCount => 1;
            public override MongoDB.Bson.BsonValue? UpsertedId => null;
        }

        private sealed class InMemCursor<T>(IReadOnlyList<T> items) : IAsyncCursor<T>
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
