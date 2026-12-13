namespace Vialiq.Migrator.Tests.Integration;

using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;
using Vialiq.Core.Constants;
using Vialiq.Core.Entities;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;
using Vialiq.Infrastructure.Data;
using Vialiq.Migrator.Bootstrap;
using Vialiq.Platform.Core.Options;
using Vialiq.Platform.Core.Security;
using Xunit;

/// <summary>
/// Live integration tests against the local 3-node Docker MongoDB topology:
/// <c>rs-admin</c> (27017), <c>rs-dev</c> (27027), and <c>rs-prod</c> (27037).
/// Uses ephemeral uniquely named databases and cleans them up on disposal.
/// </summary>
[Trait("Category", "Integration")]
public sealed class ThreeNodeLiveMongoIntegrationTests : IAsyncLifetime, IAsyncDisposable
{
    private const string AdminConn = "mongodb://localhost:27017/?replicaSet=rs-admin&directConnection=true";
    private const string DevConn = "mongodb://localhost:27027/?replicaSet=rs-dev&directConnection=true";
    private const string ProdConn = "mongodb://localhost:27037/?replicaSet=rs-prod&directConnection=true";

    private readonly string _suffix = Guid.NewGuid().ToString("N")[..8];
    private string ControlPlaneDbName => $"vialiq_it_cp_{_suffix}";
    private string DevStudyDbName => $"vialiq_it_study_dev_{_suffix}";
    private string ProdStudyDbName => $"vialiq_it_study_prod_{_suffix}";

    private MongoConnectionPoolManager _poolManager = default!;

    public Task InitializeAsync()
    {
        var options = new MongoMultiClusterOptions
        {
            Admin = new MongoClusterEndpointOptions
            {
                ConnectionString = AdminConn,
                ReplicaSetName = MongoClusterConstants.CanonicalClusterIds.Admin,
                DefaultDatabaseName = ControlPlaneDbName
            },
            Dev = new MongoClusterEndpointOptions
            {
                ConnectionString = DevConn,
                ReplicaSetName = MongoClusterConstants.CanonicalClusterIds.Dev
            },
            Prod = new MongoClusterEndpointOptions
            {
                ConnectionString = ProdConn,
                ReplicaSetName = MongoClusterConstants.CanonicalClusterIds.Prod
            }
        };

        _poolManager = new MongoConnectionPoolManager(
            Options.Create(options),
            NullLogger<MongoConnectionPoolManager>.Instance);

        return Task.CompletedTask;
    }

    public async Task DisposeAsync()
    {
        var admin = await _poolManager.GetAdminClusterClientAsync();
        await admin.DropDatabaseAsync(ControlPlaneDbName);

        var dev = await _poolManager.GetDevClusterClientAsync();
        await dev.DropDatabaseAsync(DevStudyDbName);

        var prod = await _poolManager.GetProdClusterClientAsync();
        await prod.DropDatabaseAsync(ProdStudyDbName);

        await _poolManager.DisposeAsync();
    }

    ValueTask IAsyncDisposable.DisposeAsync() => new(DisposeAsync());

    [Fact]
    public async Task LiveThreeNode_ExecutesTransactions_DistributedLock_AndControlPlaneToStudyRollout()
    {
        var adminClient = await _poolManager.GetAdminClusterClientAsync();
        var controlPlaneDb = adminClient.GetDatabase(ControlPlaneDbName);
        await controlPlaneDb.RunCommandAsync<BsonDocument>(new BsonDocument("ping", 1));

        // 1. Distributed lock acquisition, background renewal past initial TTL, contention, and fencing on loss.
        var distributedLock = new MongoMigrationDistributedLock(NullLogger<MongoMigrationDistributedLock>.Instance);
        var lease1 = await distributedLock.AcquireAsync(
            controlPlaneDb,
            MigrationConstants.LockDefaults.ControlPlaneLockId,
            "it-owner-1",
            TimeSpan.FromMilliseconds(900));

        Assert.True(lease1.IsSuccess);

        // Wait longer than initial 900ms TTL; background PeriodicTimer (every ~300ms) keeps lease alive.
        await Task.Delay(1200);
        Assert.False(lease1.Value.LeaseLostToken.IsCancellationRequested);

        var contended = await distributedLock.AcquireAsync(
            controlPlaneDb,
            MigrationConstants.LockDefaults.ControlPlaneLockId,
            "it-owner-2",
            TimeSpan.FromMinutes(2));

        Assert.True(contended.IsFailure);
        Assert.Equal(MigrationConstants.ErrorCodes.LockHeld, contended.Error.Code);

        // Simulate external steal/removal; next renewal tick cancels LeaseLostToken for zombie fencing.
        await controlPlaneDb.GetCollection<MigrationLockRecord>(MongoSystemCollections.MigrationLocks)
            .DeleteManyAsync(FilterDefinition<MigrationLockRecord>.Empty);
        await Task.Delay(450);
        Assert.True(lease1.Value.LeaseLostToken.IsCancellationRequested);

        await lease1.Value.DisposeAsync();

        // 2. Register 1 Dev study (rs-dev) and 1 Prod study (rs-prod) in ephemeral control plane.
        await controlPlaneDb.GetCollection<StudyRegistryEntity>(MongoSystemCollections.StudyRegistry)
            .InsertManyAsync(new[]
            {
                new StudyRegistryEntity
                {
                    StudyId = "it-001-dev",
                    TenantId = "ten-it",
                    ClusterId = MongoClusterConstants.CanonicalClusterIds.Dev,
                    DatabaseName = DevStudyDbName,
                    Zone = "DEV",
                    IsActive = true
                },
                new StudyRegistryEntity
                {
                    StudyId = "it-002-prod",
                    TenantId = "ten-it",
                    ClusterId = MongoClusterConstants.CanonicalClusterIds.Prod,
                    DatabaseName = ProdStudyDbName,
                    Zone = "PROD",
                    IsActive = true
                }
            });

        // Study DBs start completely empty; LiveTransactionalStudyProbeStep.TargetCollections
        // relies on MongoDatabaseMigrationRunner to pre-create "it_tx_probe" before StartTransaction().
        var devClient = await _poolManager.GetDevClusterClientAsync();
        var prodClient = await _poolManager.GetProdClusterClientAsync();

        var steps = new IDatabaseMigrationStep[]
        {
            new ControlPlaneIndexesMigrationStep(),
            new ControlPlaneOrchestrationIndexesMigrationStep(),
            new ControlPlaneLockIndexesMigrationStep(),
            new LiveTransactionalStudyProbeStep()
        };

        var seeders = new IDataSeeder[]
        {
            new AlphaSuperAdminSeeder(
                Options.Create(new AlphaBootstrapOptions
                {
                    AlphaEmail = "it-alpha@vialiq.local",
                    AlphaPassword = "VialiqAlpha2026!"
                }),
                new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>()).Build(),
                new StubHostEnvironment(Environments.Development),
                new Pbkdf2PasswordHasher(),
                new ActivationTokenDispatcher(
                    Options.Create(new AlphaBootstrapOptions()),
                    new ConfigurationBuilder().Build(),
                    new StubHostEnvironment(Environments.Development),
                    NullLogger<ActivationTokenDispatcher>.Instance),
                NullLogger<AlphaSuperAdminSeeder>.Instance)
        };

