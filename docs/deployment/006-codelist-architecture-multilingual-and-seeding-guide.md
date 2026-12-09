# Codelist Architecture, Multilingual Terminology & Seeding Guide

> **Document ID:** `VIALIQ-DEPLOY-006`  
> **Status:** Active Architecture Standard  
> **Target Audience:** Platform Architects, Backend Engineers, Frontend Engineers, Study Designers, DevOps, CSV/GxP Auditors  
> **Target Systems:** MongoDB 7.0 (3-Layer GxP Topology), `Vialiq.Migrator` (.NET 9), `Vialiq.Edc.Api`, `Vialiq.SuperAdmin.Api`, `Vialiq.Caching`  
> **Related Architecture Documents:**
> - [005: Database Migrations, Stratified Seeding & Environment Deployment Guide](./005-database-migrations-and-seeding-deployment-guide.md)
> - [004: Database Security, Secrets Management & CI/CD Configuration Guide](./004-database-security-and-cicd-configuration-guide.md)
> - [006: API Controller Conventions, Seeding & Migration ADR](../backend-architecture/api/006-api-controller-conventions-seeding-and-migration-adr.md)

---

## 1. Purpose & Core Clinical Principle (CDISC / 21 CFR Part 11)

Clinical platforms rely heavily on controlled key-value codelists (for example, `EDF -> FORMOID`, Adverse Event severity grades, relationship to study drug, units of measure, and CDISC ODM / SDTM terminology). In a multi-tenant, multi-region, multilingual Electronic Data Capture (EDC) system, codelists must satisfy two strict requirements:

1. **Semantic & Statistical Uniformity:** Data captured across US (`en`), Japan (`ja`), Germany (`de`), and France (`fr`) clinical sites must store **identical, language-independent codes** in clinical records (`crf_entries`), edit checks, and regulatory exports.
2. **Human-Readable Localization & Auditability:** Site investigators and monitors must view **localized labels** in their preferred language, and auditors must be able to reconstruct the exact codelist version and label presented at the time of data entry (FDA 21 CFR Part 11).

### The Golden Rule
- **NEVER translate `key` or `value`** (canonical identifiers such as `"EDF"` and `"FORMOID"`).
- **ONLY translate `labels` and `descriptions`**, stored as a BCP-47 locale dictionary inside each codelist item.

---

## 2. Multi-Layer Placement Strategy (Clinical Plane Only — Never Control Plane)

> [!IMPORTANT]
> Codelists and `FormOID`s are **clinical/product domain objects**. They **must NOT live in `vialiq_control_plane`** (`rs-admin`). `vialiq_control_plane` stores infrastructure/platform metadata only (`platform_operators`, `tenants`, `study_registry`, `product_catalog`, `control_plane_audit`).

Codelists live strictly on the **Clinical / Product Plane** based on ownership:

| Codelist Category | MongoDB Cluster & Database | Collection | How Updated |
|---|---|---|---|
| **Vendor / Shared Clinical Reference Codelists** (e.g. CDISC CT, ISO Units/Countries, standard `EDF -> FORMOID` templates) | **EDC Shared Library DB** (`vialiq_edc_library` on clinical cluster) or cloned into study DBs on provisioning | `standard_codelists` | `Vialiq.Migrator` (EDC scope) / Tier 2 provisioning |
| **Study-Specific / Sponsor Codelists** (e.g. protocol-specific `FORMOID`s, visit codes, custom dropdowns) | **Layer 2 Dev** (`study_{id}_dev`) or **Layer 3 Prod** (`study_{id}_{zone}_prod`) | `study_codelists` | **Study Upversioning** (Protocol Amendment) & Tenant Admin / Study Designer |
| **Local Dev Sample Codelists** (synthetic test dictionaries) | **Layer 2 Dev Local** (`IsDevelopment()` only) | `study_codelists` | **Tier 3** (`DevelopmentFixture`) |

### Resolution Precedence (Study Override Pattern)
When resolving a `codelistCode` inside an active study context (`TenantStudyContext`):
1. Check **`study_{id}_{env}.study_codelists`** first (handles all protocol-specific codelists, overrides, and study upversioned definitions).
2. Fall back to **`vialiq_edc_library.standard_codelists`** (on the clinical plane, cached in Redis) if the study uses the uncustomized vendor standard.

