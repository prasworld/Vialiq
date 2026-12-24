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

---

### Phase F — Token Replay Protection (DPoP RFC 9449), Session Revocation & Risk Signals

#### Use Cases Covered
| Use Case | Threat / Requirement | Mitigation |
| :--- | :--- | :--- |
| **Copied / stolen JWT** (DevTools, logs, proxy, Postman/`curl`) | Replay from another browser/device | **DPoP sender-constrained token** (`cnf.jkt` bound to non-extractable Web Crypto private key) |
| **Captured `DPoP` proof header** | Replay of exact HTTP request | Short `iat` skew window (e.g. ±60s) + `jti` replay cache in Redis |
| **Browser / tab close** | Old JWT remains valid until `exp` | Short access-token TTL (5–15 min) + server-side session record (`sessionId`) + optional `HttpOnly` refresh cookie |
| **Explicit logout / password change / MFA reset / admin revoke** | Active tokens continue working | Immediate revocation of `sessionId` / `jti` in Redis / Cluster 0 MongoDB |
| **Continuous work / inactivity timeout** | Long-running clinical sessions vs. idle exposure | Sliding inactivity heartbeat + silent refresh (with DPoP key proof) + hard absolute session max age |
| **Mobile / corporate VPN / IPv4↔IPv6 switch** | Hard IP binding locks out legitimate users | Do **not** hard-block on IP; log IP/network/UA shifts as soft risk signals & optionally require MFA re-auth |
| **Multi-tab browsing** | Tabs losing session or stale expiry timers | Memory-only `AuthStateStore` keyed by `sessionId` + optional BroadcastChannel logout sync (zero token broadcast) |
| **Internal Super Admin plane (`admin.vialiq.com`)** | Highest-privilege blast radius | Pair DPoP with network isolation / VPN / **mTLS (RFC 8705)** per `ADR-005` |

#### F.1 Short-Lived Tokens & Server-Side Session Revocation (`Vialiq.Platform.Core` + Redis / Cluster 0)
- [ ] **Session Record & Revocation Store (`ISessionStore`)**
  - [ ] Persist active session metadata in **Cluster 0 MongoDB Control Plane** (and hot cache / revocation TTL entries in Redis): `sessionId`, `actorId`, `productKey`, `tenantSlug`, `createdAtUtc`, `lastActivityUtc`, `expiresAtUtc`, `absoluteExpiresAtUtc`, `revokedAtUtc`, `revokeReason`, `dpopJkt`, `initialIpHash`, `lastIpHash`.
  - [ ] Embed `sessionId` (and `jti`) inside issued JWTs.
  - [ ] Check revocation status in the shared JWT authentication handler (`SuperAdminJwtAuthenticationHandler` → reusable platform handler in `Vialiq.Platform.Core`).
- [ ] **Short TTL & Refresh Rotation**
  - [ ] Reduce access-token TTL to **5–15 minutes** (configurable per product/tenant policy in Cluster 0).
  - [ ] Issue refresh tokens strictly as `HttpOnly; Secure; SameSite=Strict` cookies with **rotation + reuse detection** (replaying a rotated refresh token revokes the entire `sessionId` family and logs a security audit event).
- [ ] **Revocation Triggers**
  - [ ] Explicit logout (`POST /api/v1/auth/logout`) revokes `sessionId` immediately.
  - [ ] Password change, MFA reset, role downgrade, or operator suspension revokes all active sessions for that actor (or all except current where specified).
  - [ ] Enforce idle timeout (`lastActivityUtc`) and absolute max lifetime (`absoluteExpiresAtUtc`) server-side.

#### F.2 DPoP Sender-Constrained Tokens (`RFC 9449`)
- [ ] **Frontend Key Management (`libs/platform-auth`)**
  - [ ] Add `DpopKeyService` using the **Web Crypto API** to generate an ECDSA P-256 key pair with **`extractable: false`** (private key bytes can never be read by JS/XSS).
  - [ ] Keep key handle in memory (or optionally IndexedDB non-extractable `CryptoKey` handle if surviving tab reload with refresh cookie; clear on logout).
  - [ ] Export only the public JWK on login/refresh (`POST /api/v1/auth/token` / `refresh`).
- [ ] **Frontend Request Signing (`bearerTokenInterceptor`)**
  - [ ] For every authenticated API request, generate a fresh `DPoP` JWT proof header (`typ: "dpop+jwt"`, `alg: "ES256"`, `jwk`, `jti`, `htm`, `htu`, `iat`, `ath` SHA-256 hash of the access token).
  - [ ] Use `Authorization: DPoP <accessToken>` scheme alongside `DPoP: <proofJwt>`.
  - [ ] Handle `401` with `DPoP-Nonce` header (if server enforces server-issued nonces) by retrying once with the fresh nonce.
- [ ] **Backend Verification (`backend/libs/Vialiq.Platform.Core`)**
  - [ ] Compute RFC 7638 JWK thumbprint (`jkt`) from the login/refresh `DPoP` proof and embed `cnf: { jkt }` inside the issued JWT.
  - [ ] Add shared `IDpopProofValidator` middleware/handler verifying:
    - `typ == "dpop+jwt"`, allowed asymmetric `alg` (`ES256`), valid signature over header+payload.
    - `htm` matches HTTP method; `htu` matches canonical request URI (scheme + host + path, no query/fragment).
    - `iat` is within allowed clock-skew window (e.g. ±60s) and `nonce` matches if enabled.
    - `ath` matches Base64URL(SHA-256(accessToken)).
    - JWK thumbprint (`jkt`) matches JWT claim `cnf.jkt`.
    - `jti` has not been seen before (store `dpop:jti:{jti}` in Redis with TTL = skew window).
  - [ ] Enforce DPoP consistently across `Vialiq.SuperAdmin.Api`, `Vialiq.TenantAdmin.Api`, and `Vialiq.Edc.Api` (configurable rollout mode: `WarnOnly` → `Enforce`).

