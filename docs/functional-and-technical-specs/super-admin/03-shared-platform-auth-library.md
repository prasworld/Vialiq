# SAS-AUTH-001: Shared Platform Auth Library — Unified OIDC Foundation with Per-Tenant Auth Mode Support

> **Document ID:** `SAS-AUTH-001`  
> **Status:** Accepted (Revised 2026-11-24)  
> **Date:** 2026-11-24  
> **Domain:** Frontend Architecture — Authentication, Identity, OIDC Client Strategy, Multi-Tenant Auth Modes  
> **Target Systems:**
> - New shared library: `libs/platform-auth`
> - `apps/platform/super-admin` (Keycloak realm: `platform-admin`)
> - `apps/platform/tenant-admin` (Keycloak realm: `realm_{tenantSlug}`)
> - `apps/edc/shell` (Keycloak realm: `realm_{tenantSlug}`)
> - All future product applications
>
> **Decision Owner:** Engineering Core Team  
> **Related Documents:**
> - [ADR-005: Multi-Product Platform Architecture](../../adr/005-multi-product-platform-and-workspace-layout-adr.md)
> - [FTS-004: Super Admin Control Plane Specification](../004-super-admin-control-plane-and-tenant-provisioning-specification.md)
> - [FTS-005: Tenant Platform Admin Specification](../005-tenant-platform-admin-multi-product-console-specification.md)
> - [SAS-UI-001: UI Design System Constraints](./01-ui-design-system-constraints.md)
> - [SAS-URL-001: Clean URL Strategy](./02-clean-url-strategy.md)

---

## 1. Decision Statement

**We will NOT build separate, duplicated login/authentication components for each Angular application.**

Instead, we will create a **single shared authentication library** (`libs/platform-auth`) that:
1. Provides the core OIDC/Keycloak client, token lifecycle management, inactivity lock, session event bus, and base login UI.
2. Supports **three tenant-level auth modes** (Direct, MFA, Federated) which are configured **per-tenant/client** (not per-study) by the Super Admin.
3. Each application **configures** (not duplicates) the library — supplying its realm identity and the app's auth mode context via a provider function.

> [!IMPORTANT]
> **Angular vs Web Component boundary — `libs/platform-auth` is 100% Angular.**
>
> The `libs/web-components` library contains **Lit 3 web components** (`<vi-input>`, `<vi-button>`, `<vi-modal>`, etc.) which act as pure UI primitives and use their own internal DI (tsyringe). Building stateful auth orchestration inside a Lit web component would require wiring tsyringe across the OIDC client, token store, and session service — this is impractical and unnecessary.
>
> `libs/platform-auth` is a standard **Angular library**. Everything in it — `AuthService`, `AuthStateStore`, `LoginShellComponent`, `LoginDirectComponent`, `LoginFederatedComponent`, `BaseLoginDirective`, `LoginFormSection` — is a plain Angular construct using Angular DI (`inject()`), Angular signals, and Angular standalone components. These Angular components **use `<vi-*>` web components inside their templates** as the visual layer, but are themselves never web components.
>
> **Naming convention:**
> - `vi-*` prefix → **all Vialiq components, everywhere** — both Lit web components (`libs/web-components`) and Angular standalone components (`libs/platform-auth`, app-specific components).
> - The implementation technology (Lit vs Angular) is an **internal concern** — it is not reflected in the selector. In a template, `<vi-input>` and `<vi-auth-login-shell>` both look like `vi-*`; one is a Lit Custom Element, the other is an Angular component. Angular resolves them correctly through its `imports: []` declarations.
> - This single consistent prefix keeps the platform manageable at scale — there is no `sa-`, `ta-`, `edc-` or any other app-scoped prefix proliferation.

---

## 2. The Three Tenant Auth Modes

Each tenant (client organization) is assigned exactly one primary authentication mechanism by the Super Admin when the tenant is provisioned. This is a **per-tenant, per-client setting** — not per-study, not per-user. All users of that tenant authenticate using the same mechanism.

### Mode 1 — `NATIVE_DIRECT`: Email + Password (Native Keycloak)

```
User enters email + password on the Vialiq login page
        ↓
Keycloak native authentication (username/password)
        ↓
JWT access token returned → user is authenticated
```

- Keycloak realm uses native email/password authentication. No second factor enforced.
- The login page shows email and password fields (`<vi-input>`).
- Suitable for: internal/low-risk tenants or for the **Super Admin internal plane** (current phase).
- **Super Admin uses Mode 1 only** (current implementation phase — MFA to be added in a future phase once a hardware key / TOTP provisioning workflow is built into the operator onboarding flow).

### Mode 2 — `NATIVE_MFA`: Email + Password + Second Factor

```
User enters email + password on the Vialiq login page
        ↓
Keycloak: credentials verified → MFA challenge triggered
        ↓
User enters TOTP code (authenticator app) OR taps hardware key (FIDO2/WebAuthn)
        ↓
JWT access token with acr=2 returned → user is authenticated
```

- Keycloak realm has an MFA execution flow configured (`OTP` or `WebAuthn` authentication step required).
- The initial login page (email + password) is **the same as Mode 1** — Keycloak handles the MFA challenge step natively after credential verification.
- The frontend renders the email/password form; Keycloak transparently adds the second factor screen (Keycloak-hosted or via our `<vi-*>` themed Keycloak login page).
- `acr` claim in the JWT will be `2` on successful MFA completion.
- Suitable for: regulated pharma tenants requiring 21 CFR Part 11 MFA compliance.

### Mode 3 — `FEDERATED_SSO`: External Identity Provider (Okta, Azure AD/Entra ID, SAML, LDAP)

```
User arrives at the Vialiq tenant app
        ↓
Frontend detects Mode 3 → shows "Sign in with [Company SSO]" button (no password field)
        ↓
OIDC redirect with kc_idp_hint → Keycloak acts as OIDC/SAML broker
        ↓
User is redirected to: Okta / Azure AD Entra / ADFS / Custom SAML IdP
        ↓
SSO authentication at the company IdP (company's own UI / existing session)
        ↓
Callback to Keycloak → Keycloak issues Vialiq JWT → user is authenticated
```

