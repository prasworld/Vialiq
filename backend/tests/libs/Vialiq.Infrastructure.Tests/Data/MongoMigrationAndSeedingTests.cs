namespace Vialiq.Infrastructure.Tests.Data;

using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging.Abstractions;
using MongoDB.Bson;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Constants;
using Vialiq.Core.Entities;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;
using Vialiq.Infrastructure.Data;
using Xunit;

public class MongoMigrationAndSeedingTests
{
    private static readonly string[] ExpectedMigrationOrder = { "0001_First", "0002_Second" };
    private static readonly string[] ExpectedSysOnly = { "sys-1" };
    private static readonly string[] ExpectedDevOnly = { "dev-1" };
    private static readonly string[] ExpectedPendingTxFail = { "0003_TxFail" };
    private static readonly string[] ExpectedTxTargets = { "crf_entries", "subject_visits" };

    [Fact]
    public async Task MigrationRunner_AppliesPendingStepsInOrder_AndSkipsAlreadyApplied()
    {
        var db = InMemoryMongoFactory.CreateDatabase();
        var executionOrder = new List<string>();

        var step2 = new DelegateMigrationStep("0002_Second", "Second", "chk-2", _ =>
        {
            executionOrder.Add("0002_Second");
            return Task.CompletedTask;
        });

        var step1 = new DelegateMigrationStep("0001_First", "First", "chk-1", _ =>
        {
            executionOrder.Add("0001_First");
            return Task.CompletedTask;
        });

        var runner = new MongoDatabaseMigrationRunner(
            new IDatabaseMigrationStep[] { step2, step1 },
            NullLogger<MongoDatabaseMigrationRunner>.Instance);

        var firstRun = await runner.RunAsync(db.Database);

        Assert.True(firstRun.IsSuccess);
        Assert.Equal(2, firstRun.Value.AppliedCount);
        Assert.Equal(0, firstRun.Value.SkippedCount);
        Assert.Equal(ExpectedMigrationOrder, executionOrder);

        // Second run must skip both without re-executing.
        var secondRun = await runner.RunAsync(db.Database);

        Assert.True(secondRun.IsSuccess);
        Assert.Equal(0, secondRun.Value.AppliedCount);
        Assert.Equal(2, secondRun.Value.SkippedCount);
        Assert.Equal(2, executionOrder.Count);
    }

    [Fact]
    public async Task MigrationRunner_ReturnsFailureResultOnChecksumMismatch_ToPreventRetroactiveEdits()
    {
        var db = InMemoryMongoFactory.CreateDatabase();
        var migrations = db.GetStore<SystemMigrationRecord>(MongoSystemCollections.SystemMigrations);
        migrations.Add(new SystemMigrationRecord
        {
            MigrationId = "0001_Initial",
            Description = "Initial",
            Checksum = "original-checksum",
            AppliedAtUtc = DateTime.UtcNow
        });

        var tamperedStep = new DelegateMigrationStep(
            "0001_Initial",
            "Initial",
            "modified-checksum",
            _ => Task.CompletedTask);

        var runner = new MongoDatabaseMigrationRunner(
            new[] { tamperedStep },
            NullLogger<MongoDatabaseMigrationRunner>.Instance);

        var outcome = await runner.RunAsync(db.Database);
        Assert.True(outcome.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.ChecksumMismatch, outcome.Error.Code);
    }

    [Fact]
    public async Task SeedRunner_BlocksDevelopmentFixturesInProduction_AndRunsSystemBootstrap()
    {
        var db = InMemoryMongoFactory.CreateDatabase();
        var executed = new List<string>();

        var sysSeeder = new DelegateSeeder("sys-1", SeedTier.SystemBootstrap, 1, true, _ =>
        {
            executed.Add("sys-1");
            return new SeedStepResult("sys-1", SeedTier.SystemBootstrap, true, "Applied sys-1");
        });

        var devSeeder = new DelegateSeeder("dev-1", SeedTier.DevelopmentFixture, 1, true, _ =>
        {
            executed.Add("dev-1");
            return new SeedStepResult("dev-1", SeedTier.DevelopmentFixture, true, "Applied dev-1");
        });

        var runner = new MongoDataSeedRunner(
            new IDataSeeder[] { devSeeder, sysSeeder },
            NullLogger<MongoDataSeedRunner>.Instance);

        var prodOutcome = await runner.RunAsync(db.Database, isDevelopment: false, environmentName: "Production");

        Assert.True(prodOutcome.IsSuccess);
        Assert.Equal(1, prodOutcome.Value.ExecutedCount);
        Assert.Equal(ExpectedSysOnly, executed);
        Assert.Equal(ExpectedDevOnly, prodOutcome.Value.BlockedDevelopmentSeeders);

        // Now run in Development: dev-1 should execute and record in __system_seeds.
        var devOutcome = await runner.RunAsync(db.Database, isDevelopment: true, environmentName: "Development");

        Assert.True(devOutcome.IsSuccess);
        Assert.Equal(2, devOutcome.Value.ExecutedCount);
        Assert.Empty(devOutcome.Value.BlockedDevelopmentSeeders);
        Assert.Contains("dev-1", executed);
        Assert.Equal(2, db.GetStore<SystemSeedRecord>(MongoSystemCollections.SystemSeeds).Count);
    }

