namespace Vialiq.Platform.Core.Security;

using System;
using System.Threading;
using System.Threading.Tasks;

public sealed record ActivationTokenDispatchPayload(
    string OperatorId,
    string Email,
    string ActivationToken,
    DateTime ExpiresAtUtc,
    string EnvironmentName);

/// <summary>
/// Pluggable out-of-band delivery contract for initial Alpha Super-Admin single-use activation tokens.
/// </summary>
public interface IActivationTokenDispatcher
{
    Task DispatchAsync(ActivationTokenDispatchPayload payload, CancellationToken cancellationToken = default);
}
