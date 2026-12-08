# SAS-URL-001: Clean URL Strategy — ID-Free, Slug-Based Routing

> **Document ID:** `SAS-URL-001`  
> **Status:** Accepted  
> **Date:** 2026-11-24  
> **Domain:** Frontend Architecture — URL Design, Angular Router Strategy  
> **Target Applications:** `apps/platform/super-admin`, `apps/platform/tenant-admin`, `apps/edc/*`, all future product applications  
> **Decision Owner:** Engineering Core Team  
> **Related Documents:**
> - [ADR-005: Multi-Product Platform Architecture](../../adr/005-multi-product-platform-and-workspace-layout-adr.md)
> - [SAS-UI-001: UI Design System Constraints](./01-ui-design-system-constraints.md)
> - [SAS-AUTH-001: Shared Platform Auth Library](./03-shared-platform-auth-library.md)

---

## 1. Decision Statement

**All Angular application routes across the platform MUST use human-readable, semantic slug-based URL segments. MongoDB ObjectIDs, ULIDs, UUIDs, or any internal database identifiers MUST NEVER appear in browser URLs.**

---

## 2. Context & Problem Statement

The simplest routing approach would embed internal identifiers directly into URLs:
```
/tenants/ten_01JCC5N8K3M7V2P4Q9R0S1T2UV          ← FORBIDDEN
/tenants/ten_01JCC5N8K3M7V2P4Q9R0S1T2UV/admins/usr_XYZ   ← FORBIDDEN
```

This is problematic across multiple dimensions for a GxP-regulated, multi-tenant SaaS platform:

| Problem | Impact |
|---|---|
| **Leaks internal architecture** | ULID/UUID patterns in URLs expose which database layer and ID generation strategy the backend uses, aiding reconnaissance. |
| **Poor audit log readability** | Hash-chained audit records storing the URL as context become unreadable if the URLs are opaque identifiers rather than meaningful resource paths. |
| **User experience degradation** | Operators sharing a tenant link must copy an opaque 26-character ULID. A `slug`-based URL (`/tenants/novartis`) is immediately meaningful and shareable. |
| **Compliance documentation** | GxP Computer System Validation (CSV) documentation references URLs as evidence anchors. `admin.vialiq.com/tenants/novartis` reads cleanly in audit reports; `admin.vialiq.com/tenants/ten_01JCC5N8K3M7V2P4Q9R0S1T2UV` does not. |
| **Security posture (OWASP IDOR)** | While RBAC prevents unauthorized access, opaque IDs in URLs encourage IDOR exploration (incrementing IDs to probe resources). Slug-based routing shifts the access model further toward intent-based addressing. |

---

## 3. URL Design Rules

### 3.1 Core Rules

1. **Slugs are primary URL identifiers.** Every addressable entity in the system exposes a unique, human-readable `slug` field (kebab-case, lowercase alphanumeric + hyphens). This slug is the URL key.
2. **Internal IDs stay internal.** ULID / UUID / MongoDB ObjectID values travel only in HTTP request/response bodies, JWT claims, and X-* headers — never in URL path segments or query parameters visible in browser address bars.
3. **Slugs are immutable after creation** (at least for entities used in URLs). If a slug must change (e.g., company rebrand), a backend redirect from old slug → new slug is mandatory to preserve URL stability and avoid broken audit links.
4. **Query parameters** for filtering are permitted in read-only search contexts, but must only carry semantic filter values — never internal IDs:
   ```
   /tenants?status=active&zone=ZONE_EU      ← Allowed
   /tenants?after=ten_01JCC5N8K3M7V2P4Q9    ← FORBIDDEN (cursor ID)
   ```
5. **No query-string pagination cursors** in URLs. Pagination state is managed entirely in component Signal state (page index, page size) with server-side cursor tokens kept in memory — not in the URL.

### 3.2 Allowed vs Forbidden Patterns

