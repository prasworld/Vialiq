# Vialiq EDC Platform Backend C# API — Master Implementation Task List

This document serves as the master implementation backlog for the .NET 9 clinical EDC backend API platform across `Vialiq.Core`, `Vialiq.Infrastructure`, `Vialiq.Caching`, `Vialiq.Validation`, and `Vialiq.Edc.Api`, as well as deployment infrastructure.

---

## 🏛️ Architecture & Compliance Invariants
All tasks must strictly adhere to:
* **Zero Bare String Literals**: C# files must never contain bare string literals, paths, or keys; constants, enums, or config keys must be used.
* **Functional & Generic Architecture**: Railway-oriented `Result<TValue, TError>`, pure transforms, immutable models, and explicit higher-order functions (`.agents/rules/backend-functional-generic-architecture.md`).
* **FDA 21 CFR Part 11 & EU Annex 11**: Strict single-editor leases (ADR 003), monotonic audit trails (ADR 006 / ADR 009), emergency code break overrides, and tamper-evident chaining.
* **Multi-Tenant & Blinding Isolation (ADR 007-A)**: Absolute ban on caching patient data/CRF responses. Scoped metadata caching only.

---

## Pillar 1: Polyglot Multi-Cluster Database Access
*Area: `backend/libs/Vialiq.Infrastructure/Data`, `backend/libs/Vialiq.Core`*

- [✅] **IConnectionPoolManager & MongoConnectionPoolManager**
  - [✅] Define `IConnectionPoolManager` interface in `Vialiq.Core.Interfaces` with async-first operations, cancellation tokens, synchronous convenience accessors, and higher-order delegates.
  - [✅] Implement `MongoConnectionPoolManager` in `Vialiq.Infrastructure.Data` managing persistent `IMongoClient` instances across Layer 1 (`rs-admin:27017`), Layer 2 (`rs-dev:27027`), Layer 3 (`rs-prod:27037`), and dynamic production farm clusters.
  - [✅] Configure connection timeouts, replica set discovery, retryable writes, socket timeouts, and normalized options.
  - [✅] Enforce thread-safe lazy initialization and disposal coordination to eliminate connection duplication.
  - [✅] Sanitize connection string logging using `MongoUrl.Servers` to eliminate credential leakage.
  - [✅] Canonicalize cluster aliases (`admin` $\rightarrow$ `rs-admin`, `dev` $\rightarrow$ `rs-dev`, `prod` $\rightarrow$ `rs-prod`) in `NormalizeClusterKey`.
  - [✅] Propagate caller cancellation in `PingClusterAsync` via re-thrown `OperationCanceledException`.
  - [✅] Register `IConnectionPoolManager` as singleton via `AddMongoMultiCluster` in `MongoServiceCollectionExtensions`.
  - [✅] Unit test coverage for connection pool, configuration options, and cluster normalization (`32 passing tests`).

- [ ] **IMongoDatabaseFactory & DynamicClinicalDatabaseResolver**
  - [ ] Define `IMongoDatabaseFactory` interface in `Vialiq.Core.Interfaces`:
    - `Task<IMongoDatabase> GetDatabaseAsync(CancellationToken ct = default)`: dynamically resolves database for current ambient context.
    - `IMongoDatabase GetDatabase()`: synchronous convenience accessor for current ambient context.
    - `IMongoDatabase GetControlPlaneDatabase()`: returns `vialiq_control_plane` on Layer 1 (`rs-admin`).
    - `Task<IMongoDatabase> GetStudyDatabaseAsync(string studyId, string environment, CancellationToken ct = default)`: explicit study DB resolution.
  - [ ] Implement `DynamicClinicalDatabaseResolver` / `MongoDatabaseFactory` in `Vialiq.Infrastructure.Data`:
    - Consume `IConnectionPoolManager` and `ITenantStudyContextAccessor`.
    - Route queries dynamically to appropriate cluster tier (`Admin` for control plane, `Dev` for sandbox, `Prod` for production).
    - Isolate study database names using canonical naming convention (`study_{studyId}_{env}` / `vialiq_{tenant}_{study}_{env}`).
    - Provide explicit fail-closed boundary: throw `SecurityException` if tenant/study context is unauthenticated when resolving study databases.
  - [ ] Register `IMongoDatabaseFactory` as scoped service in `MongoServiceCollectionExtensions`.
  - [ ] Write unit and integration tests verifying multi-tenant routing, sandbox vs prod cluster targeting, and control-plane isolation.

