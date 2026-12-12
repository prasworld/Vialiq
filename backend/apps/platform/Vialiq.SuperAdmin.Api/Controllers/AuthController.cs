namespace Vialiq.SuperAdmin.Api.Controllers;

using System;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Constants;
using Vialiq.Platform.Core.Constants;
using Vialiq.Platform.Core.Entities;
using Vialiq.Platform.Core.Models;
using Vialiq.Platform.Core.Security;
using Vialiq.SuperAdmin.Api.Services;

public sealed record AuthDiscoveryRequest(string Identifier);

public sealed record AuthDiscoveryResponse(
    string AuthMode,
    string? TenantSlug,
    string? TenantDisplayName,
    string? IdpName,
    string? SsoRedirectUrl,
    bool RequiresMfa,
    string NormalizedIdentifier);

public sealed record ActivateOperatorRequest(
    string Email,
    string ActivationToken,
    string Password,
    string? DisplayName = null);

public sealed record LoginTokenRequest(
    string Username,
    string Password,
    string? TotpCode = null);

public sealed record AuthUserDto(
    string Id,
    string Email,
    string Name,
    string[] Roles,
    string? TenantSlug);

public sealed record AuthSessionDto(
    string AccessToken,
    string? RefreshToken,
    long ExpiresAt,
    AuthUserDto User);

