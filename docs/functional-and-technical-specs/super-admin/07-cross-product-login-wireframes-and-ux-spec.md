# Functional & Technical Specification: Cross-Product Login Wireframes & UX Specification

> **Document ID:** `SAS-LOGIN-001`  
> **Master Index:** [Super Admin Specifications Index](./README.md)  
> **Status:** 📋 Proposed (Design Review)  
> **Primary Systems Affected:**
> - Shared Platform Auth Library: `libs/platform-auth`
> - Super Admin App: `apps/platform/super-admin`
> - Tenant Admin App: `apps/platform/tenant-admin`
> - EDC Web Shell & MFEs: `apps/shell`, `apps/edc/*`
> - CTMS & Future Product Shells: `apps/ctms/*`
> **Standards Compliance:** FDA 21 CFR Part 11, EU Annex 11, SOC 2 Type II, WCAG 2.1 AA Accessibility, ISO/IEC 27001

---

## 1. Executive Summary & Design Vision

Authentication is the front door to the entire Vialiq ecosystem. A medical oncologist accessing EDC on an iPad at a hospital site, a customer organization administrator managing user roles in Tenant Admin, and a platform infrastructure engineer accessing the Super Admin Control Plane all pass through the same authentication experience.

The authentication experience must satisfy four criteria:
1. **Modern & Visually Elevated:** Clean, high-contrast, uncluttered typography with modern gradients, subtle elevation shadows, and micro-interactions powered by `@vialiq/flux-ui` and `<vi-*>` Lit custom elements.
2. **Product & Tenant Chameleon:** Dynamically morphs its visual identity, branding accents, badge metadata, and informational feature canvas based on whether it is running in Super Admin, Tenant Admin, or Clinical EDC contexts.
3. **Multi-Mode Authentication Ready:** Seamlessly accommodates **Mode 1** (Direct Email + Password), **Mode 2** (Direct + 6-digit TOTP / MFA), and **Mode 3** (Enterprise Federated SSO via Okta, Azure AD, Ping) through clean segmented toggles or domain auto-discovery.
4. **GxP & Regulatory Compliance Built-in:** Explicit FDA 21 CFR Part 11 / EU Annex 11 electronic signature disclosure, TLS encryption status, and audit trail notifications.

---

## 2. Cross-Product Context Variants

