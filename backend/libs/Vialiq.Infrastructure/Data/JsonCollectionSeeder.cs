namespace Vialiq.Infrastructure.Data;

using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using MongoDB.Bson;
using MongoDB.Driver;
using Vialiq.Core.Common;
using Vialiq.Core.Constants;
using Vialiq.Core.Interfaces;
using Vialiq.Core.Models.Database;

/// <summary>
/// Declarative JSON-driven, idempotent MongoDB seeder.
/// Inserts only documents whose <c>matchField</c> (default <c>_id</c>) does not yet exist
/// in the target collection, preserving any subsequent admin or user edits.
/// </summary>
public sealed class JsonCollectionSeeder : IDataSeeder
{
    private const string DefaultMatchField = "_id";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly JsonSeedManifest _manifest;
    private readonly IReadOnlyList<BsonDocument> _documents;

    public JsonCollectionSeeder(string filePath)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(filePath);

        var rawJson = File.ReadAllText(filePath, Encoding.UTF8);
        _manifest = JsonSerializer.Deserialize<JsonSeedManifest>(rawJson, JsonOptions)
            ?? throw new InvalidOperationException($"Failed to deserialize seed file '{filePath}'.");

        if (string.IsNullOrWhiteSpace(_manifest.SeederId) || string.IsNullOrWhiteSpace(_manifest.Collection))
        {
            throw new InvalidOperationException($"Seed file '{filePath}' must specify 'seederId' and 'collection'.");
        }

        _documents = _manifest.Documents
            .Select(el => BsonDocument.Parse(el.GetRawText()))
            .ToArray();
    }

    public string SeederId => _manifest.SeederId;

    public SeedTier Tier => _manifest.Tier;

    public int Order => _manifest.Order;

    public async Task<bool> ShouldRunAsync(IMongoDatabase database, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(database);
        if (_documents.Count == 0)
        {
            return false;
        }

        var missing = await FindMissingDocumentsAsync(database, cancellationToken).ConfigureAwait(false);
        return missing.Count > 0;
    }

    public async Task<Result<SeedStepResult, SeedError>> SeedAsync(
        IMongoDatabase database,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(database);

        var missing = await FindMissingDocumentsAsync(database, cancellationToken).ConfigureAwait(false);
        if (missing.Count == 0)
        {
            return new SeedStepResult(
                SeederId,
                Tier,
                Changed: false,
                $"All {_documents.Count} document(s) already present in '{_manifest.Collection}'.");
        }

        var collection = database.GetCollection<BsonDocument>(_manifest.Collection);
        await collection.InsertManyAsync(missing, cancellationToken: cancellationToken).ConfigureAwait(false);

        return new SeedStepResult(
            SeederId,
            Tier,
            Changed: true,
            $"Inserted {missing.Count} missing document(s) into '{_manifest.Collection}'.");
    }

    private async Task<IReadOnlyList<BsonDocument>> FindMissingDocumentsAsync(
        IMongoDatabase database,
        CancellationToken cancellationToken)
    {
        var matchField = string.IsNullOrWhiteSpace(_manifest.MatchField)
            ? DefaultMatchField
            : _manifest.MatchField;

        var keys = _documents
            .Where(d => d.Contains(matchField))
            .Select(d => d[matchField])
            .ToArray();

        if (keys.Length == 0)
        {
            return _documents;
        }

        var collection = database.GetCollection<BsonDocument>(_manifest.Collection);
        var filter = Builders<BsonDocument>.Filter.In(matchField, keys);
        var projection = Builders<BsonDocument>.Projection.Include(matchField);

        var existingDocs = await collection
            .Find(filter)
            .Project(projection)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);

        var existingKeys = existingDocs
            .Where(d => d.Contains(matchField))
            .Select(d => d[matchField])
            .ToHashSet();

        return _documents
            .Where(d => !d.Contains(matchField) || !existingKeys.Contains(d[matchField]))
            .ToArray();
    }

    public sealed record JsonSeedManifest(
        string SeederId,
        SeedTier Tier,
        int Order,
        string Collection,
        IReadOnlyList<JsonElement> Documents,
        string? MatchField = null);
}