- Keycloak realm has an **Identity Provider** configured (OIDC or SAML 2.0 federation).
- The login page does **NOT** show email/password fields. It shows a single "Sign in with [Company SSO]" button with the company name/logo.
- The `kc_idp_hint` parameter is passed in the OIDC authorization redirect to bypass Keycloak's own login page and go directly to the federated IdP.
- Super Admin configures the IdP provider key (e.g., `okta`, `azure-ad`, `custom-saml`) and display name when setting up the tenant's auth configuration.
- Suitable for: Enterprise pharma customers with existing Okta / Azure AD / ADFS SSO infrastructure.

---

## 3. Auth Mode Matrix

| Auth Mode | Super Admin | Tenant Admin | EDC Shell | Login UI Shown | Second Factor | Keycloak Role |
|---|---|---|---|---|---|---|
| `NATIVE_DIRECT` | ✅ **Phase 1** | ✅ Optional | ✅ Optional | Email + Password fields | None | Native auth |
| `NATIVE_MFA` | ⏳ Future phase | ✅ Optional | ✅ Optional | Email + Password fields | TOTP / FIDO2 (Keycloak step) | Native auth + MFA flow |
| `FEDERATED_SSO` | ❌ Not applicable | ✅ Optional | ✅ Optional | "Sign in with [Company]" button only | Handled by external IdP | OIDC/SAML broker |

> [!NOTE]
> **Why Super Admin is Mode 1 (current phase):**  
> The Super Admin application uses `NATIVE_DIRECT` in the current implementation phase. The `platform-admin` Keycloak realm is controlled entirely by the platform team, and hardware key/TOTP operator provisioning requires a dedicated onboarding workflow (activation email → password set → MFA enrollment) that will be built in a subsequent phase. No FEDERATED_SSO is ever applicable to Super Admin — platform operators are internal Vialiq staff, not customer-org accounts.

---

## 4. How the Frontend Determines Auth Mode at Runtime

### 4.1 Super Admin (`apps/platform/super-admin`)

Super Admin's auth mode is **static** — always `NATIVE_DIRECT` targeting the `platform-admin` realm. It is baked into `app.config.ts` as a compile-time constant. No runtime discovery is needed.

```
admin.vialiq.com → always → platform-admin realm → NATIVE_DIRECT
```

### 4.2 Tenant Applications (`apps/platform/tenant-admin`, `apps/edc/shell`)

Tenant applications resolve auth mode **dynamically at app bootstrap** because:
- The same application binary is served to multiple tenants (e.g., `novartis.vialiq.com` vs `pfizer.vialiq.com`).
- Each tenant may have a different auth mode and different Keycloak realm.
- The tenant identity is encoded in the **hostname** (or discovered from the URL slug for custom domains).

**Bootstrap Discovery Flow:**

```
app.ts bootstraps
        ↓
TenantAuthDiscoveryService.resolveFromHostname(window.location.hostname)
        ↓
GET /api/public/tenant-auth-config   (unauthenticated endpoint on the product API)
        ↓
Returns: { realm, clientId, authMode, idpProviderKey?, idpDisplayName? }
        ↓
configurePlatformAuth() called with resolved config
        ↓
Router activates → LoginShellComponent renders Mode-appropriate UI
```

> [!IMPORTANT]
> The `/api/public/tenant-auth-config` endpoint is unauthenticated and returns **only non-sensitive configuration** (realm name, client ID, auth mode, IdP display name). It never returns secrets (IdP client secrets, LDAP passwords). This endpoint is served by the product API (Vialiq.Edc.Api / Vialiq.TenantAdmin.Api) which reads from Cluster 0 `tenants` collection.

---

## 5. `libs/platform-auth` — Library Design

### 5.1 Library Structure

```
libs/platform-auth/           ← Angular library — NOT a web component library
│                               Everything here is Angular DI, signals, and standalone components.
│                               <vi-*> web components are used INSIDE templates as UI primitives only.
├── src/
│   ├── index.ts                                  ← Public API barrel
│   │
│   ├── config/
│   │   ├── platform-auth.config.ts               ← PlatformAuthConfig interface
│   │   └── tenant-auth-mode.model.ts             ← TenantAuthMode enum + TenantAuthDiscoveryResult
│   │
│   ├── services/                                 ← Angular @Injectable services (inject() DI)
│   │   ├── auth.service.ts                       ← Core OIDC/PKCE orchestration
│   │   ├── token.service.ts                      ← Memory-only access/refresh token store
│   │   ├── session.service.ts                    ← Inactivity timer + lock state
│   │   ├── auth-state.store.ts                   ← Signal-based auth state
│   │   └── tenant-auth-discovery.service.ts      ← Hostname → auth config resolver (tenant apps)
│   │
│   ├── guards/                                   ← Angular route guards (canActivate)
│   │   ├── platform-auth.guard.ts                ← Base canActivate (token check)
│   │   └── acr-level.guard.ts                    ← ACR-level guard factory
│   │
│   ├── interceptors/                             ← Angular HTTP interceptors
│   │   └── bearer-token.interceptor.ts           ← Attaches Bearer on all outbound requests
│   │
│   ├── components/                               ← Angular standalone components (selector: vi-*)
│   │                                               Same vi-* prefix convention as the whole platform
│   │   ├── login-shell/
│   │   │   ├── login-shell.component.ts          ← selector: 'vi-auth-login-shell'
│   │   │   └── login-shell.component.html        ← @switch on authMode → <vi-auth-login-direct> or <vi-auth-login-federated>
│   │   │
│   │   ├── login-direct/                         ← Mode 1 & 2: email + password
│   │   │   ├── login-direct.component.ts         ← selector: 'vi-auth-login-direct'
│   │   │   └── login-direct.component.html       ← uses <vi-input>, <vi-button>, <vi-label>, <vi-alert>
│   │   │
│   │   ├── login-federated/                      ← Mode 3: single SSO button
│   │   │   ├── login-federated.component.ts      ← selector: 'vi-auth-login-federated'
│   │   │   └── login-federated.component.html    ← uses <vi-button>, <vi-alert>
│   │   │
│   │   └── inactivity-lock/
│   │       ├── inactivity-lock.component.ts      ← selector: 'vi-auth-inactivity-lock'
│   │       └── inactivity-lock.component.html    ← uses <vi-modal>, <vi-input>, <vi-button>
│   │
│   ├── directives/
│   │   └── base-login.directive.ts               ← Abstract Angular @Directive for Level 3 replacement
│   │
│   ├── extensions/
│   │   └── login-form-section.interface.ts       ← LoginFormSection interface (TypeScript, not Angular-specific)
│   │
│   ├── providers/
│   │   └── provide-platform-auth.ts              ← configurePlatformAuth() Angular provider function
│   │
│   └── tokens/
│       ├── auth-config.token.ts                  ← PLATFORM_AUTH_CONFIG InjectionToken
│       └── login-form-sections.token.ts          ← LOGIN_FORM_SECTIONS multi-provider InjectionToken
│
├── package.json                                  ← @vialiq/platform-auth
└── project.json
```

