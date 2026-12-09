---
description: Mandatory frontend architecture rules — The Three Pillars (Reusable Login, Extensible Auth, Shell Micro-App Container).
---

# Platform Frontend Architecture — The Three Pillars

Every agent and developer modifying or authoring frontend code in this repository MUST strictly follow the Three Architectural Pillars:

---

## Pillar 1: Universal Login Reuse (`libs/platform-auth`)

- **NEVER** create separate login components, forms, or duplicate auth stores in any application (`super-admin`, `tenant-admin`, `edc`, `ctms`, etc.).
- **ALWAYS** reuse the centralized authentication engine from `@vialiq/platform-auth`:
  - Provide authentication via `providePlatformAuth()` in `app.config.ts`.
  - Route to `LoginShellComponent` via `{ path: 'login', component: LoginShellComponent }`.
  - Guard protected routes with `platformAuthGuard`.
  - Consume reactive user identity and roles via `AuthService.currentUser()`.

---

## Pillar 2: Open-Closed Extensibility for Authentication

- **CLOSED FOR CORE MODIFICATION, OPEN FOR EXTENSION:**
  - Pluggable Identity Providers: Use `AUTH_STRATEGY_PROVIDERS` for SSO (SAML/OIDC), MFA (TOTP), and FIDO2 Passkeys.
  - Dynamic Theming & Context: Use `AuthContextService` to dynamically adapt branding, logos, and product pills (`Super Admin`, `EDC`, `CTMS`) based on URL/tenant context.
  - Content Projection Slots: Use `<div auth-header-extra>`, `<div auth-step-extra>`, and `<div auth-footer-extra>` for custom banners, terms of service, and support links.
  - Compliance Hooks: Enforce first-time password resets and 21 CFR §11.50 signature acknowledgements via lifecycle interceptors.

---

## Pillar 3: Micro-App Host Container in Platform Shell

- **3-ZONE LAYOUT SEGREGATION (LIMITLESS DESIGN PATTERN):**
  1. **Top Global Header:** Strictly minimal. Branding, product tag, global search (`⌘K`), and user profile avatar. **NO horizontal menu tabs or navigation links in the header.**
  2. **ONE Navigation Menu (Left Rail):** Primary navigation rail with smooth transition between 250px expanded mode and 60px docked icon rail via the `⇄` toggle. Collapses to 60px on tablet/iPad viewports (768px – 1024px).
  3. **Micro-App Host Canvas (Center):** Central `<main slot="content" class="sa-canvas">` acts as the host viewport that dynamically renders federated micro-apps or routed components.
  4. **ONE Contextual Sidebar (Right Drawer Engine):**
     - Managed exclusively by `ContextualPanelService` at the shell level.
     - Micro-apps **MUST NOT** implement their own floating modals or separate right sidebars for task details.
     - When an action occurs (In-Grid Edit, Data Entry Queries, 21 CFR Part 11 Audit Trail inspection), the micro-app invokes `contextualPanel.open(...)`.
     - Supports `mode="push"` on desktop (>1024px) and `mode="over"` with backdrop on tablet/iPad (768px – 1024px).

---

## Mandatory Component & Design Token Standards

- **100% `<vi-*>` Components:** Zero native interactive elements (`<button>`, `<input>`, `<select>`). Always use `<vi-button>`, `<vi-input>`, `<vi-select>`, `<vi-tag>`, `<vi-badge>`, `<vi-sidebar>`, `<vi-sidebar-container>`, `<vi-card>`.
- **Flux UI Design Tokens Only:** Always use `@use '@vialiq/flux-ui/styles/variables' as tokens;` and `tokens.$color-border`, `tokens.$spacing-*`, `tokens.$layer-*`. **NEVER** use hardcoded light fallbacks like `border-bottom: 1px solid var(--vi-color-border, #e5e7eb)`.
- **Zero Hardcoded Strings:** All user-facing strings must be localized via `TranslatePipe` (`| translate`) using centralized JSON catalogs in `public/assets/i18n/`.

---

## Detailed Architecture Specifications

For full technical specifications, refer to:
- **[Frontend Architecture Overview](../../docs/frontend-architecture/README.md)**
- **[01. The Three Architectural Pillars](../../docs/frontend-architecture/01-three-pillars-architecture.md)**
- **[02. Convention-Based Dynamic Routing](../../docs/frontend-architecture/02-convention-based-dynamic-routing.md)**