The login experience is delivered by `libs/platform-auth` and customized declaratively via `configurePlatformAuth()` or template slots:

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                               LIBS/PLATFORM-AUTH                                 │
│                     Shared Component: <vi-auth-login-shell>                      │
├─────────────────────────┬────────────────────────────┬───────────────────────────┤
│    Super Admin Mode     │     Tenant Admin Mode      │      EDC Clinical Mode    │
│ admin.vialiq.localhost  │ manage.{t}.vialiq.localhost│ {t}.vialiq.localhost/edc/ │
├─────────────────────────┼────────────────────────────┼───────────────────────────┤
│ • Auth Mode: Direct     │ • Auth Mode: Direct or SSO │ • Auth Mode: Direct or SSO│
│ • Tenant Pill: None     │ • Tenant Pill: {TenantName}│ • Tenant Pill: {TenantName}│
│ • Accent: Tech Blue     │ • Accent: Indigo           │ • Accent: Clinical Emerald│
│ • Custom Slot: None     │ • Custom Slot: Org Info    │ • Custom Slot: Study Code │
│ • Target: Control Plane │ • Target: Org Governance   │ • Target: Site / Subject  │
└─────────────────────────┴────────────────────────────┴───────────────────────────┘
```

---

## 3. Accepted Architecture: Unified GitHub-Style Adaptive Login

Following architectural decision, the platform standardizes on a **Unified GitHub-Style Adaptive Login** across all products (Super Admin, Tenant Admin, and EDC). Rather than maintaining fragmented login screens or asking users to pre-select "Password vs SSO", the user enters their identifier (email, username, or tenant slug) and the system automatically detects what needs to be done next.

### 3.1 Visual Structure (GitHub-Inspired Centered Canvas)

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                              UNIFIED GITHUB-STYLE ADAPTIVE LOGIN                                       │
│                                                                                                        │
│                                              [ V ]                                                     │
│                                        Sign in to Vialiq                                               │
│                                                                                                        │
│                            ┌─────────────────────────────────────────┐                                 │
│                            │                                         │                                 │
│                            │  Username, corporate email, or tenant   │                                 │
│                            │  [ alpha-admin@vialiq.local           ] │                                 │
│                            │                                         │                                 │
│                            │  [ Continue                           ] │                                 │
│                            │                                         │                                 │
│                            │  Direct password and enterprise SSO     │                                 │
│                            │  accounts auto-route to next step.      │                                 │
│                            │                                         │                                 │
│                            └─────────────────────────────────────────┘                                 │
│                                                                                                        │
│                            ┌─────────────────────────────────────────┐                                 │
│                            │ Need platform assistance? Contact Admin │                                 │
│                            └─────────────────────────────────────────┘                                 │
│                                                                                                        │
│                               Terms • Privacy • Security • GxP Annex 11                                │
│                       FDA 21 CFR Part 11 Compliant • Non-Repudiation Audit Logs                        │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Adaptive State-Machine Flow (Option B: Backend Discovery Probe)

The policy detection engine is strictly authoritative on the backend (`POST /api/v1/auth/discovery`). To maximize speed and eliminate user wait times, **the probe fires asynchronously as soon as the user tabs or blurs away from the identifier input field** (or presses Enter / clicks Continue).

```
                      [ User Types Identifier ]
                  (email, username, or tenant slug)
                                   │
              [ User TABS out of field / hits Enter ]
                                   │
                                   ▼
             [ Trigger: POST /api/v1/auth/discovery ]
         Payload: { "identifier": "doctor@novartis.com" }
                                   │
       ┌───────────────────────────┼───────────────────────────┐
       ▼                           ▼                           ▼
 [ DIRECT ACCOUNT ]         [ ENTERPRISE SSO ]          [ DIRECT + MFA ]
 (Super Admin / Dev)        (Federated Tenant)          (Privileged Org)
       │                           │                           │
       ▼                           ▼                           ▼
[ State 2A: Password ]     [ State 2B: SSO Button ]    [ State 2C: 6-Digit TOTP ]
• Shows Identity Pill      • Shows Org Badge           • Shows Identity Pill
• "Change" identifier      • "Sign in with Okta/SAML"  • 6-digit verification code
• Password input field     • Auto-redirect option      • Security key / YubiKey
• "Sign in" button         • "Change" identifier       • "Verify Code" button
```

### 3.3 Backend Discovery Probe Contract (`POST /api/v1/auth/discovery`)

To prevent unauthenticated tenant/user enumeration (blur-triggered oracle attacks):
1. **Indistinguishable Fallback:** Unrecognized or non-SSO identifiers return an indistinguishable `DirectPassword` response without leaking whether an account exists, and without exposing tenant display names, IdP names, or redirect URLs to anonymous probes.
2. **Rate Limiting & Abuse Protection:** `POST /api/v1/auth/discovery` is strictly IP- and identifier-rate-limited at the gateway/API layer.
3. **Scoped Enterprise SSO Resolution:** Enterprise SSO redirects are resolved from the pre-identified subdomain origin (`{tenantSlug}.vialiq.localhost` / `manage.{tenantSlug}.vialiq.localhost`) or verified corporate email domain routing rather than arbitrary unauthenticated lookup.

```json
// Request
{
  "identifier": "alpha-admin@vialiq.local"
}

