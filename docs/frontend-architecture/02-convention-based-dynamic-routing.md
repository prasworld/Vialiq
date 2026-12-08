# 02. Convention-Based Dynamic Micro-Frontend Routing

> **Document ID:** `VIALIQ-FE-002`  
> **Status:** Approved Baseline  
> **Domain:** Micro-Frontend Routing, Service Discovery & Deep Linking  
> **Target Systems:** Platform Shell (`apps/shell`), Micro-Frontend Remotes (`apps/edc/*`, `apps/ctms/*`), Shared Routing (`libs/platform-routing`)  
> **Related Documents:**
> - [01. The Three Architectural Pillars](./01-three-pillars-architecture.md)

---

## 1. Context & Problem Statement

In an enterprise multi-product platform (EDC, CTMS, RTSM, eTMF), authoring static routes in the Shell application introduces catastrophic architectural friction:

1. **Deployment Coupling & Shell Bottleneck:** Every new screen, sub-feature, or route added by clinical engineering teams forces a re-build and re-deployment of the Shell application.
2. **Configuration Bloat:** The Shell router rapidly explodes into hundreds of fragile route declarations.
3. **Deep-Linking & Sub-Route Breakage:** Child micro-frontends with internal routing (e.g. `/subjects/:subjectId/visits/:visitId/crfs/:crfId`) conflict with parent shell route matchers.

To achieve **Zero Shell Maintenance**, Vialiq adopts **Convention-Over-Configuration Dynamic Remote Loading**.

---

## 2. The 2-Tier Hierarchical Routing Convention

Routing responsibility is divided into two distinct, non-overlapping tiers:

```
https://client.vialiq.com / {product} / {module} / {**subPath}
                              │           │              │
                              │           │              └── Tier 2: Internal Child MFE Route
                              │           └───────────────── Tier 1: Micro-Frontend Remote Name
                              └───────────────────────────── Tier 1: Product Suite Domain
```

```text
Example 1: /edc/data-entry/subjects/101/visit/2
  ├─ Product: edc
  ├─ Module:  data-entry (Remote: @vialiq/edc-data-entry)
  └─ SubPath: /subjects/101/visit/2 (Evaluated internally by EDC MFE)

Example 2: /ctms/site-monitoring/sites/US-001/milestones
  ├─ Product: ctms
  ├─ Module:  site-monitoring (Remote: @vialiq/ctms-site-monitoring)
  └─ SubPath: /sites/US-001/milestones (Evaluated internally by CTMS MFE)
```

---

## 3. The Manifest-Aware Convention Matcher

### 3.1 Why a Naive `segments.length >= 2` Fails
A simple check such as `if (segments.length >= 2)` has two critical architectural flaws:
1. **False Positives on Shell Routes:** If the Shell has built-in routes such as `/settings/preferences`, `/profile/security`, or `/help/faq`, a blind 2-segment check incorrectly assumes `settings` is a product and tries to download an MFE, resulting in network errors.
2. **Missing 1-Segment Product Roots:** If a user navigates to `/edc` or `/ctms` (only 1 segment), a `length >= 2` check fails to match, resulting in a 404 rather than redirecting to the product's default feature module.

---

### 3.2 The Solution: Manifest-Aware Matcher (`manifestAwareMfeMatcher`)

The matcher is powered by the **Runtime Product Catalog / Manifest**. Instead of blindly guessing by segment count, it checks whether the first segment is an authorized, registered product:

```typescript
// libs/platform-routing/src/convention-url-matcher.ts
import { UrlMatcher, UrlSegment, UrlMatchResult } from '@angular/router';
import { MfeRegistryService } from './mfe-registry.service';

export function createMfeConventionMatcher(registry: MfeRegistryService): UrlMatcher {
  return (segments: UrlSegment[]): UrlMatchResult | null => {
    if (segments.length === 0) return null;

    const productKey = segments[0].path;

    // 1. Check if the first segment is a known product in the catalog/manifest
    if (!registry.isRegisteredProduct(productKey)) {
      return null; // Not an MFE product! Lets standard Shell routes (e.g. /settings, /profile) handle it.
    }

    // 2. Case: 1 Segment (/edc or /ctms) -> Redirect or resolve default feature module
    if (segments.length === 1) {
      const defaultModule = registry.getDefaultModuleForProduct(productKey); // e.g. 'data-entry'
      return {
        consumed: segments.slice(0, 1),
        posParams: {
          product: segments[0],
          module: new UrlSegment(defaultModule, {}),
        },
      };
    }

    // 3. Case: 2+ Segments (/edc/data-entry/subjects/101)
    const moduleKey = segments[1].path;
    if (registry.isRegisteredModule(productKey, moduleKey)) {
      return {
        consumed: segments.slice(0, 2), // Consumes product and module
        posParams: {
          product: segments[0],
          module: segments[1],
        },
        // Remaining segments (e.g. /subjects/101) are preserved for the child MFE router!
      };
    }

    return null;
  };
}
```

---

## 4. Runtime Service Discovery Manifest

The Shell determines remote entry coordinates and authorization claims dynamically at runtime via a lightweight manifest (`/api/platform/manifest` or `/assets/mf-manifest.json`):

```json
{
  "edc:data-entry": {
    "remoteEntry": "https://cdn.vialiq.com/edc/data-entry/remoteEntry.mjs",
    "exposedModule": "./Routes",
    "entitlement": "PRODUCT_EDC"
  },
  "edc:form-design": {
    "remoteEntry": "https://cdn.vialiq.com/edc/form-design/remoteEntry.mjs",
    "exposedModule": "./Routes",
    "entitlement": "PRODUCT_EDC_DESIGNER"
  },
  "ctms:site-monitoring": {
    "remoteEntry": "https://cdn.vialiq.com/ctms/site-monitoring/remoteEntry.mjs",
    "exposedModule": "./Routes",
    "entitlement": "PRODUCT_CTMS"
  }
}
```

### In `MfeDiscoveryService`:
1. **Local Development:** When developing locally, the discovery service maps to localhost ports (e.g. `http://localhost:4201/remoteEntry.mjs`) automatically.
2. **Production Kubernetes / CDN:** In production, it points to versioned immutable CDN bundles.
3. **Instant Zero-Downtime Deployment:** Deploying a new MFE updates the manifest. **The Shell is never touched.**

---

## 5. Dynamic Navigation Rail Discovery Contract (`./NavConfig`)

How does the Shell's Left Navigation Rail know what menu items, icons, and badges to render for `EDC` vs `CTMS`?

Each MFE remote exposes a standardized `./NavConfig` alongside `./Routes`:

```typescript
// apps/edc/data-entry/module-federation.config.ts
export default {
  name: 'edc-data-entry',
  exposes: {
    './Routes': './src/app/remote-entry/entry.routes.ts',
    './NavConfig': './src/app/remote-entry/nav.config.ts', // ◄ Navigation Contract!
  },
};
```

```typescript
// apps/edc/data-entry/src/app/remote-entry/nav.config.ts
import { MfeNavigationDescriptor } from '@vialiq/platform-routing';

export const navConfig: MfeNavigationDescriptor = {
  sectionTitle: 'Clinical Operations',
  items: [
    { label: 'Subject Matrix', icon: 'users', route: '/edc/data-entry/subjects', badge: '14 Active' },
    { label: 'Visit Schedule', icon: 'clock', route: '/edc/data-entry/visits' },
    { label: 'eCRF Forms', icon: 'building', route: '/edc/data-entry/forms' },
  ],
};
```

When switching products, the Shell dynamically queries the active remote's `./NavConfig` and populates the Limitless-grade Left Rail without baking product navigation into the Shell.

---

## 6. How Standalone Apps (Super Admin & Tenant Admin) Function

A key question is: **How do standalone control-plane apps like Super Admin and Tenant Admin fit into this model?**