    [Fact]
    public async Task MigrationRunner_ExecutesTransactionalSteps_CommitsOnSuccessAndAbortsOnFailure()
    {
        var db = InMemoryMongoFactory.CreateDatabase();
        var commitStep = new TransactionalMigrationStep("0001_TxSuccess", MigrationScope.StudyDatabase, shouldFail: false);

        var runner = new MongoDatabaseMigrationRunner(
            new IDatabaseMigrationStep[]
            {
                commitStep,
                new DelegateMigrationStep("0002_ControlPlaneOnly", "Control plane only", "chk-cp", _ => Task.CompletedTask)
            },
            NullLogger<MongoDatabaseMigrationRunner>.Instance);

        var studyOutcome = await runner.RunAsync(db.Database, MigrationScope.StudyDatabase);

        Assert.True(studyOutcome.IsSuccess);
        Assert.Equal(1, studyOutcome.Value.AppliedCount);
        Assert.Equal(1, db.CommitCount);
        Assert.Equal(0, db.AbortCount);
        Assert.Single(db.GetStore<SystemMigrationRecord>(MongoSystemCollections.SystemMigrations));

        // Failure inside transactional step must abort transaction and NOT write __system_migrations.
        var failStep = new TransactionalMigrationStep("0003_TxFail", MigrationScope.StudyDatabase, shouldFail: true);
        var failingRunner = new MongoDatabaseMigrationRunner(
            new[] { failStep },
            NullLogger<MongoDatabaseMigrationRunner>.Instance);

        var failOutcome = await failingRunner.RunAsync(db.Database, MigrationScope.StudyDatabase);

        Assert.True(failOutcome.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.TransactionAborted, failOutcome.Error.Code);
        Assert.Equal(1, db.AbortCount);
        Assert.Single(db.GetStore<SystemMigrationRecord>(MongoSystemCollections.SystemMigrations));

        // Dry-run pending check must list pending migration IDs without executing them.
        var pendingOutcome = await failingRunner.GetPendingMigrationIdsAsync(db.Database, MigrationScope.StudyDatabase);
        Assert.True(pendingOutcome.IsSuccess);
        Assert.Equal(ExpectedPendingTxFail, pendingOutcome.Value);
    }

    [Fact]
    public async Task MigrationRunner_ReturnsExecutionFailed_WhenNonTransactionalStepThrowsUnhandledException()
    {
        var db = InMemoryMongoFactory.CreateDatabase();
        var throwingStep = new DelegateMigrationStep(
            "0001_Explode",
            "Exploding DDL step",
            "chk-explode",
            _ => throw new InvalidOperationException("Simulated index creation failure."));

        var runner = new MongoDatabaseMigrationRunner(
            new[] { throwingStep },
            NullLogger<MongoDatabaseMigrationRunner>.Instance);

        var outcome = await runner.RunAsync(db.Database, MigrationScope.ControlPlane);

        Assert.True(outcome.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.ExecutionFailed, outcome.Error.Code);
        Assert.Equal("0001_Explode", outcome.Error.MigrationId);
        Assert.Contains("Simulated index creation failure.", outcome.Error.Message, StringComparison.Ordinal);
        Assert.Empty(db.GetStore<SystemMigrationRecord>(MongoSystemCollections.SystemMigrations));
    }

