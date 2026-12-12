namespace Vialiq.SuperAdmin.Api.Controllers;

using System;
using System.Collections.Generic;
using System.Linq;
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

public sealed record ControlPlaneAuditDto(
    string Id,
    string EventType,
    string ActorId,
    string TargetEntityId,
    string ReasonForChange,
    string Details,
    string PreviousHash,
    string EntryHash,
    DateTime TimestampUtc);

[Authorize]
[ApiController]
[Route("api/v1/[controller]")]
public sealed class AuditController : ControllerBase
{
    private readonly IConnectionPoolManager _connectionPoolManager;
    private readonly IOptions<MongoMultiClusterOptions> _mongoOptions;

    public AuditController(
        IConnectionPoolManager connectionPoolManager,
        IOptions<MongoMultiClusterOptions> mongoOptions)
    {
        _connectionPoolManager = connectionPoolManager;
        _mongoOptions = mongoOptions;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ControlPlaneAuditDto>>> GetAuditLogs(
        [FromQuery] int limit = 50,
        CancellationToken cancellationToken = default)
    {
        var boundedLimit = Math.Clamp(limit, 1, 200);
        var client = await _connectionPoolManager
            .GetAdminClusterClientAsync(cancellationToken)
            .ConfigureAwait(false);

        var dbName = string.IsNullOrWhiteSpace(_mongoOptions.Value.Admin.DefaultDatabaseName)
            ? MongoClusterConstants.DatabaseNames.ControlPlane
            : _mongoOptions.Value.Admin.DefaultDatabaseName;

        var collection = client
            .GetDatabase(dbName)
            .GetCollection<ControlPlaneAuditEntry>(MongoSystemCollections.ControlPlaneAudit);

        var entries = await collection
            .Find(FilterDefinition<ControlPlaneAuditEntry>.Empty)
            .SortByDescending(a => a.TimestampUtc)
            .Limit(boundedLimit)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);

        var dtos = entries
            .Select(a => new ControlPlaneAuditDto(
                a.Id,
                a.EventType,
                a.ActorId,
                a.TargetEntityId,
                a.ReasonForChange,
                a.Details,
                a.PreviousHash,
                a.EntryHash,
                a.TimestampUtc))
            .ToArray();

        return Ok(dtos);
    }
}