[ApiController]
[Route("api/v1/[controller]")]
public sealed class AuthController : ControllerBase
{
    private const int MaxFailedAttempts = 5;
    private const int MinPasswordLength = 12;
    private static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);

    private readonly IControlPlaneDatabaseProvider _dbProvider;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly IControlPlaneAuditService _auditService;

    public AuthController(
        IControlPlaneDatabaseProvider dbProvider,
        IPasswordHasher passwordHasher,
        IJwtTokenService jwtTokenService,
        IControlPlaneAuditService auditService)
    {
        _dbProvider = dbProvider;
        _passwordHasher = passwordHasher;
        _jwtTokenService = jwtTokenService;
        _auditService = auditService;
    }

    [HttpPost("[action]")]
    public async Task<ActionResult<AuthDiscoveryResponse>> Discovery(
        [FromBody] AuthDiscoveryRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Identifier))
        {
            return BadRequest(new
            {
                code = ControlPlaneConstants.AuthErrorCodes.ValidationError,
                message = ControlPlaneConstants.AuthErrorMessages.IdentifierRequired
            });
        }

        var normalizedUpper = request.Identifier.Trim().ToUpperInvariant();
        var normalizedLower = request.Identifier.Trim().ToLowerInvariant();

        var db = await _dbProvider.GetControlPlaneDatabaseAsync(cancellationToken).ConfigureAwait(false);
        var operators = db.GetCollection<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators);

        var op = await operators
            .Find(Builders<PlatformOperatorEntity>.Filter.Eq(o => o.NormalizedEmail, normalizedUpper))
            .FirstOrDefaultAsync(cancellationToken)
            .ConfigureAwait(false);

        var requiresMfa = op?.MfaEnrolled == true;
        return Ok(new AuthDiscoveryResponse(
            AuthMode: requiresMfa
                ? ControlPlaneConstants.AuthModes.DirectMfa
                : ControlPlaneConstants.AuthModes.DirectPassword,
            TenantSlug: null,
            TenantDisplayName: null,
            IdpName: null,
            SsoRedirectUrl: null,
            RequiresMfa: requiresMfa,
            NormalizedIdentifier: normalizedLower));
    }

    [HttpPost("[action]")]
    public async Task<ActionResult<AuthSessionDto>> Activate(
        [FromBody] ActivateOperatorRequest request,
        CancellationToken cancellationToken)
    {
        var outcome = await ActivatePipelineAsync(request, cancellationToken).ConfigureAwait(false);
        return outcome.Match<ActionResult<AuthSessionDto>>(
            session => Ok(session),
            error => StatusCode(error.HttpStatusCode, new { error.Code, error.Message }));
    }

    [HttpPost("[action]")]
    public async Task<ActionResult<AuthSessionDto>> Token(
        [FromBody] LoginTokenRequest request,
        CancellationToken cancellationToken)
    {
        var outcome = await LoginPipelineAsync(request, cancellationToken).ConfigureAwait(false);
        return outcome.Match<ActionResult<AuthSessionDto>>(
            session => Ok(session),
            error => StatusCode(error.HttpStatusCode, new { error.Code, error.Message }));
    }

    private async Task<Result<AuthSessionDto, AuthError>> ActivatePipelineAsync(
        ActivateOperatorRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Email) ||
            string.IsNullOrWhiteSpace(request.ActivationToken) ||
            string.IsNullOrWhiteSpace(request.Password))
        {
            return new AuthError(
                ControlPlaneConstants.AuthErrorCodes.ValidationError,
                ControlPlaneConstants.AuthErrorMessages.ActivationFieldsRequired,
                400);
        }

        if (request.Password.Length < MinPasswordLength)
        {
            return new AuthError(
                ControlPlaneConstants.AuthErrorCodes.ValidationError,
                ControlPlaneConstants.AuthErrorMessages.PasswordTooShort,
                400);
        }

        var db = await _dbProvider.GetControlPlaneDatabaseAsync(cancellationToken).ConfigureAwait(false);
        var operators = db.GetCollection<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators);

        var op = await operators
            .Find(Builders<PlatformOperatorEntity>.Filter.Eq(o => o.NormalizedEmail, request.Email.Trim().ToUpperInvariant()))
            .FirstOrDefaultAsync(cancellationToken)
            .ConfigureAwait(false);

        var validation = ValidateActivationEligibility(op, request.ActivationToken);
        if (validation.IsFailure)
        {
            return validation.Error;
        }

        var now = DateTime.UtcNow;
        var passwordHash = _passwordHasher.HashPassword(request.Password);
        var displayName = string.IsNullOrWhiteSpace(request.DisplayName)
            ? validation.Value.DisplayName
            : request.DisplayName.Trim();

        var updatedOp = validation.Value with
        {
            PasswordHash = passwordHash,
            DisplayName = displayName,
            Status = PlatformOperatorStatuses.Active,
            ActivatedAtUtc = now,
            UpdatedAtUtc = now,
            LastLoginAtUtc = now,
            ActivationTokenHash = null,
            ActivationTokenExpiresAtUtc = null
        };

        await operators
            .ReplaceOneAsync(
                Builders<PlatformOperatorEntity>.Filter.Eq(o => o.Id, updatedOp.Id),
                updatedOp,
                cancellationToken: cancellationToken)
            .ConfigureAwait(false);

        await _auditService.AppendAsync(
            ControlPlaneConstants.AuditEvents.OperatorActivated,
            updatedOp.Email,
            updatedOp.Id,
            ControlPlaneConstants.AuditReasons.OperatorActivated,
            $"email={updatedOp.Email};role={updatedOp.Role}",
            cancellationToken).ConfigureAwait(false);

        return BuildSession(updatedOp);
    }

    private async Task<Result<AuthSessionDto, AuthError>> LoginPipelineAsync(
        LoginTokenRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
        {
            return new AuthError(
                ControlPlaneConstants.AuthErrorCodes.ValidationError,
                ControlPlaneConstants.AuthErrorMessages.CredentialsRequired,
                400);
        }

        var db = await _dbProvider.GetControlPlaneDatabaseAsync(cancellationToken).ConfigureAwait(false);
        var operators = db.GetCollection<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators);

        var op = await operators
            .Find(Builders<PlatformOperatorEntity>.Filter.Eq(o => o.NormalizedEmail, request.Username.Trim().ToUpperInvariant()))
            .FirstOrDefaultAsync(cancellationToken)
            .ConfigureAwait(false);

        if (op is null)
        {
            return new AuthError(
                ControlPlaneConstants.AuthErrorCodes.InvalidCredentials,
                ControlPlaneConstants.AuthErrorMessages.InvalidCredentials,
                401);
        }

        var now = DateTime.UtcNow;
        var accountCheck = ValidateAccountStatus(op, now);
        if (accountCheck.IsFailure)
        {
            return accountCheck.Error;
        }

        var verifyResult = string.IsNullOrWhiteSpace(op.PasswordHash)
            ? Result<bool, AuthError>.Success(false)
            : _passwordHasher.VerifyPassword(request.Password, op.PasswordHash);

        if (verifyResult.IsFailure)
        {
            return verifyResult.Error;
        }

        if (!verifyResult.Value)
        {
            var nextFailures = op.FailedLoginAttempts + 1;
            var lockUntil = nextFailures >= MaxFailedAttempts ? now.Add(LockoutDuration) : (DateTime?)null;

            var failedOp = op with
            {
                FailedLoginAttempts = nextFailures,
                LockedUntilUtc = lockUntil,
                UpdatedAtUtc = now
            };

            await operators
                .ReplaceOneAsync(
                    Builders<PlatformOperatorEntity>.Filter.Eq(o => o.Id, op.Id),
                    failedOp,
                    cancellationToken: cancellationToken)
                .ConfigureAwait(false);

            await _auditService.AppendAsync(
                ControlPlaneConstants.AuditEvents.LoginFailed,
                op.Email,
                op.Id,
                ControlPlaneConstants.AuditReasons.LoginFailed,
                $"attempts={nextFailures};locked={lockUntil.HasValue}",
                cancellationToken).ConfigureAwait(false);

            return new AuthError(
                ControlPlaneConstants.AuthErrorCodes.InvalidCredentials,
                ControlPlaneConstants.AuthErrorMessages.InvalidCredentials,
                401);
        }

        var activeOp = op with
        {
            FailedLoginAttempts = 0,
            LockedUntilUtc = null,
            LastLoginAtUtc = now,
            UpdatedAtUtc = now
        };

        await operators
            .ReplaceOneAsync(
                Builders<PlatformOperatorEntity>.Filter.Eq(o => o.Id, activeOp.Id),
                activeOp,
                cancellationToken: cancellationToken)
            .ConfigureAwait(false);

        await _auditService.AppendAsync(
            ControlPlaneConstants.AuditEvents.LoginSucceeded,
            activeOp.Email,
            activeOp.Id,
            ControlPlaneConstants.AuditReasons.LoginSucceeded,
            $"role={activeOp.Role}",
            cancellationToken).ConfigureAwait(false);

        return BuildSession(activeOp);
    }

    private static Result<PlatformOperatorEntity, AuthError> ValidateActivationEligibility(
        PlatformOperatorEntity? op,
        string rawToken)
    {
        if (op is null || !string.Equals(op.Status, PlatformOperatorStatuses.PendingActivation, StringComparison.Ordinal))
        {
            return new AuthError(
                ControlPlaneConstants.AuthErrorCodes.ValidationError,
                ControlPlaneConstants.AuthErrorMessages.NotPendingActivation,
                400);
        }

        if (op.ActivationTokenExpiresAtUtc is null || op.ActivationTokenExpiresAtUtc < DateTime.UtcNow)
        {
            return new AuthError(
                ControlPlaneConstants.AuthErrorCodes.ActivationExpired,
                ControlPlaneConstants.AuthErrorMessages.ActivationExpired,
                400);
        }

        var providedHash = ComputeSha256Hex(rawToken.Trim());
        var expectedHash = op.ActivationTokenHash ?? string.Empty;
        if (providedHash.Length != expectedHash.Length ||
            !CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(providedHash), Encoding.UTF8.GetBytes(expectedHash)))
        {
            return new AuthError(
                ControlPlaneConstants.AuthErrorCodes.InvalidActivationToken,
                ControlPlaneConstants.AuthErrorMessages.InvalidActivationToken,
                401);
        }

        return op;
    }

    private static Result<PlatformOperatorEntity, AuthError> ValidateAccountStatus(
        PlatformOperatorEntity op,
        DateTime nowUtc) =>
        (op.LockedUntilUtc > nowUtc, op.Status) switch
        {
            (true, _) => new AuthError(ControlPlaneConstants.AuthErrorCodes.AccountLocked, ControlPlaneConstants.AuthErrorMessages.AccountLocked, 423),
            (false, PlatformOperatorStatuses.Active) => op,
            (false, PlatformOperatorStatuses.PendingActivation) => new AuthError(ControlPlaneConstants.AuthErrorCodes.AccountPendingActivation, ControlPlaneConstants.AuthErrorMessages.AccountPendingActivation, 403),
            _ => new AuthError(ControlPlaneConstants.AuthErrorCodes.AccountSuspended, ControlPlaneConstants.AuthErrorMessages.AccountSuspended, 403)
        };

    private AuthSessionDto BuildSession(PlatformOperatorEntity op)
    {
        var jwt = _jwtTokenService.IssueToken(op);
        return new AuthSessionDto(
            AccessToken: jwt.Token,
            RefreshToken: null,
            ExpiresAt: jwt.ExpiresAtUnixMs,
            User: new AuthUserDto(
                Id: op.Id,
                Email: op.Email,
                Name: op.DisplayName,
                Roles: new[] { op.Role },
                TenantSlug: null));
    }

    private static string ComputeSha256Hex(string input) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(input))).ToLowerInvariant();
}
