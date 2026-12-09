namespace Vialiq.Core.Interfaces;

using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using MongoDB.Driver;
using Vialiq.Core.Models.Database;

/// <summary>
/// Represents a single deterministic, additive-only MongoDB migration step.
/// </summary>
public interface IDatabaseMigrationStep
{
    /// <summary>
    /// Lexicographically sortable unique migration identifier (e.g., <c>0001_ControlPlaneIndexes</c>).
    /// </summary>
    string MigrationId { get; }

    /// <summary>
    /// Human-readable description of the migration.
    /// </summary>
    string Description { get; }

    /// <summary>
    /// Deterministic SHA-256 checksum of the migration definition to detect post-deployment tampering.
    /// </summary>
    string Checksum { get; }

    /// <summary>
    /// Target database plane (<see cref="MigrationScope.ControlPlane"/> or <see cref="MigrationScope.StudyDatabase"/>).
    /// </summary>
    MigrationScope Scope => MigrationScope.ControlPlane;

    /// <summary>
    /// True for multi-document data backfills executed inside an explicit ACID MongoDB transaction;
    /// false for idempotent DDL/index steps that MongoDB disallows inside transactions.
    /// </summary>
    bool RequiresTransaction => false;

    /// <summary>
    /// Collections that must exist prior to opening an explicit MongoDB ACID transaction when
    /// <see cref="RequiresTransaction"/> is true, preventing transaction failures on brand-new databases.
    /// </summary>
    IReadOnlyList<string> TargetCollections => Array.Empty<string>();

    /// <summary>
    /// Executes non-transactional migration work against the target MongoDB database.
    /// </summary>
    Task ExecuteAsync(IMongoDatabase database, CancellationToken cancellationToken = default);

    /// <summary>
    /// Executes migration work participating in an explicit <see cref="IClientSessionHandle"/> transaction when <see cref="RequiresTransaction"/> is true.
    /// Steps with <see cref="RequiresTransaction"/> = true MUST override this overload.
    /// </summary>
    Task ExecuteAsync(
        IMongoDatabase database,
        IClientSessionHandle session,
        CancellationToken cancellationToken = default) =>
        RequiresTransaction
            ? throw new NotSupportedException(
                $"Migration '{MigrationId}' specifies RequiresTransaction = true and must override ExecuteAsync(IMongoDatabase, IClientSessionHandle, CancellationToken).")
            : ExecuteAsync(database, cancellationToken);
}