| ❌ Forbidden (ID in URL) | ✅ Required (Slug-based) |
|---|---|
| `/tenants/ten_01JCC5N8K3M7V2P4Q9R0S1T2UV` | `/tenants/novartis` |
| `/tenants/ten_XYZ/admins/usr_ABC` | `/tenants/novartis/admins` |
| `/tenants/ten_XYZ/entitlements/edc` | `/tenants/novartis/entitlements/edc` |
| `/products/prod_001` | `/products/edc` |
| `/operators/op_alpha_001` | `/operators/alpha` or `/operators` (list view) |
| `/audit?entityId=ten_XYZ` | `/audit?tenant=novartis&action=TENANT_PROVISIONED` |

---

## 4. Super Admin Canonical Route Map

```
admin.vialiq.com
├── /auth
│   ├── /login                     ← Platform operator login (Keycloak OIDC redirect)
│   └── /activate                  ← First-time operator activation (password + MFA enrollment)
│
├── /dashboard                     ← Platform overview (tenant health, audit stream)
│
├── /tenants                       ← Tenant list / search grid
│   ├── /new                       ← 5-step tenant provisioning wizard
│   └── /:slug                     ← Tenant detail console (slug = "novartis", "pfizer", etc.)
│       ├── (default tab)          ← Overview tab
│       ├── /identity              ← Identity & SSO configuration tab
│       ├── /entitlements          ← Product entitlements & quotas tab
│       ├── /admins                ← Tenant admin accounts tab
│       └── /audit                 ← Tenant-scoped audit log tab
│
├── /products                      ← Platform product catalog
│   ├── /new                       ← Register new product descriptor
│   └── /:productKey               ← Product detail (productKey = "edc", "ctms", etc.)
│
├── /operators                     ← Platform operator management
│   └── /invite                    ← Invite secondary operator
│
└── /audit                         ← Global immutable audit ledger viewer
```

> [!NOTE]
> **Tab state within a detail view** (e.g., the "identity" or "entitlements" tab within `/tenants/novartis`) is reflected in the URL as a **child route segment**, not a query parameter. This enables deep-linking, browser history, and the browser back button to work naturally across tab navigation.

---

## 5. Angular Router Implementation

### 5.1 Route Configuration Pattern

Tenant detail routes use a child route layout with named outlet tabs:

```typescript
// apps/platform/super-admin/src/app/app.routes.ts
export const appRoutes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  {
    path: 'auth',
    loadChildren: () => import('./auth/auth.routes').then(m => m.AUTH_ROUTES),
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [platformAuthGuard],
  },
  {
    path: 'tenants',
    canActivate: [platformAuthGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./tenants/tenant-list.component').then(m => m.TenantListComponent),
      },
      {
        path: 'new',
        loadComponent: () => import('./tenants/provision/tenant-provision-wizard.component').then(m => m.TenantProvisionWizardComponent),
      },
      {
        path: ':slug',
        loadComponent: () => import('./tenants/detail/tenant-detail.component').then(m => m.TenantDetailComponent),
        resolve: { tenant: tenantBySlugResolver },   // ← resolves slug → full tenant via API
        children: [
          { path: '', redirectTo: 'overview', pathMatch: 'full' },
          { path: 'overview',      loadComponent: () => import('./tenants/detail/tabs/overview.component').then(m => m.OverviewTabComponent) },
          { path: 'identity',      loadComponent: () => import('./tenants/detail/tabs/identity.component').then(m => m.IdentityTabComponent) },
          { path: 'entitlements',  loadComponent: () => import('./tenants/detail/tabs/entitlements.component').then(m => m.EntitlementsTabComponent) },
          { path: 'admins',        loadComponent: () => import('./tenants/detail/tabs/admins.component').then(m => m.AdminsTabComponent) },
          { path: 'audit',         loadComponent: () => import('./tenants/detail/tabs/audit.component').then(m => m.AuditTabComponent) },
        ],
      },
    ],
  },
  {
    path: 'products',
    canActivate: [platformAuthGuard],
    children: [
      { path: '', loadComponent: () => import('./products/product-list.component').then(m => m.ProductListComponent) },
      { path: 'new', loadComponent: () => import('./products/product-create.component').then(m => m.ProductCreateComponent) },
      { path: ':productKey', loadComponent: () => import('./products/product-detail.component').then(m => m.ProductDetailComponent) },
    ],
  },
  {
    path: 'operators',
    canActivate: [platformAuthGuard, alphaOnlyGuard],
    children: [
      { path: '', loadComponent: () => import('./operators/operator-list.component').then(m => m.OperatorListComponent) },
      { path: 'invite', loadComponent: () => import('./operators/operator-invite.component').then(m => m.OperatorInviteComponent) },
    ],
  },
  {
    path: 'audit',
    canActivate: [platformAuthGuard],
    loadComponent: () => import('./audit/audit-ledger.component').then(m => m.AuditLedgerComponent),
  },
];
```

