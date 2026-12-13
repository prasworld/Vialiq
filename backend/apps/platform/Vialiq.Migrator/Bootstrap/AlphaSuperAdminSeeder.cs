namespace Vialiq.Migrator.Bootstrap;

using System;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Constants;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;
using Vialiq.Platform.Core.Constants;
using Vialiq.Platform.Core.Entities;
using Vialiq.Platform.Core.Options;
using Vialiq.Platform.Core.Security;

/// <summary>
/// Tier 1 System Bootstrap seeder that idempotently creates the Alpha Super-Admin
/// (<c>platform-alpha-admin</c>). In Development with a configured <c>AlphaPassword</c>,
/// creates an immediately <c>ACTIVE</c> user; in Staging/Production, strictly enforces
/// zero-trust <c>PENDING_ACTIVATION</c> with a SHA-256 hashed single-use activation token.
/// </summary>
public sealed class AlphaSuperAdminSeeder : IDataSeeder
{
    public const string AlphaOperatorId = ControlPlaneConstants.Bootstrap.AlphaOperatorId;

    private readonly IOptions<AlphaBootstrapOptions> _options;
    private readonly IConfiguration _configuration;
    private readonly IHostEnvironment _environment;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IActivationTokenDispatcher _tokenDispatcher;
    private readonly ILogger<AlphaSuperAdminSeeder> _logger;

