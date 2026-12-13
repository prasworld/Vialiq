namespace Vialiq.SuperAdmin.Api.Services;

using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Options;
using MongoDB.Driver;
using Vialiq.Core.Constants;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;
using Vialiq.Platform.Core.Security;

public interface IControlPlaneDatabaseProvider
{
    Task<IMongoDatabase> GetControlPlaneDatabaseAsync(CancellationToken cancellationToken = default);
}

public interface IControlPlaneAuditService
{
    Task AppendAsync(
        string eventType,
        string actorId,
        string targetEntityId,
        string reasonForChange,
        string details,
        CancellationToken cancellationToken = default);
}

public sealed class ControlPlaneDatabaseProvider : IControlPlaneDatabaseProvider
{
    private readonly IConnectionPoolManager _connectionPoolManager;
    private readonly IOptions<MongoMultiClusterOptions> _mongoOptions;

    public ControlPlaneDatabaseProvider(
        IConnectionPoolManager connectionPoolManager,
        IOptions<MongoMultiClusterOptions> mongoOptions)
    {
        _connectionPoolManager = connectionPoolManager;
        _mongoOptions = mongoOptions;
    }

    public async Task<IMongoDatabase> GetControlPlaneDatabaseAsync(CancellationToken cancellationToken = default)
    {
        var client = await _connectionPoolManager
            .GetAdminClusterClientAsync(cancellationToken)
            .ConfigureAwait(false);

        var dbName = string.IsNullOrWhiteSpace(_mongoOptions.Value.Admin.DefaultDatabaseName)
            ? MongoClusterConstants.DatabaseNames.ControlPlane
            : _mongoOptions.Value.Admin.DefaultDatabaseName;

        return client.GetDatabase(dbName);
    }
}

public sealed class ControlPlaneAuditService : IControlPlaneAuditService
{
    private readonly IControlPlaneDatabaseProvider _dbProvider;

    public ControlPlaneAuditService(IControlPlaneDatabaseProvider dbProvider)
    {
        _dbProvider = dbProvider;
    }

    public async Task AppendAsync(
        string eventType,
        string actorId,
        string targetEntityId,
        string reasonForChange,
        string details,
        CancellationToken cancellationToken = default)
    {
        var db = await _dbProvider.GetControlPlaneDatabaseAsync(cancellationToken).ConfigureAwait(false);
        await ControlPlaneAuditWriter
            .AppendAsync(db, eventType, actorId, targetEntityId, reasonForChange, details, cancellationToken)
            .ConfigureAwait(false);
    }
}