### 5.2 Slug Resolver Pattern

The `tenantBySlugResolver` resolves the human-readable slug to a full `TenantProfile` before the route activates. This keeps internal IDs entirely out of the URL while still giving child components access to the full entity:

```typescript
// apps/platform/super-admin/src/app/tenants/resolvers/tenant-by-slug.resolver.ts
import { inject } from '@angular/core';
import { ResolveFn, ActivatedRouteSnapshot, RedirectCommand, Router } from '@angular/router';
import { TenantProfileService } from '../services/tenant-profile.service';
import { TenantProfile } from '../models/tenant-profile.model';

export const tenantBySlugResolver: ResolveFn<TenantProfile | RedirectCommand> = async (
  route: ActivatedRouteSnapshot
) => {
  const router = inject(Router);
  const tenantService = inject(TenantProfileService);
  const slug = route.paramMap.get('slug')!;

  const result = await tenantService.getBySlug(slug);

  if (result.isFailure) {
    // Cancel activation and redirect cleanly — never return null! or expose missing IDs.
    return new RedirectCommand(router.createUrlTree(['/tenants']));
  }

  return result.value;
};
```

### 5.3 URL Slug Validation (Backend Enforcement)

The `tenantSlug` field has server-side validation enforced in `Vialiq.SuperAdmin.Api`:

```
Slug Rules:
  ✅ Lowercase alphanumeric + hyphens only: [a-z0-9-]
  ✅ Length: 3–32 characters
  ✅ Must start and end with alphanumeric (no leading/trailing hyphens)
  ❌ Reserved words: admin, platform, api, auth, www, static, health, metrics, assets
  ❌ Must be globally unique across all tenants in Cluster 0
```

### 5.4 HTML5 `pushState` History Mode

All applications use Angular's default `withRouterConfig({ urlUpdateStrategy: 'eager' })` with HTML5 `pushState`. **No hash routing (`#`) is permitted.** Server-side catch-all rewrite rules (`try_files $uri /index.html`) are required on the NGINX/CDN layer.

---

## 6. EDC & Tenant Admin URL Conventions

The same conventions apply to all other apps in the platform:

| Application | Origin | Root Slug Pattern |
|---|---|---|
| `apps/edc/shell` | `{tenant}.vialiq.com` | `/studies/{studySlug}/forms/{formSlug}` |
| `apps/platform/tenant-admin` | `manage.{tenant}.vialiq.com` | `/users`, `/products/edc/roles` |
| `apps/platform/super-admin` | `admin.vialiq.com` | `/tenants/{slug}`, `/products/{productKey}` |

> [!WARNING]
> **Study routes in EDC** use a `studySlug` derived from the protocol title + sponsor abbreviation, e.g., `/studies/nvs-2026-oncology-ph3`. The internal `studyId` (ULID) is **never** in the URL, even inside the federated EDC application.

---

## 7. Consequences

- **Positive:** URLs are human-readable, shareable, and meaningful in audit documentation and CSV evidence trails.
- **Positive:** No IDOR leakage of internal ID sequences in browser history, server access logs, or error reports.
- **Positive:** Deep-links to any tab in a tenant detail view work correctly (`/tenants/novartis/entitlements`).
- **Tradeoff:** Every entity addressable by URL requires a guaranteed-unique, URL-safe slug, which must be validated and reserved atomically in the provisioning saga.
- **Tradeoff:** Slug renames require backend redirect registrations and are strongly discouraged post-activation to maintain audit trail URL stability.
