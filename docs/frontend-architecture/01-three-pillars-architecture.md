# 01. Platform Frontend Architecture — The Three Pillars

> **Document ID:** `VIALIQ-FE-001` (formerly `VIALIQ-ADR-006`)  
> **Status:** Accepted Baseline  
> **Date:** 2026-11-27  
> **Domain:** Platform Frontend Architecture — Reusable Auth, Extensibility & Micro-App Shell Container  
> **Target Systems:** Frontend Applications (`apps/platform/super-admin`, `apps/platform/tenant-admin`, `apps/edc/*`), Shared Libraries (`libs/platform-auth`, `libs/web-components`, `libs/flux-ui`, `libs/utilities`)  
> **Related Documents:**
> - [ADR-005: Multi-Product Platform & Workspace Layout](../adr/005-multi-product-platform-and-workspace-layout-adr.md)
> - [02. Convention-Based Dynamic Routing](./02-convention-based-dynamic-routing.md)
> - [MF Architecture Reference](../mf-architecture.md)
> - [FTS-004: Super Admin Control Plane Specification](../functional-and-technical-specs/004-super-admin-control-plane-and-tenant-provisioning-specification.md)
> - [Agent Rule: Platform Architecture Pillars](../../.agents/rules/platform-frontend-architecture-pillars.md)

---

## 1. Context & Executive Summary

As the Vialiq platform scales across multiple product lines (Super Admin, Tenant Admin, Clinical EDC, CTMS, RTSM, eTMF), the frontend architecture must ensure strict modularity, high performance, regulatory compliance (FDA 21 CFR Part 11, GAMP 5, SOC 2), and consistent UX. 

To eliminate code duplication, prevent architectural divergence, and maintain a unified enterprise interface, all frontend development is anchored around **Three Inviolable Pillars**:

1. **Universal Login Reuse:** Centralized, shared authentication engine deployed across every platform tier and application.
2. **Open-Closed Extensibility:** Core login and authentication mechanisms remain closed for modification but open for extension (pluggable identity strategies, dynamic tenant contexts, content projection slots, and lifecycle interceptors).
3. **Micro-App Host Container in Shell:** The shell provides the global frame and kernel services (header, collapsible navigation rail, single contextual sidebar service) while hosting decoupled, federated micro-apps in the central canvas.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                         VIALIQ PLATFORM SHELL                                          │
│  [Toggle] [Logo] Vialiq Platform  [Product Tag]             [Search ⌘K]  [Dev Env]       [User Avatar] │
├─────────────────┬──────────────────────────────────────────────────────────────────────┬───────────────┤
│                 │                                                                      │               │
│  ONE Navigation │                     MICRO-APP HOST CONTAINER                         │  ONE Sidebar  │
│      Menu       │                                                                      │  (Contextual) │
│                 │  ┌────────────────────────────────────────────────────────────────┐  │               │
│  • Dashboard    │  │  DYNAMIC MICRO-APP VIEWPORT                                    │  │  • Grid Edit  │
│  • Tenants      │  │                                                                │  │  • Queries    │
│  • Products     │  │  Loads federated / routed micro-apps:                          │  │  • Audit      │
│  • Operators    │  │  • Tenants Micro-App (Provisioning Sagas)                     │  │    Trails     │
│  • Audit Logs   │  │  • EDC Micro-App (eCRF / Visit Workflows)                      │  │               │
│                 │  │  • CTMS Micro-App (Site Monitoring & Payments)                 │  │  (Driven by   │
│                 │  │  • RTSM Micro-App (Patient Randomization & Kit Dispensing)     │  │   host shell  │
│                 │  └────────────────────────────────────────────────────────────────┘  │   service)    │
│                 │                                                                      │               │
└─────────────────┴──────────────────────────────────────────────────────────────────────┴───────────────┘
                                                 ▲
                                                 │ Shared Auth & Kernel
 ┌───────────────────────────────────────────────┴───────────────────────────────────────────────────────┐
 │                                   SHARED PLATFORM KERNEL LIBRARIES                                    │
 │  • @vialiq/platform-auth  (Centralized, Extensible Login & Session Engine)                            │
 │  • @vialiq/web-components (Strict Lit Custom Elements: vi-sidebar, vi-button, etc.)                   │
 │  • @vialiq/flux-ui        (Design Tokens, Theming & Semantic Parity)                                  │
 │  • @vialiq/utilities      (Centralized Translations, Event Bus & HTTP Interceptors)                   │
 └───────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Pillar 1: Universal Login Reuse Across the Platform

