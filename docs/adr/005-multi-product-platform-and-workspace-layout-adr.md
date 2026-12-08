# ADR-005: Multi-Product Platform Architecture & Mirrored Workspace Layout

> **Document ID:** `VIALIQ-ADR-005`  
> **Status:** Accepted  
> **Date:** 2026-11-12  
> **Domain:** Platform Architecture — Workspace Segregation, Audit Boundaries & Multi-Product Extensibility  
> **Target Systems:** Nx Monorepo (`apps/`, `libs/`), .NET 9 Solution (`backend/`), Keycloak Identity Plane, Kubernetes / Ingress Edge  
> **Related Documents:**
> - [ADR-004 (API): Unified Monorepo Architecture vs. Git Submodule Strategy](../backend-architecture/api/004-repository-architecture-monorepo-vs-submodule-adr.md)
> - [002: 3-Cluster & Flexible Tenancy Architecture](../backend-architecture/database/002-3-cluster-and-flexible-tenancy-architecture.md)
> - [Auth, Identity & Multi-Tenancy Architecture](../backend-architecture/database/auth-identity-multitenancy-clinical-edc.md)
> - [MF Architecture Reference](../mf-architecture.md)
> - [FTS-004: Super Admin Control Plane & Tenant Provisioning Specification](../functional-and-technical-specs/004-super-admin-control-plane-and-tenant-provisioning-specification.md)
> - [FTS-005: Tenant Platform Admin & Multi-Product Console Specification](../functional-and-technical-specs/005-tenant-platform-admin-multi-product-console-specification.md)

---

## 1. Context & Problem Statement

Originally, the workspace grouped frontend applications under `apps/` by domain (`apps/shell`, `apps/edc/remote1`), while the backend was initialized under a single flat solution folder `backend/api/src/Vialiq.Api`. As the platform transitions from architectural design into implementation, three hard requirements dictate how the codebase and deployable units must be organized:

1. **Audit & Regulatory Separation of Duties (KPMG / SOC 2 / ISO 27001 / FDA 21 CFR Part 11 / GAMP 5):**
   * Administrative and platform-operator actions (creating tenants, configuring SSO/residency/quotas, creating tenant administrators) **must not** be co-mingled inside the clinical EDC application runtime or public ingress origin.
   * Auditors require network isolation (VPN/mTLS/IP allowlist for platform operators), blast-radius containment, independent Computer System Validation (CSV) lifecycles, and **impossible-by-construction** PHI segregation (the Super Admin API must have zero connection strings or dependencies on Cluster 1/2 clinical study databases).
2. **Product-Agnostic Control Plane (Beyond EDC):**
   * **Super Admin** activities are strictly platform-level and unrelated to EDC clinical workflows.
   * **Tenant Admin** is a customer organization administrator who configures **multiple products** enabled for their tenant (e.g., **EDC** today, **CTMS**, **RTSM/IWRS**, **eTMF**, **ePRO**, **Safety/PV** tomorrow) from a unified tenant control plane.
3. **Symmetrical Monorepo Scaling (`apps/` ↔ `backend/`):**
   * As new products and control-plane applications grow, the backend directory structure must mirror the frontend `apps/` vs `libs/` separation so ownership, CI/CD path filters, and deployment units remain predictable.

---

## 2. Decision: 3-Tier Runtime Separation & Mirrored Layout

We adopt a **3-Tier Application Boundary** backed by a **mirrored Frontend (`apps/` + `libs/`) and Backend (`backend/apps/` + `backend/libs/`) monorepo layout**.

