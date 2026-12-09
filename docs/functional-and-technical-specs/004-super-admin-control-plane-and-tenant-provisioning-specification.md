# Functional & Technical Specification: Super Admin Control Plane & Tenant Provisioning

> **Document ID:** `FTS-004`  
> **Status:** PROPOSED FOR BUILD (Part 1 Foundation)  
> **Target Platform:** Vialiq Multi-Product SaaS Control Plane (Product-Agnostic)  
> **Compliance Standards:** FDA 21 CFR Part 11 (§ 11.10, § 11.300), SOC 2 Type II, ISO/IEC 27001, GDPR Art. 25/32, HIPAA Security Rule, GAMP 5  
> **Target Subsystems:** `apps/platform/super-admin`, `backend/apps/platform/Vialiq.SuperAdmin.Api`, `Vialiq.Platform.Core`, Cluster 0 (`admin_db`), Keycloak (`platform-admin` & Tenant Realms)  
> **Related Documents:**
> - [ADR-005: Multi-Product Platform Architecture & Mirrored Workspace Layout](../adr/005-multi-product-platform-and-workspace-layout-adr.md)
> - [FTS-005: Tenant Platform Admin & Multi-Product Console Specification](./005-tenant-platform-admin-multi-product-console-specification.md)
> - [Auth, Identity & Multi-Tenancy Architecture](../backend-architecture/database/auth-identity-multitenancy-clinical-edc.md)
> - [002: 3-Cluster & Flexible Tenancy Architecture](../backend-architecture/database/002-3-cluster-and-flexible-tenancy-architecture.md)
> - [006: API Controller Conventions, Seeding & Migration ADR](../backend-architecture/api/006-api-controller-conventions-seeding-and-migration-adr.md)

---

## 1. Executive Summary & Architectural Boundary

The **Super Admin Control Plane** is the root operational plane of the platform, owned by the **Alpha User** (first bootstrap user) and authorized Platform Operators.

In strict compliance with enterprise audit requirements (KPMG / SOC 2 / ISO 27001 / Pharma CSV):
1. **Separate Application & Origin:** Super Admin runs as an independent Angular host (`apps/platform/super-admin` at `https://admin.<domain>`) backed by an independent API host (`Vialiq.SuperAdmin.Api`), isolated behind VPN/mTLS/IP allowlisting.
2. **Product-Agnostic Operations:** Super Admin does **not** manage clinical trials, CRFs, subjects, or product-specific operational data. It manages **Tenants**, **Tenant-level Infrastructure & Security Configuration**, **Product Catalog & Entitlements**, and **Tenant Admin Accounts**.
3. **Impossible-by-Construction Data Isolation:** `Vialiq.SuperAdmin.Api` holds database connectivity **exclusively** to **Cluster 0 (`admin_db`)** and the **Keycloak Admin API**. It has zero network routes, credentials, or DI bindings to Cluster 1 (DEV/UAT) or Cluster 2 (PROD) clinical databases.

```mermaid
flowchart LR
    ALPHA["Alpha User / Super Admin<br/>(VPN + Hardware/TOTP MFA)"]
    UI["apps/platform/super-admin<br/>(admin.vialiq.com)"]
    API["Vialiq.SuperAdmin.Api<br/>(JwtBearer: platform-admin realm)"]

    subgraph C0["Cluster 0: Control Plane (admin_db)"]
        T["tenants"]
        PC["products (Catalog)"]
        U["users & platform_operators"]
        AT["control_plane_audit (Hash-Chained)"]
    end

    subgraph KC["Keycloak Identity Cluster"]
        PR["Realm: platform-admin"]
        TR["Realm: realm_{tenantSlug}<br/>(Provisioned per Tenant)"]
    end

    ALPHA --> UI --> API
    API --> C0
    API -->|"Admin REST API"| KC
```

---

## 2. Functional Requirements (FR)

