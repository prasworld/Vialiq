# Super Admin Control Plane — Functional & Technical Specifications

> **Domain:** Platform Operations (Tier 1 Control Plane)  
> **Target Subsystems:**
> - Frontend: `apps/platform/super-admin` (Standalone Angular Application)
> - Backend API: `backend/apps/platform/Vialiq.SuperAdmin.Api` (.NET 9 Web API)
> - Platform Domain Kernel: `backend/libs/Vialiq.Platform.Core` (.NET 9 Class Library)
> - Datastores: Cluster 0 (`admin_db`), Keycloak Identity Plane (`platform-admin` & Tenant Realms)
> **Compliance Standards:** FDA 21 CFR Part 11, EU Annex 11, SOC 2 Type II, ISO/IEC 27001, GAMP 5 Category 5, HIPAA Security Rule, GDPR Art. 25/32  
> **Related Architecture Documents:**
> - [ADR-005: Multi-Product Platform Architecture & Mirrored Workspace Layout](../../adr/005-multi-product-platform-and-workspace-layout-adr.md)
> - [FTS-004: Super Admin Control Plane & Tenant Provisioning Specification](../004-super-admin-control-plane-and-tenant-provisioning-specification.md)
> - [FTS-005: Tenant Platform Admin & Multi-Product Console Specification](../005-tenant-platform-admin-multi-product-console-specification.md)

---

## 1. Executive Overview

The **Super Admin Control Plane** is the internal operational and provisioning surface of the Vialiq multi-product platform. It is owned and operated exclusively by authorized platform personnel: the **Alpha User** (first bootstrap administrator) and designated **Platform Operators**.

### Core Invariants (from ADR-005 & FTS-004)
1. **Isolated Standalone Application & Origin:** Runs at `https://admin.<domain>` as a dedicated standalone Angular application. It is **never** a Module Federation remote of customer applications. Access is locked behind VPN / mTLS / corporate IP allowlisting and mandatory hardware/TOTP MFA (`acr >= 2`).
2. **Impossible-by-Construction PHI Isolation:** Zero connection strings, MongoDB client registrations, or BSON entities relating to Cluster 1 (DEV/UAT) or Cluster 2 (PROD) clinical study databases exist in the Super Admin codebase or DI container.
3. **Product-Agnostic Core:** Super Admin does **not** manage clinical studies, forms, CRFs, subjects, or medical queries. It manages **Tenants**, **Infrastructure/Residency Profiles**, the extensible **Product Catalog (`products`)**, **Commercial Entitlements & Quotas**, and **Tenant Admin Accounts**.
4. **Audit Trail & Non-Repudiation:** Every state change, configuration patch, suspension, or credential reset produces an append-only, tamper-evident record in `control_plane_audit` secured by SHA-256 cryptographic hash-chaining. Destructive and security-sensitive operations enforce GxP HTTP 428 Reason for Change.

---

## 2. Frontend Design Decision Records (Accepted)

The following decisions apply to `apps/platform/super-admin` and are platform-wide conventions:

| Decision ID | Document Title | Status | Decision Summary |
|---|---|---|---|
| **SAS-UI-001** | [01-ui-design-system-constraints.md](./01-ui-design-system-constraints.md) | ✅ **Accepted** | All templates MUST use `<vi-*>` Lit Web Components exclusively. No native `<button>`, `<input>`, `<select>` etc. in interactive UI. ESLint-enforced. |
| **SAS-URL-001** | [02-clean-url-strategy.md](./02-clean-url-strategy.md) | ✅ **Accepted** | All browser URLs use human-readable slug-based segments. MongoDB IDs / ULIDs / UUIDs are **forbidden** in URLs. HTML5 `pushState` only — no hash routing. |
| **SAS-AUTH-001** | [03-shared-platform-auth-library.md](./03-shared-platform-auth-library.md) | ✅ **Accepted** | A single `libs/platform-auth` library provides all OIDC/Keycloak client, token lifecycle, inactivity lock, and route guard logic. Apps configure (not duplicate) it via `configurePlatformAuth()`. |
| **SAS-INFRA-001** | [04-local-docker-subdomain-emulation-nginx.md](./04-local-docker-subdomain-emulation-nginx.md) | ✅ **Accepted** | Local Docker NGINX Edge Gateway with RFC 6761 `*.localhost` wildcard loopback. Routes `admin.*` (Super Admin), `manage.{tenant}.*` (Tenant Admin), and `{tenant}.*` (EDC), injecting `X-Tenant-Slug` upstream. |
| **SAS-BOOT-001** | [05-alpha-bootstrap-and-operator-lifecycle.md](./05-alpha-bootstrap-and-operator-lifecycle.md) | ✅ **Accepted** | Automated bootstrap via `Vialiq.Migrator` (`AlphaSuperAdminSeeder`). Local dev reads `Bootstrap:AlphaEmail` (`alpha-admin@vialiq.local`) and `Bootstrap:AlphaPassword` from `appsettings.Development.json`. Prod uses `BOOTSTRAP_ALPHA_EMAIL` and `IActivationTokenDispatcher` (out-of-band `0600` file/Vault/SMTP, never stdout). |
| **SAS-SAGA-001** | [06-tenant-provisioning-saga-engine.md](./06-tenant-provisioning-saga-engine.md) | ✅ **Accepted** | Option B: Asynchronous State-Machine Saga. 6 discrete steps, in-process .NET 9 Channel queue, MongoDB job ledger, live Angular stepper, and built-in fault-injection testing. |
| **SAS-LOGIN-001** | [07-cross-product-login-wireframes-and-ux-spec.md](./07-cross-product-login-wireframes-and-ux-spec.md) | ✅ **Accepted** | Unified GitHub-style adaptive login across all products. Centered card layout with automatic identifier detection (direct credentials, enterprise SSO, and MFA verification) and `<vi-*>` web component integration. |

---

## 3. Technical Specification Document Registry

| Spec ID | Document Title | Status | Scope |
|---|---|---|---|
| **SAS-T01** | `07-system-architecture-and-security.md` *(pending)* | 📋 Draft | System topology, network boundaries, Keycloak realms, RBAC roles, and PHI isolation. |
| **SAS-T02** | `08-frontend-standalone-app.md` *(pending)* | 📋 Draft | Angular standalone architecture, routes, signal stores, `<vi-*>` UI, tenant wizard, and GxP 428 dialogs. |
| **SAS-T03** | `09-backend-api-controllers-and-contracts.md` *(pending)* | 📋 Draft | `Vialiq.SuperAdmin.Api` controllers, endpoints, Keycloak Admin REST integration, and idempotency. |
| **SAS-T04** | `10-cluster0-data-schemas-and-audit.md` *(pending)* | 📋 Draft | MongoDB Cluster 0 schemas (`tenants`, `products`, `platform_operators`, `users`), indexes, and hash-chained audit ledger. |

---

## 3. Implementation Milestones

- [ ] **Phase 1: Architecture Specifications & Data Contracts** (Specs SAS-001 through SAS-005)
- [ ] **Phase 2: Platform Domain Kernel & Cluster 0 Repositories** (`backend/libs/Vialiq.Platform.Core`)
- [ ] **Phase 3: Super Admin API Engine & Keycloak Provisioning Client** (`backend/apps/platform/Vialiq.SuperAdmin.Api`)
- [ ] **Phase 4: Standalone Frontend Application Scaffolding & Design System** (`apps/platform/super-admin`)
- [ ] **Phase 5: Tenant Provisioning Wizard, Product Catalog & Operator Management UI**
- [ ] **Phase 6: Tamper-Evident Audit Verification & GxP 428 Verification**
