# Database Migrations, Stratified Seeding & Environment Deployment Guide

> **Document ID:** `VIALIQ-DEPLOY-005`  
> **Status:** Active Architecture Standard  
> **Target Audience:** DevOps Engineers, Platform Architects, Release Managers, Backend Engineers, CSV/GxP Auditors  
> **Target Systems:** MongoDB 7.0 (3-Layer GxP Topology), `Vialiq.Migrator` (.NET 9), Kubernetes / Helm / On-Premise  
> **Related Architecture Documents:**
> - [004: Database Security, Secrets Management & CI/CD Configuration Guide](./004-database-security-and-cicd-configuration-guide.md)
> - [006: API Controller Conventions, Seeding & Migration ADR](../backend-architecture/api/006-api-controller-conventions-seeding-and-migration-adr.md)
> - [FTS-004: Super-Admin Control Plane & Tenant Provisioning Specification](../functional-and-technical-specs/004-super-admin-control-plane-and-tenant-provisioning-specification.md)

---

## 1. Purpose & Architectural Model

In Vialiq's 3-layer multi-cluster MongoDB topology, database evolution is decoupled from Web API startup and strictly separates **Platform Infrastructure** from **Clinical Study Data**:

- **Strict Control Plane Boundary (`vialiq_control_plane` on `rs-admin`):** Contains **only** platform/infrastructure collections (`platform_operators`, `tenants`, `study_registry`, `product_catalog`, `control_plane_audit`, `__migration_runs`, `__system_migrations`, `__system_seeds`). Zero clinical or study-level objects (`FormOID`, codelists, CRFs) belong in `vialiq_control_plane`.
- **Two-Phase Orchestrated Rollout (`ControlPlaneBootstrapRunner`):**
  1. **Phase 1 — Control Plane First:** Runs `MigrationScope.ControlPlane` migrations and Tier 1 / Tier 3 seeders on `vialiq_control_plane`. If Phase 1 fails, the run halts immediately before touching any study DB.
  2. **Phase 2 — Active Studies One-by-One:** Queries `vialiq_control_plane.study_registry` for all `IsActive == true` study databases (`study_{id}_dev` on `rs-dev` and `study_{id}_{zone}_prod` on `rs-prod-*`) and applies `MigrationScope.StudyDatabase` migrations to each study DB sequentially, logging completion per study in `__migration_runs`.
- **Study Upversioning Is Separate:** Study-specific design changes (protocol amendments, custom forms, `FormOID`s, `study_codelists`) are handled at runtime by the Study Upversioning workflow, not `Vialiq.Migrator`.

### Why a Dedicated `Vialiq.Migrator` Executable?
1. **Zero Multi-Replica Race Conditions:** Multiple `Vialiq.SuperAdmin.Api` pods booting simultaneously never race to create indexes or bootstrap the Alpha Super-Admin.
2. **Least-Privilege Security:** Only `Vialiq.Migrator` receives a MongoDB credential with DDL/index permissions (`createIndex`, `__system_migrations` write). Runtime API pods operate with narrower read/write credentials.
3. **Deterministic Release Gate (GAMP 5 / 21 CFR Part 11):** If a migration fails or a checksum mismatch is detected, `Vialiq.Migrator` exits non-zero and halts the rollout before new API code receives traffic.
4. **Native .NET 9 (No JVM / Liquibase):** Avoids introducing a JVM runtime or commercial Liquibase Pro dependencies while keeping entities (`PlatformOperatorEntity`, `ControlPlaneAuditEntry`) strongly typed and synchronized in one solution.

---

## 2. Environment Execution Matrix

`Vialiq.Migrator` adapts its behavior strictly from `DOTNET_ENVIRONMENT` (`IHostEnvironment`) and runtime configuration:

| Behavior | `Development` | `Staging` / `UAT` | `Production` |
|---|---|---|---|
| **Migrations (`__system_migrations`)** | Runs all pending steps | Runs all pending steps | Runs all pending steps |
| **Checksum Verification** | Enforced (fails on mismatch) | Enforced (fails on mismatch) | Enforced (fails on mismatch) |
| **Tier 1 (`SystemBootstrap`)** | Executed | Executed | Executed |
| **Tier 3 (`DevelopmentFixture`)** | Executed | **Blocked & Logged** | **Blocked & Logged** |
| **Alpha Email Source** | Configured via `appsettings.Development.json` (`alpha-admin@vialiq.local`) | **No fallback** (requires `BOOTSTRAP_ALPHA_EMAIL` or skips safely) | **No fallback** (requires `BOOTSTRAP_ALPHA_EMAIL` or skips safely) |
| **Activation Token Logging** | Logged for local developer convenience | **Never logged** | **Never logged** |

