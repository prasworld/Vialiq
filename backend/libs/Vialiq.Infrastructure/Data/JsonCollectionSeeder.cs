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
    private readonly string _matchField;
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

        if (!Enum.IsDefined(_manifest.Tier))
        {
            throw new InvalidOperationException($"Seed file '{filePath}' specifies an invalid SeedTier '{_manifest.Tier}'.");
        }

        if (_manifest.Documents is null)
        {
            throw new InvalidOperationException($"Seed file '{filePath}' must define 'documents'.");
        }

        _matchField = string.IsNullOrWhiteSpace(_manifest.MatchField)
            ? DefaultMatchField
            : _manifest.MatchField;

        _documents = _manifest.Documents
            .Select(el => BsonDocument.Parse(el.GetRawText()))
            .ToArray();

        var seenKeys = new HashSet<BsonValue>();
        for (var i = 0; i < _documents.Count; i++)
        {
            if (!_documents[i].Contains(_matchField) || _documents[i][_matchField].IsBsonNull)
            {
                throw new InvalidOperationException(
                    $"Seed file '{filePath}' document at index {i} is missing required matchField '{_matchField}'.");
            }

            if (!seenKeys.Add(_documents[i][_matchField]))
            {
                throw new InvalidOperationException(
                    $"Seed file '{filePath}' contains duplicate matchField '{_matchField}' value '{_documents[i][_matchField]}'.");
            }
        }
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

        if (_documents.Count == 0)
        {
            return new SeedStepResult(
                SeederId,
                Tier,
                Changed: false,
                Summary: $"Manifest '{SeederId}' contains no documents for '{_manifest.Collection}'.");
        }

        var collection = database.GetCollection<BsonDocument>(_manifest.Collection);
        var writes = _documents
            .Select(doc => new UpdateOneModel<BsonDocument>(
                Builders<BsonDocument>.Filter.Eq(_matchField, doc[_matchField]),
                new BsonDocumentUpdateDefinition<BsonDocument>(new BsonDocument("$setOnInsert", doc)))
            {
                IsUpsert = true
            })
            .ToArray();

        var bulkResult = await collection
            .BulkWriteAsync(writes, new BulkWriteOptions { IsOrdered = false }, cancellationToken)
            .ConfigureAwait(false);

        var insertedCount = bulkResult.Upserts.Count;
        var summary = insertedCount > 0
            ? $"Inserted {insertedCount} missing document(s) into '{_manifest.Collection}'."
            : $"All {_documents.Count} document(s) already present in '{_manifest.Collection}'.";

        return new SeedStepResult(
            SeederId,
            Tier,
            Changed: insertedCount > 0,
            Summary: summary);
    }

    private async Task<IReadOnlyList<BsonDocument>> FindMissingDocumentsAsync(
        IMongoDatabase database,
        CancellationToken cancellationToken)
    {
        var keys = _documents
            .Select(d => d[_matchField])
            .ToArray();

        var collection = database.GetCollection<BsonDocument>(_manifest.Collection);
        var filter = Builders<BsonDocument>.Filter.In(_matchField, keys);
        var projection = Builders<BsonDocument>.Projection.Include(_matchField);

        var existingDocs = await collection
            .Find(filter)
            .Project(projection)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);

        var existingKeys = existingDocs
            .Where(d => d.Contains(_matchField))
            .Select(d => d[_matchField])
            .ToHashSet();

        return _documents
            .Where(d => !existingKeys.Contains(d[_matchField]))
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