### 5.2 `TenantAuthMode` Enum

```typescript
// libs/platform-auth/src/config/tenant-auth-mode.model.ts

export enum TenantAuthMode {
  /** Mode 1: Native email + password. No second factor. */
  NATIVE_DIRECT = 'NATIVE_DIRECT',

  /** Mode 2: Native email + password + TOTP or FIDO2/WebAuthn second factor. */
  NATIVE_MFA = 'NATIVE_MFA',

  /**
   * Mode 3: Federated SSO via external Identity Provider.
   * Supported providers: Okta (OIDC), Azure AD / Entra ID (OIDC), ADFS (SAML 2.0),
   * on-premises Active Directory (via LDAP bridge), custom SAML IdP.
   */
  FEDERATED_SSO = 'FEDERATED_SSO',
}

/** Shape returned by the /api/public/tenant-auth-config discovery endpoint. */
export interface TenantAuthDiscoveryResult {
  /** Keycloak realm name, e.g. 'realm_novartis' */
  realm: string;
  /** Keycloak OIDC authority URL */
  authority: string;
  /** OIDC client_id registered for this app in the tenant realm */
  clientId: string;
  /** Which of the 3 auth modes this tenant uses */
  authMode: TenantAuthMode;
  /**
   * Mode 3 only: the Keycloak identity provider alias to pass as kc_idp_hint.
   * e.g. 'okta', 'azure-ad-novartis', 'custom-saml'
   */
  idpProviderKey?: string;
  /**
   * Mode 3 only: human-readable name shown on the SSO button.
   * e.g. 'Novartis IT', 'Microsoft (Azure AD)', 'Company SSO'
   */
  idpDisplayName?: string;
  /** Mode 3 only: optional company logo URL to display next to the SSO button */
  idpLogoUrl?: string;
}
```

### 5.3 `PlatformAuthConfig` Interface (Updated)

```typescript
// libs/platform-auth/src/config/platform-auth.config.ts

export interface PlatformAuthConfig {
  /**
   * Keycloak authority URL.
   * Super Admin:    'https://auth.vialiq.com/realms/platform-admin'  (static)
   * Tenant apps:   resolved dynamically by TenantAuthDiscoveryService
   */
  authority: string;

  /** OIDC client_id registered in the Keycloak realm. */
  clientId: string;

  redirectUri: string;
  postLogoutRedirectUri: string;

  /**
   * The authentication mode for this application context.
   * - Super Admin: always NATIVE_DIRECT (current phase)
   * - Tenant apps: resolved dynamically from /api/public/tenant-auth-config
   */
  authMode: TenantAuthMode;

  /**
   * Mode 3 (FEDERATED_SSO) only.
   * Keycloak idp alias passed as `kc_idp_hint` in the authorization request
   * to skip Keycloak's own login page and redirect straight to the external IdP.
   */
  idpProviderKey?: string;

  /**
   * Mode 3 (FEDERATED_SSO) only.
   * Human-readable company SSO name shown on the login button.
   * e.g. 'Novartis IT', 'Microsoft (Azure AD)'
   */
  idpDisplayName?: string;

  /** Mode 3 only: company logo URL for the SSO button. */
  idpLogoUrl?: string;

  /**
   * Minimum ACR level required for protected routes.
   * Mode 1 (NATIVE_DIRECT): acr = 1
   * Mode 2 (NATIVE_MFA):    acr = 2 (Keycloak MFA flow sets this)
   * Mode 3 (FEDERATED_SSO): acr = 1 (MFA is enforced by the external IdP, not Keycloak)
   * Super Admin (Phase 1):  acr = 1 (MFA to be added in future phase)
   */
  minimumAcr: 1 | 2;

  /**
   * Session inactivity timeout in minutes.
   * Default: 15 (FDA 21 CFR Part 11 § 11.10(a) floor).
   * Super Admin MUST be <= 15. Tenant apps may tighten (never loosen) per tenant config.
   */
  inactivityTimeoutMinutes: number;

  scopes?: string[];
  loginRoute?: string;
  postLoginRoute?: string;
  customClaims?: string[];
}
```

### 5.4 `LoginShellComponent` — Mode-Aware Login UI

The login shell is the single component responsible for rendering the correct login UI based on `authMode`. Each app wraps it in a thin component that injects branding via content projection:

```typescript
// libs/platform-auth/src/components/login-shell/login-shell.component.ts
import { Component, inject, computed } from '@angular/core';
import { PLATFORM_AUTH_CONFIG } from '../../tokens/auth-config.token';
import { TenantAuthMode } from '../../config/tenant-auth-mode.model';
import { LoginDirectComponent } from '../login-direct/login-direct.component';
import { LoginFederatedComponent } from '../login-federated/login-federated.component';

@Component({
  selector: 'vi-auth-login-shell',
  standalone: true,
  imports: [LoginDirectComponent, LoginFederatedComponent],
  template: `
    <div class="auth-shell">
      <!-- Per-app branding slot (injected by the wrapping app component) -->
      <ng-content select="[slot=header]" />

      <!-- Mode-aware login form: shared library renders the correct variant -->
      @switch (authMode()) {
        @case ('NATIVE_DIRECT') {
          <vi-auth-login-direct />
        }
        @case ('NATIVE_MFA') {
          <!-- Same email+password form; Keycloak adds the OTP step after credentials verified -->
          <vi-auth-login-direct />
        }
        @case ('FEDERATED_SSO') {
          <vi-auth-login-federated
            [idpDisplayName]="config().idpDisplayName ?? 'Company SSO'"
            [idpLogoUrl]="config().idpLogoUrl"
          />
        }
      }

      <ng-content select="[slot=footer]" />
    </div>
  `,
})
export class LoginShellComponent {
  protected readonly config = inject(PLATFORM_AUTH_CONFIG);
  protected readonly authMode = computed(() => this.config().authMode);
}
```

