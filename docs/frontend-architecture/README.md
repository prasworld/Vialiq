# Vialiq Enterprise Frontend Architecture

Welcome to the definitive architecture documentation for the Vialiq Enterprise Platform frontend suite.

---

## 1. Vision & Core Philosophy

The Vialiq platform is a multi-tenant, multi-product clinical software ecosystem designed to support life sciences workflows (Electronic Data Capture, Clinical Trial Management, Randomization & Trial Supply, eTMF, Safety/PV) alongside sovereign platform administration.

To maintain uncompromising reliability, regulatory compliance (FDA 21 CFR Part 11, GAMP 5, SOC 2, HIPAA), and extreme developer velocity across distributed engineering teams, all frontend development is grounded in:

1. **Strict Design System Parity:** 100% `<vi-*>` Lit custom elements (`@vialiq/web-components`) styled with `@vialiq/flux-ui` semantic tokens. Zero native interactive elements (`<button>`, `<input>`, `<select>`).
2. **The Three Architectural Pillars:** Universal login reuse, open-closed authentication extensibility, and micro-app host containers.
3. **Convention-Over-Configuration Routing:** Zero-maintenance dynamic remote discovery eliminating the need to maintain hundreds of hardcoded routes in the Shell.
4. **Hierarchical Boundary Enforcement:** Immutably decoupled product domains with impossible-by-construction PHI cross-contamination.

---

## 2. Architecture Specifications Index

| Specification Document | Focus Area | Key Architectural Value |
| :--- | :--- | :--- |
| **[01. The Three Architectural Pillars](./01-three-pillars-architecture.md)** | Core System Foundations | Single login engine (`libs/platform-auth`), OCP extensibility, Shell 3-zone container, and central contextual drawer engine (`ContextualPanelService`). |
| **[02. Convention-Based Dynamic Routing](./02-convention-based-dynamic-routing.md)** | Micro-Frontend Resolution | Zero-maintenance `UrlMatcher`, runtime service discovery manifest, deep-link delegation, dynamic navigation rail discovery, and GxP circuit breakers. |

---

## 3. High-Level Topology Blueprint

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                 TENANT PORTAL SHELL (client.vialiq.com)                                 │
│  [Toggle] [Logo] Vialiq  [Product Switcher: EDC ▾]           [Search ⌘K]  [Tenant: Acme]  [User Avatar] │
├─────────────────┬──────────────────────────────────────────────────────────────────────┬───────────────┤
│                 │                                                                      │               │
│  ONE Navigation │                       MICRO-APP HOST CANVAS                          │  ONE Sidebar  │
│      Menu       │                                                                      │  (Contextual) │
│                 │  /edc/data-entry  ──►  Loads MFE: apps/edc/data-entry                │               │
│  • Studies      │  /edc/form-design ──►  Loads MFE: apps/edc/form-designer            │  • Queries    │
│  • Subject Matrix│                                                                     │  • Form Audit │
│  • Visit Schedule│  /ctms/monitoring ──►  Loads MFE: apps/ctms/site-monitoring         │  • Site Notes │
│  • Queries      │  /ctms/payments   ──►  Loads MFE: apps/ctms/investigator-payments   │               │
│                 │                                                                      │  (Invoked by  │
│                 │  (The Shell dynamically mounts the target MFE in the central canvas) │   active MFE) │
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

## 4. Repository Governance Rules

Every agent, developer, and automated pipeline must adhere to the rules established in:
* **[Agent Rule: Platform Architecture Pillars](../../.agents/rules/platform-frontend-architecture-pillars.md)**
* **[ADR-005: Multi-Product Platform & Workspace Layout](../adr/005-multi-product-platform-and-workspace-layout-adr.md)**
* **[01. The Three Architectural Pillars](./01-three-pillars-architecture.md)**
