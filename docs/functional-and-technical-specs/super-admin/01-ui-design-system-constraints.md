# SAS-UI-001: UI Design System Constraints — Web Components Only

> **Document ID:** `SAS-UI-001`  
> **Status:** Accepted  
> **Date:** 2026-11-24  
> **Domain:** Frontend Architecture — UI Design System Constraints  
> **Target Applications:** `apps/platform/super-admin`, `apps/platform/tenant-admin`, all Vialiq Angular hosts  
> **Decision Owner:** Engineering Core Team  
> **Related Documents:**
> - [ADR-005: Multi-Product Platform Architecture](../../adr/005-multi-product-platform-and-workspace-layout-adr.md)
> - [SAS-URL-001: Clean URL Strategy](./02-clean-url-strategy.md)
> - [SAS-AUTH-001: Shared Platform Auth Library](./03-shared-platform-auth-library.md)

---

## 1. Decision Statement

**All Angular applications in this monorepo — including `apps/platform/super-admin`, `apps/platform/tenant-admin`, `apps/edc/*`, and all future product applications — MUST use `<vi-*>` Lit Web Components exclusively for all UI rendering.**

Native HTML form and UI elements (`<button>`, `<input>`, `<select>`, `<label>`, `<textarea>`, `<a>`) are **strictly prohibited** in component templates wherever a `<vi-*>` counterpart exists.

---

## 2. Context & Problem Statement

The monorepo has an existing, production-grade Lit 3 design system under `libs/web-components/` with a comprehensive `<vi-*>` component catalog:

```
libs/web-components/src/
├── button/        → <vi-button>
├── input/         → <vi-input>
├── select/        → <vi-select>
├── label/         → <vi-label>
├── textarea/      → <vi-textarea>
├── modal/         → <vi-modal>
├── tabs/          → <vi-tabs>, <vi-tab>, <vi-tab-panel>
├── card/          → <vi-card>
├── badge/         → <vi-badge>
├── dropdown/      → <vi-dropdown>
├── sidebar/       → <vi-sidebar>, <vi-sidebar-container>
├── switch/        → <vi-switch>
├── checkbox/      → <vi-checkbox>
├── radio/         → <vi-radio>, <vi-radio-group>
├── date-picker/   → <vi-date-picker>
├── combobox/      → <vi-combobox>
├── masked-input/  → <vi-masked-input>
├── toast/         → <vi-toast>
├── tooltip/       → <vi-tooltip>
├── popover/       → <vi-popover>
├── chip/          → <vi-chip>
├── tag/           → <vi-tag>
├── alert/         → <vi-alert>
├── progress/      → <vi-progress>
├── skeleton/      → <vi-skeleton>
└── ...
```

Without an explicit constraint, different developers building Super Admin, Tenant Admin, and EDC UIs could independently introduce native HTML fallbacks, breaking visual consistency, accessibility, and design token propagation across the platform.

---

## 3. Rationale

| Concern | Why Web Components Only |
|---|---|
| **Design Consistency** | All apps share one visual identity. `<vi-*>` components carry the design token system (colors, typography, spacing, border radii) centrally. Native elements do not. |
| **GxP Accessibility Compliance** | `<vi-*>` components encode ARIA roles, focus management, and keyboard navigation per WCAG 2.1 AA. Using native elements would require re-implementing and independently auditing these on each app. |
| **Shadow DOM Style Isolation** | Web components use Shadow DOM, ensuring component styles do not bleed into or out of Angular components. Native HTML elements are exposed to global CSS cascade leaks. |
| **Platform-wide Updates** | A single change to a `<vi-*>` component propagates across Super Admin, Tenant Admin, and all EDC applications automatically — no per-app patch needed. |
| **21 CFR Part 11 Audit UIs** | Specialized components for GxP patterns (`<vi-reason-for-change>`, `<vi-audit-row>`, `<vi-signature>`) are platform-sanctioned primitives — not ad-hoc native implementations. |

---

## 4. Binding Rules

### 4.1 Template Authoring

| Native Element | REQUIRED Replacement |
|---|---|
| `<button>` | `<vi-button>` |
| `<input type="text">` | `<vi-input>` |
| `<input type="password">` | `<vi-input type="password">` |
| `<select>` | `<vi-select>` |
| `<label>` | `<vi-label>` |
| `<textarea>` | `<vi-textarea>` |
| `<input type="checkbox">` | `<vi-switch>` or `<vi-checkbox>` |
| `<input type="radio">` | `<vi-radio>` inside `<vi-radio-group>` |
| `<input type="date">` | `<vi-date-picker>` |
| `<a href="...">` navigation | Angular `routerLink` on `<vi-link>` or `<vi-button variant="link">` |
| `<dialog>` / `<div class="modal">` | `<vi-modal>` |
| Alert / notification banners | `<vi-alert>` or `<vi-toast>` |
| `<nav>` sidebar | `<vi-sidebar>`, `<vi-sidebar-container>` |
| Data badges / status pills | `<vi-badge>`, `<vi-tag>`, `<vi-chip>` |
| Loading / skeleton screens | `<vi-skeleton>`, `<vi-progress>` |
| Hover tooltips | `<vi-tooltip>` |
| Context menus | `<vi-context-menu>`, `<vi-dropdown>` |
| Tabs / sub-navigation | `<vi-tabs>`, `<vi-tab>`, `<vi-tab-panel>` |