### 5.5 `LoginDirectComponent` — Mode 1 & 2 (Email + Password)

```html
<!-- libs/platform-auth/src/components/login-direct/login-direct.component.html -->
<form class="login-form" (submit)="onSubmit($event)">

  <div class="login-form__field">
    <vi-label [attr.for]="'email'">Email Address</vi-label>
    <vi-input
      id="email"
      type="email"
      [value]="email()"
      (valueChange)="email.set($event.detail)"
      placeholder="you@company.com"
      [disabled]="isLoading()"
      autocomplete="username"
    />
  </div>

  <div class="login-form__field">
    <vi-label [attr.for]="'password'">Password</vi-label>
    <vi-input
      id="password"
      type="password"
      [value]="password()"
      (valueChange)="password.set($event.detail)"
      placeholder="••••••••"
      [disabled]="isLoading()"
      autocomplete="current-password"
    />
  </div>

  @if (error()) {
    <vi-alert type="error">{{ error() }}</vi-alert>
  }

  <vi-button
    type="submit"
    variant="primary"
    [loading]="isLoading()"
    [disabled]="isLoading()"
  >
    Sign In
  </vi-button>

</form>
```

> [!NOTE]
> For `NATIVE_MFA` (Mode 2), this form is identical to Mode 1 at the frontend level. After submitting valid credentials, Keycloak's authentication flow automatically triggers the configured MFA step (TOTP or WebAuthn). The user is redirected to Keycloak's MFA challenge page (which uses a Keycloak theme styled to match `<vi-*>` design tokens). The frontend never manages the OTP input directly — that is Keycloak's responsibility, keeping the MFA logic server-side and auditable.

### 5.6 `LoginFederatedComponent` — Mode 3 (Federated SSO)

```html
<!-- libs/platform-auth/src/components/login-federated/login-federated.component.html -->
<div class="login-federated">

  <p class="login-federated__hint">
    Sign in using your company account.
  </p>

  <vi-button
    variant="primary"
    size="large"
    (click)="redirectToIdP()"
    [loading]="isRedirecting()"
  >
    @if (idpLogoUrl()) {
      <img
        [src]="idpLogoUrl()"
        [alt]="idpDisplayName() + ' logo'"
        class="login-federated__logo"
        slot="icon-start"
      />
    }
    Sign in with {{ idpDisplayName() }}
  </vi-button>

  <vi-alert type="info">
    You will be redirected to your company's login page.
  </vi-alert>

</div>
```

```typescript
// libs/platform-auth/src/components/login-federated/login-federated.component.ts
export class LoginFederatedComponent {
  readonly idpDisplayName = input.required<string>();
  readonly idpLogoUrl     = input<string | undefined>();

  private readonly authService    = inject(AuthService);
  protected readonly isRedirecting = signal(false);

  redirectToIdP(): void {
    this.isRedirecting.set(true);
    // Passes kc_idp_hint to the OIDC authorization URL,
    // bypassing Keycloak's own login page and going straight to the external IdP.
    this.authService.initiateLoginWithIdpHint();
  }
}
```

---

## 6. Per-App Bootstrap Configuration

### 6.1 Super Admin — Mode 1, Static Config

```typescript
// apps/platform/super-admin/src/app/app.config.ts
import { configurePlatformAuth } from '@vialiq/platform-auth';
import { TenantAuthMode } from '@vialiq/platform-auth';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(appRoutes, withComponentInputBinding()),
    provideHttpClient(withInterceptorsFromDi()),
    configurePlatformAuth({
      authority:                 'https://auth.vialiq.com/realms/platform-admin',
      clientId:                  'super-admin-web',
      redirectUri:               'https://admin.vialiq.com/auth/callback',
      postLogoutRedirectUri:     'https://admin.vialiq.com/auth/login',
      authMode:                  TenantAuthMode.NATIVE_DIRECT,  // ← Phase 1: direct only
      minimumAcr:                1,
      inactivityTimeoutMinutes:  15,
      loginRoute:                '/auth/login',
      postLoginRoute:            '/dashboard',
      customClaims:              ['platform_role'],
    }),
  ],
};
```

> [!NOTE]
> Super Admin is `NATIVE_DIRECT` with `minimumAcr: 1` in the current implementation phase. `NATIVE_MFA` with `minimumAcr: 2` (mandatory hardware key/TOTP) will be enabled in a future phase once the platform-operator MFA enrollment workflow is built into the Alpha bootstrap and operator invitation flow.

### 6.2 Tenant Admin — Dynamic Auth Discovery

```typescript
// apps/platform/tenant-admin/src/main.ts
import { bootstrapApplication } from '@angular/platform-browser';
import { TenantAuthDiscoveryService } from '@vialiq/platform-auth';
import { buildAppConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

// Resolve tenant auth config from hostname BEFORE Angular bootstraps.
// This ensures configurePlatformAuth() receives the correct realm and mode.
const discovery = new TenantAuthDiscoveryService();
const tenantAuthConfig = await discovery.resolveFromHostname(
  window.location.hostname,
  'tenant-admin-web',              // OIDC client_id for tenant-admin app
);

bootstrapApplication(AppComponent, buildAppConfig(tenantAuthConfig));
```

