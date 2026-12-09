namespace Vialiq.Infrastructure.Data;

using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using MongoDB.Bson;
using MongoDB.Driver;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;

/// <summary>
/// Declarative JSON-driven MongoDB index migration step.
/// Reads index specifications from a JSON file and computes a deterministic SHA-256 checksum
/// from the file contents so retroactive edits are detected by <see cref="MongoDatabaseMigrationRunner"/>.
/// </summary>
public sealed class JsonIndexMigrationStep : IDatabaseMigrationStep
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly JsonIndexMigrationManifest _manifest;

    public JsonIndexMigrationStep(string filePath)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(filePath);

        var rawJson = File.ReadAllText(filePath, Encoding.UTF8);
        _manifest = JsonSerializer.Deserialize<JsonIndexMigrationManifest>(rawJson, JsonOptions)
            ?? throw new InvalidOperationException($"Failed to deserialize index migration file '{filePath}'.");

        if (string.IsNullOrWhiteSpace(_manifest.MigrationId))
        {
            throw new InvalidOperationException($"Index migration file '{filePath}' is missing 'migrationId'.");
        }

        if (_manifest.Scope.HasValue && !Enum.IsDefined(_manifest.Scope.Value))
        {
            throw new InvalidOperationException(
                $"Index migration file '{filePath}' specifies an invalid MigrationScope '{_manifest.Scope.Value}'.");
        }

        if (_manifest.Collections is null)
        {
            throw new InvalidOperationException($"Index migration file '{filePath}' must define 'collections'.");
        }

        Checksum = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawJson))).ToLowerInvariant();
    }

    public string MigrationId => _manifest.MigrationId;

    public string Description => _manifest.Description;

    public string Checksum { get; }

    public MigrationScope Scope => _manifest.Scope ?? MigrationScope.ControlPlane;

    public async Task ExecuteAsync(IMongoDatabase database, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(database);

        foreach (var target in _manifest.Collections)
        {
            if (target.Indexes.Count == 0)
            {
                continue;
            }

            var collection = database.GetCollection<BsonDocument>(target.Collection);
            var models = target.Indexes.Select(BuildIndexModel).ToArray();
            await collection.Indexes.CreateManyAsync(models, cancellationToken).ConfigureAwait(false);
        }
    }

    private static CreateIndexModel<BsonDocument> BuildIndexModel(JsonIndexDefinition def)
    {
        var keysDoc = new BsonDocument(
            def.Keys.Select(kvp => new BsonElement(kvp.Key, new BsonInt32(kvp.Value))));

        var options = new CreateIndexOptions<BsonDocument>
        {
            Name = def.Name,
            Unique = def.Unique,
            ExpireAfter = def.ExpireAfterSeconds.HasValue
                ? TimeSpan.FromSeconds(def.ExpireAfterSeconds.Value)
                : null,
            PartialFilterExpression = def.PartialFilter.HasValue
                ? BsonDocument.Parse(def.PartialFilter.Value.GetRawText())
                : null
        };

        return new CreateIndexModel<BsonDocument>(keysDoc, options);
    }

    public sealed record JsonIndexMigrationManifest(
        string MigrationId,
        string Description,
        IReadOnlyList<JsonCollectionIndexes> Collections,
        MigrationScope? Scope = null);

    public sealed record JsonCollectionIndexes(
        string Collection,
        IReadOnlyList<JsonIndexDefinition> Indexes);

    public sealed record JsonIndexDefinition(
        string Name,
        IReadOnlyDictionary<string, int> Keys,
        bool Unique = false,
        int? ExpireAfterSeconds = null,
        JsonElement? PartialFilter = null);
}
