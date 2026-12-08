# Functional & Technical Specification: Tenant Platform Admin & Multi-Product Console

> **Document ID:** `FTS-005`  
> **Status:** PROPOSED FOR BUILD (Part 2 Control Plane)  
> **Target Platform:** Vialiq Multi-Product SaaS Platform (Customer Organization Plane)  
> **Compliance Standards:** FDA 21 CFR Part 11 (§ 11.10, § 11.300), ICH GCP E6(R3), SOC 2 Type II, ISO/IEC 27001, GDPR, HIPAA § 164.312  
> **Target Subsystems:** `apps/platform/tenant-admin`, `backend/apps/platform/Vialiq.TenantAdmin.Api`, `Vialiq.Platform.Core`, Cluster 0 (`admin_db`), Tenant Keycloak Realms (`realm_{tenantSlug}`)  
> **Related Documents:**
> - [ADR-005: Multi-Product Platform Architecture & Mirrored Workspace Layout](../adr/005-multi-product-platform-and-workspace-layout-adr.md)
> - [FTS-004: Super Admin Control Plane & Tenant Provisioning Specification](./004-super-admin-control-plane-and-tenant-provisioning-specification.md)
> - [FTS-001: Global Standards Library, Client Library & Study Instantiation Engine](./001-global-and-client-standards-library-specification.md)
> - [Auth, Identity & Multi-Tenancy Architecture](../backend-architecture/database/auth-identity-multitenancy-clinical-edc.md)

---

## 1. Executive Summary & Scope

Once a **Super Admin** provisions a Tenant and creates one or more **Tenant Admin** accounts (`FTS-004`), the customer organization's **Tenant Platform Admin** takes ownership of day-to-day tenant administration.

