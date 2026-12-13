namespace Vialiq.Migrator.Bootstrap;

using System;
using System.IO;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Vialiq.Platform.Core.Constants;
using Vialiq.Platform.Core.Options;
using Vialiq.Platform.Core.Security;

/// <summary>
/// Default out-of-band Alpha Super-Admin activation token dispatcher.
/// In Development, logs the token for local developer turnaround.
/// In Staging/Production, writes to <c>BOOTSTRAP_ACTIVATION_OUTPUT_FILE</c> if configured
/// and never logs the raw activation secret to stdout.
/// </summary>
public sealed class ActivationTokenDispatcher : IActivationTokenDispatcher
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true
    };

    private readonly IOptions<AlphaBootstrapOptions> _options;
    private readonly IConfiguration _configuration;
    private readonly IHostEnvironment _environment;
    private readonly ILogger<ActivationTokenDispatcher> _logger;

    public ActivationTokenDispatcher(
        IOptions<AlphaBootstrapOptions> options,
        IConfiguration configuration,
        IHostEnvironment environment,
        ILogger<ActivationTokenDispatcher> logger)
    {
        _options = options ?? throw new ArgumentNullException(nameof(options));
        _configuration = configuration ?? throw new ArgumentNullException(nameof(configuration));
        _environment = environment ?? throw new ArgumentNullException(nameof(environment));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public async Task DispatchAsync(
        ActivationTokenDispatchPayload payload,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(payload);

        var outputFile = _options.Value.ActivationOutputFilePath;
        if (string.IsNullOrWhiteSpace(outputFile))
        {
            outputFile = _configuration[AlphaBootstrapOptions.EnvActivationOutputFileKey];
        }

        if (!string.IsNullOrWhiteSpace(outputFile))
        {
            var fullOutputPath = Path.GetFullPath(outputFile);
            var directory = Path.GetDirectoryName(fullOutputPath);
            if (!string.IsNullOrWhiteSpace(directory))
            {
                if (!OperatingSystem.IsWindows())
                {
                    Directory.CreateDirectory(
                        directory,
                        UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute);
                }
                else
                {
                    Directory.CreateDirectory(directory);
                }
            }

            var json = JsonSerializer.Serialize(payload, JsonOptions);
            await WriteSecretFileAtomicallyAsync(fullOutputPath, directory, json, cancellationToken)
                .ConfigureAwait(false);

            _logger.LogInformation(
                ControlPlaneConstants.LogTemplates.ActivationTokenFileWritten,
                fullOutputPath,
                payload.ExpiresAtUtc);
            return;
        }

        if (_environment.IsDevelopment())
        {
            _logger.LogInformation(
                ControlPlaneConstants.LogTemplates.DevAlphaSeeded,
                payload.Email,
                payload.ActivationToken);
            return;
        }

        _logger.LogError(
            ControlPlaneConstants.LogTemplates.ActivationTokenDispatcherUnconfigured,
            payload.Email,
            payload.ExpiresAtUtc);

        throw new InvalidOperationException(
            $"Activation token handoff path is not configured for non-development environment '{_environment.EnvironmentName}'. Configure Bootstrap:ActivationOutputFilePath or BOOTSTRAP_ACTIVATION_OUTPUT_FILE.");
    }

    private async Task WriteSecretFileAtomicallyAsync(
        string fullOutputPath,
        string? directory,
        string content,
        CancellationToken cancellationToken)
    {
        var tempDirectory = string.IsNullOrWhiteSpace(directory)
            ? AppContext.BaseDirectory
            : directory;
        var tempPath = Path.Combine(
            tempDirectory,
            $".{Path.GetFileName(fullOutputPath)}.{Guid.NewGuid():N}.tmp");

        var streamOptions = new FileStreamOptions
        {
            Mode = FileMode.CreateNew,
            Access = FileAccess.Write,
            Share = FileShare.None,
            Options = FileOptions.Asynchronous
        };

        if (!OperatingSystem.IsWindows())
        {
            streamOptions.UnixCreateMode = UnixFileMode.UserRead | UnixFileMode.UserWrite;
        }

        try
        {
            await using (var stream = new FileStream(tempPath, streamOptions))
            await using (var writer = new StreamWriter(stream, new UTF8Encoding(encoderShouldEmitUTF8Identifier: false)))
            {
                await writer.WriteAsync(content.AsMemory(), cancellationToken).ConfigureAwait(false);
                await writer.FlushAsync(cancellationToken).ConfigureAwait(false);
                await stream.FlushAsync(cancellationToken).ConfigureAwait(false);
            }

            if (!OperatingSystem.IsWindows())
            {
                File.SetUnixFileMode(tempPath, UnixFileMode.UserRead | UnixFileMode.UserWrite);
            }

            File.Move(tempPath, fullOutputPath, overwrite: true);
        }
        catch
        {
            TryDeleteTempFile(tempPath);
            throw;
        }
    }

    private void TryDeleteTempFile(string tempPath)
    {
        if (!File.Exists(tempPath))
        {
            return;
        }

        try
        {
            File.Delete(tempPath);
        }
        catch (Exception cleanupEx) when (cleanupEx is IOException or UnauthorizedAccessException)
        {
            _logger.LogWarning(
                cleanupEx,
                ControlPlaneConstants.LogTemplates.ActivationTempFileCleanupFailed,
                tempPath,
                cleanupEx.Message);
        }
    }
}
