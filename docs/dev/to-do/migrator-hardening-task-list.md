# `Vialiq.Migrator` Hardening & Operational Readiness — To-Do Task List

> **Related Docs:** [005: Database Migrations & Seeding Deployment Guide](../../deployment/005-database-migrations-and-seeding-deployment-guide.md) | [006: Codelist Architecture & Seeding Guide](../../deployment/006-codelist-architecture-multilingual-and-seeding-guide.md) | [Backend Functional & Generic Architecture](../../../.agents/rules/backend-functional-generic-architecture.md)  
> **Scope:** Points 3, 4, 5, and 6 from the `Vialiq.Migrator` real-world readiness review (Multi-Zone Study Fan-Out, Transaction & Crash Safety, Concurrent Execution Locking, and Day-2 Ops / Real MongoDB Integration Tests).

---

## Status Legend
- `[✅]` Completed
- `🟡 In Progress`
- `[ ]` Pending

---

## Point 3: Multi-Zone Study Fan-Out, Resume & Abort
*Area: `backend/apps/platform/Vialiq.Migrator` (`Program.cs`, `ControlPlaneBootstrapRunner.cs`)*

- [✅] Two-phase orchestrated execution: Control Plane (`vialiq_control_plane`) first, then active studies (`IsActive == true` in `study_registry`) one by one.
- [✅] Per-study checkpoint tracking in `vialiq_control_plane.__migration_runs` (`MigrationRunRecord`, `StudyMigrationTargetProgress`).
- [✅] `--resume-run <runId>` flag skipping completed phases/studies and resuming from failed or pending targets.
- [✅] `--abort-run <runId> --reason "..."` flag + mid-run abort polling before each study target + `MIGRATION_RUN_ABORTED` audit logging.
- [ ] **Regional / Zone Canary Filtering (`--cluster` / `--zone`)**:
  - [ ] Add optional `--cluster <clusterId>` and `--zone <zone>` CLI arguments in `Vialiq.Migrator/Program.cs`.
  - [ ] Filter `study_registry` targets in `ControlPlaneBootstrapRunner.ExecuteOrchestratedRunAsync` cleanly when a regional filter is supplied (defaulting to all active studies when omitted) and record the active filter on `MigrationRunRecord`.
  - [ ] Add unit tests verifying `--cluster` and `--zone` filtering preserves Control Plane first ordering and accurate target tracking.
- [ ] **Resume Reconciliation Coverage**:
  - [ ] Add an explicit unit test confirming that a new study registered in `study_registry` between a failed run and `--resume-run <runId>` is picked up via `MergeTargets` and upgraded without re-running completed studies.
- [ ] **Bounded Transient Retry Policy**:
  - [ ] Add bounded exponential backoff for transient MongoDB network/election timeouts when connecting to remote regional clusters, while **never** retrying deterministic errors (`MIGRATION_CHECKSUM_MISMATCH`, `MIGRATION_RUN_ABORTED`, `MIGRATION_TRANSACTION_ABORTED`).

---

## Point 4: Transaction Safety & Crash Tolerance
*Area: `backend/libs/Vialiq.Infrastructure` (`MongoDatabaseMigrationRunner.cs`) & `backend/apps/platform/Vialiq.Migrator`*

- [✅] Explicit `IClientSessionHandle` ACID multi-document transactions (`RequiresTransaction == true`) committing/aborting step work + `__system_migrations` insert atomically.
- [✅] Fail-fast blast-radius containment halting subsequent study upgrades immediately when any study fails.
- [✅] **Collection Pre-Creation Guard for Transactions**:
  - [✅] Ensure `__system_migrations` exists before opening a multi-document transaction (`EnsureCollectionExistsAsync`) if deploying against brand-new empty databases.
