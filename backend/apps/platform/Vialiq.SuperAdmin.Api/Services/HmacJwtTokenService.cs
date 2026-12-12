namespace Vialiq.SuperAdmin.Api.Services;

using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Vialiq.Platform.Core.Constants;
using Vialiq.Platform.Core.Entities;

public sealed record IssuedJwt(string Token, long ExpiresAtUnixMs);

public interface IJwtTokenService
{
    IssuedJwt IssueToken(PlatformOperatorEntity operatorEntity);
}

/// <summary>
/// Issues HMAC-SHA256 signed JWTs for authenticated Control Plane operators.
/// </summary>
public sealed class HmacJwtTokenService : IJwtTokenService
{
    private readonly byte[] _signingKey;
    private readonly int _ttlMinutes;
    private readonly string _issuer;
    private readonly string _audience;

    public HmacJwtTokenService(IConfiguration configuration, IHostEnvironment environment)
    {
        ArgumentNullException.ThrowIfNull(configuration);
        ArgumentNullException.ThrowIfNull(environment);

        var configuredKey =
            configuration[ControlPlaneConstants.Jwt.SigningKeyConfigPath] ??
            configuration[ControlPlaneConstants.Jwt.SigningKeyEnvVar];

        if (string.IsNullOrWhiteSpace(configuredKey))
        {
            if (!environment.IsDevelopment())
            {
                throw new InvalidOperationException(
                    ControlPlaneConstants.AuthErrorMessages.MissingProductionJwtKey);
            }

            configuredKey = ControlPlaneConstants.Jwt.DevFallbackSigningKey;
        }

        _signingKey = Encoding.UTF8.GetBytes(configuredKey);
        _ttlMinutes = int.TryParse(configuration[ControlPlaneConstants.Jwt.AccessTokenMinutesConfigPath], out var mins) && mins > 0
            ? mins
            : 15;
        _issuer = configuration[ControlPlaneConstants.Jwt.IssuerConfigPath] ?? ControlPlaneConstants.Jwt.DefaultIssuer;
        _audience = configuration[ControlPlaneConstants.Jwt.AudienceConfigPath] ?? ControlPlaneConstants.Jwt.DefaultAudience;
    }

    public IssuedJwt IssueToken(PlatformOperatorEntity operatorEntity)
    {
        ArgumentNullException.ThrowIfNull(operatorEntity);

        var now = DateTimeOffset.UtcNow;
        var expires = now.AddMinutes(_ttlMinutes);

        var header = Base64UrlEncode(JsonSerializer.SerializeToUtf8Bytes(new Dictionary<string, object>
        {
            [ControlPlaneConstants.Jwt.ClaimAlg] = ControlPlaneConstants.Jwt.AlgorithmHs256,
            [ControlPlaneConstants.Jwt.ClaimTyp] = ControlPlaneConstants.Jwt.TokenType
        }));

        var payload = Base64UrlEncode(JsonSerializer.SerializeToUtf8Bytes(new Dictionary<string, object>
        {
            [ControlPlaneConstants.Jwt.ClaimSub] = operatorEntity.Id,
            [ControlPlaneConstants.Jwt.ClaimEmail] = operatorEntity.Email,
            [ControlPlaneConstants.Jwt.ClaimName] = operatorEntity.DisplayName,
            [ControlPlaneConstants.Jwt.ClaimRoles] = new[] { operatorEntity.Role },
            [ControlPlaneConstants.Jwt.ClaimIsAlpha] = operatorEntity.IsAlpha,
            [ControlPlaneConstants.Jwt.ClaimJti] = Guid.NewGuid().ToString("N"),
            [ControlPlaneConstants.Jwt.ClaimIss] = _issuer,
            [ControlPlaneConstants.Jwt.ClaimAud] = _audience,
            [ControlPlaneConstants.Jwt.ClaimIat] = now.ToUnixTimeSeconds(),
            [ControlPlaneConstants.Jwt.ClaimExp] = expires.ToUnixTimeSeconds()
        }));

        var signingInput = $"{header}.{payload}";
        using var hmac = new HMACSHA256(_signingKey);
        var signature = Base64UrlEncode(hmac.ComputeHash(Encoding.UTF8.GetBytes(signingInput)));

        return new IssuedJwt($"{signingInput}.{signature}", expires.ToUnixTimeMilliseconds());
    }

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
