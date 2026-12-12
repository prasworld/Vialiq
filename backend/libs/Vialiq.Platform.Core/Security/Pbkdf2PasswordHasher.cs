namespace Vialiq.Platform.Core.Security;

using System;
using System.Security.Cryptography;
using Vialiq.Core.Common;
using Vialiq.Platform.Core.Constants;
using Vialiq.Platform.Core.Models;

public interface IPasswordHasher
{
    string HashPassword(string password);
    Result<bool, AuthError> VerifyPassword(string password, string encodedHash);
}

/// <summary>
/// OWASP-compliant PBKDF2-HMAC-SHA256 password hasher using Railway-Oriented <see cref="Result{TValue, TError}"/>
/// and non-throwing Base64 decoding (<see cref="Convert.TryFromBase64String"/>).
/// </summary>
public sealed class Pbkdf2PasswordHasher : IPasswordHasher
{
    private const int Iterations = 600_000;
    private const int MinSupportedIterations = 100_000;
    private const int MaxSupportedIterations = 2_000_000;
    private const int SaltSize = 16;
    private const int HashSize = 32;

    public string HashPassword(string password)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(password);

        var salt = RandomNumberGenerator.GetBytes(SaltSize);
        var hash = Rfc2898DeriveBytes.Pbkdf2(
            password,
            salt,
            Iterations,
            HashAlgorithmName.SHA256,
            HashSize);

        return string.Join(
            ControlPlaneConstants.Hashing.Delimiter,
            ControlPlaneConstants.Hashing.Pbkdf2Sha256Prefix,
            Iterations,
            Convert.ToBase64String(salt),
            Convert.ToBase64String(hash));
    }

    public Result<bool, AuthError> VerifyPassword(string password, string encodedHash)
    {
        if (string.IsNullOrWhiteSpace(password) || string.IsNullOrWhiteSpace(encodedHash))
        {
            return false;
        }

        var parts = encodedHash.Split(ControlPlaneConstants.Hashing.Delimiter);
        if (parts.Length != 4 ||
            !string.Equals(parts[0], ControlPlaneConstants.Hashing.Pbkdf2Sha256Prefix, StringComparison.Ordinal) ||
            !int.TryParse(parts[1], out var iterations) ||
            iterations < MinSupportedIterations ||
            iterations > MaxSupportedIterations)
        {
            return new AuthError(
                ControlPlaneConstants.AuthErrorCodes.MalformedCredentialHash,
                ControlPlaneConstants.AuthErrorMessages.MalformedCredentialHashFormat,
                500);
        }

        var salt = new byte[SaltSize * 2];
        var expectedHash = new byte[HashSize * 2];
        if (!Convert.TryFromBase64String(parts[2], salt, out var saltLength) ||
            !Convert.TryFromBase64String(parts[3], expectedHash, out var hashLength))
        {
            return new AuthError(
                ControlPlaneConstants.AuthErrorCodes.MalformedCredentialHash,
                ControlPlaneConstants.AuthErrorMessages.MalformedCredentialHashBase64,
                500);
        }

        if (saltLength < SaltSize || hashLength <= 0)
        {
            return new AuthError(
                ControlPlaneConstants.AuthErrorCodes.MalformedCredentialHash,
                ControlPlaneConstants.AuthErrorMessages.MalformedCredentialHashLengths,
                500);
        }

        var actualHash = Rfc2898DeriveBytes.Pbkdf2(
            password,
            salt.AsSpan(0, saltLength),
            iterations,
            HashAlgorithmName.SHA256,
            hashLength);

        return CryptographicOperations.FixedTimeEquals(actualHash, expectedHash.AsSpan(0, hashLength));
    }
}