---

## 3. Configuration & Environment Variables

All secrets and environment-specific endpoints must be injected at runtime (never committed to Git):

| Variable / Config Key | Required In | Description |
|---|---|---|
| `DOTNET_ENVIRONMENT` | All | `Development`, `Staging`, or `Production`. Controls `IsDevelopment()` fixture guards. |
| `ConnectionStrings__MongoAdmin` | All | Connection string for Layer 1 Admin cluster (`rs-admin`). |
| `MongoOptions__AdminDatabase` | Optional | Target Control Plane database name (defaults to `vialiq_control_plane`). |
| `BOOTSTRAP_ALPHA_EMAIL` (or `Bootstrap__AlphaEmail`) | Initial Prod/Staging Bootstrap | Email of the initial `platform-alpha-admin`. Ignored once an `IsAlpha == true` operator exists. |
| `Bootstrap__AlphaDisplayName` | Optional | Display name for the Alpha Super-Admin (falls back to email local-part if unset). |
| `Bootstrap__AlphaPassword` (or `BOOTSTRAP_ALPHA_PASSWORD`) | Dev Only | Optional initial password used strictly when `IsDevelopment()` is true; ignored in Staging/Production. |
| `BOOTSTRAP_ACTIVATION_OUTPUT_FILE` (or `Bootstrap__ActivationOutputFilePath`) | Optional (Prod/Staging Handoff) | Writes the sealed single-use activation JSON handoff payload out-of-band without printing tokens to stdout. |
| `Bootstrap__ActivationTokenTtlHours` | Optional | Single-use activation token TTL in hours (default: `48`). |
| `Bootstrap__RunLockTtlSeconds` | Optional | Lease duration in seconds for `__migration_locks` (default: `300`). |
| `Bootstrap__StaleHeartbeatSeconds` | Optional | Age threshold in seconds before a crashed `RUNNING` run can be resumed via `--resume-run` (default: `300`). |
| `Bootstrap__RunOnStartup` | Optional | Boolean toggle (`true` by default; set `false` for dry-run/no-op container checks). |

---

## 4. Deployment Procedures by Environment

### 4.1 Local Development
Ensure the Layer 1 Admin MongoDB container (`rs-admin` on `localhost:27017`) is running, then execute:

```bash
dotnet run --project backend/apps/platform/Vialiq.Migrator
```

This applies `0001_ControlPlaneOperatorsAndAuditIndexes` (plus `0002` and `0003`), reads `Bootstrap:AlphaEmail` (`alpha-admin@vialiq.local`) and `Bootstrap:AlphaPassword` from `appsettings.Development.json`, and seeds the local Alpha Super-Admin in `ACTIVE` state for immediate local sign-in (or in `PENDING_ACTIVATION` state with the one-time dev activation token logged if `AlphaPassword` is omitted).

### 4.2 Kubernetes / Helm (Staging & Production)
Run `Vialiq.Migrator` as a **Helm `pre-install,pre-upgrade` Hook Job** (or ArgoCD `PreSync` Hook) so database state is verified before `Vialiq.SuperAdmin.Api` Deployment pods roll out:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: vialiq-migrator-{{ .Release.Revision }}
  annotations:
    "helm.sh/hook": pre-install,pre-upgrade
    "helm.sh/hook-weight": "-5"
    "helm.sh/hook-delete-policy": before-hook-creation
spec:
  backoffLimit: 1
  activeDeadlineSeconds: 300
  template:
    spec:
      restartPolicy: OnFailure
      containers:
        - name: vialiq-migrator
          image: "{{ .Values.registry }}/vialiq-migrator:{{ .Values.image.tag }}"
          env:
            - name: DOTNET_ENVIRONMENT
              value: "{{ .Values.environment }}" # Production | Staging
            - name: ConnectionStrings__MongoAdmin
              valueFrom:
                secretKeyRef:
                  name: vialiq-db-migrator-secrets
                  key: mongo-admin-connection-string
            - name: BOOTSTRAP_ALPHA_EMAIL
              valueFrom:
                secretKeyRef:
                  name: vialiq-bootstrap-secrets
                  key: alpha-email
                  optional: true # Required only for initial cluster bring-up