```mermaid
flowchart TB
    subgraph T1["TIER 1: PLATFORM OPS (Super Admin — Internal Only)"]
        SA_FE["apps/platform/super-admin<br/>(admin.vialiq.com)"]
        SA_BE["backend/apps/platform/Vialiq.SuperAdmin.Api"]
        SA_KC["Keycloak Realm: platform-admin"]
        SA_FE --> SA_BE --> SA_KC
    end

    subgraph T2["TIER 2: TENANT CONTROL PLANE (Tenant Admin — Customer Org)"]
        TA_FE["apps/platform/tenant-admin<br/>(manage.{tenant}.vialiq.com)"]
        TA_BE["backend/apps/platform/Vialiq.TenantAdmin.Api"]
        TA_KC["Keycloak Realm: realm_{tenantSlug}"]
        TA_FE --> TA_BE --> TA_KC
    end

    subgraph T3["TIER 3: PRODUCT SUITES (Extensible Business Applications)"]
        subgraph EDC["Product: EDC"]
            EDC_FE["apps/edc/*<br/>({tenant}.vialiq.com)"]
            EDC_BE["backend/apps/edc/Vialiq.Edc.Api"]
            EDC_FE --> EDC_BE
        end
        subgraph CTMS["Future Product: CTMS"]
            CTMS_FE["apps/ctms/*"]
            CTMS_BE["backend/apps/ctms/Vialiq.Ctms.Api"]
            CTMS_FE --> CTMS_BE
        end
        subgraph RTSM["Future Product: RTSM"]
            RTSM_FE["apps/rtsm/*"]
            RTSM_BE["backend/apps/rtsm/Vialiq.Rtsm.Api"]
            RTSM_FE --> RTSM_BE
        end
    end

    C0[("Cluster 0: Control Plane DB<br/>admin_db (Tenants, Products, Users, Entitlements)")]
    C12[("Cluster 1 (DEV/UAT) & Cluster 2 (PROD)<br/>Isolated Study / Product Clinical DBs")]

    SA_BE --> C0
    TA_BE --> C0
    EDC_BE -.->|"Read Entitlements & Access"| C0
    EDC_BE --> C12
    CTMS_BE --> C12
    RTSM_BE --> C12
```

### Key Architectural Invariants

1. **Zero Super Admin Code in Customer Apps:** `apps/platform/super-admin` is a standalone Angular host application (never a Module Federation remote of `apps/shell` or `apps/edc/*`).
2. **Impossible-by-Construction PHI Isolation:** `Vialiq.SuperAdmin.Api` and `Vialiq.TenantAdmin.Api` only register Cluster 0 (`admin_db`) + Keycloak/Identity adapters in their DI containers. Neither host holds Cluster 1 or Cluster 2 connection strings or clinical BSON entities.
3. **Separate Origin & Ingress Policies:**
   * `admin.<domain>` → Super Admin UI + `Vialiq.SuperAdmin.Api` (locked behind VPN / mTLS / corporate IP allowlists + mandatory FIDO2/TOTP MFA).
   * `manage.{tenant}.<domain>` (or dedicated `admin` origin per tenant) → Tenant Admin Console + `Vialiq.TenantAdmin.Api`.
   * `{tenant}.<domain>` (or custom vanity `edc.client.com`) → Product applications (`edc`, `ctms`, etc.).
4. **Product-Agnostic Core:** Neither Super Admin nor Tenant Admin hardcodes clinical EDC concepts (CRFs, subjects, visits, edit checks). Products register declaratively in the **Product Catalog (`products`)** and plug into Tenant Admin via schema descriptors and/or federated config modules.

---

## 3. Target Monorepo Directory Structure

### 3.1 Frontend (`apps/` & `libs/`) & Backend (`backend/apps/` & `backend/libs/`)