### 4.2 `<vi-label>` Binding Rule

When using `<vi-label>`, always use `[attr.for]` — not `[for]` — to correctly set the HTML attribute on the custom element (Angular maps `for` to `htmlFor` on native elements, not on custom elements):

```html
<!-- CORRECT -->
<vi-label [attr.for]="'email-field'">Email Address</vi-label>
<vi-input id="email-field" type="email" />

<!-- WRONG -->
<vi-label [for]="'email-field'">Email Address</vi-label>
```

### 4.3 Structural / Layout HTML (Permitted Exceptions)

The following **layout-structural elements** are **permitted** as they have no `<vi-*>` counterpart:

```html
<div>, <section>, <article>, <main>, <header>, <footer>, <aside>,
<ul>, <ol>, <li>, <dl>, <dt>, <dd>,
<h1>, <h2>, <h3>, <h4>, <p>, <span>, <strong>, <em>,
<table>, <thead>, <tbody>, <tr>, <th>, <td>,
<img>, <svg>
```

> [!IMPORTANT]
> These elements carry no interactive or form behavior. They are purely structural/presentational. Any interactive behavior — focus, click actions, form submission — must be delegated to `<vi-*>` components.

### 4.4 Enforcement

- **ESLint Rule (`@angular-eslint/template`):** Enforce via a custom `no-native-elements` linting rule configured in `eslint.config.mjs` for `apps/platform/**` and `apps/edc/**` templates.
- **Code Review Gate:** PRs touching `*.html` or `*.ts` templates undergo mandatory review against this rule. Reviewers must reject any PR introducing native interactive elements without a documented gap exception.
- **Gap Exception Process:** If a `<vi-*>` component does not yet exist for a required interaction, the engineer must:
  1. File a `libs/web-components` issue/task to build the missing component.
  2. Use a **temporary** native element annotated with `<!-- TODO: replace with <vi-xxx> when available -->`.
  3. The gap is logged in `docs/dev/to-do/to-do-task-list.md` under "Web Component Gaps."

---

## 5. Consequences

- **Positive:** Single visual identity across all Vialiq applications; centralized accessibility and GxP compliance; zero per-app style drift.
- **Positive:** Any design token change (brand color, font, border radius) propagates automatically to Super Admin, Tenant Admin, and all EDC UIs.
- **Positive:** Teams building Super Admin can reference `libs/web-components/src/**/*.stories.ts` as the living component catalog without duplicating exploration.
- **Tradeoff:** Any complex UI pattern not covered by an existing `<vi-*>` component requires a contribution to `libs/web-components` before implementation, slightly increasing initial feature lead time.
- **Tradeoff:** Developers must understand how to bind Angular signal inputs/outputs across the Custom Element boundary (using `[attr.*]` and `CustomEvent` listeners).

---

## 6. Status of `<vi-*>` Components Relevant to Super Admin

| Feature Area | Required Component | Status |
|---|---|---|
| Login form (email + password) | `<vi-input>`, `<vi-button>`, `<vi-label>` | ✅ Available |
| MFA TOTP enrollment | `<vi-input>` (OTP), `<vi-masked-input>` | ✅ Available |
| Tenant data grid / list | `<vi-card>`, `<vi-badge>`, `<vi-tag>`, `<vi-chip>` | ✅ Available |
| Tenant provisioning wizard (steps) | `<vi-tabs>` / step progress | 🔧 `<vi-stepper>` — **to be built** |
| Entitlement quota sliders | Native `<input type="range">` or `<vi-input type="number">` | `<vi-slider>` — **to be built** (use `<vi-input type="number">` as interim) |
| Tenant detail tabs | `<vi-tabs>`, `<vi-tab>`, `<vi-tab-panel>` | ✅ Available |
| Suspension / 428 Reason for Change dialog | `<vi-modal>`, `<vi-textarea>` | ✅ Available |
| Audit log viewer rows | `<vi-card>`, `<vi-badge>` | ✅ Available |
| Status badge (Active / Suspended / Provisioning) | `<vi-badge>`, `<vi-tag>` | ✅ Available |
| App sidebar navigation | `<vi-sidebar>`, `<vi-sidebar-container>` | ✅ Available |
| Toast notifications | `<vi-toast>` | ✅ Available |
| Alert banners | `<vi-alert>` | ✅ Available |
| Skeleton loading states | `<vi-skeleton>` | ✅ Available |