```typescript
// apps/platform/tenant-admin/src/app/app.config.ts
import { configurePlatformAuth } from '@vialiq/platform-auth';
import { TenantAuthDiscoveryResult } from '@vialiq/platform-auth';

export function buildAppConfig(discovery: TenantAuthDiscoveryResult): ApplicationConfig {
  return {
    providers: [
      provideRouter(appRoutes, withComponentInputBinding()),
      provideHttpClient(withInterceptorsFromDi()),
      configurePlatformAuth({
        authority:                 discovery.authority,
        clientId:                  discovery.clientId,
        redirectUri:               `${window.location.origin}/auth/callback`,
        postLogoutRedirectUri:     `${window.location.origin}/auth/login`,
        authMode:                  discovery.authMode,         // ← NATIVE_DIRECT | NATIVE_MFA | FEDERATED_SSO
        idpProviderKey:            discovery.idpProviderKey,
        idpDisplayName:            discovery.idpDisplayName,
        idpLogoUrl:                discovery.idpLogoUrl,
        minimumAcr:                discovery.authMode === 'NATIVE_MFA' ? 2 : 1,
        inactivityTimeoutMinutes:  15,
        customClaims:              ['tenant_id', 'tenant_role'],
      }),
    ],
  };
}
```

### 6.3 EDC Shell — Same Dynamic Pattern, Different Client ID

```typescript
// apps/edc/shell/src/main.ts — same pattern, clientId: 'platform-products-web'
const tenantAuthConfig = await discovery.resolveFromHostname(
  window.location.hostname,
  'platform-products-web',
);
bootstrapApplication(AppComponent, buildAppConfig(tenantAuthConfig));
```

---

## 7. Keycloak Configuration Per Auth Mode

This is the backend/infrastructure configuration that Super Admin provisions when creating a tenant. The frontend simply receives the `authMode` result — it never configures Keycloak directly.

| Auth Mode | Keycloak Realm Config | Super Admin Action |
|---|---|---|
| `NATIVE_DIRECT` | Native username/password authentication flow. No MFA execution step. | Default when creating a tenant with `NATIVE_EMAIL_PASSWORD` auth config. |
| `NATIVE_MFA` | Native auth flow + Required OTP or WebAuthn authenticator step configured in the realm's authentication flow. | Super Admin sets `mfaFloor: MANDATORY` and `allowedFactors: ['TOTP', 'WEBAUTHN_FIDO2']` in tenant config. |
| `FEDERATED_SSO` | An Identity Provider (Okta OIDC / Azure AD OIDC / ADFS SAML) added to the realm. IdP `alias` stored as `idpProviderKey`. Optional: First-Broker-Login flow to auto-link accounts. | Super Admin pastes the IdP discovery URL / SAML metadata URL into the tenant config. Keycloak Admin REST API creates the IdP and stores the `alias`. IdP client secrets are stored in Vault, never in MongoDB. |

---

## 8. `TenantAuthDiscoveryService` — Backend Discovery API Contract

```typescript
// libs/platform-auth/src/services/tenant-auth-discovery.service.ts

export class TenantAuthDiscoveryService {

  /**
   * Called at app bootstrap (before Angular DI is initialized).
   * Resolves the hostname to a TenantAuthDiscoveryResult.
   *
   * Example hostnames:
   *   novartis.vialiq.com         → tenant slug: 'novartis'
   *   manage.pfizer.vialiq.com    → tenant slug: 'pfizer'
   *   edc.novartis.com            → custom domain, resolved server-side by reverse lookup
   *   admin.vialiq.com            → Super Admin (never calls this service)
   */
  async resolveFromHostname(
    hostname: string,
    clientId: string,
  ): Promise<TenantAuthDiscoveryResult> {
    const response = await fetch(
      `/api/public/tenant-auth-config?hostname=${encodeURIComponent(hostname)}&clientId=${encodeURIComponent(clientId)}`
    );

    if (!response.ok) {
      throw new Error(`Tenant auth discovery failed for hostname '${hostname}': ${response.status}`);
    }

    return response.json() as Promise<TenantAuthDiscoveryResult>;
  }
}
```

**Backend endpoint contract** (implemented in `Vialiq.TenantAdmin.Api` / `Vialiq.Edc.Api`):

```
GET /api/public/tenant-auth-config?hostname={hostname}&clientId={clientId}

Response 200 (NATIVE_DIRECT example):
{
  "realm":          "realm_novartis",
  "authority":      "https://auth.vialiq.com/realms/realm_novartis",
  "clientId":       "tenant-admin-web",
  "authMode":       "NATIVE_DIRECT",
  "idpProviderKey": null,
  "idpDisplayName": null,
  "idpLogoUrl":     null
}

Response 200 (FEDERATED_SSO example):
{
  "realm":          "realm_pfizer",
  "authority":      "https://auth.vialiq.com/realms/realm_pfizer",
  "clientId":       "platform-products-web",
  "authMode":       "FEDERATED_SSO",
  "idpProviderKey": "okta-pfizer",
  "idpDisplayName": "Pfizer Corporate SSO (Okta)",
  "idpLogoUrl":     "https://cdn.vialiq.com/tenants/pfizer/sso-logo.svg"
}

Response 404: Tenant not found for hostname
Response 503: Cluster 0 unreachable (startup check)
```

> [!IMPORTANT]
> This endpoint is **public** (no authentication required) but returns **only non-secret configuration**. No IdP client secrets, LDAP passwords, or Keycloak admin credentials are ever returned here. The endpoint is rate-limited and cached aggressively (Redis `platform:tenant-auth:{hostname}`, TTL 5 minutes) to handle the volume of app bootstraps.

---

## 9. Login Page Extensibility Model

An application may need to go beyond branding slots — it may need to **inject entirely new form sections with their own validation**, or replace the login UI completely. The library supports three escalating levels of customisation:

```
Level 1: Branding Slots        → content projection (header / footer)
Level 2: Form Section Hooks    → inject new <vi-*> field groups + validation into the existing form
Level 3: Full Replacement      → provide a custom component that uses BaseLoginDirective
```

### 9.1 Level 1 — Branding Slots (Already Covered)

Content projection via `[slot=header]` and `[slot=footer]` on the `<vi-auth-login-shell>` Angular component. Covered in §5.4. No validation involvement.

---

### 9.2 Level 2 — Form Section Hooks (New Field Groups + Validation)

This level allows an app to inject **one or more additional form sections** into the login form — each section can have its own `<vi-*>` fields and its own synchronous or async validation. The main login form's submit button is **gated** on all registered sections reporting valid state.