- [✅] **Stale `RUNNING` Run Recovery (Crash / `SIGKILL` Handling)**:
  - [✅] Track `HeartbeatAtUtc` / `OwnerInstanceId` on `MigrationRunRecord` updated alongside each study checkpoint.
  - [✅] Allow `--resume-run <runId>` to recover a crashed run stuck in `RUNNING` state once its lease/heartbeat has expired, while rejecting resumption if another active worker owns a live heartbeat (`MIGRATION_LIVE_HEARTBEAT_ACTIVE`).
- [ ] **Tier 2 Provisioning Clarification & Boundary Enforcement**:
  - [ ] *(Architecture check before modifying)* Confirm that `Vialiq.Migrator` Phase 2 strictly runs **structural/platform migrations** (`MigrationScope.StudyDatabase`) on existing active studies, while **Tier 2 (`SeedTier.TenantProvisioning`)** remains invoked only during initial new-study provisioning (with ongoing study design/codelist changes owned by Study Upversioning).

---

## Point 5: Concurrent Execution / Multi-Pipeline Race Safety *(Critical)*
*Area: `backend/libs/Vialiq.Core`, `backend/libs/Vialiq.Infrastructure`, `backend/apps/platform/Vialiq.Migrator`*

- [✅] Database unique indexes on `_id`, `NormalizedEmail`, `IsAlpha == true`, and `study_registry(ClusterId, DatabaseName)`.
- [✅] **Chosen Distributed Lock Backing Store**: **MongoDB lease document** (`vialiq_control_plane.__migration_locks`) via atomic `FindOneAndUpdateAsync` + TTL index on `ExpiresAtUtc`, avoiding any Redis Sentinel dependency for CI/CD migrator Jobs.
- [✅] **Implement `IMigrationDistributedLock` & Lease Runner**:
  - [✅] Define immutable `MigrationLockRecord` (`LockId`, `OwnerId`, `AcquiredAtUtc`, `ExpiresAtUtc`) in `Vialiq.Core` and `MIGRATION_LOCK_HELD` error code in `MigrationConstants`.
  - [✅] Implement `MongoMigrationDistributedLock` in `Vialiq.Infrastructure` returning `Result<IAsyncDisposable, MigrationError>`.
  - [✅] Wire `IMigrationDistributedLock` around `ControlPlaneBootstrapRunner.ExecuteOrchestratedRunAsync` with automatic lease release via `await using` and configurable `RunLockTtlSeconds`.
  - [✅] Add `0003_ControlPlaneMigrationLocksIndexes` ensuring TTL expiration on `ExpiresAtUtc`.
- [✅] **Concurrency Unit & Integration Tests**:
  - [✅] Verify concurrent `ExecuteOrchestratedRunAsync` fails fast with `MIGRATION_LOCK_HELD` in both unit tests and live `rs-admin` integration tests.

---

## Point 6: Day-2 Ops Ergonomics & Real MongoDB Integration Tests
*Area: `backend/apps/platform/Vialiq.Migrator` & `backend/tests/`*

- [✅] **Read-Only Ops CLI Commands (`Vialiq.Migrator`)**:
  - [✅] `--list-runs` (`[--limit N]`): Outputs recent `MigrationRunRecord` summaries (`RunId`, `Status`, `StartedAtUtc`, `ControlPlaneCompleted`, `HeartbeatAtUtc`, targets).
  - [✅] `--status <runId>`: Prints detailed per-study `Targets[]` progress, timestamps, and any failure/abort reason.
  - [✅] `--dry-run`: Evaluates pending Control Plane steps, pending seeders, and pending `StudyDatabase` migrations per active study in `study_registry` without mutating any database.
- [✅] **Live MongoDB Replica-Set Integration Test Suite (`[Trait("Category", "Integration")]`)**:
  - [✅] Added integration tests running against `rs-admin` (`27017`), `rs-dev` (`27027`), and `rs-prod` (`27037`) using ephemeral test databases verifying:
    - [✅] Real `MongoDatabaseMigrationRunner` `IClientSessionHandle` ACID transaction commit across Dev and Prod study DBs.
    - [✅] Real `MongoMigrationDistributedLock` acquisition, contention (`MIGRATION_LOCK_HELD`), and release.
    - [✅] Real `ControlPlaneBootstrapRunner` two-phase execution and `__migration_runs` inspection.