### FR-1: Alpha User (First User) Bootstrap & Platform Operator Lifecycle
1. **Zero-Touch First-Run Bootstrap:**
   * A brand-new platform deployment starts with zero tenants and zero human credentials hardcoded in source code.
   * On startup (or via CLI bootstrap command), the Tier-1 Bootstrapper checks `platform_operators` in Cluster 0 and the `platform-admin` Keycloak realm.
   * **Production Mode:** Reads `BOOTSTRAP_ALPHA_EMAIL` from environment/Vault/KMS, creates the Alpha account in a `PENDING_ACTIVATION` state with role `platform-alpha-admin`, and emits a single-use, time-limited (48-hour TTL) signed activation link/token to the secure bootstrap log/Vault output. On first access, the Alpha User sets their own password (min 14 chars + breach check) and **must enroll MFA (TOTP or FIDO2/WebAuthn)** before receiving an active session.
   * **Development Mode (`IsDevelopment()`):** Optionally seeds a local dev Alpha account for rapid local iteration while preserving the exact same `platform-admin` realm flow.
2. **Alpha User Capabilities & Multi-Operator Delegation:**
   * Only the Alpha User (or an operator explicitly granted `PLATFORM_OPERATOR_MANAGE`) can invite secondary Super Admins (`platform-operator`, `platform-support-readonly`), avoiding single-point-of-failure lockout while preserving strict least-privilege.
   * **Strict Prohibition:** Super Admin accounts can **never** be assigned clinical or tenant-data roles in Cluster 1/2. Any emergency tenant troubleshooting requires explicit Tenant Admin consent or time-boxed break-glass procedures outside clinical data planes.

### FR-2: Product Catalog Registry (Extensible Multi-Product Foundation)
1. **Declarative Product Registration:**
   * Super Admin maintains a catalog of platform products (`edc`, `ctms`, `rtsm`, `etmf`, etc.) in `admin_db.products`.
   * Each product descriptor declares:
     * `productKey` (immutable slug, e.g., `"edc"`)
     * `displayName`, `status` (`Active`, `Beta`, `Deprecated`)
     * `availableRoles` (e.g., for `edc`: `principal-investigator`, `crc`, `cra`, `data-manager`, `qa-auditor`)
     * `quotaSchema` (configurable entitlement limits such as `maxStudies`, `maxSites`, `maxStorageGb`)
     * `configSchemaVersion` & `adminMfeEntry` (used by Tenant Admin console in `FTS-005`)
2. **Zero-Code Product Expansion for Super Admin:**
   * Enabling a newly launched product for a tenant requires registering its descriptor in `products`—not modifying Tenant or Super Admin core database schemas.

### FR-3: Tenant Creation & Idempotent Provisioning
1. **Inputs Required:**
   * Organization legal name & display name
   * Unique `tenantSlug` (lowercase alphanumeric + hyphens, 3–32 chars; reserved words like `admin`, `platform`, `api`, `auth`, `www`, `static` rejected)
   * Primary Data Residency Zone (`ZONE_US`, `ZONE_EU`, `ZONE_APAC`, etc.)
   * Initial Auth Mode (`NATIVE_EMAIL_PASSWORD`, `NATIVE_PASSWORD_MFA`, `OKTA_WORKFORCE_SSO`, `AZURE_AD_ENTRA_ID`, `ON_PREM_ACTIVE_DIRECTORY`, `CUSTOM_SAML_SHIBBOLETH`)
   * Initial Product Entitlements (at least one product key + tier/quotas, e.g., `edc` with `maxStudies: 5`)
2. **Idempotent Provisioning Pipeline (Saga):**
   * **Step 1 — Validate & Reserve:** Create `tenants` document in Cluster 0 with `status = Provisioning` and an idempotency key (`X-Idempotency-Key`).
   * **Step 2 — Keycloak Realm Provisioning:** Call Keycloak Admin REST API to:
     * Create isolated realm `realm_{tenantSlug}`.
     * Configure brute-force lockout (5 attempts → 15 min lockout), password policy (min 12 chars, Argon2id/PBKDF2), and MFA execution flows matching the tenant's selected auth mode.
     * Register standard OIDC clients (`tenant-admin-web`, `platform-products-web`) with strict redirect URI allowlists (`https://{tenantSlug}.vialiq.com/*`, `https://manage.{tenantSlug}.vialiq.com/*`, plus custom vanity domain if configured).
     * Seed baseline realm roles (`tenant-admin` + roles from entitled products).
   * **Step 3 — Infrastructure / KMS Binding:** Record the non-secret `ZoneProfile` ID, CSFLE KeyVault isolation model (`SharedKeyVault` | `DedicatedKeyVault` | `BYOK`), and KMS key alias reference.
   * **Step 4 — Activate & Audit:** Transition tenant `status = Active` and append an immutable, hash-chained event (`TENANT_PROVISIONED`) to `control_plane_audit`.
   * **Failure Compensation:** If Step 2 or Step 3 fails, mark `status = ProvisioningFailed` with diagnostic code and allow safe, idempotent retry (or clean rollback of the partial realm).