#### 9.2.1 `LoginFormSection` Interface

Every injectable form section must implement this interface. The library collects validity signals from all registered sections and merges them before allowing the OIDC redirect to proceed.

```typescript
// libs/platform-auth/src/extensions/login-form-section.interface.ts

export interface LoginFormSection {
  /**
   * A Signal<boolean> that the login shell reads to determine if this
   * section's fields are valid. The submit button stays disabled until
   * ALL registered sections report isValid() === true.
   */
  readonly isValid: Signal<boolean>;

  /**
   * Optional: Signal<boolean> for async validation in progress
   * (e.g., checking a study code against the backend).
   * The submit button shows a loading state while any section isPending() === true.
   */
  readonly isPending?: Signal<boolean>;

  /**
   * Called by the login shell BEFORE initiating the OIDC redirect.
   * Use this to collect form values that need to be:
   *   a) Stored in sessionStorage for post-login retrieval, OR
   *   b) Passed as extra OIDC `login_hint` / custom params to Keycloak.
   * Return null if no extra data needs to be passed.
   */
  collectPreAuthData?(): LoginFormSectionData | null;
}

export interface LoginFormSectionData {
  /**
   * Key-value pairs stored in sessionStorage under 'vialiq:pre-auth:{key}'.
   * Retrieved post-login by the app before navigating to postLoginRoute.
   */
  sessionKeys?: Record<string, string>;

  /**
   * Key-value pairs appended to the OIDC authorization request as
   * extra query parameters (e.g., login_hint, acr_values).
   * Only use for non-secret, Keycloak-understood params.
   */
  oidcParams?: Record<string, string>;
}
```

#### 9.2.2 `LOGIN_FORM_SECTIONS` InjectionToken

Apps register their form section components using a multi-provider token:

```typescript
// libs/platform-auth/src/tokens/login-form-sections.token.ts
import { InjectionToken, Type } from '@angular/core';
import { LoginFormSection } from '../extensions/login-form-section.interface';

export interface LoginFormSectionRegistration {
  /** The Angular standalone component to render */
  component: Type<LoginFormSection>;
  /** Where to insert the section relative to the standard fields */
  position: 'before-fields' | 'after-fields' | 'between-email-and-password';
  /** Display order when multiple sections are registered at the same position */
  order?: number;
}

export const LOGIN_FORM_SECTIONS = new InjectionToken<LoginFormSectionRegistration[]>(
  'LOGIN_FORM_SECTIONS',
  { factory: () => [] }
);
```

#### 9.2.3 Registering a Form Section in `app.config.ts`

```typescript
// Example: apps/edc/shell registers a "Study Access Code" pre-auth field
import { LOGIN_FORM_SECTIONS } from '@vialiq/platform-auth';
import { StudyAccessCodeSectionComponent } from './auth/study-access-code-section.component';

export const appConfig: ApplicationConfig = {
  providers: [
    // ... other providers
    configurePlatformAuth({ ... }),

    {
      provide:  LOGIN_FORM_SECTIONS,
      useValue: {
        component: StudyAccessCodeSectionComponent,
        position:  'after-fields',
        order:     1,
      },
      multi: true,   // ← multi: true allows multiple sections from multiple providers
    },
  ],
};
```

#### 9.2.4 Implementing a Form Section Component

The section component is a standard Angular standalone component that implements `LoginFormSection`:

```typescript
// apps/edc/shell/src/app/auth/study-access-code-section.component.ts
import { Component, signal, computed } from '@angular/core';
import { LoginFormSection, LoginFormSectionData } from '@vialiq/platform-auth';
import { StudyCodeValidationService } from '../services/study-code-validation.service';

@Component({
  selector: 'vi-study-access-code-section',
  standalone: true,
  template: `
    <div class="login-section">
      <vi-label [attr.for]="'study-code'">Study Access Code</vi-label>
      <vi-input
        id="study-code"
        type="text"
        placeholder="e.g. NVS-2026-PH3"
        [value]="studyCode()"
        (valueChange)="onCodeChange($event.detail)"
        [disabled]="isPending()"
      />

      @if (isPending()) {
        <vi-skeleton height="16px" width="180px" />
      }

      @if (validationError()) {
        <vi-alert type="error">{{ validationError() }}</vi-alert>
      }

      @if (isValid() && !isPending()) {
        <vi-alert type="success">Study access confirmed.</vi-alert>
      }
    </div>
  `,
})
export class StudyAccessCodeSectionComponent implements LoginFormSection {
  private readonly codeValidator = inject(StudyCodeValidationService);

  // ─── Internal state ───────────────────────────────────────────────────
  private readonly studyCode       = signal('');
  private readonly _isPending      = signal(false);
  private readonly _validationError = signal<string | null>(null);
  private readonly _isValidated    = signal(false);

  // ─── LoginFormSection contract (read by the shell) ────────────────────
  readonly isValid   = computed(() => this._isValidated() && !this._isPending());
  readonly isPending = computed(() => this._isPending());
  protected readonly validationError = computed(() => this._validationError());

  async onCodeChange(value: string): Promise<void> {
    this.studyCode.set(value);
    this._isValidated.set(false);
    this._validationError.set(null);

    if (value.length < 3) return;

    this._isPending.set(true);
    try {
      const result = await this.codeValidator.validate(value);
      if (result.isSuccess) {
        this._isValidated.set(true);
      } else {
        this._validationError.set(result.error);
      }
    } finally {
      this._isPending.set(false);
    }
  }

  // Called by the shell just before OIDC redirect
  collectPreAuthData(): LoginFormSectionData {
    return {
      sessionKeys: { 'study-code': this.studyCode() },
    };
  }
}
```

#### 9.2.5 How the Shell Integrates Registered Sections

The `LoginDirectComponent` reads all registered sections via injection and renders them using `NgComponentOutlet`. It aggregates validity signals with `computed()`:

