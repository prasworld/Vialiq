# Shared Password Policy, Change Password (With/Without MFA) & Logging — Task List

> **Status:** Planned  
> **Scope:** Cross-product (`super-admin`, `tenant-admin`, `edc`, and future products)  
> **Aligned With:**
> - [ADR-005: Multi-Product Platform Architecture](../../adr/005-multi-product-platform-and-workspace-layout-adr.md)
> - [VIALIQ-FE-001: The Three Pillars](../../frontend-architecture/01-three-pillars-architecture.md)
> - [VIALIQ-FE-002: Convention-Based Dynamic Routing](../../frontend-architecture/02-convention-based-dynamic-routing.md)
> - [SAS-AUTH-001: Shared Platform Auth Library](../../functional-and-technical-specs/super-admin/03-shared-platform-auth-library.md)
> - [SAS-BOOT-001: Alpha Bootstrap & Operator Lifecycle](../../functional-and-technical-specs/super-admin/05-alpha-bootstrap-and-operator-lifecycle.md)

---

## 1. Architecture Summary

```mermaid
flowchart TB
    subgraph POLICY["Hierarchical Policy Resolution (Backend)"]
        P0["1. Platform Default / Floor<br/>(Minimum security baseline)"]
        P1["2. Product Policy Override<br/>(super-admin, tenant-admin, edc, ctms, ...)"]
        P2["3. Client / Tenant Policy Override<br/>(per tenantSlug + optional productKey)"]
        RES["IPasswordPolicyResolver.ResolveAsync(productKey, tenantSlug?)<br/>→ EffectivePasswordPolicy (never weakens platform floor)"]
        P0 --> P1 --> P2 --> RES
    end

    subgraph ROUTING["Shell Routes (Never hijacked by manifestAwareMfeMatcher)"]
        R1["/auth/change-password<br/>(Forced reset hook on login)"]
        R2["/profile/security<br/>(Voluntary change password + MFA)"]
    end

    subgraph FE_AUTH["@vialiq/platform-auth (Angular — Pillars 1 & 2)"]
        COMP["ChangePasswordComponent<br/>(Signal-driven, no effect(), <vi-*> only)"]
        STRAT["Pluggable Verification Strategy<br/>(DirectPassword | DirectMfa TOTP)"]
        SLOTS["Projection Slots:<br/>[auth-header-extra], [auth-step-extra], [auth-footer-extra]"]
        SVC["AuthService.changePassword() & getPasswordPolicy()"]
        COMP --> STRAT --> SVC
    end

    subgraph FE_UTIL["@vialiq/utilities"]
        LOG_TOKEN["AUTH_EVENT_LOGGER / Event Bus<br/>(zero secrets, correlationId)"]
        I18N["TranslatePipe + Auth i18n keys"]
    end

    subgraph BE_APPS["Thin API Hosts (backend/apps/*)"]
        SA["Vialiq.SuperAdmin.Api"]
        TA["Vialiq.TenantAdmin.Api"]
        EDC["Vialiq.Edc.Api"]
    end

    subgraph BE_LIB["backend/libs/Vialiq.Platform.Core"]
        PP["PasswordPolicyOptions +<br/>IPasswordPolicyResolver +<br/>IPasswordPolicyValidator"]
        CP["IPasswordChangeService<br/>(With & Without MFA)"]
        MFA["ITotpService (TOTP only;<br/>SMS/voice/email OTP prohibited)"]
        LOG_BE["AuthLogMessages (LoggerMessage)<br/>+ ControlPlaneAuditWriter"]
    end

    RES --> PP
    ROUTING --> COMP
    FE_AUTH --> FE_UTIL
    SVC -->|"GET /api/v1/auth/password/policy<br/>POST /api/v1/auth/password/change"| BE_APPS
    BE_APPS --> BE_LIB
```

### Core Design Rules
1. **Per-Product & Per-Client Password Policy:**
   - Precedence: **Platform Floor → Product Override → Tenant/Client Override → Tenant+Product Override**.
   - **Monotonic tightening:** Overrides can tighten rules (e.g., longer min length, stricter history/expiry), never weaken below the configured platform security floor (e.g., 12-char min length for privileged/alpha accounts per `SAS-BOOT-001`).
   - Backend is always the source of truth; `GET /api/v1/auth/password/policy?product={product}&tenant={tenant}` returns the resolved `EffectivePasswordPolicy` so the UI never hardcodes rules.
2. **One Shared Implementation (Zero Duplication):**
   - Backend logic lives once in `backend/libs/Vialiq.Platform.Core` and is registered via `AddVialiqPasswordAuth()` in each thin host (`Vialiq.SuperAdmin.Api`, `Vialiq.TenantAdmin.Api`, `Vialiq.Edc.Api`).
   - Frontend logic/UI lives once in `libs/platform-auth` (100% Angular, using `<vi-*>` web components strictly as UI primitives).
