namespace Vialiq.Migrator.Bootstrap;

using System;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Vialiq.Core.Common;
using Vialiq.Core.Models.Database;
using Vialiq.Platform.Core.Constants;

/// <summary>
/// Command-line dispatcher for <c>Vialiq.Migrator</c> supporting dry-run inspection,
/// run history listing, run status inspection, abort, resume, and full orchestrated bootstrap
/// with structured stdout JSON and explicit stderr error diagnostics.
/// </summary>
public static class MigratorCli
{
    private const int DefaultListLimit = 20;

    private static class Flags
    {
        public const string DryRun = "--dry-run";
        public const string ListRuns = "--list-runs";
        public const string Limit = "--limit";
        public const string Status = "--status";
        public const string AbortRun = "--abort-run";
        public const string Reason = "--reason";
        public const string ResumeRun = "--resume-run";
    }

    private static class CliErrorCodes
    {
        public const string InvalidArgument = "CLI_INVALID_ARGUMENT";
        public const string UnexpectedFailure = "MIGRATOR_UNHANDLED_EXCEPTION";
    }

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true
    };

    public static async Task<int> ExecuteAsync(
        ControlPlaneBootstrapRunner bootstrapRunner,
        string[] args,
        TextWriter stdout,
        TextWriter stderr,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(bootstrapRunner);
        ArgumentNullException.ThrowIfNull(args);
        ArgumentNullException.ThrowIfNull(stdout);
        ArgumentNullException.ThrowIfNull(stderr);

        try
        {
            if (HasFlag(args, Flags.DryRun))
            {
                var dryRun = await bootstrapRunner.PreviewDryRunAsync(cancellationToken).ConfigureAwait(false);
                return WriteOutcome(dryRun, stdout, stderr);
            }

            if (HasFlag(args, Flags.ListRuns))
            {
                var limitOption = ReadOption(args, Flags.Limit);
                if (limitOption.State == OptionParseState.MissingValue)
                {
                    return await WriteCliErrorAsync(
                        stderr,
                        CliErrorCodes.InvalidArgument,
                        $"Option '{Flags.Limit}' requires a positive integer value.").ConfigureAwait(false);
                }

                var limit = DefaultListLimit;
                if (limitOption.State == OptionParseState.Present)
                {
                    if (!int.TryParse(limitOption.Value, out limit) || limit <= 0)
                    {
                        return await WriteCliErrorAsync(
                            stderr,
                            CliErrorCodes.InvalidArgument,
                            $"Option '{Flags.Limit}' received invalid value '{limitOption.Value}'.").ConfigureAwait(false);
                    }
                }

                var runs = await bootstrapRunner.ListRunsAsync(limit, cancellationToken).ConfigureAwait(false);
                await stdout.WriteLineAsync(JsonSerializer.Serialize(runs, JsonOptions)).ConfigureAwait(false);
                return 0;
            }

            var statusOption = ReadOption(args, Flags.Status);
            if (statusOption.State == OptionParseState.MissingValue)
            {
                return await WriteCliErrorAsync(
                    stderr,
                    CliErrorCodes.InvalidArgument,
                    $"Option '{Flags.Status}' requires a run ID.").ConfigureAwait(false);
            }

            if (statusOption.State == OptionParseState.Present)
            {
                var statusOutcome = await bootstrapRunner
                    .GetRunStatusAsync(statusOption.Value!, cancellationToken)
                    .ConfigureAwait(false);
                return WriteOutcome(statusOutcome, stdout, stderr);
            }

            var abortOption = ReadOption(args, Flags.AbortRun);
            if (abortOption.State == OptionParseState.MissingValue)
            {
                return await WriteCliErrorAsync(
                    stderr,
                    CliErrorCodes.InvalidArgument,
                    $"Option '{Flags.AbortRun}' requires a run ID.").ConfigureAwait(false);
            }

            if (abortOption.State == OptionParseState.Present)
            {
                var reasonOption = ReadOption(args, Flags.Reason);
                if (reasonOption.State == OptionParseState.MissingValue)
                {
                    return await WriteCliErrorAsync(
                        stderr,
                        CliErrorCodes.InvalidArgument,
                        $"Option '{Flags.Reason}' requires a non-empty reason string.").ConfigureAwait(false);
                }

                var reason = reasonOption.Value ?? ControlPlaneConstants.Bootstrap.DefaultOperatorAbortReason;
                var abortOutcome = await bootstrapRunner
                    .AbortRunAsync(abortOption.Value!, reason, cancellationToken)
                    .ConfigureAwait(false);
                return WriteOutcome(abortOutcome, stdout, stderr);
            }

            var resumeOption = ReadOption(args, Flags.ResumeRun);
            if (resumeOption.State == OptionParseState.MissingValue)
            {
                return await WriteCliErrorAsync(
                    stderr,
                    CliErrorCodes.InvalidArgument,
                    $"Option '{Flags.ResumeRun}' requires a run ID.").ConfigureAwait(false);
            }

            var outcome = await bootstrapRunner
                .InitializeControlPlaneAsync(resumeOption.Value, cancellationToken)
                .ConfigureAwait(false);
            return WriteOutcome(outcome, stdout, stderr);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            return await WriteCliErrorAsync(stderr, CliErrorCodes.UnexpectedFailure, ex.Message).ConfigureAwait(false);
        }
    }

    private static int WriteOutcome<TSuccess>(
        Result<TSuccess, MigrationError> outcome,
        TextWriter stdout,
        TextWriter stderr) =>
        outcome.Match(
            value =>
            {
                stdout.WriteLine(JsonSerializer.Serialize(value, JsonOptions));
                return 0;
            },
            error =>
            {
                stderr.WriteLine($"[{error.Code}] {error.Message}");
                return 1;
            });

    private static async Task<int> WriteCliErrorAsync(TextWriter stderr, string code, string message)
    {
        await stderr.WriteLineAsync($"[{code}] {message}").ConfigureAwait(false);
        return 1;
    }

    private static bool HasFlag(string[] arguments, string flag) =>
        arguments.Any(a => string.Equals(a, flag, StringComparison.OrdinalIgnoreCase));

    private static OptionParseResult ReadOption(string[] arguments, string flag)
    {
        var equalsPrefix = $"{flag}=";
        for (var i = 0; i < arguments.Length; i++)
        {
            var current = arguments[i];
            if (current.StartsWith(equalsPrefix, StringComparison.OrdinalIgnoreCase))
            {
                var inlineValue = current[equalsPrefix.Length..];
                return string.IsNullOrWhiteSpace(inlineValue)
                    ? new OptionParseResult(OptionParseState.MissingValue, null)
                    : new OptionParseResult(OptionParseState.Present, inlineValue);
            }

            if (string.Equals(current, flag, StringComparison.OrdinalIgnoreCase))
            {
                if (i + 1 >= arguments.Length ||
                    string.IsNullOrWhiteSpace(arguments[i + 1]) ||
                    arguments[i + 1].StartsWith("--", StringComparison.Ordinal))
                {
                    return new OptionParseResult(OptionParseState.MissingValue, null);
                }

                return new OptionParseResult(OptionParseState.Present, arguments[i + 1]);
            }
        }

        return new OptionParseResult(OptionParseState.Absent, null);
    }

    private enum OptionParseState
    {
        Absent = 0,
        MissingValue = 1,
        Present = 2
    }

    private readonly record struct OptionParseResult(OptionParseState State, string? Value);
}