---

## Pillar 2: Hybrid Context Resolution & Security Middleware
*Area: `backend/libs/Vialiq.Infrastructure/Middleware`, `backend/libs/Vialiq.Core`*

- [✅] **Context Models & Accessor Interface**
  - [✅] Define `TenantStudyContext` record in `Vialiq.Core.Models` (`TenantId`, `StudyId`, `Environment`, `SiteId`, `BlindingScope`, `ProtocolVersion`).
  - [✅] Define `ITenantStudyContextAccessor` in `Vialiq.Core.Interfaces`.
  - [✅] Define `UserContext` record (`UserId`, `FullName`, `Email`, `Role`, `TenantId`, `BlindingScope`).

- [ ] **TenantContextResolutionMiddleware**
  - [ ] Implement `TenantContextResolutionMiddleware` in `Vialiq.Infrastructure.Middleware`:
    - Intercept incoming HTTP requests targeting `/api/v1/edc/*`.
    - Extract and validate required operational headers:
      - `X-Tenant-Id`: Target tenant identifier.
      - `X-Study-Id`: Target clinical study identifier.
      - `X-Environment`: Target environment (`prod`, `dev`, `uat`).
      - `X-Site-Id`: Optional clinical site identifier.
    - Validate `X-Tenant-Id` header strictly against the authenticated caller's JWT `tenant_id` claim to prevent cross-tenant boundary tampering (`HTTP 403 Forbidden` on mismatch).
    - Extract user claims (`sub`, `name`, `email`, `role`, `blinding_scope`) from JWT `ClaimsPrincipal`.
    - Capture or generate `X-Correlation-Id` / `X-Request-ID` for distributed tracing and set on response header.
    - Hydrate `TenantStudyContext` into `ITenantStudyContextAccessor` for the scope.
  - [ ] Implement `TenantStudyContextAccessor` in `Vialiq.Infrastructure.Context` backed by `IHttpContextAccessor` and `AsyncLocal<TenantStudyContext>`.
  - [ ] Register middleware and context accessor in `InfrastructureServiceCollectionExtensions`.
  - [ ] Write unit tests verifying header extraction, JWT tenant matching, correlation ID propagation, and fail-closed security rejections.

---

## Pillar 3: GxP Override Engine & Controller Conventions
*Area: `backend/libs/Vialiq.Infrastructure/Services`, `backend/libs/Vialiq.Infrastructure/Filters`, `backend/libs/Vialiq.Core`*

- [ ] **GxP Challenge-Response Engine**
  - [ ] Define challenge domain models in `Vialiq.Core.Models`:
    - `OverrideRequirementType` enum: `ReasonForChange`, `ElectronicSignature`, `ProtocolDeviation`, `FourEyesPrinciple`.
    - `OverrideChallengeDto`: Challenge token, requirement type, required fields, prompt message, expiry timestamp.
    - `OverrideSubmissionDto`: Challenge token, reason for change, re-authenticated credentials (password / PIN), second approver credentials.
  - [ ] Define `IOverrideChallengeService` in `Vialiq.Core.Interfaces`:
    - `Task<OverrideChallengeDto> CreateChallengeAsync(OverrideRequirementType requirement, UserContext user, string resourceId, CancellationToken ct = default)`
    - `Task<Result<bool, string>> ValidateAndConsumeOverrideAsync(string overrideToken, OverrideSubmissionDto submission, UserContext user, CancellationToken ct = default)`
  - [ ] Implement `OverrideChallengeService` in `Vialiq.Infrastructure.Services`:
    - Utilize `IScopedCacheService` / Redis distributed cache with single-use atomic consumption (Lua script or compare-and-delete).
    - Strict 5-minute challenge TTL.
    - Persist override break/approval directly into `study_edit_leases` or audit trail collection.
  - [ ] Implement `[OverrideRequirement]` attribute and `GxPOverrideFilter` (Action Filter):
    - Inspect incoming request headers for `X-GxP-Override-Token`.
    - If absent or unvalidated, short-circuit request with `HTTP 428 Precondition Required` containing `OverrideChallengeDto`.
    - If present, validate and consume token before executing controller action.