3. **Convention-Based Routing Safe (`VIALIQ-FE-002`):**
   - Standard shell routes `/profile/security` and `/auth/change-password` pass straight through `createMfeConventionMatcher` in every host app.
4. **Open-Closed & Compliance (`VIALIQ-FE-001`):**
   - Unified `POST /api/v1/auth/password/change` accepts `{ currentPassword, newPassword, totpCode? }`; the server decides whether `totpCode` is required (`MfaRequired || MfaEnrolled`).
   - **TOTP / FIDO2 only** — SMS, voice, and email OTP are explicitly prohibited.
   - `<vi-input>` / `<vi-button>` only, Flux UI SCSS tokens (`tokens.$*`) only, `TranslatePipe` only, signals only (no `effect()`).
   - **Zero secrets in logs** (never log raw passwords, hashes, TOTP codes, or tokens).

---

## 2. Implementation To-Do List

### Phase A — Shared Backend Core & Per-Product/Client Policy (`backend/libs/Vialiq.Platform.Core`)
- [ ] **Password Policy Schema & Storage**
  - [ ] Define `PasswordPolicyOptions` (min length, max length DoS guard, require upper/lower/digit/symbol, disallowed common passwords, history count, max age days, lockout threshold).
  - [ ] Define `PasswordPolicyScope` (`Platform`, `Product`, `Tenant`, `TenantProduct`) and MongoDB/config document shape for overrides in Cluster 0 (`admin_db`).
  - [ ] Enforce monotonic tightening rule (overrides cannot weaken below the Platform Floor).
- [ ] **Policy Resolver & Validator**
  - [ ] Implement `IPasswordPolicyResolver.ResolveAsync(productKey, tenantSlug?, cancellationToken)` with short-TTL cache + invalidation hook on policy update.
  - [ ] Implement `IPasswordPolicyValidator.Validate(newPassword, effectivePolicy, context)` returning structured rule codes (shared with frontend checklist & i18n).
  - [ ] Guard `Pbkdf2PasswordHasher` with policy `maxLength` before hashing to prevent CPU DoS.