// Response (200 OK — indistinguishable DirectPassword baseline for non-SSO / unknown identifiers)
{
  "authMode": "DirectPassword",
  "tenantSlug": null,
  "tenantDisplayName": null,
  "idpName": null,
  "ssoRedirectUrl": null,
  "requiresMfa": false,
  "normalizedIdentifier": "alpha-admin@vialiq.local"
}
```

#### Frontend Tab/Blur Trigger Behavior
1. **On `(blur)` or Tab Key Navigation:** As the user finishes typing and presses `Tab` to navigate to the next field, Angular's event handler calls `AuthDiscoveryService.probe(identifier)`.
2. **Debounce & Cache:** If the identifier has not changed, duplicate network calls are ignored.
3. **Optimistic Pre-fetching:** By the time the user presses Tab or Enter, the probe has already resolved the target state, eliminating UI latency.

### 3.4 State Details & User Interactions

#### State 1: Identifier Entry
- Input field supports: email address (`name@company.com`), operator username (`admin`), or tenant slug (`acme-pharma`).
- On Enter or clicking **Continue**, triggers the Adaptive Detection Engine.

#### State 2A: Direct Password Challenge
- Displays an identity pill at top: `[ ● alpha-admin@vialiq.local | Change ]`. Clicking **Change** returns seamlessly to State 1 without reloading.
- Renders password field and "Forgot password?" recovery link.
- Action button: `<vi-button variant="primary">Sign in</vi-button>`.

#### State 2B: Federated Enterprise SSO (Decision: Confirmation Card with Button)
- Displays an identity pill: `[ ● user@novartis.com | Change ]`. Clicking **Change** allows the user to correct a mistyped email without losing context.
- Renders detected organization badge: `Federated Organization: Novartis Pharmaceuticals` and description: *"Single Sign-On enforced via corporate IdP"*.
- Action button: `<vi-button variant="primary">Sign in with Novartis SSO</vi-button>`.
- Clicking the button explicitly transfers the user to the Keycloak/SAML broker (no surprise unprompted auto-redirects).

#### State 2C: Multi-Factor Authentication (MFA)
- Displays identity pill and prompts for 6-digit TOTP code.
- Auto-focuses the numeric code field with high-contrast character spacing.
- Action button: `<vi-button variant="primary">Verify Code</vi-button>`.

### 3.5 Subdomain Tenant Pre-Identification (Decision: Option A)

When a user navigates directly to a tenant-specific URL (e.g. `http://manage.novartis.vialiq.localhost/login` or `http://novartis.vialiq.localhost/edc/login`):

1. **Pre-Identified Brand Surface:** The ingress router and `libs/platform-auth` immediately resolve the incoming subdomain slug (`novartis`).
2. **Context Header:** The card header displays the organization name (e.g. *"Novartis Pharmaceuticals"*) and a tenant pill (e.g. `Clinical Suite` or `Tenant Console`), reassuring clinical users they are at their authorized organization portal.
3. **Scoped Input:** The input field is pre-scoped to that organization (accepting bare usernames like `jdoe` without forcing the full `@novartis.com` suffix, while still accepting full email addresses).
4. **Enforced SSO Fast-Path:** If the tenant enforces mandatory SSO with zero local credentials, the card pre-renders the *"Sign in with Novartis SSO"* button immediately with a secondary link *"Sign in as platform operator"* for emergency support access.
5. **Control Plane Isolation:** When accessed at `http://admin.vialiq.localhost/login`, the tenant context is strictly null and renders the generic *"Vialiq Platform Control Plane"* header.

---

## 4. Design System Component Mapping

In accordance with `SAS-UI-001`, all interactive components in the template are implemented with Lit custom elements:

| UI Purpose | Standard HTML (Forbidden) | Vialiq Web Component |
|---|---|---|
| Primary action | `<button type="submit">` | `<vi-button variant="primary" type="submit">` |
| Secondary action | `<button type="button">` | `<vi-button variant="secondary">` |
| Text inputs | `<input type="email">` | `<vi-input type="email" label="Email Address">` |
| Password inputs | `<input type="password">` | `<vi-input type="password" label="Password">` |
| Icons | `<img>` or `<svg>` | `<vi-icon name="lock" style="--vi-icon-size: 16px">` |
| Status badges | `<span>` tags with classes | `<vi-badge variant="success" dot>` |
| Product / Role tag | `<div>` pill | `<vi-tag variant="info" size="sm">` |
| Auth alert banner | `<div class="alert">` | `<vi-alert variant="error">` / `<vi-alert variant="info">` |

---

## 5. Decision & Next Step

An interactive preview artifact has been generated in the project workspace:
- File: `login-wireframes.html`
- Contains live interactive toggles for all 3 layouts and 3 product contexts (Super Admin, Tenant Admin, EDC).