```typescript
// libs/platform-auth/src/components/login-direct/login-direct.component.ts (key parts)

@Component({ ... })
export class LoginDirectComponent {
  private readonly sections = inject(LOGIN_FORM_SECTIONS);

  // Sort sections by position + order
  protected readonly beforeFields = computed(() =>
    this.sections().filter(s => s.position === 'before-fields').sort(byOrder)
  );
  protected readonly afterFields = computed(() =>
    this.sections().filter(s => s.position === 'after-fields').sort(byOrder)
  );

  // ─── Aggregate validity: ALL sections must be valid to enable submit ──
  // Section component instances are tracked via ViewChildren
  @ViewChildren('sectionRef') sectionRefs!: QueryList<LoginFormSection>;

  protected readonly allSectionsValid = computed(() => {
    // Built-in email + password validation
    const baseValid = this.email().length > 0 && this.password().length > 0;
    // All registered section signals must be valid
    const sectionsValid = this.sectionRefs?.toArray()
      .every(ref => ref.isValid());
    return baseValid && (sectionsValid ?? true);
  });

  protected readonly anyPending = computed(() =>
    this.sectionRefs?.toArray().some(ref => ref.isPending?.() ?? false) ?? false
  );

  // ─── On submit: collect all pre-auth data before OIDC redirect ────────
  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.allSectionsValid() || this.anyPending()) return;

    const preAuthData = this.sectionRefs?.toArray()
      .flatMap(ref => ref.collectPreAuthData?.() ?? [])
      .reduce(mergePreAuthData, {});

    this.authService.initiateLogin({ preAuthData });
  }
}
```

```html
<!-- Login form template with section hook slots -->
<form class="login-form" (submit)="onSubmit($event)">

  <!-- Level 1: branding slot (above everything) -->
  <ng-content select="[slot=header]" />

  <!-- Section hook: before-fields -->
  @for (reg of beforeFields(); track reg.component) {
    <ng-container
      #sectionRef
      [ngComponentOutlet]="reg.component"
    />
  }

  <!-- Standard: email field (always present) -->
  <div class="login-form__field">
    <vi-label [attr.for]="'email'">Email Address</vi-label>
    <vi-input id="email" type="email" ... />
  </div>

  <!-- Section hook: between email and password -->
  @for (reg of betweenFields(); track reg.component) {
    <ng-container #sectionRef [ngComponentOutlet]="reg.component" />
  }

  <!-- Standard: password field (always present in NATIVE_DIRECT + NATIVE_MFA) -->
  <div class="login-form__field">
    <vi-label [attr.for]="'password'">Password</vi-label>
    <vi-input id="password" type="password" ... />
  </div>

  <!-- Section hook: after-fields -->
  @for (reg of afterFields(); track reg.component) {
    <ng-container #sectionRef [ngComponentOutlet]="reg.component" />
  }

  @if (error()) {
    <vi-alert type="error">{{ error() }}</vi-alert>
  }

  <!-- Submit is disabled until base fields + all section sections are valid -->
  <vi-button
    type="submit"
    variant="primary"
    [loading]="isLoading() || anyPending()"
    [disabled]="!allSectionsValid() || isLoading() || anyPending()"
  >
    Sign In
  </vi-button>

  <!-- Level 1: branding slot (below button) -->
  <ng-content select="[slot=footer]" />

</form>
```

---

### 9.3 Level 3 — Full Login Component Replacement

An application may need a completely custom login UI — for example, a multi-step onboarding wizard combined with authentication, or a login page with a mandatory Terms & Conditions scroll-accept gate.

In this case, the app does **not** use the `<vi-auth-login-shell>` Angular component at all. Instead, it extends `BaseLoginDirective` from the shared library to inherit all OIDC orchestration, token handling, and session management — while building its own template from scratch using `<vi-*>` web components as UI primitives.

```typescript
// libs/platform-auth/src/components/base-login.directive.ts

/**
 * Abstract base that provides all OIDC plumbing without imposing any template.
 * Apps extend this to build a fully custom login page while keeping
 * the shared token/session infrastructure.
 */
@Directive()
export abstract class BaseLoginDirective {
  protected readonly authService    = inject(AuthService);
  protected readonly authConfig     = inject(PLATFORM_AUTH_CONFIG);
  protected readonly isLoading      = signal(false);
  protected readonly error          = signal<string | null>(null);
  protected readonly authMode       = computed(() => this.authConfig().authMode);

  /** Call this when the user submits credentials (Mode 1 / 2) */
  protected async initiateNativeLogin(
    email: string,
    password: string,
    extras?: LoginFormSectionData,
  ): Promise<void> {
    this.isLoading.set(true);
    this.error.set(null);
    try {
      await this.authService.initiateLogin({ email, password, preAuthData: extras });
    } catch (e) {
      this.error.set('Sign in failed. Please check your credentials.');
    } finally {
      this.isLoading.set(false);
    }
  }

  /** Call this for Mode 3 (FEDERATED_SSO) */
  protected initiateIdpLogin(extras?: LoginFormSectionData): void {
    this.authService.initiateLoginWithIdpHint(extras);
  }
}
```

```typescript
// apps/platform/super-admin/src/app/auth/super-admin-login.component.ts
// Full replacement: custom template, shared auth orchestration via BaseLoginDirective

@Component({
  selector: 'vi-login',   // ← vi-* prefix everywhere — no app-scoped prefixes
  standalone: true,
  template: `
    <div class="login">
      <!-- Custom branding -->
      <header class="login__header">
        <img src="/assets/vialiq-platform-logo.svg" alt="Vialiq Platform" />
        <h1>Platform Administration</h1>
      </header>

      <vi-alert type="warning">
        Restricted access — Vialiq platform operators only.
        All sessions are logged and subject to audit.
      </vi-alert>

      <!-- Terms gate: custom section not in the standard form -->
      <vi-card class="login__terms">
        <div class="login__terms-scroll" #termsScroll (scroll)="onScroll()">
          <!-- Platform operator acceptable use policy text -->
          ...
        </div>
        <vi-switch
          [checked]="termsAccepted()"
          [disabled]="!hasScrolledToBottom()"
          (change)="termsAccepted.set($event.detail.checked)"
        >
          I have read and accept the Vialiq Platform Operator AUP
        </vi-switch>
      </vi-card>

      <!-- Standard fields (custom layout) -->
      <vi-input type="email" ... />
      <vi-input type="password" ... />

      <vi-button
        variant="primary"
        [disabled]="!termsAccepted() || isLoading()"
        [loading]="isLoading()"
        (click)="onSignIn()"
      >
        Sign In to Platform Administration
      </vi-button>

      @if (error()) {
        <vi-alert type="error">{{ error() }}</vi-alert>
      }
    </div>
  `,
})
export class SuperAdminLoginComponent extends BaseLoginDirective {
  protected readonly termsAccepted     = signal(false);
  protected readonly hasScrolledToBottom = signal(false);
  private readonly email    = signal('');
  private readonly password = signal('');

  onScroll(): void { /* detect bottom */ }

  async onSignIn(): Promise<void> {
    if (!this.termsAccepted()) return;
    await this.initiateNativeLogin(this.email(), this.password());
  }
}
```