- [ ] **Shared TOTP MFA Service (`ITotpService`)** *(tracked as `T2`, `T4` in [super-admin-task-list.md](./super-admin-task-list.md))*
  - [ ] Implement secret enrollment, `otpauth://` URI generation, and 6-digit TOTP verification with drift window + replay protection (no SMS/voice/email OTP).
  - [ ] Replace the fail-closed `InvalidMfaCode` placeholder in `backend/apps/platform/Vialiq.SuperAdmin.Api/Controllers/AuthController.cs` (`Token`, lines 322–336) with real `ITotpService` verification and issue a session on success *(PR #106 review follow-up; keep fail-closed until `ITotpService` is implemented)*.
  - [ ] Store Super Admin, Tenant Admin, and tenant end-user auth/MFA policies in **Cluster 0 MongoDB Control Plane** (Super Admin & Tenant Admin: email+password now, MFA after password verification later; end users: follow tenant config).
- [ ] **Unified Password Change Service (`IPasswordChangeService`)**
  - [ ] Resolve `EffectivePasswordPolicy` for the authenticated user's `(productKey, tenantSlug)`.
  - [ ] Verify `currentPassword` using existing `Pbkdf2PasswordHasher`.
  - [ ] Validate `newPassword` against `IPasswordPolicyValidator` and reject reuse against current/recent password history hashes.
  - [ ] Require and verify `totpCode` via `ITotpService` when `account.MfaRequired || account.MfaEnrolled`.
  - [ ] Persist new hash + password-changed timestamp + updated history list + session/token revocation atomically with the audit record *(aligns with `T17` transactional helper in [super-admin-task-list.md](./super-admin-task-list.md))*.
  - [ ] Rate-limit failed password/MFA attempts and return generic, non-enumerating error codes.
- [ ] **Centralized DI Extension**
  - [ ] Expose `AddVialiqPasswordAuth()` in `Vialiq.Platform.Core` so every host registers resolver, validator, TOTP, password-change service, and logging in one line.

### Phase B — Centralized Logging & 21 CFR Part 11 Audit
- [ ] **Structured Operational Logging**
  - [ ] Add `AuthLogMessages.cs` (`LoggerMessage` source generators, mirroring `CachingLogMessages.cs` / `InfrastructureLogMessages.cs`) with event IDs: `PasswordPolicyResolved`, `PasswordChangeRequested`, `PasswordChangeSucceeded`, `PasswordChangeRejectedPolicy`, `PasswordChangeFailedAuth`, `PasswordChangeFailedMfa`, `MfaChallengeIssued`, `PasswordPolicyUpdated`.
  - [ ] Strict redaction: log only `actorId`, `productKey`, `tenantSlug`, `authMode`, `policyScope`, `mfaUsed`, `outcome`, `correlationId`, `failureCode`.
- [ ] **Immutable 21 CFR Part 11 Audit Trail**
  - [ ] Reuse `ControlPlaneAuditWriter` to append `PASSWORD_CHANGED`, `PASSWORD_CHANGE_FAILED`, and `PASSWORD_POLICY_UPDATED` entries with `mfaVerified: true|false`, `policyVersion`, and propagated `correlationId`.

### Phase C — Thin API Host Wiring (`backend/apps/*`)
- [ ] Wire `AddVialiqPasswordAuth()` and expose:
  - [ ] `GET /api/v1/auth/password/policy` (resolves effective policy for current product & tenant context)
  - [ ] `POST /api/v1/auth/password/change` (unified with/without MFA endpoint)
  - [ ] Policy management endpoints (admin-only, audited, monotonic floor validation):
    - [ ] `Vialiq.SuperAdmin.Api`: platform default & per-product/per-tenant overrides
    - [ ] `Vialiq.TenantAdmin.Api`: tenant-level & tenant+product overrides (tightening only)
    - [ ] `Vialiq.Edc.Api`: consume effective policy + change endpoint using tenant user store adapter
    - [ ] `Vialiq.Edc.Api` / product APIs: implement tenant-level `FederatedSso` discovery reading tenant auth config from Cluster 0 MongoDB Control Plane and returning `ssoRedirectUrl` when SSO is enabled *(not applicable to `Vialiq.SuperAdmin.Api`, per `SAS-AUTH-001`)*.

### Phase D — Shared Frontend (`libs/platform-auth` & `libs/utilities`)
- [ ] **Models & Service**
  - [ ] Add `PasswordPolicy`, `PasswordPolicyRule`, `ChangePasswordRequest`, and `ChangePasswordResult` in `libs/platform-auth/src/models/auth.models.ts`.
  - [ ] Add `getPasswordPolicy(productKey, tenantSlug?)` (cached per `product:tenant` key with in-flight deduplication) and `changePassword()` in `libs/platform-auth/src/services/auth.service.ts`.
  - [ ] Add i18n keys in `libs/platform-auth/src/i18n/auth-translations.ts` for every policy rule code, MFA step, and generic failure message.
- [ ] **Reusable UI (`ChangePasswordComponent`)**
  - [ ] Signal-driven state (no `effect()`), `<vi-input>` / `<vi-button>` only, Flux UI SCSS tokens only, `TranslatePipe` only.
  - [ ] Live password-requirement checklist rendered dynamically from the resolved backend `PasswordPolicy` (adapts automatically per product & client).
  - [ ] Conditional TOTP input step shown only when `requiresMfa === true`.
  - [ ] Content projection slots: `auth-header-extra`, `auth-step-extra`, `auth-footer-extra`.
  - [ ] On success: clear/rotate in-memory session in `AuthStateStore` and redirect cleanly.
- [ ] **Shell Route Integration & Forced Reset Hook**
  - [ ] Export standard shell routes (`/profile/security`, `/auth/change-password`) from `@vialiq/platform-auth` for zero-boilerplate registration in `super-admin`, `tenant-admin`, and `apps/shell`.
  - [ ] Wire forced password-reset redirect on login when credentials are temporary or expired under the active product/client policy.
  - [ ] Fix `LoginShellComponent` MFA login sequence (`PR #106`): do **not** skip directly to `LOGIN_STEPS.Mfa` when `authMode === 'DirectMfa'` or `requiresMfa === true` (`login-shell.component.ts:180-181`, `login-shell.component.html:146-184`). Collect the password first, then prompt for `totpCode` and pass both to `loginDirect()`.
- [ ] **Client Event Logging Hook (`@vialiq/utilities`)**
  - [ ] Expose injectable `AUTH_EVENT_LOGGER` token (default no-op / dev console) emitting `{ event, productKey, tenantSlug, outcome, mfaStepShown, correlationId }` with zero secret values.

### Phase E — Tests & Verification
- [ ] Backend unit tests:
  - [ ] Hierarchical policy resolution (`Platform → Product → Tenant → TenantProduct`).
  - [ ] Monotonic tightening (rejects override weaker than platform floor).
  - [ ] Change password without MFA, with valid MFA, with invalid/missing MFA.
  - [ ] Password history reuse rejection & `maxLength` DoS guard.
  - [ ] Audit entry creation + log redaction assertions (zero secrets logged).
- [ ] Frontend Vitest tests:
  - [ ] Policy fetch caching/deduplication per `product:tenant`.
  - [ ] Dynamic checklist updates when switching product/client policy.
  - [ ] Conditional TOTP step rendering and generic error handling.
  - [ ] Session clear/redirect on success & content projection slots.
- [ ] Routing test:
  - [ ] Confirm `/profile/security` and `/auth/change-password` are ignored by `createMfeConventionMatcher`.