Vialiq uses a **3-Tier Host Topology** (established in ADR-005):

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ TIER 1: PLATFORM OPS (admin.vialiq.com)                                                                │
│ Standalone Angular Host (apps/platform/super-admin)                                                    │
│ • Internal Only (VPN / IP allowlist / mandatory FIDO2 MFA)                                             │
│ • Manages global fleet: /dashboard, /tenants, /products, /operators, /audit                           │
│ • Zero customer clinical data (PHI)                                                                   │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘
                                                 ▲
                                                 │ Network & Regulatory Boundary
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ TIER 2: TENANT CONTROL PLANE (manage.{tenant}.vialiq.com)                                              │
│ Standalone Angular Host (apps/platform/tenant-admin)                                                    │
│ • Customer Organization Admin: /users, /entitlements, /sso, /audit                                     │
│ • Dynamically mounts Product Admin extensions (e.g. edc/admin-config)                                   │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘
                                                 ▲
                                                 │ Network & Regulatory Boundary
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ TIER 3: PRODUCT SUITE PORTAL ({tenant}.vialiq.com)                                                     │
│ Federated Multi-Product Shell (apps/shell)                                                             │
│ • Clinical & Business Users: /edc/data-entry, /edc/form-design, /ctms/monitoring                       │
│ • Uses Convention-Based Dynamic Routing to load feature MFEs on-demand                                 │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### Architectural Separation of Duties
1. **Super Admin is a Standalone Host App (`apps/platform/super-admin`):**
   * **Why it is not an MFE inside `client.vialiq.com`:** Under FDA 21 CFR Part 11, KPMG, and SOC 2 audits, platform operators managing cloud infrastructure must never share bundles, memory spaces, or session tokens with clinical trial users.
   * **Direct Route Table:** It has direct platform routes (`/dashboard`, `/tenants`, `/products`, `/operators`, `/audit`).
2. **Shared Foundation (The Three Pillars Apply Everywhere):**
   * Even though Super Admin is a standalone deployable app, it reuses the **exact same architecture**:
     - **Pillar 1:** Centralized auth via `@vialiq/platform-auth` (`providePlatformAuth()`).
     - **Pillar 2:** Extensible auth context (`product = 'super-admin'`).
     - **Pillar 3:** Limitless 3-zone layout (minimal header, 250px/60px docked rail, and single right contextual sidebar via `ContextualPanelService`).
3. **Pluggable Extensions in Super Admin:**
   * If Super Admin itself needs dynamic extensions (e.g. `/extensions/audit-export` or custom saga monitors), it uses the **exact same manifest-aware convention matcher**!

---

## 7. GxP Circuit Breakers & Fault Tolerance

In a regulated 21 CFR Part 11 environment, if one remote experiences a transient network outage or CDN timeout, **it must not crash the Shell or disrupt other clinical operations**.

`MfeDiscoveryService` applies a three-stage Circuit Breaker:

1. **Exponential Backoff Retry:** Automatically retries transient HTTP/CDN failures up to 3 times.
2. **Graceful Fallback Card (`<vi-mfe-error-state>`):** If the remote cannot be loaded, the Shell renders an isolated error card inside the central canvas with diagnostics and a retry button.
3. **Session & Platform Stability:** The Global Top Header, User Profile, Left Navigation Rail, and other active products remain 100% operational.

---

## 8. Summary: Before vs. After

| Architecture Attribute | Static Hardcoded Routing | Convention-Based Dynamic Routing |
| :--- | :--- | :--- |
| **Routes to Maintain in Shell** | 100+ lines, growing indefinitely | **1 single dynamic route definition** |
| **Shell Deployments** | Required for every new MFE feature | **Zero** — deploy remotes independently |
| **Sub-Route Deep Linking** | Fragile regex / manual wildcard mapping | Handled automatically via `UrlMatcher` |
| **Entitlement Enforcement** | Duplicated across route guards | Centralized at `:product` discovery boundary |
| **Navigation Menu** | Hardcoded monolithic menu | Dynamically resolved via `./NavConfig` |
| **GxP Blast Radius** | Single remote failure can break Shell | **Zero blast radius** via circuit breaker |
