# Super Admin Control Plane — Master Implementation Task List

This document is the authoritative task tracking backlog for the **Super Admin Control Plane** (`apps/platform/super-admin`, `backend/apps/platform/Vialiq.SuperAdmin.Api`, and shared kernel layers).

---

## Progress Overview

| Stage | Focus Area | Status | Target Deliverables |
| :--- | :--- | :--- | :--- |
| **Stage 1** | **UI Design Polish & Sharpness** | `✅ Completed` | Limitless parity, dark mode contrast, enterprise table, telemetry sparklines, iPad responsiveness |
| **Stage 2** | **Frontend Functionality** | `🟡 In Progress` | Reactive state store, in-grid editing, live audit trail inspector, discrepancy queries, provisioning wizard |
| **Stage 3** | **Backend Infra, Master Data & Migrations** | `⚪ Pending` | C# code-based migration runner (No Liquibase), Cluster 0 schema, Super Admin API, Saga orchestrator |
| **Stage 4** | **E2E Testing & Final Sign-Off** | `⚪ Pending` | Playwright E2E suites, iPad responsive audits, 21 CFR Part 11 verification, zero-defect sign-off |

---

## Stage 1: UI Design Polish & Visual Sharpness (Limitless Parity)
*Goal: Transform Super Admin into a razor-sharp, visually stunning enterprise dashboard matching Limitless.*

- [✅] **1.1 Base Scaffolding & Design System Foundations**
  - [✅] Standalone Angular 18+ zoneless architecture (`apps/platform/super-admin`).
  - [✅] Integration with `@vialiq/platform-auth` via `providePlatformAuth()`.
  - [✅] 100% `@vialiq/flux-ui` design tokens (`tokens.$color-border`, zero hardcoded light fallback colors).
  - [✅] Centralized translations (`TranslatePipe` and JSON catalogs in English and French).
  - [✅] Base 3-zone layout scaffolding (header, collapsible rail, contextual sidebar).

- [✅] **1.2 Minimal Global Header Visual Polish**
  - [✅] Refine brand mark gradient and icon alignment (`Vialiq` title + `Super Admin` pill).
  - [✅] Polish global search input: centered, shortcut chip (`⌘K`), focus ring, encapsulated `<vi-input>`.
  - [✅] Polish right zone: Dev Environment tag, user avatar profile pill (initials circle, online dot indicator), and sign out button.

- [✅] **1.3 Single Navigation Rail Visual Polish (Left Rail)**
  - [✅] Organization / Fleet context card: fine border, elevation, hover state, switcher chevron.
  - [✅] Navigation link styling: category headers (`OPERATIONS`, `COMPLIANCE & GXP`), crisp icon spacing, active state with primary indicator bar.
  - [✅] Docked icon rail transition: smooth width transition (250px ↔ 60px) via `switch-horizontal` (`⇄`) toggle, centered icons with tooltips.
  - [✅] 21 CFR Part 11 compliance footer card with subtle lock icon.

- [✅] **1.4 Central Canvas & Telemetry Dashboard Polish**
  - [✅] Action header row: telemetry sync status badge, time range picker, refresh button, and "+ Provision Tenant" button.
  - [✅] Telemetry KPI cards: SVG spline wave sparklines (emerald, azure, violet, cyan), trend metrics.
  - [✅] Infrastructure Quorum card with replica sets status, auth provider status, and GxP crypto ledger hash chain verification.

- [✅] **1.5 Enterprise Data Grid Visual Polish (`tenants.component.ts`)**
  - [✅] High-density enterprise table: sticky header row, subtle borders, row selection highlight (`.selected-row`).
  - [✅] Cell styling: tenant name stack with monospace slug badge, subscription tier chip.
  - [✅] Status pills with pulsing indicator dots (`Active` emerald dot, `Provisioning` amber dot).
  - [✅] Cluster replica set health chip (`rs0: 3/3 Healthy`).
  - [✅] Row quick action group: `Edit`, `Queries`, `Audit` buttons with design system icons.

