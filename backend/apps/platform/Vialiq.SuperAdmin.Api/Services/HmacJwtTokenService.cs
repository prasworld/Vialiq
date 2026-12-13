namespace Vialiq.SuperAdmin.Api.Services;

using System;
using System.Collections.Generic;
using System.Security.Claims;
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
    ClaimsPrincipal? ValidateToken(string token);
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

        var fromConfig = configuration[ControlPlaneConstants.Jwt.SigningKeyConfigPath];
        var fromEnv = configuration[ControlPlaneConstants.Jwt.SigningKeyEnvVar];
        var configuredKey = !string.IsNullOrWhiteSpace(fromConfig) ? fromConfig : fromEnv;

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
        if (!environment.IsDevelopment() && _signingKey.Length < 32)
        {
            throw new InvalidOperationException(
                ControlPlaneConstants.AuthErrorMessages.WeakProductionJwtKey);
        }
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

    public ClaimsPrincipal? ValidateToken(string token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return null;
        }

        var parts = token.Split('.');
        if (parts.Length != 3)
        {
            return null;
        }

        try
        {
            using var headerDoc = JsonDocument.Parse(Base64UrlDecode(parts[0]));
            var headerJson = headerDoc.RootElement;
            if (headerJson.ValueKind != JsonValueKind.Object ||
                !headerJson.TryGetProperty(ControlPlaneConstants.Jwt.ClaimAlg, out var algProp) ||
                algProp.ValueKind != JsonValueKind.String ||
                !string.Equals(algProp.GetString(), ControlPlaneConstants.Jwt.AlgorithmHs256, StringComparison.Ordinal))
            {
                return null;
            }

            var signingInput = $"{parts[0]}.{parts[1]}";
            using var hmac = new HMACSHA256(_signingKey);
            var expectedSig = hmac.ComputeHash(Encoding.UTF8.GetBytes(signingInput));
            var providedSig = Base64UrlDecode(parts[2]);
            if (expectedSig.Length != providedSig.Length ||
                !CryptographicOperations.FixedTimeEquals(expectedSig, providedSig))
            {
                return null;
            }

            using var payloadDoc = JsonDocument.Parse(Base64UrlDecode(parts[1]));
            var payloadJson = payloadDoc.RootElement;
            if (payloadJson.ValueKind != JsonValueKind.Object)
            {
                return null;
            }

            var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            if (!payloadJson.TryGetProperty(ControlPlaneConstants.Jwt.ClaimExp, out var expProp) ||
                expProp.ValueKind != JsonValueKind.Number ||
                !expProp.TryGetInt64(out var exp) ||
                exp <= now)
            {
                return null;
            }

            if (!payloadJson.TryGetProperty(ControlPlaneConstants.Jwt.ClaimIss, out var issProp) ||
                issProp.ValueKind != JsonValueKind.String ||
                !string.Equals(issProp.GetString(), _issuer, StringComparison.Ordinal) ||
                !payloadJson.TryGetProperty(ControlPlaneConstants.Jwt.ClaimAud, out var audProp) ||
                audProp.ValueKind != JsonValueKind.String ||
                !string.Equals(audProp.GetString(), _audience, StringComparison.Ordinal))
            {
                return null;
            }

            var claims = new List<Claim>();
            if (payloadJson.TryGetProperty(ControlPlaneConstants.Jwt.ClaimSub, out var subProp) &&
                subProp.ValueKind == JsonValueKind.String &&
                subProp.GetString() is { Length: > 0 } sub)
            {
                claims.Add(new Claim(ControlPlaneConstants.Jwt.ClaimSub, sub));
                claims.Add(new Claim(ClaimTypes.NameIdentifier, sub));
            }

            if (payloadJson.TryGetProperty(ControlPlaneConstants.Jwt.ClaimEmail, out var emailProp) &&
                emailProp.ValueKind == JsonValueKind.String &&
                emailProp.GetString() is { Length: > 0 } email)
            {
                claims.Add(new Claim(ControlPlaneConstants.Jwt.ClaimEmail, email));
            }

            if (payloadJson.TryGetProperty(ControlPlaneConstants.Jwt.ClaimName, out var nameProp) &&
                nameProp.ValueKind == JsonValueKind.String &&
                nameProp.GetString() is { Length: > 0 } name)
            {
                claims.Add(new Claim(ClaimTypes.Name, name));
            }

            if (payloadJson.TryGetProperty(ControlPlaneConstants.Jwt.ClaimRoles, out var rolesProp) &&
                rolesProp.ValueKind == JsonValueKind.Array)
            {
                foreach (var roleEl in rolesProp.EnumerateArray())
                {
                    if (roleEl.ValueKind == JsonValueKind.String &&
                        roleEl.GetString() is { Length: > 0 } role)
                    {
                        claims.Add(new Claim(ClaimTypes.Role, role));
                    }
                }
            }

            return new ClaimsPrincipal(new ClaimsIdentity(claims, "Bearer"));
        }
        catch (Exception ex) when (ex is FormatException or JsonException or InvalidOperationException or ArgumentException)
        {
            return null;
        }
    }

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static byte[] Base64UrlDecode(string input)
    {
        var padded = input.Replace('-', '+').Replace('_', '/');
        var mod = padded.Length % 4;
        if (mod > 0)
        {
            padded = padded.PadRight(padded.Length + (4 - mod), '=');
        }

        return Convert.FromBase64String(padded);
    }
}