- [✅] Updated [005-database-migrations-and-seeding-deployment-guide.md](../../deployment/005-database-migrations-and-seeding-deployment-guide.md) with all CLI flags, distributed lock, heartbeat recovery, out-of-band token dispatcher, and integration test instructions.

---

## PR #102 Review Follow-Ups (Valid & Practical)
*Area: `backend/libs/Vialiq.Core`, `backend/libs/Vialiq.Infrastructure`, `backend/tests/libs/Vialiq.Infrastructure.Tests`*

- [ ] **Require explicit `MigrationScope` on steps and runner calls** (`4861301221`, `4861301360`):
  - [ ] Remove silent `ControlPlane` default on `IDatabaseMigrationStep.Scope` / JSON manifest `scope` so unspecified scope fails fast.
  - [ ] Require explicit `MigrationScope` in `MongoDatabaseMigrationRunner` execution and pending-ID queries instead of allowing a null scope to select all steps.
- [ ] **Fail fast on missing manifest directories** (`4861301267`):
  - [ ] Throw/fail registration in `AddJsonMigrationsAndSeeds` when a configured migration or seed directory does not exist.
- [ ] **Validate all applied checksums before executing pending steps** (`4861301290`):
  - [ ] Pre-check checksums of all already-applied migrations in `MongoDatabaseMigrationRunner.RunAsync` before executing any pending step.
- [ ] **Strengthen unit test assertions** (`4861301340`, `4861301349`):
  - [ ] In `JsonIndexMigrationStep_ComputesDeterministicChecksumFromFile`, modify the manifest between constructions and assert the checksum changes.
  - [ ] In `MigrationRunner_ReturnsTransactionAborted_EvenWhenAbortThrowsSecondaryException`, assert that `AbortTransactionAsync` was actually invoked.
- [ ] **Reconcile skipped completed seeds with `__system_seeds` ledger** (`4861301248`):
  - [ ] When `ShouldRunAsync` returns `false` on retry (e.g., data was applied previously but ledger write failed), ensure `MongoDataSeedRunner` writes the missing `SystemSeedRecord` if not already present.
- [ ] **Derive development status from one authoritative environment value** (`4861301329`):
  - [ ] Simplify `MongoDataSeedRunner` so it derives development status from `environmentName` alone instead of accepting both `isDevelopment` and `environmentName`.

---

## PR #103 Follow-Ups (`vialiq_global_data` Implementation)
*Area: `backend/libs/Vialiq.Core`, `backend/libs/Vialiq.Caching`, `backend/apps/platform/Vialiq.Migrator`, `docs/deployment/`*

- [ ] **Add `MigrationScope.GlobalData` & orchestrate `vialiq_global_data`** (`T7`):
  - [ ] Add `GlobalData` to `MigrationScope` and wire `Vialiq.Migrator` to migrate/seed `vialiq_global_data` on `rs-admin`.
- [ ] **Provision least-privilege MongoDB RBAC role for `vialiq_global_data`** (`T13`):
  - [ ] Grant clinical runtime APIs (`Vialiq.Edc.Api`, `StudyDesigner`) `read` on `vialiq_global_data` without access to `vialiq_control_plane`, and document in `004-database-security-and-cicd-configuration-guide.md`.
- [ ] **Add global cache invalidation / versioned key rotation in `Vialiq.Caching`** (`T3`, `T14`):
  - [ ] Expose global invalidation on `IScopedCacheService` and invoke it when `Vialiq.Migrator` or Super Admin updates `vialiq_global_data`.
- [ ] **Reconcile `006-codelist-architecture-multilingual-and-seeding-guide.md` (`vialiq_edc_library` vs `vialiq_global_data`)** (`T9`):
  - [ ] Clarify which shared reference datasets live in `vialiq_global_data` vs. `vialiq_edc_library` when implementing `vialiq_global_data`.