- [✅] **1.6 Contextual Right Sidebar Polish (`ContextualPanelService`)**
  - [✅] Pure flexbox layout (`.sa-panel-drawer`): fixed header, fixed switcher/tabs, scrollable body (`flex: 1; min-height: 0; overflow-y: auto`), and pinned bottom footer (`flex-shrink: 0; margin-top: auto`).
  - [✅] Design system tab switcher using `<vi-tabs variant="line">` and `<vi-content-switcher>` (zero `<vi-button>` tags).
  - [✅] Edit mode: inputs (`<vi-input>`), tier selector (`<vi-select>`), GxP digital signature notice card.
  - [✅] Audit mode: cryptographic ledger cards with hash chip, digital signature stamp, timestamp.
  - [✅] Queries mode: discrepancy thread cards, status badge, reporter attribution.
  - [✅] Action footer: `Cancel` and `Save & Sign Changes` buttons pinned at the bottom.

- [✅] **1.7 Tablet / iPad Viewport Responsiveness (768px – 1024px)**
  - [✅] Auto-collapse navigation rail to 60px docked icon rail on viewports <= 1024px with `matchMedia` guard.
  - [✅] Switch contextual sidebar to overlay mode (`mode="over"`) with backdrop on iPad.
  - [✅] Auto-wrap dashboard telemetry cards into 2x2 grid on iPad viewports.
  - [✅] Enforce clean layout down to 768px minimum supported resolution (iPad portrait).

---

## Stage 2: Frontend Functionality Finalization
*Goal: Wire up real reactive state management, data mutations, live audit logging, and saga flows.*

- [ ] **2.1 Reactive State Store (`SuperAdminStore`)**
  - [ ] Implement Angular Signals store managing tenants, operators, products, and platform metrics.
  - [ ] Optimistic UI updates with rollback handling on API errors.

- [ ] **2.2 Tenant Grid Real-Time Interactions**
  - [ ] Client-side and server-side column sorting (Name, Slug, Status, Tier).
  - [✅] Status and Tier filtering dropdowns using `<vi-select>` and `<vi-select-option>` (`All`, `Active`, `Provisioning`).
  - [✅] Quick search filtering by tenant name or slug (`<vi-input>`).
  - [ ] Pagination controls for multi-tenant fleets.

- [ ] **2.3 Contextual Drawer State Mutations**
  - [ ] **In-Grid Edit Mutation:** Saving tenant changes commits to the reactive store and appends a signed GxP audit log entry.
  - [ ] **GxP Audit Trail Inspector:** Fetches live 21 CFR Part 11 audit records for the selected tenant.
  - [ ] **Discrepancy Query Thread:** Ability to add comments and mark queries as resolved.

- [ ] **2.4 Platform Operator Governance (`operators.component.ts`)**
  - [ ] Invite operator dialog with role selection (`PlatformSuperAdmin`, `PlatformViewer`).
  - [ ] Operator session revocation action.

- [ ] **2.5 Product Catalog Management (`products.component.ts`)**
  - [ ] Catalog list with module enablement toggles (EDC, CTMS, RTSM, eTMF).
  - [ ] Tenant license quota inspection.

- [ ] **2.6 Interactive Tenant Provisioning Saga Flow**
  - [ ] Guided provisioning wizard/modal: Tenant Slug, Legal Name, Admin Email, Tier, Database Cluster selection.
  - [ ] Real-time saga provisioning progress stepper (Database Created → Replica Set Initialized → Keycloak Realm Seeded → Admin User Invited).

---

## Stage 3: Backend Infrastructure, Master Data & Migration Solution
*Goal: Build the Cluster 0 schema, replace Liquibase with a C# migration framework, and implement SuperAdmin API.*

- [ ] **3.1 Revisit & Finalize Database Migration Strategy (No Liquibase)**
  - [ ] Evaluate and select modern C# code-based migration solution for MongoDB:
    - *Option A:* Standalone C# Migration Runner using custom immutable version collection (`__MigrationsHistory`).
    - *Option B:* FluentMigrator / Mongo.Migration / custom idempotent migration runner.
  - [ ] Create `Vialiq.Database.Migrations` library in `backend/libs/`.
  - [ ] Support up/down schema versioning, index synchronization, and checksum validation.

- [ ] **3.2 Cluster 0 (`admin_db`) Master Data Schema & Seed Data**
  - [ ] Define collections: `tenants`, `products`, `users`, `audit_ledger`, `sagas`.
  - [ ] Implement seed data runner: initial alpha bootstrap operator, default product catalog (EDC, CTMS, RTSM, eTMF).