#### F.3 Soft IP / Device Risk Signals & Audit Logging
- [ ] Record salted/hashed client IP prefix and user-agent fingerprint on session creation in Cluster 0 (avoid storing raw PII unnecessarily).
- [ ] On significant IP/network/UA shift during a session, **do not hard-block** (prevents VPN/mobile lockouts); instead:
  - [ ] Emit structured log event (`SessionNetworkChanged`) via `AuthLogMessages`.
  - [ ] Append an anomaly audit record via `ControlPlaneAuditWriter`.
  - [ ] Optionally apply per-product/per-tenant policy to require step-up MFA or re-authentication for high-risk actions (e.g. e-signature, operator invite, tenant deletion).
- [ ] Never log raw JWTs, refresh cookies, `DPoP` proofs, private keys, or raw passwords.

#### F.4 Super Admin Transport Hardening (`ADR-005`)
- [ ] Support optional **mTLS (RFC 8705)** certificate binding at ingress/reverse-proxy for `admin.<domain>` (`Vialiq.SuperAdmin.Api`) in addition to DPoP.

#### F.5 Phase F Security Tests
- [ ] Replayed access token without `DPoP` header is rejected (`401`).
- [ ] Replayed access token signed with a *different* key pair (`jkt` mismatch) is rejected (`401`).
- [ ] Replayed identical `DPoP` proof (`jti` reuse) is rejected (`401`).
- [ ] `DPoP` proof with mismatched HTTP method (`htm`), path (`htu`), or token hash (`ath`) is rejected (`401`).
- [ ] Expired `iat` proof outside skew window is rejected (`401`).
- [ ] Revoked `sessionId` (logout, password change, admin revoke) is rejected immediately even before JWT `exp`.
- [ ] Rotated refresh token reuse revokes the entire session family and writes an audit entry.
- [ ] IP change during an active session logs `SessionNetworkChanged` without breaking a valid DPoP-bound request.
- [ ] Private key in `DpopKeyService` has `extractable === false` (cannot be exported via `crypto.subtle.exportKey`).

---

### Phase G — Inactivity Timeout & Warning Modal (`inactivityTimeoutMinutes`)

#### G.1 Configuration Hierarchy
- [ ] Read `PLATFORM_AUTH_CONFIG.inactivityTimeoutMinutes` (already declared in `provide-platform-auth.ts`, default `15` minutes).
- [ ] Allow per-product / per-tenant override from **Cluster 0 MongoDB Control Plane** (same hierarchical pattern as password policy: `Platform Floor → Product → Tenant`).
- [ ] Configurable warning window (default `2` minutes before timeout; clamped when total timeout is shorter).

#### G.2 Shared `InactivityService` (`libs/platform-auth`)
- [ ] Create `InactivityService` (`providedIn: 'root'`) — single shared implementation across `super-admin`, `tenant-admin`, `edc/shell`, and future products (`VIALIQ-FE-001` Pillar 1).
- [ ] **Signal-driven state (no `effect()`):**
  - [ ] `isWarningVisible = signal(false)`
  - [ ] `remainingSeconds = signal(0)`
- [ ] **Throttled activity tracking:**
  - [ ] Listen to `pointerdown`, `keydown`, `scroll`, `touchstart` (passive, throttled to max once per 10s) plus `visibilitychange`.
  - [ ] Start tracking only when authenticated; stop and clear all timers on logout / destroy.
- [ ] **Wall-clock safety:**
  - [ ] Track `lastActivityAt = Date.now()` and compare against wall-clock time on timer fire / tab focus so waking a laptop from sleep immediately detects an expired idle period.
- [ ] **Multi-tab sync (`BroadcastChannel`):**
  - [ ] Use `BroadcastChannel('vialiq-auth-activity')` to broadcast only `{ type: 'ACTIVITY', at }` or `{ type: 'LOGOUT' }` (zero tokens/secrets broadcast).
  - [ ] Activity in Tab A resets Tab B's idle timer; logout/timeout in Tab A logs out Tab B.

#### G.3 Timeout & Warning UX
- [ ] Build reusable `SessionTimeoutModalComponent` in `libs/platform-auth` using `<vi-*>` primitives, Flux UI tokens, `TranslatePipe`, and JSON catalogs under `libs/platform-auth/assets/i18n/platform-auth/`.
- [ ] At `timeout - warningWindow`: show warning countdown with **Extend Session** (resets `lastActivityAt` + triggers silent refresh when Phase F.1 is live) and **Sign Out**.
- [ ] At `timeout`: cancel pending logins, clear in-memory `AuthStateStore`, call `POST /api/v1/auth/logout` (once Phase F.1 is wired), and redirect to `/login`.

#### G.4 Server-Side Enforcement & Verification
- [ ] Enforce `lastActivityUtc` idle timeout server-side in `ISessionStore` (Phase F.1) so pausing JS cannot bypass expiry.
- [ ] Unit tests (Vitest with fake timers): warning appears at `timeout - warningWindow`, activity resets countdown, **Extend Session** keeps session alive, timeout triggers logout + redirect, laptop-sleep wall-clock jump expires immediately, and `BroadcastChannel` syncs activity/logout across tabs.