        var runner = new ControlPlaneBootstrapRunner(
            _poolManager,
            new MongoDatabaseMigrationRunner(steps, NullLogger<MongoDatabaseMigrationRunner>.Instance),
            new MongoDataSeedRunner(seeders, NullLogger<MongoDataSeedRunner>.Instance),
            distributedLock,
            seeders,
            new StubHostEnvironment(Environments.Development),
            Options.Create(new AlphaBootstrapOptions { RunOnStartup = true }),
            Options.Create(new MongoMultiClusterOptions()),
            NullLogger<ControlPlaneBootstrapRunner>.Instance);

        var outcome = await runner.ExecuteOrchestratedRunAsync(controlPlaneDb);

        Assert.True(outcome.IsSuccess, outcome.IsFailure ? outcome.Error.Message : string.Empty);
        Assert.Equal(2, outcome.Value.StudiesCompleted);

        var status = await ControlPlaneBootstrapRunner.GetRunStatusAsync(controlPlaneDb, outcome.Value.RunId);
        Assert.True(status.IsSuccess);
        Assert.Equal(MigrationConstants.RunStatuses.Completed, status.Value.Status);
        Assert.True(status.Value.ControlPlaneCompleted);
        Assert.Equal(2, status.Value.Targets.Count);

        // Verify transactional probe document committed on both rs-dev and rs-prod.
        var devProbeCount = await devClient.GetDatabase(DevStudyDbName)
            .GetCollection<BsonDocument>("it_tx_probe")
            .CountDocumentsAsync(FilterDefinition<BsonDocument>.Empty);
        var prodProbeCount = await prodClient.GetDatabase(ProdStudyDbName)
            .GetCollection<BsonDocument>("it_tx_probe")
            .CountDocumentsAsync(FilterDefinition<BsonDocument>.Empty);

        Assert.Equal(1, devProbeCount);
        Assert.Equal(1, prodProbeCount);
    }

    private sealed class LiveTransactionalStudyProbeStep : IDatabaseMigrationStep
    {
        private static readonly string[] ProbeCollections = { "it_tx_probe" };

        public string MigrationId => "0001_LiveTxProbe";
        public string Description => "Verifies ACID session transaction across Dev and Prod study DBs.";
        public string Checksum => "live-tx-probe-v1";
        public MigrationScope Scope => MigrationScope.StudyDatabase;
        public bool RequiresTransaction => true;
        public IReadOnlyList<string> TargetCollections => ProbeCollections;

        public Task ExecuteAsync(IMongoDatabase database, CancellationToken cancellationToken = default) =>
            Task.CompletedTask;

        public Task ExecuteAsync(
            IMongoDatabase database,
            IClientSessionHandle session,
            CancellationToken cancellationToken = default) =>
            database.GetCollection<BsonDocument>("it_tx_probe")
                .InsertOneAsync(session, new BsonDocument("probe", "ok"), cancellationToken: cancellationToken);
    }

    private sealed class StubHostEnvironment(string environmentName) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = environmentName;
        public string ApplicationName { get; set; } = "Vialiq.Migrator";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }
}
