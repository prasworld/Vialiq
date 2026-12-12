namespace Vialiq.Platform.Core.Models;

/// <summary>
/// Immutable domain error returned by Control Plane authentication and activation pipelines.
/// </summary>
public sealed record AuthError(string Code, string Message, int HttpStatusCode);
