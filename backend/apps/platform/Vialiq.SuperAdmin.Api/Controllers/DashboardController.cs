namespace Vialiq.SuperAdmin.Api.Controllers;

using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using MongoDB.Driver;
using Vialiq.Core.Constants;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;
using Vialiq.Platform.Core.Constants;
using Vialiq.Platform.Core.Entities;

public sealed record ControlPlaneDashboardSummaryDto(
    string DatabaseName,
    long OperatorCount,
    long ActiveOperatorCount,
    long PendingOperatorCount,
    long AuditEventCount,
    string AlphaStatus);

[Authorize]
[ApiController]
[Route("api/v1/[controller]")]
public sealed class DashboardController : ControllerBase
{
    private readonly IConnectionPoolManager _connectionPoolManager;
    private readonly IOptions<MongoMultiClusterOptions> _mongoOptions;

    public DashboardController(
        IConnectionPoolManager connectionPoolManager,
        IOptions<MongoMultiClusterOptions> mongoOptions)
    {
        _connectionPoolManager = connectionPoolManager;
        _mongoOptions = mongoOptions;
    }

    [HttpGet("[action]")]
    public async Task<ActionResult<ControlPlaneDashboardSummaryDto>> Summary(
        CancellationToken cancellationToken)
    {
        var client = await _connectionPoolManager
            .GetAdminClusterClientAsync(cancellationToken)
            .ConfigureAwait(false);

        var dbName = string.IsNullOrWhiteSpace(_mongoOptions.Value.Admin.DefaultDatabaseName)
            ? MongoClusterConstants.DatabaseNames.ControlPlane
            : _mongoOptions.Value.Admin.DefaultDatabaseName;

        var db = client.GetDatabase(dbName);
        var operators = db.GetCollection<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators);
        var audit = db.GetCollection<ControlPlaneAuditEntry>(MongoSystemCollections.ControlPlaneAudit);

        var operatorCount = await operators
            .CountDocumentsAsync(FilterDefinition<PlatformOperatorEntity>.Empty, cancellationToken: cancellationToken)
            .ConfigureAwait(false);
        var activeCount = await operators
            .CountDocumentsAsync(
                Builders<PlatformOperatorEntity>.Filter.Eq(o => o.Status, PlatformOperatorStatuses.Active),
                cancellationToken: cancellationToken)
            .ConfigureAwait(false);
        var pendingCount = await operators
            .CountDocumentsAsync(
                Builders<PlatformOperatorEntity>.Filter.Eq(o => o.Status, PlatformOperatorStatuses.PendingActivation),
                cancellationToken: cancellationToken)
            .ConfigureAwait(false);
        var auditCount = await audit
            .CountDocumentsAsync(FilterDefinition<ControlPlaneAuditEntry>.Empty, cancellationToken: cancellationToken)
            .ConfigureAwait(false);
        var alpha = await operators
            .Find(Builders<PlatformOperatorEntity>.Filter.Eq(o => o.IsAlpha, true))
            .FirstOrDefaultAsync(cancellationToken)
            .ConfigureAwait(false);

        return Ok(new ControlPlaneDashboardSummaryDto(
            dbName,
            operatorCount,
            activeCount,
            pendingCount,
            auditCount,
            alpha?.Status ?? ControlPlaneConstants.StatusFallbacks.Uninitialized));
    }
}