### 2.1 The Principle
Authentication, session management, token refresh lifecycles, and compliance challenge dialogs must have a single authoritative implementation across the entire monorepo. No individual application or micro-frontend is permitted to build its own login form, authentication state store, or JWT token refresh logic.

### 2.2 Technical Realization (`@vialiq/platform-auth`)
* **Single Shared Library:** Implemented in `libs/platform-auth`.
* **Zero Boilerplate Integration:** Any platform application (`apps/platform/super-admin`, `apps/platform/tenant-admin`, `apps/edc/*`) provides authentication with a single provider:
  ```typescript
  // app.config.ts
  import { providePlatformAuth } from '@vialiq/platform-auth';

  export const appConfig: ApplicationConfig = {
    providers: [
      // ...
      providePlatformAuth(),
    ]
  };
  ```
* **Standard Route Exposure:**
  ```typescript
  // app.routes.ts
  import { LoginShellComponent } from '@vialiq/platform-auth';

  export const appRoutes: Route[] = [
    { path: 'login', component: LoginShellComponent },
    // Protected routes guarded by platformAuthGuard
  ];
  ```
* **Core Kernel Capabilities:**
  * `AuthService`: Signals-based reactive user identity (`currentUser`), authentication status (`isAuthenticated`), and role claims (`roles`).
  * `BearerTokenInterceptor`: Automatically appends authorization headers to outgoing API requests and seamlessly coordinates 401 token refresh queues.
  * `platformAuthGuard`: Unified functional route guard enforcing session validity and role privileges.
  * 21 CFR Part 11 compliant inactivity timer that raises re-authentication modals before terminating sessions.

---

## 3. Pillar 2: Open-Closed Extensibility of the Login Engine

### 3.1 The Principle
The login component and underlying authentication workflow adhere strictly to the **Open-Closed Principle (OCP)**: closed for modification of core logic, but fully open for extension across varying tenant requirements, identity protocols, and compliance gates.

### 3.2 Extensibility Mechanisms

#### A. Pluggable Identity Strategies (`AUTH_STRATEGY_PROVIDERS`)
Built upon the two-phase **Identifier-First Discovery** pattern (`IDENTIFIER` → `DISCOVERY` → `CHALLENGE`):
1. **Direct DB Password:** Dev bootstrap, offline/emergency platform admin login.
2. **Enterprise SAML 2.0 / OIDC:** Seamless redirection to Okta, Azure AD, PingFederate, or Keycloak.
3. **Multi-Factor Authentication (MFA):** Pluggable TOTP (authenticator app) challenge steps. *(SMS, voice, and email OTP are explicitly prohibited by platform security policy.)*
4. **FIDO2 / WebAuthn:** Passkeys and hardware biometric authentication required for 21 CFR §11.200 electronic signature validation.

#### B. Dynamic Tenant & Product Theming
`AuthContextService` detects context dynamically without rebuilding or modifying the auth component:
* Detects tenant from URL subdomain (`acme.vialiq.io`), route params (`/tenant/:tenantSlug`), or query params (`?tenant=acme&product=edc`).
* Dynamically adapts logos, tenant legal names, product pills (`Super Admin`, `EDC`, `CTMS`), and theme color tokens via `@vialiq/flux-ui`.

#### C. Custom Content Projection Slots
`LoginShellComponent` exposes content projection anchors for tenant-specific or product-specific UI:
```html
<vi-auth-login-shell>
  <!-- Custom security banners or compliance announcements -->
  <div auth-header-extra>...</div>

  <!-- Custom consent checkboxes, terms of service, or captcha gates -->
  <div auth-step-extra>...</div>

  <!-- Tenant support desk links, privacy notices, or disclaimers -->
  <div auth-footer-extra>...</div>
</vi-auth-login-shell>
```

#### D. Compliance Lifecycle Hooks
* **Forced Password Reset:** Detects temporary credentials and redirects to credential change flows.
* **Electronic Signature Agreement:** Enforces 21 CFR Part 11 digital signature acknowledgement on first tenant access.

