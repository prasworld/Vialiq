# SAS-BOOT-001: Alpha User Bootstrap & Platform Operator Lifecycle

> **Document ID:** `SAS-BOOT-001`  
> **Status:** Accepted  
> **Date:** 2026-11-24  
> **Domain:** Platform Operations — Day-0 Bootstrap, Operator Account Seeding, Identity Provisioning  
> **Target Subsystems:**
> - Dedicated Migrator Host: `backend/apps/platform/Vialiq.Migrator/Bootstrap/AlphaSuperAdminSeeder.cs` (paired with `IActivationTokenDispatcher` and `AlphaBootstrapOptions`)
> - Cluster 0 Collection: `vialiq_control_plane.platform_operators`
> - Activation Endpoint: `backend/apps/platform/Vialiq.SuperAdmin.Api/Controllers/AuthController.cs`
> - Frontend UI: `apps/platform/super-admin` (`@vialiq/platform-auth`)
> **Related Documents:**
> - [ADR-005: Multi-Product Platform Architecture](../../adr/005-multi-product-platform-and-workspace-layout-adr.md)
> - [SAS-AUTH-001: Shared Platform Auth Library](./03-shared-platform-auth-library.md)
> - [SAS-INFRA-001: Platform Ingress & NGINX Gateway](./04-local-docker-subdomain-emulation-nginx.md)

---

## 1. Executive Decision: Automated Migrator Bootstrap (Option A)

To eliminate manual scripts and multi-replica Web API startup races, the platform runs **Automated Bootstrap inside the dedicated `Vialiq.Migrator` host** (`AlphaSuperAdminSeeder` guarded by `MongoMigrationDistributedLock` — never inside `Vialiq.SuperAdmin.Api` startup).

Before API pods start, `Vialiq.Migrator` executes an idempotent check on `vialiq_control_plane.platform_operators` (`IsAlpha == true`):

```mermaid
flowchart TD
    START["Vialiq.Migrator Job (Distributed Lock)"] --> CHECK{"Any IsAlpha operator in<br/>'platform_operators'?"}
    
    CHECK -->|Yes| NOOP["Bootstrap skipped<br/>(System already initialized)"]
    CHECK -->|No| ENV_CHECK{"IsDevelopment() &&<br/>AlphaPassword configured?"}
    
    ENV_CHECK -->|True (Local Dev)| DEV_SEED["Development Mode:<br/>1. Read Bootstrap:AlphaEmail ('alpha-admin@vialiq.local')<br/>   & Bootstrap:AlphaPassword from appsettings.Development.json<br/>2. Hash password via PBKDF2-SHA256<br/>3. Assign 'platform-alpha-admin' role<br/>4. Insert ACTIVE record atomically with audit"]
    
    ENV_CHECK -->|False (Production / Staging)| PROD_SEED["Production Mode (Zero-Touch):<br/>1. Read BOOTSTRAP_ALPHA_EMAIL from env/Vault<br/>2. Generate 32-byte activation token (SHA-256 hash stored, 48h TTL)<br/>3. Dispatch token out-of-band via IActivationTokenDispatcher<br/>   (0600 BOOTSTRAP_ACTIVATION_OUTPUT_FILE / SMTP / Vault — never stdout)<br/>4. Commit PENDING_ACTIVATION record + audit atomically"]
```

---

## 2. Development Mode Execution (`IsDevelopment()`)