---

## 3. Canonical MongoDB Document Schema

### 3.1 Multilingual Document Structure
```json
{
  "_id": "cl-edc-edf-formoid-v1.0.0",
  "codelistCode": "EDF_FORMOID_MAP",
  "product": "vialiq.edc",
  "scope": "GLOBAL",
  "version": "1.0.0",
  "defaultLocale": "en",
  "isEditable": true,
  "isSystemManaged": false,
  "isActive": true,
  "items": [
    {
      "key": "EDF",
      "value": "FORMOID",
      "labels": {
        "en": "Electronic Data Form OID",
        "en-US": "Electronic Data Form OID",
        "ja": "電子データフォーム OID",
        "de": "Elektronisches Datenformular OID",
        "fr": "Identifiant de formulaire électronique (OID)"
      },
      "descriptions": {
        "en": "Canonical CDISC ODM Form Object Identifier mapping for EDF templates.",
        "ja": "EDFテンプレートの標準CDISC ODMフォームOIDマッピング。"
      },
      "order": 1,
      "isActive": true
    }
  ],
  "createdBy": "system:bootstrap",
  "createdAtUtc": "2026-12-06T12:00:00Z",
  "updatedBy": "system:bootstrap",
  "updatedAtUtc": "2026-12-06T12:00:00Z"
}
```

### 3.2 Immutable C# Domain Model (`Vialiq.Core` / `Vialiq.Platform.Core`)
Per `.agents/rules/backend-functional-generic-architecture.md`, codelist models must be immutable `sealed record` types using `IReadOnlyList<T>` and `IReadOnlyDictionary<string, string>`:

```csharp
public sealed record CodelistItem
{
    public string Key { get; init; } = string.Empty;
    public string Value { get; init; } = string.Empty;
    public IReadOnlyDictionary<string, string> Labels { get; init; } =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
    public IReadOnlyDictionary<string, string> Descriptions { get; init; } =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
    public int Order { get; init; }
    public bool IsActive { get; init; } = true;
}

public sealed record CodelistEntity
{
    public string Id { get; init; } = string.Empty;
    public string CodelistCode { get; init; } = string.Empty;
    public string Product { get; init; } = string.Empty;
    public string Scope { get; init; } = string.Empty;
    public string Version { get; init; } = string.Empty;
    public string DefaultLocale { get; init; } = "en";
    public bool IsEditable { get; init; } = true;
    public bool IsSystemManaged { get; init; }
    public bool IsActive { get; init; } = true;
    public IReadOnlyList<CodelistItem> Items { get; init; } = Array.Empty<CodelistItem>();
    public string CreatedBy { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
    public string UpdatedBy { get; init; } = string.Empty;
    public DateTime UpdatedAtUtc { get; init; }
}
```

### 3.3 GxP Versioning & Immutability Policy
- **Published Versions Are Immutable for Clinical Data:** Once a codelist version (`1.0.0`) is referenced by submitted/signed `crf_entries`, existing `key -> value` pairs **must never be deleted or reassigned**.
- **Adding Translations or Deprecating Items:**
  - Adding a new locale (e.g., `"es"`) to `labels` or marking an item `isActive: false` can be audited in-place or published as a minor version (`1.1.0`) depending on protocol lock rules.
  - Changing `key` or `value` semantics requires a **new version** (`2.0.0`), while historical CRF records retain `codelistVersion: "1.0.0"`.

---

## 4. Migration (`__system_migrations`) vs. Seeding (`__system_seeds`)

Codelists follow the strict separation between **structural evolution** and **data initialization**:

### 4.1 What Goes in a Migration (`IDatabaseMigrationStep` → `__system_migrations`)
Create a `MigrationScope.StudyDatabase` (or `vialiq_edc_library`) index migration (e.g., via declarative JSON in `Vialiq.Migrator`) to enforce database invariants:
- **Unique Compound Index:** `{ "codelistCode": 1, "version": 1 }` (prevents duplicate codelist versions).
- **Lookup Indexes:** `{ "product": 1, "isActive": 1 }` and `{ "items.key": 1 }`.
- Never insert mutable business/translation data inside a migration step — migrations are checksum-locked and run once forever.