---

## 4. Pillar 3: Micro-App Host Container in the Platform Shell

### 4.1 The Principle
The platform shell (`vi-admin-shell` and its derivatives) functions as the **Host Container** that orchestrates application navigation, layouts, and cross-cutting services, while delegating business domain workflows to decoupled **Micro-Apps**.

### 4.2 Architectural Segregation (Limitless-Aligned 3-Zone Layout)

1. **Zone 1: Minimal Top Global Header**
   * Strictly limited to Brand Mark, Platform Title, Product Scope Tag (`Super Admin`), Global Search (`⌘K`), Environment Status, and User Profile.
   * **Zero horizontal navigation links or menu controls** to preserve clean layout boundaries.

2. **Zone 2: Single Collapsible Navigation Rail (Left Rail)**
   * Primary application routing rail organized by domain (e.g. *Operations*, *Compliance & GxP*).
   * Supports smooth transition between **250px Full Expanded Rail** and **60px Docked Icon Rail** via the `⇄` toggle button.
   * Responsive: automatically collapses to 60px docked mode on tablet/iPad viewports (768px – 1024px) to preserve screen real estate.

3. **Zone 3: The Micro-App Host Canvas (Center Viewport)**
   * Hosted inside `<main slot="content" class="sa-canvas">`.
   * Serves as the mounting container for micro-apps loaded via:
     * Angular Route-level federation / dynamic component imports (`loadComponent: () => import(...)`).
     * Webpack / esbuild Module Federation remote modules.
     * Standalone Lit Custom Elements (`<vi-tenants-app>`, `<vi-edc-app>`).

4. **Zone 4: The Single Contextual Sidebar (Right Drawer Engine)**
   * **Crucial Architecture Rule:** Rather than having each micro-app implement its own sidebars or popping up disruptive modal dialogs, the shell provides a single shared contextual sidebar managed by `ContextualPanelService`.
   * Any active micro-app requests the contextual sidebar to open for:
     * **In-Grid Row Editing:** Slide-out form preserving data table visibility.
     * **Data Entry Queries:** Clinical data discrepancy threads and query workflows.
     * **GxP Audit Trails:** 21 CFR Part 11 cryptographic hash chain, digital signature timestamps, and operator audit records.
   * Responsive: Functions in `mode="push"` on desktop (>1024px) and seamlessly switches to `mode="over"` with backdrop on tablet/iPad (768px – 1024px).

---

## 5. Architectural Invariants (Enforcement Rules)

Every agent and engineer contributing to the Vialiq codebase must adhere to the following invariants:

| # | Invariant Rule | Violation Examples (Forbidden) | Correct Pattern |
| :--- | :--- | :--- | :--- |
| **1** | **No Redundant Login Forms** | Creating a custom login form in an app | Importing `LoginShellComponent` and `providePlatformAuth()` |
| **2** | **No Native Interactive Elements** | `<button>`, `<input>`, `<select>` | `<vi-button>`, `<vi-input>`, `<vi-select>` |
| **3** | **No Hardcoded Color Fallbacks** | `border: 1px solid var(--vi-color-border, #e5e7eb)` | `border: 1px solid tokens.$color-border` via Flux UI SCSS |
| **4** | **No Multi-Sidebar Clutter** | Multiple sidebars open simultaneously | **One Navigation Menu + One Contextual Sidebar** |
| **5** | **No Hardcoded User Strings** | Direct text in templates | String interpolated through `TranslatePipe` (`\| translate`) |
| **6** | **Central Contextual Panel** | Micro-app implementing its own right sidebar | Triggering `ContextualPanelService.open(...)` |

---

## 6. Status & Adoption

* **Document Status:** Accepted Baseline
* **Super-Admin Shell Implementation:** Planned / Pending Follow-up PR (`apps/platform/super-admin/src/app/layout/admin-shell.component.*`)
* **Shared Auth Engine Implementation:** Planned / Pending Follow-up PR (`libs/platform-auth/src/*`)
* **Contextual Panel Service:** Planned / Pending Follow-up PR (`apps/platform/super-admin/src/app/services/contextual-panel.service.ts`)