- [ ] **3.3 Super Admin API Endpoints (`Vialiq.SuperAdmin.Api`)**
  - [ ] Tenant management endpoints: `GET /api/v1/super-admin/tenants`, `POST`, `PATCH`, `DELETE`.
  - [ ] Operator management endpoints: `GET /api/v1/super-admin/operators`, `POST invite`.
  - [ ] Audit query endpoint: `POST /api/v1/super-admin/audit/query` (HTTP QUERY pattern).
  - [ ] Tenant provisioning saga orchestrator: multi-step distributed saga with compensation rollback.

---

## Stage 4: E2E Verification & Super Admin Completion
*Goal: Rigorous end-to-end verification, responsive audits, and final zero-defect delivery.*

- [ ] **4.1 Automated Playwright E2E Test Suite**
  - [ ] Test 1: Centralized login via `@vialiq/platform-auth` into Super Admin shell.
  - [ ] Test 2: Left rail collapse/dock toggle (250px ↔ 60px).
  - [ ] Test 3: In-grid edit flow via contextual drawer (open, edit, save, audit verification).
  - [ ] Test 4: Query resolution workflow in contextual drawer.
  - [ ] Test 5: Tenant provisioning wizard execution.
  - [ ] Test 6: Responsive viewports verification on iPad (768x1024 portrait and landscape).

- [ ] **4.2 Compliance & Quality Gate Audits**
  - [ ] 21 CFR Part 11 electronic signature and immutable audit trail verification.
  - [ ] Zero PHI leakage verification (Super Admin API has zero clinical database strings).
  - [ ] Linting, type-checking, and unit tests passing with zero errors and zero warnings.

---

## PR #104 Review Follow-Ups (`Vialiq.SuperAdmin.Api` & Shared Platform Primitives)
*Area: `backend/libs/Vialiq.Platform.Core`, `backend/libs/Vialiq.Infrastructure`, `backend/apps/platform/Vialiq.SuperAdmin.Api`, `backend/apps/platform/Vialiq.Migrator`*

- [ ] **Wire `AlphaBootstrapOptions` in `Vialiq.Migrator` (Stage 3A)** (`T23`):
  - [ ] Bind `AlphaBootstrapOptions` and seed the initial Alpha Super-Admin operator record in `Vialiq.Migrator`.
- [ ] **Build shared TOTP MFA enrollment & verification service (`Vialiq.Platform.Core`)** (`T2`, `T4`):
  - [ ] Implement a generic `ITotpService` / MFA enrollment & verification flow once in shared platform libraries so `SuperAdmin.Api`, `TenantAdmin.Api`, and `Edc.Api` reuse it.
- [ ] **Build shared transactional mutation + audit helper (`Vialiq.Platform.Core` / `Vialiq.Infrastructure`)** (`T17`):
  - [ ] Provide a generic `IClientSessionHandle` helper that commits domain mutations alongside `ControlPlaneAuditWriter.AppendAsync` atomically across all Control Plane APIs.
- [ ] **Build generic cursor-based pagination helper & wire `AuditController.GetAuditLogs`** (`T25`):
  - [ ] Add a reusable cursor pagination contract/helper and apply it to `AuditController` (and future list endpoints) to page beyond 200 entries.
- [ ] **Use a consistent snapshot/aggregation in `DashboardController.Summary`** (`T26`):
  - [ ] Read operator counts, audit count, and Alpha status within a consistent snapshot/session.

---

## PR #106 Review Follow-Ups (`@vialiq/platform-auth` & `@vialiq/utilities`)
*Area: `libs/platform-auth`, `libs/utilities`*

- [ ] **Move bearer token out of `sessionStorage` to HttpOnly cookie / BFF** (`4905154577`, `4905161446`):
  - [ ] Replace `sessionStorage` access-token persistence in `AuthStateStore` with an HttpOnly cookie or in-memory + silent refresh flow.
- [ ] **Implement Forgot Password flow in `LoginShellComponent`** (`4905161477`):
  - [ ] Wire the forgot-password action in `login-shell.component.html` to a reset/recovery route or dialog.

---

## Cross-Product Auth & Compliance Backlogs
- [ ] **Shared Password Policy (Per-Product & Per-Client), Change Password (With/Without MFA) & Logging** — see [shared-password-mfa-logging-task-list.md](./shared-password-mfa-logging-task-list.md).