3. **Tenant Lifecycle Operations:**
   * `Suspend Tenant`: Blocks new logins and revokes active tokens via Keycloak + Redis outbox (existing data preserved). Requires GxP HTTP 428 Reason for Change.
   * `Reactivate Tenant`: Restores login access. Requires GxP HTTP 428 Reason for Change.

### FR-4: Tenant-Level Configuration Management
Super Admin configures and governs four **platform-level configuration domains** per tenant:
1. **Identity & Authentication Configuration:**
   * Primary mechanism (Native vs. Federated IdP).
   * MFA floor (`OPTIONAL`, `MANDATORY`, `DEFER_TO_IDP`) and allowed second factors (`TOTP`, `WEBAUTHN_FIDO2`; SMS/Voice explicitly forbidden per NIST SP 800-63B).
   * External IdP federation metadata (OIDC discovery URL / SAML metadata URL / LDAPS bind settings; raw client secrets stored in Vault/Secrets Manager with only secret-ref URIs in MongoDB).
2. **Security & Compliance Guardrails (Floor Settings):**
   * Session inactivity timeout ceiling (default `15 min` per 21 CFR Part 11 § 11.10(a); Tenant Admin may tighten, never loosen beyond platform ceiling).
   * Custom vanity domain mapping (e.g., `edc.novartis.com`) + TLS certificate status.
   * Optional tenant-level IP allowlist rules.
3. **Residency, Encryption & Cluster Profile:**
   * Default `ZoneProfile` (`ZONE_US`, `ZONE_EU`, etc.) and allowed secondary zones.
   * CSFLE Key Vault model & KMS key ARN/alias reference.
   * Dedicated vs. Shared Cluster Tier binding for product data planes.
4. **Product Entitlements & Commercial Quotas:**
   * Map of enabled products (`entitlements[productKey]`): `enabled`, `planTier` (`Trial`, `Standard`, `Enterprise`), `quotas` (`maxStudies`, `maxUsers`, `maxStorageGb`), `enabledModules` (e.g., `["form-builder", "standards-library"]`), and `effectiveUntilUtc`.

### FR-5: Creating & Managing Tenant Admin Accounts
1. **Creating a Tenant Admin (Native Auth Tenant):**
   * Super Admin provides `email`, `fullName`, and optional `productAdminScope` (`ALL_ENTITLED_PRODUCTS` default, or scoped subset).
   * System validates email uniqueness within the tenant, creates `users` record in Cluster 0 (`tenantId`, `roles: ["tenant-admin"]`, `status: PendingActivation`), provisions the user in Keycloak `realm_{tenantSlug}` with `tenant-admin` role, and triggers a **24-hour signed activation email** so the Tenant Admin sets their own password & enrolls MFA directly.
   * **Zero Password Visibility:** Super Admin never creates, views, or emails plaintext passwords.
2. **Creating a Tenant Admin (Federated SSO Tenant):**
   * Super Admin pre-registers the admin's corporate email / `externalSubjectId` in Cluster 0 + assigns `tenant-admin` role (or maps an enterprise IdP group such as `Okta_Vialiq_Admins` → `tenant-admin`). On first SSO login, the user is auto-linked and enters `Active` status.