### 2.1 Configuration-Driven Dev Seeding
In development mode, credentials are loaded from `appsettings.Development.json` or environment variables (never hardcoded in C#):

1. **Idempotent Check:** Reads `vialiq_control_plane.platform_operators` (`IsAlpha == true`).
2. **Configuration Lookup:** Reads `Bootstrap:AlphaEmail` (`alpha-admin@vialiq.local`) and `Bootstrap:AlphaPassword` via `IOptions<AlphaBootstrapOptions>` / `IConfiguration` (`BOOTSTRAP_ALPHA_EMAIL`, `BOOTSTRAP_ALPHA_PASSWORD`).
3. **Cluster 0 Record Insertion (Atomic Transaction + Hash-Chained Audit):**
   ```json
   {
     "_id": "op-alpha-super-admin",
     "email": "alpha-admin@vialiq.local",
     "normalizedEmail": "ALPHA-ADMIN@VIALIQ.LOCAL",
     "displayName": "Platform Alpha Administrator (Local Dev)",
     "role": "platform-alpha-admin",
     "status": "ACTIVE",
     "mfaRequired": false,
     "mfaEnrolled": false
   }
   ```
4. **Log Output:** Logs confirmation without printing passwords (`Development Alpha Super-Admin seeded (alpha-admin@vialiq.local) in ACTIVE state`). If `AlphaPassword` is omitted in dev, seeds `PENDING_ACTIVATION` and dispatches the dev token via `IActivationTokenDispatcher`.

---

## 3. Production Mode Execution (Strict Security)

In staging/production environments (`DOTNET_ENVIRONMENT=Staging|Production`):

1. **Zero Hardcoded Passwords:** Reads `BOOTSTRAP_ALPHA_EMAIL` from Vault / KMS / environment variable; `AlphaPassword` is explicitly ignored outside Development.
2. **Account Creation in `PENDING_ACTIVATION` State:**
   - Stores only the SHA-256 `ActivationTokenHash` with a 48-hour expiry (`ActivationTokenExpiresAtUtc`).
3. **Out-of-Band Token Dispatch & Failure-Window Recovery (Never Stdout):**
   - For external channels (SMTP/Vault), persist an idempotent outbox/handoff state in MongoDB within the transaction and dispatch post-commit with retries so an external side effect can never succeed for a rolled-back DB record.
   - For local/file handoff (`BOOTSTRAP_ACTIVATION_OUTPUT_FILE`), `IActivationTokenDispatcher` writes the sealed JSON atomically with POSIX `0600` permissions (never printing plaintext tokens to stdout); if commit fails after file write, `ShouldRunAsync()` remains `true` so the next `Vialiq.Migrator` run generates a fresh token and atomically replaces the file (leaving the uncommitted token unusable since no hash was persisted).
4. **First-Time Password & MFA Enrollment:**
   - Alpha user activates via `POST /api/v1/auth/activate` with a minimum 12-character password and enrolls MFA.

---

## 4. Platform Operator Role Hierarchy (RBAC)

Super Admin accounts are strictly segregated into three non-overlapping operator roles:

| Role Name | Scope & Privileges | Permitted Actions |
|---|---|---|
| `platform-alpha-admin` | **Root Operator** (Owner) | Full access. Can invite secondary operators, manage platform product catalog, provision/suspend tenants, and perform break-glass actions. |
| `platform-operator` | **Standard Platform Admin** | Tenant provisioning, entitlement quota management, tenant admin invites, identity configuration. **Cannot** invite other platform operators. |
| `platform-support-readonly` | **Platform Support / Auditor** | Read-only access to tenant lists, quotas, and control-plane audit logs. Cannot modify any configuration or reset credentials. |

> [!CRITICAL]
> **Strict Prohibition:** Platform operator roles **never grant access** to clinical trial data in Cluster 1 or Cluster 2. Operator JWTs are signed exclusively by `platform-admin` and rejected by `Vialiq.Edc.Api`.

---

## 5. C# Migrator Seeder Blueprint (`Vialiq.Migrator`)

```csharp
// backend/apps/platform/Vialiq.Migrator/Bootstrap/AlphaSuperAdminSeeder.cs

public sealed class AlphaSuperAdminSeeder : IDataSeeder
{
    public async Task<bool> ShouldRunAsync(IMongoDatabase database, CancellationToken cancellationToken = default)
    {
        var operators = database.GetCollection<PlatformOperatorEntity>(MongoSystemCollections.PlatformOperators);
        return await operators.CountDocumentsAsync(
            Builders<PlatformOperatorEntity>.Filter.Eq(o => o.IsAlpha, true),
            cancellationToken: cancellationToken) == 0;
    }

    public async Task<Result<SeedStepResult, SeedError>> SeedAsync(
        IMongoDatabase database,
        CancellationToken cancellationToken = default)
    {
        // Read email and optional dev-only password strictly from configuration/env (no hardcoded secrets).
        var email = ResolveAlphaEmail();
        if (string.IsNullOrWhiteSpace(email))
            return new SeedStepResult(SeederId, Tier, Changed: false, ControlPlaneConstants.Bootstrap.SkippedMissingEmail);

        var devPassword = _environment.IsDevelopment() ? ResolveDevAlphaPassword() : null;
        var isDirectActiveDev = !string.IsNullOrWhiteSpace(devPassword);

        // Persist operator + hash-chained audit atomically inside an ACID transaction.
        // External SMTP/Vault integrations should use a post-commit outbox; atomic 0600 file
        // handoff is safe to overwrite on retry if commit fails.
        ...
    }
}
```