```

> [!IMPORTANT]
> Set `backoffLimit: 1` (or `0` in strict GxP pipelines) so checksum mismatches or schema errors fail the release immediately instead of retrying indefinitely.

### 4.3 CI/CD Pipeline Gate (GitHub Actions / GitLab CI)
1. **Build & Test Gate:** Run `dotnet build backend/Vialiq.Platform.sln` and `dotnet test backend/Vialiq.Platform.sln --no-build` (validates `Vialiq.Infrastructure.Tests` and `Vialiq.Migrator.Tests`).
2. **Package:** Build and sign (`cosign`) the `vialiq-migrator` container image alongside `vialiq-superadmin-api` using the exact same Git commit SHA so binaries and migrations remain version-locked.
3. **Deploy Order:**
   1. Execute `vialiq-migrator` Job against the target environment.
   2. Wait for `Succeeded` status (`kubectl wait --for=condition=complete job/...`).
   3. Roll out `vialiq-superadmin-api`, `vialiq-tenantadmin-api`, and `vialiq-edc-api`.

### 4.4 Enterprise On-Premise / Windows Server
Publish a self-contained or framework-dependent artifact (`dotnet publish backend/apps/platform/Vialiq.Migrator -c Release`) and execute it during the maintenance window prior to starting IIS AppPools:

```powershell
$env:DOTNET_ENVIRONMENT = "Production"
$env:ConnectionStrings__MongoAdmin = "<vault-injected-connection-string>"
.\Vialiq.Migrator.exe
if ($LASTEXITCODE -ne 0) { throw "Vialiq.Migrator failed. Aborting IIS deployment." }
```

---

## 5. Transactions, Fault Tolerance, Restart & Abort Controls (GxP / 21 CFR Part 11)

### 5.1 ACID Transactions vs. Idempotent DDL
- **Collection Pre-Creation (`TargetCollections`):** Before opening an ACID transaction, `MongoDatabaseMigrationRunner` ensures `__system_migrations` and all collections declared in `IDatabaseMigrationStep.TargetCollections` already exist on brand-new databases so MongoDB transactions never fail on implicit collection creation.
- **Data / Backfill Migrations (`RequiresTransaction == true`):** `MongoDatabaseMigrationRunner` wraps execution and the `__system_migrations` ledger insert inside a single `IClientSessionHandle` MongoDB ACID transaction (`StartTransaction` → `CommitTransactionAsync`, or `AbortTransactionAsync` on failure), ensuring partial data writes can never leave `__system_migrations` out of sync.
- **Index / DDL Migrations (`RequiresTransaction == false`):** MongoDB disallows `createIndex` inside multi-document transactions, so index steps run idempotently first and record `__system_migrations` only upon success. Unexpected non-cancellation exceptions are converted into `Result` errors so orchestrator runs transition to `FAILED` rather than hanging in `RUNNING`.

### 5.2 Distributed Execution Lock (`__migration_locks`)
To prevent overlapping CI/CD pipelines or Kubernetes Jobs from racing on `AlphaSuperAdminSeeder` or `__migration_runs`:
- `MongoMigrationDistributedLock` acquires an atomic `IMigrationDistributedLockLease` document (`vialiq-control-plane-migrator`) in `vialiq_control_plane.__migration_locks` before Phase 1 begins and releases it on dispose.
- While a run is active, a background `PeriodicTimer` renews `ExpiresAtUtc` every `max(50 ms, RunLockTtlSeconds / 3)` via an atomic owner-checked `FindOneAndUpdateAsync` so multi-study rollouts exceeding `RunLockTtlSeconds` keep their lease continuously.
- If lease renewal fails due to ownership loss (e.g., manual deletion or expiry followed by takeover) or transient inability to renew past the last known expiry, `LeaseLostToken` fires immediately, fencing `ControlPlaneBootstrapRunner` mid-run with `MIGRATION_LEASE_LOST` (`exit 1`) without overwriting `__migration_runs`.
- Any concurrent execution returns `MIGRATION_LOCK_HELD` (`exit 1`) immediately.
- Migration `0003_ControlPlaneMigrationLocksIndexes` enforces a MongoDB TTL index (`ExpireAfter = 0`) on `ExpiresAtUtc` so crashed processes never leave permanent deadlocks.

### 5.3 Checkpointed Orchestration, Crash Heartbeat, Resume, Abort & Inspection
Every orchestrated rollout is persisted in `vialiq_control_plane.__migration_runs` (`MigrationRunRecord`):
- **Completed-Item Logging & Heartbeat:** Tracks `ControlPlaneCompleted`, `OwnerInstanceId`, `HeartbeatAtUtc`, and each study's `StudyMigrationTargetProgress` (`PENDING` → `COMPLETED`, `FAILED`, or `SKIPPED`).
- **Crash (`SIGKILL`) & Shutdown Recovery:** `--resume-run <runId>` recovers both `FAILED` runs and stale `RUNNING` runs whose `HeartbeatAtUtc` exceeded `StaleHeartbeatSeconds`, while rejecting resumption (`MIGRATION_LIVE_HEARTBEAT_ACTIVE`) if an active worker still holds a fresh heartbeat. Any `PENDING`/`FAILED` study deactivated (`IsActive == false`) before resume is reconciled to `SKIPPED`. Unhandled exceptions or host cancellation transition active runs cleanly to `FAILED` (when still holding the distributed lock).
- **Day-2 CLI Operations:**
  ```bash
  # Preview pending Control Plane migrations, seeds, and active studies without mutating any DB
  dotnet run --project backend/apps/platform/Vialiq.Migrator -- --dry-run

  # List recent migration runs
  dotnet run --project backend/apps/platform/Vialiq.Migrator -- --list-runs --limit 20

  # Inspect per-study progress for a specific run
  dotnet run --project backend/apps/platform/Vialiq.Migrator -- --status <runId>

  # Resume a failed or stale crashed run
  dotnet run --project backend/apps/platform/Vialiq.Migrator -- --resume-run <runId>

  # Abort an active or failed run safely
  dotnet run --project backend/apps/platform/Vialiq.Migrator -- --abort-run <runId> --reason "Maintenance window closed"
  ```

### 5.4 Immutable Checksums, Out-of-Band Token Dispatch & Live Testing
- **Immutable Checksums (`__system_migrations`):** Retroactive edits to released migrations fail loudly with `MIGRATION_CHECKSUM_MISMATCH`.
- **Atomic Out-of-Band Token Dispatch (`IActivationTokenDispatcher`):** `AlphaSuperAdminSeeder` persists the Alpha operator and hash-chained `ControlPlaneAuditEntry` inside an ACID MongoDB transaction and invokes `IActivationTokenDispatcher` before committing—rolling back cleanly if dispatch fails so retries remain eligible without permanent lockout. When `BOOTSTRAP_ACTIVATION_OUTPUT_FILE` is configured, `ActivationTokenDispatcher` writes atomically via a temporary file created with POSIX `0600` (`0700` for newly created directories) and never logs plaintext tokens in Staging/Production.
- **Live 3-Node Integration Verification:** Run `dotnet test backend/Vialiq.Platform.sln --filter "Category=Integration"` with the 3 local Docker clusters running (`rs-admin:27017`, `rs-dev:27027`, `rs-prod:27037`) to verify ACID transactions, distributed locks, and multi-plane execution end-to-end.

---

## 6. Pre-Production Readiness Checklist

- [✅] Distributed execution lease (`__migration_locks` + TTL index `0003`) active and integration-tested.
- [✅] Pluggable `IActivationTokenDispatcher` wired (`BOOTSTRAP_ACTIVATION_OUTPUT_FILE` supported out of the box; wire org SMTP/Vault implementation if desired).
- [ ] Separate MongoDB credentials provisioned: **migrator user** (DDL + seed write) vs. **API runtime user** (least-privilege read/write).
- [ ] `DOTNET_ENVIRONMENT` explicitly set to `Staging` or `Production` (verified Tier 3 fixtures are blocked).
- [ ] `vialiq-migrator` container image built and tagged with the same release SHA as API images.