3. **Day-2 Tenant Admin Support Actions (GxP Audited):**
   * Resend activation invite (invalidates prior nonce).
   * Suspend / Revoke Tenant Admin access (requires HTTP 428 Reason for Change; revokes Keycloak sessions + pushes Redis cache eviction).
   * Reset MFA enrollment (requires dual confirmation / HTTP 428 Reason for Change + out-of-band identity verification note; triggers re-enrollment on next login).

---

## 3. Technical Architecture & Data Contracts (Cluster 0: `admin_db`)

### 3.1 `tenants` Collection Schema

```json
{
  "_id": "ten_01JCC5N8K3M7V2P4Q9R0S1T2UV",
  "slug": "novartis",
  "legalName": "Novartis Pharma AG",
  "displayName": "Novartis",
  "status": "Active",
  "customDomains": [
    { "hostname": "manage.novartis.vialiq.com", "type": "TenantAdmin", "tlsVerified": true },
    { "hostname": "edc.novartis.com", "type": "ProductVanity", "productKey": "edc", "tlsVerified": true }
  ],
  "residencyAndCrypto": {
    "defaultZoneId": "ZONE_US",
    "allowedZoneIds": ["ZONE_US", "ZONE_EU"],
    "keyVaultIsolationModel": "DedicatedKeyVault",
    "kmsKeyAliasRef": "vault://kms/tenants/novartis/cmk",
    "clusterTier": "SharedEnterprise"
  },
  "authConfig": {
    "keycloakRealm": "realm_novartis",
    "primaryMechanism": "NATIVE_PASSWORD_MFA",
    "mfaFloor": "MANDATORY",
    "allowedFactors": ["TOTP", "WEBAUTHN_FIDO2"],
    "federationSecretRef": null,
    "sessionInactivityTimeoutMinutes": 15,
    "allowedIpCidrs": []
  },
  "entitlements": {
    "edc": {
      "enabled": true,
      "planTier": "Enterprise",
      "quotas": { "maxStudies": 50, "maxUsers": 2500, "maxStorageGb": 1000 },
      "enabledModules": ["form-builder", "standards-library", "medical-coding"],
      "activatedAtUtc": "2026-11-12T10:00:00Z"
    }
  },
  "createdByOperatorId": "op_alpha_001",
  "createdAtUtc": "2026-11-12T10:00:00Z",
  "updatedAtUtc": "2026-11-12T10:00:00Z",
  "version": 1
}
```

### 3.2 `products` Collection Schema (Catalog)

```json
{
  "_id": "prod_edc",
  "productKey": "edc",
  "displayName": "Electronic Data Capture (EDC)",
  "status": "Active",
  "availableRoles": [
    "principal-investigator",
    "sub-investigator",
    "crc",
    "cra",
    "data-manager",
    "biostatistician",
    "medical-monitor",
    "qa-auditor"
  ],
  "quotaDefinitions": [
    { "key": "maxStudies", "type": "integer", "min": 1, "default": 5 },
    { "key": "maxUsers", "type": "integer", "min": 5, "default": 100 },
    { "key": "maxStorageGb", "type": "integer", "min": 10, "default": 100 }
  ],
  "adminMfeRemote": {
    "remoteName": "edcAdminConfig",
    "exposedModule": "./AdminConfigRoutes"
  }
}
```

### 3.3 `platform_operators` & `users` (Cluster 0)
* **`platform_operators`**: Strictly isolated collection for Alpha User and Super Admin operators (`_id`, `email`, `displayName`, `role`: `platform-alpha-admin` | `platform-operator` | `platform-support-readonly`, `keycloakUserId`, `mfaEnrolled`, `status`, `createdAtUtc`).
* **`users`**: Tenant-scoped user directory (`_id`, `tenantId`, `email`, `fullName`, `keycloakUserId`, `tenantRoles`: `["tenant-admin"]`, `productAccess`: `Dictionary<ProductKey, ProductRoleAssignment>`, `status`, `invitedById`, `createdAtUtc`).
* **Unique Indexes:**
  * `tenants`: unique index on `slug`.
  * `platform_operators`: unique index on `email`.
  * `users`: compound unique index on `(tenantId, email)`.

---

## 4. `Vialiq.SuperAdmin.Api` Endpoint Contracts