    public AlphaSuperAdminSeeder(
        IOptions<AlphaBootstrapOptions> options,
        IConfiguration configuration,
        IHostEnvironment environment,
        IPasswordHasher passwordHasher,
        IActivationTokenDispatcher tokenDispatcher,
        ILogger<AlphaSuperAdminSeeder> logger)
    {
        _options = options ?? throw new ArgumentNullException(nameof(options));
        _configuration = configuration ?? throw new ArgumentNullException(nameof(configuration));
        _environment = environment ?? throw new ArgumentNullException(nameof(environment));
        _passwordHasher = passwordHasher ?? throw new ArgumentNullException(nameof(passwordHasher));
        _tokenDispatcher = tokenDispatcher ?? throw new ArgumentNullException(nameof(tokenDispatcher));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public string SeederId => ControlPlaneConstants.Bootstrap.AlphaSeederId;

    public SeedTier Tier => SeedTier.SystemBootstrap;

    public int Order => 1;

    public async Task<bool> ShouldRunAsync(
        IMongoDatabase database,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(database);

        var operators = database.GetCollection<PlatformOperatorEntity>(
            MongoSystemCollections.PlatformOperators);

        var existingAlphaCount = await operators
            .CountDocumentsAsync(
                Builders<PlatformOperatorEntity>.Filter.Eq(o => o.IsAlpha, true),
                cancellationToken: cancellationToken)
            .ConfigureAwait(false);

        return existingAlphaCount == 0;
    }

    public async Task<Result<SeedStepResult, SeedError>> SeedAsync(
        IMongoDatabase database,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(database);

        var email = ResolveAlphaEmail();
        if (string.IsNullOrWhiteSpace(email))
        {
            _logger.LogWarning(ControlPlaneConstants.Bootstrap.SkippedMissingEmail);
            return new SeedStepResult(SeederId, Tier, Changed: false, ControlPlaneConstants.Bootstrap.SkippedMissingEmail);
        }

        var normalizedEmail = email.Trim().ToUpperInvariant();
        var now = DateTime.UtcNow;
        var devPassword = _environment.IsDevelopment() ? ResolveDevAlphaPassword() : null;
        var isDirectActiveDev = !string.IsNullOrWhiteSpace(devPassword);

        string? rawToken = null;
        string? tokenHash = null;
        DateTime? tokenExpiresAtUtc = null;
        string? passwordHash = null;

        if (isDirectActiveDev)
        {
            passwordHash = _passwordHasher.HashPassword(devPassword!);
        }
        else
        {
            var ttlHours = _options.Value.ActivationTokenTtlHours > 0
                ? _options.Value.ActivationTokenTtlHours
                : 48;
            rawToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
            tokenHash = ComputeSha256Hex(rawToken);
            tokenExpiresAtUtc = now.AddHours(ttlHours);
        }

        var alphaOperator = new PlatformOperatorEntity
        {
            Id = AlphaOperatorId,
            Email = email.Trim(),
            NormalizedEmail = normalizedEmail,
            DisplayName = string.IsNullOrWhiteSpace(_options.Value.AlphaDisplayName)
                ? email.Trim().Split('@')[0]
                : _options.Value.AlphaDisplayName.Trim(),
            Role = PlatformOperatorRoles.AlphaAdmin,
            Status = isDirectActiveDev
                ? PlatformOperatorStatuses.Active
                : PlatformOperatorStatuses.PendingActivation,
            IsAlpha = true,
            MfaRequired = !isDirectActiveDev,
            MfaEnrolled = false,
            PasswordHash = passwordHash,
            ActivationTokenHash = tokenHash,
            ActivationTokenExpiresAtUtc = tokenExpiresAtUtc,
            ActivatedAtUtc = isDirectActiveDev ? now : null,
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };

        var operators = database.GetCollection<PlatformOperatorEntity>(
            MongoSystemCollections.PlatformOperators);

        IClientSessionHandle? session = null;
        var transactionActive = false;

        try
        {
            await EnsureCollectionExistsAsync(database, MongoSystemCollections.PlatformOperators, cancellationToken)
                .ConfigureAwait(false);
            await EnsureCollectionExistsAsync(database, MongoSystemCollections.ControlPlaneAudit, cancellationToken)
                .ConfigureAwait(false);

            session = await database.Client
                .StartSessionAsync(cancellationToken: cancellationToken)
                .ConfigureAwait(false);

            session.StartTransaction();
            transactionActive = true;

            await operators
                .InsertOneAsync(session, alphaOperator, cancellationToken: cancellationToken)
                .ConfigureAwait(false);

            await AppendAuditEntryAsync(database, session, alphaOperator, now, cancellationToken)
                .ConfigureAwait(false);

            // Dispatch the out-of-band token BEFORE committing so failed delivery aborts the DB write
            // and keeps ShouldRunAsync() eligible for retry without locking out the Alpha account.
            if (!isDirectActiveDev && !string.IsNullOrWhiteSpace(rawToken) && tokenExpiresAtUtc.HasValue)
            {
                await _tokenDispatcher.DispatchAsync(
                    new ActivationTokenDispatchPayload(
                        alphaOperator.Id,
                        alphaOperator.Email,
                        rawToken,
                        tokenExpiresAtUtc.Value,
                        _environment.EnvironmentName),
                    cancellationToken).ConfigureAwait(false);
            }

            await session.CommitTransactionAsync(cancellationToken).ConfigureAwait(false);
            transactionActive = false;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            if (session is not null && transactionActive)
            {
                await TryAbortTransactionAsync(session).ConfigureAwait(false);
            }

            _logger.LogError(ex, ControlPlaneConstants.LogTemplates.AlphaSeedTransactionAborted, ex.Message);
            return new SeedError(
                MigrationConstants.ErrorCodes.SeedExecutionFailed,
                $"Alpha Super-Admin bootstrap failed and was rolled back: {ex.Message}",
                SeederId);
        }
        finally
        {
            session?.Dispose();
        }

        if (isDirectActiveDev)
        {
            _logger.LogInformation(ControlPlaneConstants.LogTemplates.DevAlphaActiveSeeded, alphaOperator.Email);
        }

        return new SeedStepResult(
            SeederId,
            Tier,
            Changed: true,
            $"Bootstrapped Alpha Super-Admin '{alphaOperator.Email}' in {alphaOperator.Status} state.");
    }

    private string? ResolveAlphaEmail()
    {
        var configured = _options.Value.AlphaEmail;
        if (!string.IsNullOrWhiteSpace(configured))
        {
            return configured;
        }

        var fromEnv = _configuration[AlphaBootstrapOptions.EnvAlphaEmailKey];
        return string.IsNullOrWhiteSpace(fromEnv) ? null : fromEnv;
    }

    private string? ResolveDevAlphaPassword()
    {
        var configured = _options.Value.AlphaPassword;
        if (!string.IsNullOrWhiteSpace(configured))
        {
            return configured;
        }

        var fromEnv = _configuration[AlphaBootstrapOptions.EnvAlphaPasswordKey];
        return string.IsNullOrWhiteSpace(fromEnv) ? null : fromEnv;
    }

    private static Task AppendAuditEntryAsync(
        IMongoDatabase database,
        IClientSessionHandle session,
        PlatformOperatorEntity alphaOperator,
        DateTime timestampUtc,
        CancellationToken cancellationToken) =>
        ControlPlaneAuditWriter.AppendAsync(
            database,
            session,
            ControlPlaneConstants.AuditEvents.AlphaBootstrapped,
            ControlPlaneConstants.Actors.SystemBootstrap,
            alphaOperator.Id,
            ControlPlaneConstants.AuditReasons.AlphaBootstrapped,
            $"email={alphaOperator.Email};role={alphaOperator.Role};status={alphaOperator.Status}",
            timestampUtc,
            cancellationToken);

    private static async Task EnsureCollectionExistsAsync(
        IMongoDatabase database,
        string collectionName,
        CancellationToken cancellationToken)
    {
        using var cursor = await database
            .ListCollectionNamesAsync(
                new ListCollectionNamesOptions
                {
                    Filter = new BsonDocument("name", collectionName)
                },
                cancellationToken)
            .ConfigureAwait(false);

        var existing = await cursor.FirstOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        if (existing is null)
        {
            await database.CreateCollectionAsync(collectionName, cancellationToken: cancellationToken)
                .ConfigureAwait(false);
        }
    }

    private async Task TryAbortTransactionAsync(IClientSessionHandle session)
    {
        try
        {
            await session.AbortTransactionAsync(CancellationToken.None).ConfigureAwait(false);
        }
        catch (Exception abortEx)
        {
            _logger.LogWarning(abortEx, ControlPlaneConstants.LogTemplates.AlphaSeedAbortFailed, abortEx.Message);
        }
    }

    public static string ComputeSha256Hex(string input)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
