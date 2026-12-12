namespace Vialiq.SuperAdmin.Api.Tests;

using System;
using System.Collections.Generic;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Vialiq.Platform.Core.Constants;
using Vialiq.Platform.Core.Entities;
using Vialiq.Platform.Core.Security;
using Vialiq.SuperAdmin.Api.Services;
using Xunit;

public class AuthServiceTests
{
    [Fact]
    public void Pbkdf2PasswordHasher_HashesAndVerifiesPasswordsWithRandomSalt()
    {
        var hasher = new Pbkdf2PasswordHasher();

        var hash1 = hasher.HashPassword("VialiqClinical2026!");
        var hash2 = hasher.HashPassword("VialiqClinical2026!");

        Assert.NotEqual(hash1, hash2);
        Assert.StartsWith("pbkdf2-sha256$100000$", hash1, StringComparison.Ordinal);

        var ok1 = hasher.VerifyPassword("VialiqClinical2026!", hash1);
        var ok2 = hasher.VerifyPassword("VialiqClinical2026!", hash2);
        var wrong = hasher.VerifyPassword("WrongPassword!", hash1);
        var malformed = hasher.VerifyPassword("VialiqClinical2026!", "pbkdf2-sha256$100000$not-base64!$also-bad!");

        Assert.True(ok1.IsSuccess && ok1.Value);
        Assert.True(ok2.IsSuccess && ok2.Value);
        Assert.True(wrong.IsSuccess && !wrong.Value);
        Assert.True(malformed.IsFailure);
        Assert.Equal(ControlPlaneConstants.AuthErrorCodes.MalformedCredentialHash, malformed.Error.Code);
    }

    [Fact]
    public void HmacJwtTokenService_IssuesValidThreeSegmentJwt_AndRequiresKeyInProduction()
    {
        var devConfig = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>()).Build();
        var devService = new HmacJwtTokenService(devConfig, new StubHostEnvironment(Environments.Development));

        var op = new PlatformOperatorEntity
        {
            Id = "op-alpha-super-admin",
            Email = "alpha-admin@vialiq.local",
            DisplayName = "Alpha Admin",
            Role = PlatformOperatorRoles.AlphaAdmin,
            IsAlpha = true
        };

        var jwt = devService.IssueToken(op);
        Assert.Equal(3, jwt.Token.Split('.').Length);
        Assert.True(jwt.ExpiresAtUnixMs > DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());

        var prodConfig = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>()).Build();
        Assert.Throws<InvalidOperationException>(() =>
            new HmacJwtTokenService(prodConfig, new StubHostEnvironment(Environments.Production)));
    }

    private sealed class StubHostEnvironment(string environmentName) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = environmentName;
        public string ApplicationName { get; set; } = "Vialiq.SuperAdmin.Api";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }
}