All endpoints require:
1. Valid JWT signed by the **`platform-admin`** Keycloak realm (`acr >= 2` / MFA verified).
2. Policy `[Authorize(Policy = "PlatformOperator")]` (write endpoints require `platform-alpha-admin` or `platform-operator`).
3. Correlation ID (`X-Correlation-Id`) and GxP `HTTP 428` Reason-for-Change challenge on destructive/security-sensitive state transitions (`suspend`, `mfa-reset`, `auth-mode-change`, `entitlement-revoke`).

| Method & Route | Purpose | GxP Override (428) |
|---|---|---|
| `GET /api/v1/super-admin/products` | List registered products in Platform Catalog | No |
| `POST /api/v1/super-admin/products` | Register/update a product descriptor (Alpha only) | Yes |
| `POST /api/v1/super-admin/tenants/query` *(HTTP QUERY)* | Search/filter tenants (`slug`, `status`, `zone`, `productKey`) | No |
| `POST /api/v1/super-admin/tenants` | Provision new tenant (idempotent Saga: Cluster 0 + Keycloak Realm) | No |
| `GET /api/v1/super-admin/tenants/{tenantSlug}` | Fetch full tenant profile, config, and provisioning status (internal ID resolved server-side per SAS-URL-001) | No |
| `PATCH /api/v1/super-admin/tenants/{tenantSlug}/config` | Update identity, security guardrails, residency, or custom domain | Yes (for Auth/Security) |
| `PUT /api/v1/super-admin/tenants/{tenantSlug}/entitlements/{productKey}` | Enable/update product entitlement, tier, and quotas for a tenant | Yes (on disable) |
| `POST /api/v1/super-admin/tenants/{tenantSlug}/actions/suspend` | Suspend tenant access & revoke active sessions | Yes |
| `POST /api/v1/super-admin/tenants/{tenantSlug}/actions/reactivate` | Reactivate suspended tenant | Yes |
| `GET /api/v1/super-admin/tenants/{tenantSlug}/admins` | List all Tenant Admins for a tenant | No |
| `POST /api/v1/super-admin/tenants/{tenantSlug}/admins` | Create/invite Tenant Admin (Native invite or SSO pre-provision) | No |
| `POST /api/v1/super-admin/tenants/{tenantSlug}/admins/{operatorSlug}/actions/resend-invite` | Re-issue 24h activation token | No |
| `POST /api/v1/super-admin/tenants/{tenantSlug}/admins/{operatorSlug}/actions/reset-mfa` | Force MFA re-enrollment & revoke sessions | Yes |
| `POST /api/v1/super-admin/tenants/{tenantSlug}/admins/{operatorSlug}/actions/suspend` | Suspend a Tenant Admin account | Yes |
| `POST /api/v1/super-admin/audit/query` *(HTTP QUERY)* | Query immutable control-plane audit ledger | No |

---

## 5. Security, Audit Trail & Non-Functional Requirements

1. **Tamper-Evident Control Plane Audit (`control_plane_audit`):**
   * Every mutation in `Vialiq.SuperAdmin.Api` executes alongside an append-only audit record storing `actorOperatorId`, `action`, `targetTenantId`, `beforeState`, `afterState`, `reasonForChange`, `sourceIp`, `correlationId`, `utcTimestamp`, and `sha256ChainHash` (chained to the previous control-plane audit entry).
2. **Secret Hygiene:**
   * Federated IdP client secrets (`Okta`, `Entra`, `LDAPS`) and Keycloak admin credentials are **never** stored in MongoDB or returned in API `GET` responses; they are written to Vault/KMS and referenced by opaque URI.
3. **Rate Limiting & Brute-Force Hardening:**
   * Strict IP/session rate limiting on `Vialiq.SuperAdmin.Api`, short-lived JWT access tokens (`15 min`), and mandatory hardware/TOTP MFA on the `platform-admin` realm.
4. **Performance & Provisioning SLA:**
   * Tenant provisioning Saga completes `< 5s` p95 (with async retry queue if Keycloak transient failure occurs).
   * Tenant configuration cache in Redis (`platform:tenant:{slug}`) invalidated immediately via Control-Plane Outbox on every config/entitlement change.

