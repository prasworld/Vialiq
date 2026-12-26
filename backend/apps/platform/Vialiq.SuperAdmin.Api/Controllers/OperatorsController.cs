namespace Vialiq.SuperAdmin.Api.Controllers;

using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using Vialiq.Core.Constants;
using Vialiq.Platform.Core.Constants;
using Vialiq.Platform.Core.Entities;
using Vialiq.SuperAdmin.Api.Services;

public sealed record PlatformOperatorDto(
    string Id,
    string Email,
    string DisplayName,
    string Role,
    string Status,
    bool IsAlpha,
    bool MfaRequired,
    bool MfaEnrolled,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc,
    DateTime? ActivatedAtUtc,
    DateTime? LastLoginAtUtc);

public sealed record UpdateOperatorProfileRequest(string DisplayName);

[Authorize]
[ApiController]
[Route("api/v1/[controller]")]
public sealed class OperatorsController : ControllerBase
{
    private readonly IControlPlaneDatabaseProvider _dbProvider;
    private readonly IControlPlaneAuditService _auditService;

    public OperatorsController(
        IControlPlaneDatabaseProvider dbProvider,
        IControlPlaneAuditService auditService)
    {
        _dbProvider = dbProvider;
        _auditService = auditService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<PlatformOperatorDto>>> GetOperators(
        CancellationToken cancellationToken)
    {
        var db = await _dbProvider.GetControlPlaneDatabaseAsync(cancellationToken).ConfigureAwait(false);
        var collection = db.GetCollection<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators);

        var entities = await collection
            .Find(FilterDefinition<PlatformOperatorEntity>.Empty)
            .SortByDescending(o => o.IsAlpha)
            .ThenBy(o => o.CreatedAtUtc)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);

        return Ok(entities.Select(ToDto).ToArray());
    }

    [Authorize(Roles = $"{PlatformOperatorRoles.AlphaAdmin},{PlatformOperatorRoles.Operator}")]
    [HttpPatch("{id}")]
    public async Task<ActionResult<PlatformOperatorDto>> UpdateProfile(
        string id,
        [FromBody] UpdateOperatorProfileRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.DisplayName))
        {
            return BadRequest(new
            {
                code = ControlPlaneConstants.AuthErrorCodes.ValidationError,
                message = ControlPlaneConstants.AuthErrorMessages.IdentifierRequired
            });
        }

        var db = await _dbProvider.GetControlPlaneDatabaseAsync(cancellationToken).ConfigureAwait(false);
        var collection = db.GetCollection<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators);

        var existing = await collection
            .Find(Builders<PlatformOperatorEntity>.Filter.Eq(o => o.Id, id))
            .FirstOrDefaultAsync(cancellationToken)
            .ConfigureAwait(false);

        if (existing is null)
        {
            return NotFound();
        }

        var trimmedDisplayName = request.DisplayName.Trim();
        if (string.Equals(existing.DisplayName, trimmedDisplayName, StringComparison.Ordinal))
        {
            return Ok(ToDto(existing));
        }

        var updated = await collection
            .FindOneAndUpdateAsync(
                Builders<PlatformOperatorEntity>.Filter.Eq(o => o.Id, id),
                Builders<PlatformOperatorEntity>.Update
                    .Set(o => o.DisplayName, trimmedDisplayName)
                    .Set(o => o.UpdatedAtUtc, DateTime.UtcNow),
                new FindOneAndUpdateOptions<PlatformOperatorEntity> { ReturnDocument = ReturnDocument.After },
                cancellationToken)
            .ConfigureAwait(false);

        if (updated is null)
        {
            return NotFound();
        }

        var actorId = User.FindFirst(ControlPlaneConstants.Jwt.ClaimSub)?.Value;
        if (string.IsNullOrWhiteSpace(actorId))
        {
            actorId = updated.Id;
        }

        await _auditService.AppendAsync(
            ControlPlaneConstants.AuditEvents.OperatorUpdated,
            actorId,
            updated.Id,
            ControlPlaneConstants.AuditReasons.OperatorUpdated,
            $"displayName={updated.DisplayName}",
            cancellationToken).ConfigureAwait(false);

        return Ok(ToDto(updated));
    }

    private static PlatformOperatorDto ToDto(PlatformOperatorEntity o) =>
        new(
            o.Id,
            o.Email,
            o.DisplayName,
            o.Role,
            o.Status,
            o.IsAlpha,
            o.MfaRequired,
            o.MfaEnrolled,
            o.CreatedAtUtc,
            o.UpdatedAtUtc,
            o.ActivatedAtUtc,
            o.LastLoginAtUtc);
}
