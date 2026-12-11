namespace Vialiq.Infrastructure.Tests.Data;

using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using MongoDB.Bson;
using MongoDB.Bson.Serialization;
using MongoDB.Driver;
using Vialiq.Core.Models.Database;
using Vialiq.Infrastructure.Data;
using Xunit;

public class JsonMigrationAndSeederTests
{
    [Fact]
    public void JsonIndexMigrationStep_ComputesDeterministicChecksumFromFile()
    {
        var tempFile = Path.GetTempFileName();
        try
        {
            File.WriteAllText(tempFile, """
            {
              "migrationId": "0002_TestIndexes",
              "description": "Test index migration",
              "collections": [
                {
                  "collection": "standard_codelists",
                  "indexes": [
                    { "name": "ix_code", "keys": { "codelistCode": 1 }, "unique": true }
                  ]
                }
              ]
            }
            """);

            var stepA = new JsonIndexMigrationStep(tempFile);
            var stepB = new JsonIndexMigrationStep(tempFile);

            Assert.Equal("0002_TestIndexes", stepA.MigrationId);
            Assert.Equal(stepA.Checksum, stepB.Checksum);
            Assert.Equal(64, stepA.Checksum.Length);
        }
        finally
        {
            File.Delete(tempFile);
        }
    }

    [Fact]
    public async Task JsonCollectionSeeder_InsertsOnlyMissingDocuments_PreservingExisting()
    {
        var tempFile = Path.GetTempFileName();
        try
        {
            File.WriteAllText(tempFile, """
            {
              "seederId": "tier1-test-codelists",
              "tier": 1,
              "order": 1,
              "collection": "standard_codelists",
              "matchField": "_id",
              "documents": [
                { "_id": "cl-1", "codelistCode": "EDF_FORMOID_MAP" },
                { "_id": "cl-2", "codelistCode": "AE_SEVERITY" }
              ]
            }
            """);

            var store = new List<BsonDocument>
            {
                new("_id", "cl-1") { { "codelistCode", "EDF_FORMOID_MAP" }, { "customAdminNote", "edited" } }
            };
            var db = InMemoryBsonDatabase.Create(store);

            var seeder = new JsonCollectionSeeder(tempFile);

            Assert.True(await seeder.ShouldRunAsync(db));
            var outcome = await seeder.SeedAsync(db);

            Assert.True(outcome.IsSuccess);
            Assert.True(outcome.Value.Changed);
            Assert.Equal(2, store.Count);
            Assert.Equal("edited", store[0]["customAdminNote"].AsString);
            Assert.Equal("cl-2", store[1]["_id"].AsString);

            // Second run must report no changes needed.
            Assert.False(await seeder.ShouldRunAsync(db));
            var second = await seeder.SeedAsync(db);
            Assert.True(second.IsSuccess);
            Assert.False(second.Value.Changed);
        }
        finally
        {
            File.Delete(tempFile);
        }
    }

    [Fact]
    public void JsonCollectionSeeder_ThrowsInvalidOperationException_WhenDocumentMissingMatchField()
    {
        var tempFile = Path.GetTempFileName();
        try
        {
            File.WriteAllText(tempFile, """
            {
              "seederId": "tier1-missing-key",
              "tier": 1,
              "order": 1,
              "collection": "standard_codelists",
              "documents": [
                { "codelistCode": "NO_ID_OR_MATCH" }
              ]
            }
            """);

            var ex = Assert.Throws<InvalidOperationException>(() => new JsonCollectionSeeder(tempFile));
            Assert.Contains("missing required matchField '_id'", ex.Message, StringComparison.Ordinal);
        }
        finally
        {
            File.Delete(tempFile);
        }
    }

