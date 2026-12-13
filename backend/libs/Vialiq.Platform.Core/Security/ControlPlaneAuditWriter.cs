namespace Vialiq.Platform.Core.Security;

using System;
using System.Threading;
using System.Threading.Tasks;
using MongoDB.Driver;
using Vialiq.Core.Constants;
using Vialiq.Platform.Core.Entities;

/// <summary>
/// Shared hash-chained writer for <c>vialiq_control_plane.control_plane_audit</c>
/// used across <c>Vialiq.Migrator</c> and <c>Vialiq.SuperAdmin.Api</c>, supporting both
/// standalone and explicit ACID <see cref="IClientSessionHandle"/> transactional writes.
/// </summary>
public static class ControlPlaneAuditWriter
{
    private const int MaxChainRetries = 5;
    private static readonly SemaphoreSlim AppendGate = new(1, 1);

    public static Task AppendAsync(
        IMongoDatabase controlPlaneDatabase,
        string eventType,
        string actorId,
        string targetEntityId,
        string reasonForChange,
        string details,
        CancellationToken cancellationToken = default) =>
        AppendAsync(
            controlPlaneDatabase,
            session: null,
            eventType,
            actorId,
            targetEntityId,
            reasonForChange,
            details,
            DateTime.UtcNow,
            cancellationToken);

    public static async Task AppendAsync(
        IMongoDatabase controlPlaneDatabase,
        IClientSessionHandle? session,
        string eventType,
        string actorId,
        string targetEntityId,
        string reasonForChange,
        string details,
        DateTime timestampUtc,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(controlPlaneDatabase);
        ArgumentException.ThrowIfNullOrWhiteSpace(eventType);
        ArgumentException.ThrowIfNullOrWhiteSpace(actorId);
        ArgumentException.ThrowIfNullOrWhiteSpace(targetEntityId);
        ArgumentException.ThrowIfNullOrWhiteSpace(reasonForChange);

        var audit = controlPlaneDatabase.GetCollection<ControlPlaneAuditEntry>(
            MongoSystemCollections.ControlPlaneAudit);

        var normalizedTimestamp = ControlPlaneAuditEntry.NormalizeTimestamp(timestampUtc);
        await AppendGate.WaitAsync(cancellationToken).ConfigureAwait(false);

        try
        {
            var maxAttempts = session is null ? MaxChainRetries : 1;
            for (var attempt = 1; ; attempt++)
            {
                var latestEntry = await (session is null
                        ? audit.Find(FilterDefinition<ControlPlaneAuditEntry>.Empty)
                        : audit.Find(session, FilterDefinition<ControlPlaneAuditEntry>.Empty))
                    .SortByDescending(a => a.TimestampUtc)
                    .Limit(1)
                    .FirstOrDefaultAsync(cancellationToken)
                    .ConfigureAwait(false);

                var previousHash = latestEntry?.EntryHash ?? ControlPlaneAuditEntry.GenesisPreviousHash;
                var entryId = Guid.NewGuid().ToString("N");
                var entryHash = ControlPlaneAuditEntry.ComputeEntryHash(
                    entryId,
                    eventType,
                    actorId,
                    targetEntityId,
                    reasonForChange,
                    details,
                    previousHash,
                    normalizedTimestamp);

                var entry = new ControlPlaneAuditEntry
                {
                    Id = entryId,
                    EventType = eventType,
                    ActorId = actorId,
                    TargetEntityId = targetEntityId,
                    ReasonForChange = reasonForChange,
                    Details = details,
                    PreviousHash = previousHash,
                    EntryHash = entryHash,
                    TimestampUtc = normalizedTimestamp
                };

                try
                {
                    if (session is null)
                    {
                        await audit
                            .InsertOneAsync(entry, cancellationToken: cancellationToken)
                            .ConfigureAwait(false);
                    }
                    else
                    {
                        await audit
                            .InsertOneAsync(session, entry, cancellationToken: cancellationToken)
                            .ConfigureAwait(false);
                    }

                    break;
                }
                catch (MongoWriteException ex) when (
                    session is null &&
                    attempt < maxAttempts &&
                    ex.WriteError?.Category == ServerErrorCategory.DuplicateKey)
                {
                    // Another instance appended to the chain concurrently; re-read head and retry.
                }
            }
        }
        finally
        {
            AppendGate.Release();
        }
    }
}