```text
/ (Monorepo Root)
├── apps/                                           # FRONTEND DEPLOYABLE APPS & MFEs
│   ├── platform/                                   # Product-agnostic Control Plane UIs
│   │   ├── super-admin/                            # Standalone Angular host (Alpha / Platform Ops)
│   │   └── tenant-admin/                           # Standalone Angular host (Tenant Org Admin)
│   │
│   ├── edc/                                        # Product 1: Electronic Data Capture
│   │   ├── shell/                                  # EDC host (migrated/aliased from apps/shell)
│   │   ├── remote1/                                # Existing EDC micro-frontend remote
│   │   └── admin-config/                           # Optional federated remote exposing EDC settings to tenant-admin
│   │
│   └── <future-product>/                           # e.g., ctms/, rtsm/, etmf/
│
├── libs/                                           # SHARED FRONTEND LIBRARIES (Never deployable alone)
│   ├── web-components/                             # Lit 3 design system (<vi-*> / <xc-*>)
│   ├── automapper/                                 # @vialiq/automapper boundary mapper
│   ├── form-builder/                               # Form designer & renderer libraries
│   └── platform-auth/                              # Shared OIDC/Keycloak client, inactivity lock & 428 handler
│
└── backend/                                        # BACKEND (.NET 9 Clean Architecture)
    ├── Directory.Build.props                       # Global compiler settings, TreatWarningsAsErrors, analyzers
    ├── Directory.Packages.props                    # Central NuGet package version management
    ├── nuget.config
    ├── Vialiq.Platform.sln                         # Unified solution (or scoped solution filters .slnf per tier)
    │
    ├── apps/                                       # DEPLOYABLE API HOSTS (Mirrored 1:1 with apps/)
    │   ├── platform/
    │   │   ├── Vialiq.SuperAdmin.Api/              # Alpha bootstrap, tenant provisioning, product catalog, tenant admins
    │   │   └── Vialiq.TenantAdmin.Api/             # Org user management, cross-product role assignment, tenant config
    │   ├── edc/
    │   │   ├── Vialiq.Edc.Api/                     # Clinical EDC API (CRFs, Queries, Locks, SignalR, Validation)
    │   │   └── Vialiq.Edc.Worker/                  # Async batch worker (ODM-XML, SAS exports, protocol migrations)
    │   └── <future-product>/                       # e.g., ctms/Vialiq.Ctms.Api/, rtsm/Vialiq.Rtsm.Api/
    │
    ├── libs/                                       # SHARED .NET CLASS LIBRARIES (Zero deployable entrypoints)
    │   ├── Vialiq.Core/                            # Shared kernel: Audit ledger primitives, GxP 428 models, base entities
    │   ├── Vialiq.Platform.Core/                   # Control-plane domain: Tenant, ProductDescriptor, Entitlement, OrgUser
    │   ├── Vialiq.Infrastructure/                  # MongoDB 3-cluster pool, Keycloak Admin REST client, CSFLE, Liquibase
    │   ├── Vialiq.Caching/                         # Existing Redis & in-memory caching abstractions
    │   ├── Vialiq.Validation/                      # Existing JsonLogic.Net validation engine
    │   └── Vialiq.Edc.Core/                        # EDC-specific domain (Study, Form, CrfEntry, Query) — isolated to edc/*
    │
    └── tests/                                      # MIRRORED TEST PROJECTS
        ├── platform/
        │   ├── Vialiq.SuperAdmin.Api.Tests/
        │   └── Vialiq.TenantAdmin.Api.Tests/
        ├── edc/
        │   └── Vialiq.Edc.Api.Tests/
        └── libs/
            ├── Vialiq.Caching.Tests/
            └── Vialiq.Validation.Tests/
```

---

## 4. Dependency Rules (Enforced via Project References & Nx Tags)

To prevent accidental coupling between Control Plane and Product domains:

| Project / Layer | May Reference | **Must NEVER Reference** |
|---|---|---|
| `Vialiq.SuperAdmin.Api` | `Vialiq.Core`, `Vialiq.Platform.Core`, `Vialiq.Infrastructure` (Cluster 0 + Keycloak bindings only), `Vialiq.Caching` | `Vialiq.Edc.*`, `Vialiq.Ctms.*`, Cluster 1/2 DB factories |
| `Vialiq.TenantAdmin.Api` | `Vialiq.Core`, `Vialiq.Platform.Core`, `Vialiq.Infrastructure` (Cluster 0 + Keycloak bindings only), `Vialiq.Caching` | `Vialiq.Edc.*`, `Vialiq.Ctms.*`, Cluster 1/2 DB factories |
| `Vialiq.Edc.Api` | `Vialiq.Core`, `Vialiq.Platform.Core` (read-only entitlement/access contracts), `Vialiq.Edc.Core`, `Vialiq.Infrastructure`, `Vialiq.Validation`, `Vialiq.Caching` | `Vialiq.SuperAdmin.Api`, `Vialiq.TenantAdmin.Api`, other products (`Vialiq.Ctms.*`) |
| `apps/platform/super-admin` | `libs/web-components`, `libs/platform-auth`, `libs/automapper` | `apps/edc/*`, `libs/form-builder` (clinical form authoring) |
| `apps/platform/tenant-admin` | `libs/web-components`, `libs/platform-auth`, `libs/automapper` | Direct clinical CRF capture routes; loads product admin panels only via declared entitlement manifest |

* **Nx Boundary Enforcement:** Frontend projects use `@nx/enforce-module-boundaries` tags (`scope:super-admin`, `scope:tenant-admin`, `scope:edc`, `scope:shared`).
* **Backend Boundary Enforcement:** .NET project references + solution filters (`.slnf`) + NetArchTest architectural unit tests in CI guarantee `Vialiq.SuperAdmin.Api` and `Vialiq.TenantAdmin.Api` fail the build if any clinical namespace (`Vialiq.Edc.*`) or Cluster 1/2 dependency is introduced.

---

## 5. Multi-Product Extensibility Model

Adding a new product (e.g., `ctms`) follows a deterministic 4-step plug-in pattern with **zero modifications** to Super Admin core:

1. **Register Product Descriptor in Cluster 0 (`products` collection):**
   Declares `productKey` (`"ctms"`), `displayName`, `availableRoles`, `quotaSchema` (what Super Admin can limit, e.g., `maxTrials`, `maxSites`), and `tenantConfigSchema` (what Tenant Admin can configure).
2. **Scaffold Host & Domain:**
   Create `apps/ctms/*` and `backend/apps/ctms/Vialiq.Ctms.Api` + `backend/libs/Vialiq.Ctms.Core`.
3. **Provision Entitlements in Super Admin:**
   Super Admin toggles `"ctms"` on any Tenant and sets its tier/quotas via the generic `entitlements[productKey]` map.
4. **Surface in Tenant Admin Console:**
   `apps/platform/tenant-admin` dynamically renders `"ctms"` in the Tenant Admin's product switcher, role-assignment matrix, and product configuration panel (schema-driven form and/or federated `./AdminConfigRoutes` MFE).

---

## 6. Transition Plan from Current Scaffold

The current repository already contains:
- `apps/shell/` and `apps/edc/remote1/`
- `backend/api/Vialiq.Api.sln` with `Vialiq.Api`, `Vialiq.Core`, `Vialiq.Infrastructure`, `Vialiq.Validation`, `Vialiq.Caching`

During Part 1 build execution, we will:
1. Reorganize `backend/api/` into `backend/apps/` + `backend/libs/` + `backend/tests/` (keeping `Vialiq.Edc.Api` as the clinical EDC host and adding `backend/apps/platform/Vialiq.SuperAdmin.Api` + `Vialiq.Platform.Core`).
2. Keep `apps/shell/` (or alias/migrate cleanly into `apps/edc/shell/` with `nx.json` project paths updated) and generate `apps/platform/super-admin` and `apps/platform/tenant-admin` as independent standalone Angular hosts.
3. Configure path-filtered CI/CD workflows so `platform/super-admin`, `platform/tenant-admin`, and `edc/*` deploy as separate container images and static bundles.