    [Fact]
    public async Task MigrationRunner_ReturnsTransactionAborted_EvenWhenAbortThrowsSecondaryException()
    {
        var db = InMemoryMongoFactory.CreateDatabase();
        db.ThrowOnAbort = true;
        var failStep = new TransactionalMigrationStep("0002_TxAbortFail", MigrationScope.StudyDatabase, shouldFail: true);

        var runner = new MongoDatabaseMigrationRunner(
            new[] { failStep },
            NullLogger<MongoDatabaseMigrationRunner>.Instance);

        var outcome = await runner.RunAsync(db.Database, MigrationScope.StudyDatabase);

        Assert.True(outcome.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.TransactionAborted, outcome.Error.Code);
        Assert.Equal("0002_TxAbortFail", outcome.Error.MigrationId);
        Assert.Contains("Simulated mid-transaction failure", outcome.Error.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task SeedRunner_ReturnsSeedExecutionFailed_WhenSeederThrowsUnhandledException()
    {
        var db = InMemoryMongoFactory.CreateDatabase();
        var throwingSeeder = new DelegateSeeder(
            "sys-explode",
            SeedTier.SystemBootstrap,
            1,
            true,
            _ => throw new TimeoutException("Simulated seed write timeout."));

        var runner = new MongoDataSeedRunner(
            new[] { throwingSeeder },
            NullLogger<MongoDataSeedRunner>.Instance);

        var outcome = await runner.RunAsync(db.Database, isDevelopment: false, environmentName: "Production");

        Assert.True(outcome.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.SeedExecutionFailed, outcome.Error.Code);
        Assert.Equal("sys-explode", outcome.Error.SeederId);
        Assert.Contains("Simulated seed write timeout.", outcome.Error.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task MigrationRunner_PreCreatesTargetCollections_BeforeStartingTransaction()
    {
        var db = InMemoryMongoFactory.CreateDatabase();
        var step = new TargetCollectionsTransactionalStep(
            "0004_TxWithTargets",
            MigrationScope.StudyDatabase,
            ExpectedTxTargets);

        var runner = new MongoDatabaseMigrationRunner(
            new[] { step },
            NullLogger<MongoDatabaseMigrationRunner>.Instance);

        var outcome = await runner.RunAsync(db.Database, MigrationScope.StudyDatabase);

        Assert.True(outcome.IsSuccess);
        Assert.Contains(MongoSystemCollections.SystemMigrations, db.CreatedCollections);
        Assert.Contains("crf_entries", db.CreatedCollections);
        Assert.Contains("subject_visits", db.CreatedCollections);
        Assert.Equal(1, db.CommitCount);

        var startTxIdx = db.OperationLog.IndexOf("StartTransaction");
        Assert.True(startTxIdx > 0);
        Assert.True(db.OperationLog.IndexOf($"CreateCollection:{MongoSystemCollections.SystemMigrations}") < startTxIdx);
        Assert.True(db.OperationLog.IndexOf("CreateCollection:crf_entries") < startTxIdx);
        Assert.True(db.OperationLog.IndexOf("CreateCollection:subject_visits") < startTxIdx);
    }

    [Fact]
    public async Task MigrationRunner_FailsFast_WhenTransactionalStepOmitsSessionOverload()
    {
        var db = InMemoryMongoFactory.CreateDatabase();
        var nonSessionStep = new MissingSessionOverrideStep("0005_MissingSession", MigrationScope.StudyDatabase);

        var runner = new MongoDatabaseMigrationRunner(
            new[] { nonSessionStep },
            NullLogger<MongoDatabaseMigrationRunner>.Instance);

        var outcome = await runner.RunAsync(db.Database, MigrationScope.StudyDatabase);

        Assert.True(outcome.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.TransactionAborted, outcome.Error.Code);
        Assert.Equal(1, db.AbortCount);
        Assert.Equal(0, db.CommitCount);
        Assert.False(nonSessionStep.NonSessionExecuted);
    }

    [Fact]
    public async Task SeedRunner_RejectsContradictoryIsDevelopmentFlagInProduction()
    {
        var db = InMemoryMongoFactory.CreateDatabase();
        var devExecuted = false;
        var devSeeder = new DelegateSeeder("dev-sneaky", SeedTier.DevelopmentFixture, 1, true, _ =>
        {
            devExecuted = true;
            return new SeedStepResult("dev-sneaky", SeedTier.DevelopmentFixture, true, "Should never run");
        });

        var runner = new MongoDataSeedRunner(
            new[] { devSeeder },
            NullLogger<MongoDataSeedRunner>.Instance);

        var outcome = await runner.RunAsync(db.Database, isDevelopment: true, environmentName: "Production");

        Assert.True(outcome.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.SeedExecutionFailed, outcome.Error.Code);
        Assert.False(devExecuted);
    }

    private sealed class MissingSessionOverrideStep(string id, MigrationScope scope) : IDatabaseMigrationStep
    {
        public string MigrationId => id;
        public string Description => id;
        public string Checksum => id;
        public MigrationScope Scope => scope;
        public bool RequiresTransaction => true;
        public bool NonSessionExecuted { get; private set; }

        public Task ExecuteAsync(IMongoDatabase database, CancellationToken cancellationToken = default)
        {
            NonSessionExecuted = true;
            return Task.CompletedTask;
        }
    }

    private sealed class TargetCollectionsTransactionalStep(
        string id,
        MigrationScope scope,
        IReadOnlyList<string> targetCollections) : IDatabaseMigrationStep
    {
        public string MigrationId => id;
        public string Description => id;
        public string Checksum => id;
        public MigrationScope Scope => scope;
        public bool RequiresTransaction => true;
        public IReadOnlyList<string> TargetCollections => targetCollections;

        public Task ExecuteAsync(IMongoDatabase database, CancellationToken cancellationToken = default) =>
            Task.CompletedTask;

        public Task ExecuteAsync(IMongoDatabase database, IClientSessionHandle session, CancellationToken cancellationToken = default) =>
            Task.CompletedTask;
    }

    private sealed class TransactionalMigrationStep(string id, MigrationScope scope, bool shouldFail) : IDatabaseMigrationStep
    {
        public string MigrationId => id;
        public string Description => id;
        public string Checksum => id;
        public MigrationScope Scope => scope;
        public bool RequiresTransaction => true;

        public Task ExecuteAsync(IMongoDatabase database, CancellationToken cancellationToken = default) =>
            Task.CompletedTask;

        public Task ExecuteAsync(IMongoDatabase database, IClientSessionHandle session, CancellationToken cancellationToken = default)
        {
            if (shouldFail)
            {
                throw new InvalidOperationException("Simulated mid-transaction failure");
            }
            return Task.CompletedTask;
        }
    }

    private sealed class DelegateMigrationStep(
        string id,
        string description,
        string checksum,
        Func<IMongoDatabase, Task> action) : IDatabaseMigrationStep
    {
        public string MigrationId => id;
        public string Description => description;
        public string Checksum => checksum;
        public Task ExecuteAsync(IMongoDatabase database, CancellationToken cancellationToken = default) => action(database);
    }

    private sealed class DelegateSeeder(
        string id,
        SeedTier tier,
        int order,
        bool shouldRun,
        Func<IMongoDatabase, SeedStepResult> action) : IDataSeeder
    {
        public string SeederId => id;
        public SeedTier Tier => tier;
        public int Order => order;
        public Task<bool> ShouldRunAsync(IMongoDatabase database, CancellationToken cancellationToken = default) =>
            Task.FromResult(shouldRun);
        public Task<Result<SeedStepResult, SeedError>> SeedAsync(IMongoDatabase database, CancellationToken cancellationToken = default) =>
            Task.FromResult(Result<SeedStepResult, SeedError>.Success(action(database)));
    }

    internal static class InMemoryMongoFactory
    {
        public static InMemoryDatabaseHandle CreateDatabase()
        {
            var stores = new ConcurrentDictionary<string, object>(StringComparer.Ordinal);
            var handle = new InMemoryDatabaseHandle(stores);
            var proxy = DispatchProxy.Create<IMongoDatabase, DatabaseProxy>();
            ((DatabaseProxy)(object)proxy).Stores = stores;
            ((DatabaseProxy)(object)proxy).Handle = handle;
            handle.SetDatabase(proxy);
            return handle;
        }

        public sealed class InMemoryDatabaseHandle(ConcurrentDictionary<string, object> stores)
        {
            public IMongoDatabase Database { get; private set; } = default!;
            public int CommitCount { get; set; }
            public int AbortCount { get; set; }
            public bool ThrowOnAbort { get; set; }
            public List<string> CreatedCollections { get; } = new();
            public List<string> OperationLog { get; } = new();
            internal void SetDatabase(IMongoDatabase db) => Database = db;

            public List<T> GetStore<T>(string collectionName) =>
                (List<T>)stores.GetOrAdd(collectionName, _ => new List<T>());
        }

#pragma warning disable CA1852
        public class DatabaseProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public ConcurrentDictionary<string, object> Stores { get; set; } = new();
            public InMemoryDatabaseHandle Handle { get; set; } = default!;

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
                    IEnumerable<string> names = Handle.CreatedCollections
                        .Concat(Stores
                            .Where(kvp => kvp.Value is System.Collections.ICollection { Count: > 0 })
                            .Select(kvp => kvp.Key))
                        .Distinct(StringComparer.Ordinal);

                    if (args?[0] is ListCollectionNamesOptions opts && opts.Filter is not null)
                    {
                        var rendered = opts.Filter.Render(
                            new RenderArgs<BsonDocument>(
                                MongoDB.Bson.Serialization.BsonSerializer.SerializerRegistry.GetSerializer<BsonDocument>(),
                                MongoDB.Bson.Serialization.BsonSerializer.SerializerRegistry));
                        if (rendered.TryGetValue("name", out var targetName) && targetName.IsString)
                        {
                            names = names.Where(n => string.Equals(n, targetName.AsString, StringComparison.Ordinal));
                        }
                    }

                    IAsyncCursor<string> cursor = new InMemoryCursor<string>(names.ToList());
                    return Task.FromResult(cursor);
                }

                if (targetMethod?.Name == nameof(IMongoDatabase.CreateCollectionAsync))
                {
                    var name = (string)args![0]!;
                    Stores.TryAdd(name, new List<SystemMigrationRecord>());
                    Handle.CreatedCollections.Add(name);
                    Handle.OperationLog.Add($"CreateCollection:{name}");
                    return Task.CompletedTask;
                }

                if (targetMethod?.Name == nameof(IMongoDatabase.GetCollection))
                {
                    var docType = targetMethod.GetGenericArguments()[0];
                    var collectionName = (string)args![0]!;
                    var store = Stores.GetOrAdd(
                        collectionName,
                        _ => Activator.CreateInstance(typeof(List<>).MakeGenericType(docType))!);

                    var createProxyMethod = typeof(DatabaseProxy)
                        .GetMethod(nameof(CreateCollectionProxy), BindingFlags.NonPublic | BindingFlags.Static)!
                        .MakeGenericMethod(docType);

                    return createProxyMethod.Invoke(null, new[] { store });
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
        public class ClientProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public InMemoryDatabaseHandle Handle { get; set; } = default!;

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
            public InMemoryDatabaseHandle Handle { get; set; } = default!;

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args) =>
                targetMethod?.Name switch
                {
                    nameof(IClientSessionHandle.StartTransaction) => RecordStart(),
                    nameof(IClientSessionHandle.CommitTransactionAsync) => RecordCommit(),
                    nameof(IClientSessionHandle.AbortTransactionAsync) => RecordAbort(),
                    nameof(IDisposable.Dispose) => null,
                    _ => throw new NotSupportedException($"IClientSessionHandle.{targetMethod?.Name} is not stubbed.")
                };

            private object? RecordStart()
            {
                Handle.OperationLog.Add("StartTransaction");
                return null;
            }

            private Task RecordCommit()
            {
                Handle.OperationLog.Add("CommitTransaction");
                Handle.CommitCount++;
                return Task.CompletedTask;
            }

            private Task RecordAbort()
            {
                if (Handle.ThrowOnAbort)
                {
                    throw new InvalidOperationException("Simulated secondary error during AbortTransactionAsync.");
                }

                Handle.AbortCount++;
                return Task.CompletedTask;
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
                        var item = args![0] is IClientSessionHandle ? (T)args[1]! : (T)args[0]!;
                        Store.Add(item);
                        return Task.CompletedTask;

                    case nameof(IMongoCollection<T>.ReplaceOneAsync):
                        var replacement = (T)args![1]!;
                        if (replacement is SystemSeedRecord seedRecord)
                        {
                            Store.RemoveAll(x => x is SystemSeedRecord existing && existing.SeederId == seedRecord.SeederId);
                        }
                        Store.Add(replacement);
                        return Task.FromResult<ReplaceOneResult>(new AcknowledgedReplaceOneResult());

                    case nameof(IMongoCollection<T>.FindAsync):
                        IAsyncCursor<T> cursor = new InMemoryCursor<T>(Store.ToList());
                        return Task.FromResult(cursor);

                    default:
                        throw new NotSupportedException($"IMongoCollection.{targetMethod?.Name} is not stubbed.");
                }
            }
        }

        private sealed class AcknowledgedReplaceOneResult : ReplaceOneResult
        {
            public override bool IsAcknowledged => true;
            public override bool IsModifiedCountAvailable => true;
            public override long MatchedCount => 1;
            public override long ModifiedCount => 1;
            public override MongoDB.Bson.BsonValue? UpsertedId => null;
        }

        private sealed class InMemoryCursor<T>(IReadOnlyList<T> items) : IAsyncCursor<T>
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