Critically, a **Tenant Admin is not an EDC-only administrator**:
1. **Cross-Product Governance:** A pharmaceutical sponsor or CRO may license **EDC**, **CTMS**, **RTSM**, and **eTMF** under one Tenant. The Tenant Admin manages organization users, security preferences, and product configurations from a single **Tenant Admin Console** (`apps/platform/tenant-admin` at `https://manage.{tenantSlug}.<domain>`).
2. **Separated from Operational Product Runtimes:** Keeping Tenant Admin out of clinical data-entry apps (`apps/edc/*`) preserves GAMP 5 CSV isolation (admin UI updates don't invalidate clinical CRF capture) and prevents administrative RBAC from living inside clinical trial screens.
3. **Bounded by Platform Guardrails:** Tenant Admins operate strictly within the `tenantId` of their authenticated Keycloak realm (`realm_{tenantSlug}`) and strictly within the **Product Entitlements, Quotas, and Security Floors** set by Super Admin.

```mermaid
flowchart TB
    TA["Tenant Platform Admin<br/>(Keycloak Realm: realm_{tenantSlug}, Role: tenant-admin)"]
    CONSOLE["apps/platform/tenant-admin<br/>(manage.{tenant}.vialiq.com)"]
    API["Vialiq.TenantAdmin.Api<br/>(Enforces TenantId from JWT + Quota Guards)"]

    subgraph C0["Cluster 0: admin_db (Scoped strictly by tenantId)"]
        TEN["tenants (Read Entitlements & Quotas)"]
        USR["users (Org User Directory)"]
        UPA["user_product_access (Product + Role Matrix)"]
        TPC["tenant_product_configs (Extensible Product Settings)"]
        AUD["control_plane_audit"]
    end

    subgraph PLUGINS["Product-Specific Admin Extensions (Loaded only if Entitled)"]
        EDC_MOD["EDC Admin Panel<br/>(Standards, Study Creation, Site Templates)"]
        CTMS_MOD["CTMS Admin Panel<br/>(Workflows, Rate Cards)"]
    end

    TA --> CONSOLE --> API --> C0
    CONSOLE -.->|"Federated Remote / Schema Form<br/>(if productKey enabled)"| PLUGINS
```

---

## 2. Functional Requirements (FR)

### FR-1: Strict Tenant Isolation & Entitlement-Aware Navigation
1. **Fail-Closed Tenant Context:**
   * Every request to `Vialiq.TenantAdmin.Api` validates the JWT signature against the tenant's Keycloak realm JWKS (`realm_{tenantSlug}`) and requires role `tenant-admin`.
   * The active `tenantId` is derived cryptographically from the JWT/host binding (`X-Tenant-Id` must match the token claim—any mismatch fails closed with `HTTP 403`).
2. **Dynamic Product Visibility:**
   * On console load, `apps/platform/tenant-admin` fetches `GET /api/v1/tenant-admin/entitlements`.
   * Only products with `enabled: true` in `tenants.entitlements` appear in the Tenant Admin's workspace, user role-assignment matrix, and product configuration tabs.

### FR-2: Organization User Directory & Lifecycle Management
1. **Unified Org User Pool:**
   * A person working for the tenant (e.g., a Clinical Data Manager or QA Auditor) has **one** identity in `realm_{tenantSlug}` and `admin_db.users`, rather than separate accounts per product.
2. **User Onboarding Flows:**
   * **Native Auth Tenants:** Tenant Admin invites users by email + full name; Keycloak sends a 24h signed activation link; user sets password & enrolls MFA per the tenant's policy.
   * **Federated SSO / Enterprise Tenants:** Tenant Admin maps IdP groups (`claimMappings.studyRoleMappings` / product role mappings) or pre-provisions users by corporate email/UPN, plus optional SCIM 2.0 directory sync for automated offboarding.
3. **Quota Enforcement:**
   * Inviting or activating users checks active user counts against Super-Admin-configured product/tenant quotas (`maxUsers`). Exceeding quota returns `HTTP 409 Conflict` (`QUOTA_EXCEEDED`).
4. **Offboarding & Access Revocation:**
   * Deactivating a user in Tenant Admin immediately disables them in `realm_{tenantSlug}`, revokes refresh tokens, and publishes a Redis revocation event so **all** entitled products (EDC, CTMS, RTSM) drop the user's session within seconds.

### FR-3: Cross-Product Access & Role Assignment
1. **Two-Level Access Model:**
   * **Tenant-Level Roles:** `tenant-admin` (full org governance), `tenant-security-admin` (SSO/audit viewer), `tenant-billing-viewer` (read-only quota/usage). *(A Tenant Admin may promote/demote other org users to `tenant-admin` subject to HTTP 428 Reason for Change; cannot delete the sole remaining active Tenant Admin to prevent org lockout.)*
   * **Product-Level Roles (`user_product_access`):** For each enabled `productKey`, Tenant Admin assigns one or more roles from `products[productKey].availableRoles` (e.g., granting a user `data-manager` in `edc` and `monitor` in `ctms`).
2. **Delegation to Product-Level Scopes:**
   * Fine-grained sub-resources inside a product (e.g., assigning a user to *Study ONCO-101, Site 005* inside EDC) remain owned by that product's workspace/API (`Vialiq.Edc.Api` + `user_study_access`) once the user has product access—avoiding putting clinical study-site topology inside the generic Tenant Admin core.

### FR-4: Tenant-Wide Configuration (Bounded by Platform Guardrails)
Tenant Admins can customize organization-level settings **only within the floor/ceiling bounds defined by Super Admin (`FTS-004`)**:
1. **Organization Branding & Localization:**
   * Organization logo, theme accent, default date/time display format, and supported UI languages.
2. **Security Preferences (Tighten-Only Rule):**
   * May shorten session inactivity timeout (e.g., `10 min` when platform ceiling is `15 min`), but **cannot** increase it past the platform ceiling or downgrade `mfaFloor = MANDATORY` to `OPTIONAL`.
3. **SSO Claim & Group Mapping (For Federated Tenants):**
   * Configure IdP group-to-product-role mappings (e.g., `AD_Clinical_QA` → `edc:qa-auditor`) and test SSO claim mapping without exposing raw IdP client secrets.
4. **Notification & Webhook Preferences:**
   * Org-level email sender display name, alert routing, and SIEM/audit log webhook destinations.

### FR-5: Extensible Multi-Product Configuration Engine
To let a Tenant Admin configure **any** enabled product without bloating `Vialiq.TenantAdmin.Api` with product-specific code, configuration uses a **2-Pattern Hybrid Extension Model**:

1. **Pattern A — Schema-Driven Product Settings (`tenant_product_configs` in Cluster 0):**
   * Ideal for declarative tenant-level product defaults (e.g., EDC default query aging threshold, default 21 CFR Part 11 e-signature statement text, CTMS default visit-report SLA days, RTSM default depot buffer %).
   * `Vialiq.TenantAdmin.Api` validates the JSON payload against the product's registered `tenantConfigSchema` from `admin_db.products` and stores it versioned in `tenant_product_configs`.
   * Product APIs (`Vialiq.Edc.Api`, `Vialiq.Ctms.Api`) read their tenant defaults from Cluster 0 (cached in Redis).
2. **Pattern B — Federated Product Admin Modules (`./AdminConfigRoutes`):**
   * Ideal for rich, interactive product administration workflows that require product domain logic (e.g., EDC Client Standards Library governance per `FTS-001`, EDC Study Provisioning & Zone selection per `FTS-003`, or CTMS Billing Rate Cards).
   * `apps/platform/tenant-admin` reads `adminMfeRemote` from `products[productKey]` and dynamically mounts the product's federated admin routes inside the Tenant Admin shell—communicating directly with that product's API (`Vialiq.Edc.Api` / `Vialiq.Ctms.Api`) using the same authenticated token.

---

## 3. Technical Architecture & Data Contracts (Cluster 0: `admin_db`)

### 3.1 `user_product_access` Collection Schema

```json
{
  "_id": "upa_01JCC61X8M9Z2N4P6Q8R0S2T4V",
  "tenantId": "ten_01JCC5N8K3M7V2P4Q9R0S1T2UV",
  "userId": "usr_01JCC60A1B2C3D4E5F6G7H8J9K",
  "productKey": "edc",
  "enabled": true,
  "productRoles": ["data-manager", "qa-auditor"],
  "assignedByUserId": "usr_tenant_admin_01",
  "assignedAtUtc": "2026-11-12T11:30:00Z",
  "updatedAtUtc": "2026-11-12T11:30:00Z"
}
```
* **Compound Unique Index:** `(tenantId, userId, productKey)`

### 3.2 `tenant_product_configs` Collection Schema

```json
{
  "_id": "tpc_ten_novartis_edc",
  "tenantId": "ten_01JCC5N8K3M7V2P4Q9R0S1T2UV",
  "productKey": "edc",
  "schemaVersion": "1.0.0",
  "settings": {
    "defaultQueryDueDays": 7,
    "signatureAttestationText": "I certify that these clinical data are accurate and complete.",
    "allowSelfApprovalInDev": false
  },
  "updatedByUserId": "usr_tenant_admin_01",
  "updatedAtUtc": "2026-11-12T11:45:00Z",
  "version": 1
}
```
* **Compound Unique Index:** `(tenantId, productKey)`

---

## 4. `Vialiq.TenantAdmin.Api` Endpoint Contracts

All endpoints enforce:
1. Valid JWT from the tenant's Keycloak realm (`realm_{tenantSlug}`).
2. `[Authorize(Policy = "TenantAdminOnly")]` + cryptographic `tenantId` match.
3. GxP `HTTP 428` Challenge-Response Override on role elevation, user suspension, security-policy tightening/changes, and product config changes.

| Method & Route | Purpose | GxP Override (428) |
|---|---|---|
| `GET /api/v1/tenant-admin/profile` | Get tenant profile, branding, security bounds & custom domains | No |
| `PATCH /api/v1/tenant-admin/profile/settings` | Update branding, localization, or tightened security preferences | Yes (for Security) |
| `GET /api/v1/tenant-admin/entitlements` | List products enabled for this tenant, quotas, and current usage | No |
| `POST /api/v1/tenant-admin/users/query` *(HTTP QUERY)* | Search/filter org users by status, role, or entitled product | No |
| `POST /api/v1/tenant-admin/users` | Invite or pre-provision an org user (checks `maxUsers` quota) | No |
| `POST /api/v1/tenant-admin/users/{userId}/actions/deactivate` | Deactivate user & push instant multi-product session revocation | Yes |
| `POST /api/v1/tenant-admin/users/{userId}/actions/reactivate` | Reactivate previously deactivated user | Yes |
| `PUT /api/v1/tenant-admin/users/{userId}/products/{productKey}` | Grant/update product access & product roles for user | Yes (on admin/privileged roles) |
| `DELETE /api/v1/tenant-admin/users/{userId}/products/{productKey}` | Revoke user access to a specific product | Yes |
| `GET /api/v1/tenant-admin/products/{productKey}/config` | Read schema-driven tenant configuration for an entitled product | No |
| `PUT /api/v1/tenant-admin/products/{productKey}/config` | Validate against `products.tenantConfigSchema` and save settings | Yes |
| `POST /api/v1/tenant-admin/audit/query` *(HTTP QUERY)* | Query tenant-scoped control-plane audit trail (`tenantId`-filtered) | No |

---

## 5. Security, Audit & Guardrail Rules

1. **Last-Admin Lockout Prevention:**
   * `Vialiq.TenantAdmin.Api` rejects any request that would deactivate or remove `tenant-admin` from the **sole remaining active** Tenant Admin of a tenant (`HTTP 409 LAST_TENANT_ADMIN_PROTECTED`).
2. **Quota & Guardrail Enforcement:**
   * Tenant Admin can never self-upgrade `entitlements`, modify `residencyAndCrypto` / `ZoneProfile`, or change `primaryMechanism` (SSO provider type)—those remain strictly owned by Super Admin (`FTS-004`).
3. **Instant Multi-Product Revocation:**
   * When a Tenant Admin revokes a user's access to `"edc"` or deactivates the user entirely, `Vialiq.TenantAdmin.Api` writes an outbox/Redis invalidation key (`auth:revoked:{tenantId}:{userId}`) consumed by all product APIs (`Vialiq.Edc.Api`, `Vialiq.Ctms.Api`) so existing JWTs are rejected immediately even before the 15-minute access token expiry.
4. **Complete Audit Attribution:**
   * All Tenant Admin actions write to `control_plane_audit` partitioned/indexed by `tenantId`, exposing tenant-scoped audit history to the Tenant Admin and QA Auditors while never exposing cross-tenant events.