- [ ] **Controller Conventions & Contracts**
  - [ ] Implement `[HttpQuery]` attribute convention:
    - Custom route convention mapping `QUERY /api/v1/...` (or `POST /api/v1/.../query`) for complex clinical filtering.
    - Prevents URL query-string length limits and protects against sensitive clinical search parameters leaking into plain HTTP access logs.
  - [ ] Implement uniform `ApiResponse<T>` envelope:
    - `ApiResponse<T>.Ok(T data, string correlationId)`
    - `ApiResponse<T>.Fail(string errorCode, string message, string correlationId, IDictionary<string, string[]> validationErrors)`
  - [ ] Implement sanitized GxP `ProblemDetails` exception handling middleware:
    - Trap unhandled domain and infrastructure exceptions.
    - Redact stack traces and internal connection strings in production.
    - Output RFC 7807 compliant JSON with correlation IDs and Part 11 compliant audit logging.

---

## Pillar 4: Real-Time SignalR Hubs
*Area: `backend/apps/edc/Vialiq.Edc.Api/Hubs`, `backend/libs/Vialiq.Caching`*

- [ ] **EdcCollaborationHub (Clinical Form Collaboration)**
  - [ ] Define `IEdcCollaborationClient` strongly-typed client interface:
    - `Task FormLockStateChanged(string crfId, LockResult lockStatus)`
    - `Task UserJoinedForm(string crfId, string userId, string fullName)`
    - `Task UserLeftForm(string crfId, string userId)`
    - `Task FormFrozen(string crfId, string freezeReason)`
  - [ ] Implement `EdcCollaborationHub : Hub<IEdcCollaborationClient>`:
    - Group rooms partitioned by `study:{studyId}:subject:{subjectId}:form:{formId}`.
    - Integrate with `IStudyLockService` for real-time single-editor lease acquisition, heartbeats, and releases.
    - On disconnect, automatically trigger lease release or grace-period reconciliation (ADR 003).

- [ ] **PlatformNotificationHub (User & Site Broadcasts)**
  - [ ] Define `IPlatformNotificationClient` strongly-typed client interface:
    - `Task QueryRaised(string queryId, string crfId, string fieldKey, string queryMessage)`
    - `Task QueryClosed(string queryId, string crfId, string fieldKey)`
    - `Task SafetyAlertReceived(string alertId, string message, string severity)`
    - `Task ExportCompleted(string exportId, string downloadUrl)`
  - [ ] Implement `PlatformNotificationHub : Hub<IPlatformNotificationClient>`:
    - User-specific rooms: `user:{userId}`.
    - Site-specific rooms: `site:{siteId}`.
    - Study-wide monitoring channels for CRAs and Data Managers.

- [ ] **Redis Sentinel SignalR Backplane**
  - [ ] Wire SignalR Redis backplane in `Vialiq.Edc.Api/Program.cs`:
    - Configure `.AddStackExchangeRedis()` utilizing `IRedisConnectionFactory` / Sentinel connection string.
    - Support multi-instance pod scaling with synchronized room broadcasting across Kubernetes pods.

---

## 🚀 Infrastructure, Docker & Deployment (Moved to Dedicated Backlog)
> [!NOTE]
> All Docker compose orchestrators, Redis Sentinel clusters, 3-layer MongoDB replica sets, Nginx developer gateway, Chiseled container packaging, and deployment pipelines have been moved to:
> **[`docs/dev/to-do/infrastructure-and-deployment-task-list.md`](file:///Users/prashantgupta/code/nx/docs/dev/to-do/infrastructure-and-deployment-task-list.md)**.

---

## 📊 Status Summary Matrix

| Pillar | Focus Area | Status | Key Deliverables |
| :---: | :--- | :---: | :--- |
| **1** | Multi-Cluster Database Access | 🟡 In Progress | `IConnectionPoolManager` (✅), `MongoMultiClusterOptions` (✅), `IMongoDatabaseFactory` (Pending) |
| **2** | Context Resolution & Security | 🟡 In Progress | `TenantStudyContext` (✅), `TenantContextResolutionMiddleware` (Pending) |
| **3** | GxP Override Engine & Conventions | ⚪ Pending | `IOverrideChallengeService`, `[OverrideRequirement]`, `[HttpQuery]`, `ApiResponse<T>` |
| **4** | Real-Time SignalR Hubs | ⚪ Pending | `EdcCollaborationHub`, `PlatformNotificationHub`, Redis Sentinel Backplane |
| **Infra** | Docker, Redis HA & Deployment | 🟡 In Progress | Tracked in [Infrastructure Task List](file:///Users/prashantgupta/code/nx/docs/dev/to-do/infrastructure-and-deployment-task-list.md) |