---

### 9.4 Extensibility Decision Matrix

| Scenario | Recommended Level | Mechanism |
|---|---|---|
| App-specific logo, title, or disclaimer text | Level 1 | `[slot=header]` / `[slot=footer]` content projection |
| Extra field that must be validated before sign-in (e.g., study code, site selection, invite token) | Level 2 | `LOGIN_FORM_SECTIONS` multi-provider token + `LoginFormSection` interface |
| Async validation of an extra field against a backend API | Level 2 | `isPending` signal in the section component; shell gates submit |
| Extra OIDC params to pass to Keycloak (e.g., `login_hint`, `acr_values`) | Level 2 | `collectPreAuthData().oidcParams` |
| Data needed post-login that is collected at login time (e.g., selected study) | Level 2 | `collectPreAuthData().sessionKeys` → stored in sessionStorage → retrieved post-redirect |
| Mandatory scroll-to-bottom terms gate before sign-in | Level 3 | Extend `BaseLoginDirective`, build own template |
| Fully bespoke multi-step onboarding + login wizard | Level 3 | Extend `BaseLoginDirective`, build own template |
| Completely different auth mechanism (not OIDC) | ❌ Not permitted | File an ADR — deviations from OIDC require formal approval |

---

### 9.5 Validation Rules for Form Sections

The following rules govern all Level 2 form section components to ensure they integrate correctly and cannot break the core auth flow:

| Rule | Description |
|---|---|
| **Must implement `LoginFormSection`** | TypeScript interface enforced at compile time. |
| **`isValid` is a Signal, not a promise** | The shell reads it synchronously on every change detection cycle. Async validation must resolve into the signal (not return a promise from `isValid`). |
| **Submit is always gated** | The library's submit handler checks all section `isValid()` values before calling `authService.initiateLogin()`. A section returning `false` permanently blocks sign-in — it cannot be bypassed. |
| **`collectPreAuthData()` is called once, on submit** | The shell calls it in sequence after all sections report valid. Each section's data is merged. Duplicate keys from two sections are last-write-wins (log a warning). |
| **Sections cannot call `authService` directly** | Sections must only signal their validity state. The OIDC redirect is initiated exclusively by the login shell. This keeps auth orchestration in one place. |
| **No `localStorage` in sections** | Pre-auth data must use `collectPreAuthData().sessionKeys` (stored by the library in sessionStorage under a namespaced key). Direct `localStorage` writes in a section are a code review rejection. |
| **`<vi-*>` only in section templates** | Section components follow the same web-components-only rule (SAS-UI-001). |

---

## 10. What Is Shared vs Per-App (Updated)

| Concern | Shared in `libs/platform-auth` | Per-App |
|---|---|---|
| OIDC PKCE authorization code flow | ✅ | ❌ |
| Token storage (memory-only) | ✅ | ❌ |
| Silent token refresh | ✅ | ❌ |
| Bearer token interceptor | ✅ | ❌ |
| Inactivity detection + lock | ✅ | ❌ |
| Auth mode enum + discovery model | ✅ | ❌ |
| `TenantAuthDiscoveryService` | ✅ | ❌ |
| Route guards | ✅ | ❌ |
| Auth state Signal store | ✅ | ❌ |
| Login shell (mode-aware) + `BaseLoginDirective` | ✅ | ❌ |
| `LoginFormSection` interface + `LOGIN_FORM_SECTIONS` token | ✅ | ❌ |
| Submit gate (all sections valid + not pending) | ✅ | ❌ |
| `collectPreAuthData` orchestration + sessionStorage namespacing | ✅ | ❌ |
| Keycloak authority URL + client ID | ❌ — config | ✅ Static or discovered |
| Auth mode | ❌ — config | ✅ Static or discovered |
| App branding (Level 1 slots) | ❌ | ✅ Content projection |
| Extra form sections + their validation (Level 2) | ❌ | ✅ Via `LOGIN_FORM_SECTIONS` multi-provider |
| Full custom login page (Level 3) | ❌ | ✅ Extend `BaseLoginDirective` |
| Post-login route | ❌ | ✅ Via `PlatformAuthConfig.postLoginRoute` |
| App-specific JWT claims | ❌ | ✅ Via `customClaims: [...]` |

---

## 11. Consequences

- **Positive:** Authentication security-critical code exists in exactly **one place** (`libs/platform-auth`), tested and GxP-audited once.
- **Positive:** A bug fix or security patch propagates to all three applications in a single library version bump.
- **Positive:** Adding a 4th future product app gets full OIDC + multi-mode auth in ~15 lines of `app.config.ts`.
- **Positive:** Mode 3 (Federated SSO) works for any Keycloak-supported IdP without touching frontend code — only Super Admin configuration changes.
- **Positive:** Level 2 form sections give EDC, Tenant Admin, and future products a type-safe, signal-driven extension point for pre-auth field validation — without touching auth orchestration.
- **Positive:** Level 3 (`BaseLoginDirective`) covers any scenario that cannot be expressed as form sections, while still sharing token/session infrastructure.
- **Tradeoff:** Any deviation from the shared pattern requires a formal ADR to prevent uncoordinated auth fragmentation.
- **Tradeoff:** Super Admin MFA (`NATIVE_MFA` with `minimumAcr: 2`) is deferred to a future phase — accepted risk tracked in the implementation task list.
- **Tradeoff:** Level 2 section components cannot call `authService` directly — this is an intentional constraint (not a limitation) that keeps auth orchestration auditable.