    private static class InMemoryBsonDatabase
    {
        public static IMongoDatabase Create(List<BsonDocument> store)
        {
            var dbProxy = DispatchProxy.Create<IMongoDatabase, DbProxy>();
            ((DbProxy)(object)dbProxy).Store = store;
            return dbProxy;
        }

#pragma warning disable CA1852
        public class DbProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public List<BsonDocument> Store { get; set; } = new();

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
            {
                if (targetMethod?.Name == nameof(IMongoDatabase.GetCollection))
                {
                    var col = DispatchProxy.Create<IMongoCollection<BsonDocument>, ColProxy>();
                    ((ColProxy)(object)col).Store = Store;
                    return col;
                }

                throw new NotSupportedException();
            }
        }

#pragma warning disable CA1852
        public class ColProxy : DispatchProxy
#pragma warning restore CA1852
        {
            public List<BsonDocument> Store { get; set; } = new();

            protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
            {
                switch (targetMethod?.Name)
                {
                    case nameof(IMongoCollection<BsonDocument>.InsertManyAsync):
                        Store.AddRange((IEnumerable<BsonDocument>)args![0]!);
                        return Task.CompletedTask;

                    case nameof(IMongoCollection<BsonDocument>.BulkWriteAsync):
                        var requests = ((IEnumerable<WriteModel<BsonDocument>>)args![0]!).ToList();
                        var upserts = new List<BulkWriteUpsert>();
                        var serializer = BsonSerializer.SerializerRegistry.GetSerializer<BsonDocument>();
                        var renderArgs = new RenderArgs<BsonDocument>(serializer, BsonSerializer.SerializerRegistry);

                        for (var i = 0; i < requests.Count; i++)
                        {
                            if (requests[i] is UpdateOneModel<BsonDocument> updateOne)
                            {
                                var filterDoc = updateOne.Filter.Render(renderArgs);
                                var matched = Store.Any(existing =>
                                    filterDoc.Elements.All(e => existing.TryGetValue(e.Name, out var val) && Equals(val, e.Value)));

                                if (!matched && updateOne.IsUpsert)
                                {
                                    var renderedUpdate = updateOne.Update.Render(renderArgs).AsBsonDocument;
                                    var toInsert = renderedUpdate.TryGetValue("$setOnInsert", out var setOnInsert)
                                        ? setOnInsert.AsBsonDocument.DeepClone().AsBsonDocument
                                        : new BsonDocument();
                                    Store.Add(toInsert);
                                    upserts.Add((BulkWriteUpsert)Activator.CreateInstance(
                                        typeof(BulkWriteUpsert),
                                        BindingFlags.Instance | BindingFlags.NonPublic,
                                        null,
                                        new object[] { i, toInsert.GetValue("_id", BsonNull.Value) },
                                        null)!);
                                }
                            }
                        }

                        BulkWriteResult<BsonDocument> bulkResult = new StubBulkWriteResult(upserts);
                        return Task.FromResult(bulkResult);

                    case nameof(IMongoCollection<BsonDocument>.FindAsync):
                        IEnumerable<BsonDocument> matchedDocs = Store;
                        if (args?[0] is FilterDefinition<BsonDocument> filterDef)
                        {
                            var findSerializer = BsonSerializer.SerializerRegistry.GetSerializer<BsonDocument>();
                            var filterDoc = filterDef.Render(new RenderArgs<BsonDocument>(findSerializer, BsonSerializer.SerializerRegistry));
                            matchedDocs = Store.Where(doc => MatchesFilter(doc, filterDoc));
                        }

                        IAsyncCursor<BsonDocument> cursor = new Cursor(matchedDocs.ToList());
                        return Task.FromResult(cursor);

                    default:
                        throw new NotSupportedException($"IMongoCollection.{targetMethod?.Name} is not stubbed.");
                }
            }
        }

        private sealed class Cursor(IReadOnlyList<BsonDocument> items) : IAsyncCursor<BsonDocument>
        {
            private bool _moved;
            public IEnumerable<BsonDocument> Current => _moved ? items : Array.Empty<BsonDocument>();
            public bool MoveNext(CancellationToken cancellationToken = default)
            {
                if (_moved) return false;
                _moved = true;
                return items.Count > 0;
            }
            public Task<bool> MoveNextAsync(CancellationToken cancellationToken = default) =>
                Task.FromResult(MoveNext(cancellationToken));
            public void Dispose() { }
        }

        private static bool MatchesFilter(BsonDocument doc, BsonDocument filterDoc)
        {
            foreach (var elem in filterDoc.Elements)
            {
                if (!doc.TryGetValue(elem.Name, out var docVal))
                {
                    return false;
                }

                if (elem.Value is BsonDocument opDoc && opDoc.TryGetValue("$in", out var inArray) && inArray is BsonArray arr)
                {
                    if (!arr.Contains(docVal))
                    {
                        return false;
                    }
                }
                else if (!Equals(docVal, elem.Value))
                {
                    return false;
                }
            }

            return true;
        }

        private sealed class StubBulkWriteResult : BulkWriteResult<BsonDocument>
        {
            private readonly IReadOnlyList<BulkWriteUpsert> _upserts;

            public StubBulkWriteResult(IReadOnlyList<BulkWriteUpsert> upserts)
                : base(0, Array.Empty<WriteModel<BsonDocument>>())
            {
                _upserts = upserts;
            }

            public override long DeletedCount => 0;
            public override long InsertedCount => 0;
            public override bool IsAcknowledged => true;
            public override bool IsModifiedCountAvailable => true;
            public override long MatchedCount => 0;
            public override long ModifiedCount => 0;
            public override IReadOnlyList<BulkWriteUpsert> Upserts => _upserts;
        }
    }
}