### 4.2 What Goes in a Seeder (`IDataSeeder` → `__system_seeds`)
Create an idempotent `JsonCollectionSeeder`:
1. **Shared EDC Library (`vialiq_edc_library.standard_codelists`):** Checks whether `codelistCode + version` (e.g. `EDF_FORMOID_MAP`, `1.0.0`) already exists so edits or added translations are never overwritten on subsequent deployments.
2. **Tier 2 Study Provisioning & Upversioning:** When a new study is provisioned, Tier 2 seeders populate `study_{id}_{env}.study_codelists`. Subsequent study-local codelist or `FormOID` changes are carried out by **Study Upversioning** (never by Control Plane migrations).

---

## 5. Multilingual Resolution, Fallback & Caching

### 5.1 Deterministic Locale Fallback Pipeline
Resolution must be implemented as a pure function with zero exceptions:

```
Requested Locale (e.g. "ja-JP")
   │
   ├─► 1. Exact match in item.Labels["ja-JP"]
   ├─► 2. Base language match in item.Labels["ja"]
   ├─► 3. Codelist default match in item.Labels[codelist.DefaultLocale] ("en")
   └─► 4. Final safe fallback: item.Key ("EDF")
```

### 5.2 Distributed Caching (`Vialiq.Caching`)
Because codelists are read on nearly every form render and validation check:
- **Cache Key Pattern:** `codelist:{scope}:{studyIdOrGlobal}:{codelistCode}:{version}:{locale}`
- **Read Path:** Check Redis / `HybridCache` via `IScopedCacheService`; on miss, load from MongoDB, resolve labels for `locale`, and cache with sliding/absolute TTL.
- **Invalidation:** Whenever `Vialiq.TenantAdmin.Api` or `Vialiq.Edc.Api` updates a codelist (adding translations, toggling `isActive`, or publishing a new version), publish a Redis invalidation/eviction for that `codelistCode` so all clinical-plane API pods serve fresh translations immediately (`Vialiq.SuperAdmin.Api` never mutates or reads clinical codelists).

---

## 6. Editing & Audit Trail Lifecycle (21 CFR Part 11)

When an authorized Tenant Admin or Study Designer modifies a study codelist (e.g. adds a `"de"` translation or adds a new key-value pair):
1. **Authorization:** Verified against study/tenant role (`TenantAdmin` / `StudyDesigner` via `Vialiq.TenantAdmin.Api` or `Vialiq.Edc.Api`).
2. **Validation:** Rejects duplicate `key` values within the same codelist version and rejects mutating `key`/`value` on locked versions.
3. **Persistence:** Uses immutable `with { ... }` replacement in MongoDB (`UpdatedBy`, `UpdatedAtUtc`).
4. **Hash-Chained Audit Log:** Appends an immutable entry (`CODELIST_CREATED`, `CODELIST_TRANSLATION_UPDATED`, `CODELIST_VERSION_PUBLISHED`) to `clinical_audit_records` (or `edc_library_audit` for vendor library edits) capturing `ActorId`, `ReasonForChange`, `PreviousHash`, `EntryHash`, and before/after diff metadata.

---

## 7. Implementation & Deployment Checklist

- [ ] **Index Migration:** Add `MigrationScope.StudyDatabase` index migration in `Vialiq.Migrator` (via declarative JSON manifest) before deploying study codelist endpoints.
- [ ] **Tier 2 Seeder:** Seed initial study codelists during study provisioning (`study_{id}_{env}`), preserving study upversioning immutability.
- [ ] **Immutable Records:** Define `CodelistEntity` and `CodelistItem` as `sealed record` types in `Vialiq.Core` (never `Vialiq.Platform.Core`).
- [ ] **Pure Fallback Resolver:** Implement deterministic BCP-47 fallback (`exact -> base -> defaultLocale -> key`) with unit tests.
- [ ] **Cache Invalidation & Audit:** Wire `IScopedCacheService` invalidation and hash-chained audit logging on every codelist mutation endpoint.
