# SAS-INFRA-001: Platform Ingress, Local Docker Subdomain Emulation & Virtual Multi-Tenancy Architecture

> **Document ID:** `SAS-INFRA-001` / `FTS-006`  
> **Status:** Accepted (Platform Core Architecture)  
> **Date:** 2026-11-24  
> **Domain:** Platform Core Ingress & Infrastructure — Subdomain Emulation, Virtual Multi-Tenancy, Multi-Product Routing  
> **Target Subsystems:**
> - Gateway Ingress: `tools/docker/nginx/` & `tools/docker/docker-compose.gateway.yml` (Local Dev) / Kubernetes Ingress & AWS ALB (Prod)
> - Platform Control Plane UIs: `apps/platform/super-admin`, `apps/platform/tenant-admin`
> - Current Product UIs: `apps/edc/*` (Electronic Data Capture)
> - Extensible Future Product UIs: `apps/ctms/*`, `apps/rtsm/*`, `apps/etmf/*`, `apps/epro/*`, etc.
> - Deployable Backend API Hosts: `Vialiq.SuperAdmin.Api`, `Vialiq.TenantAdmin.Api`, `Vialiq.Edc.Api`, and future product APIs (`Vialiq.Ctms.Api`, etc.)
> - Shared Middleware & Context: `backend/libs/Vialiq.Infrastructure/Middleware/TenantContextResolutionMiddleware.cs`, `Vialiq.Core`
> **Related Documents:**
> - [ADR-005: Multi-Product Platform Architecture](../../adr/005-multi-product-platform-and-workspace-layout-adr.md)
> - [SAS-UI-001: UI Design System Constraints](./01-ui-design-system-constraints.md)
> - [SAS-URL-001: Clean URL Strategy](./02-clean-url-strategy.md)
> - [SAS-AUTH-001: Shared Platform Auth Library](./03-shared-platform-auth-library.md)

---

## 1. Executive Summary & Platform-Wide Architectural Scope

> [!IMPORTANT]
> **Universal Core Architecture Rule:**  
> This specification defines the **canonical ingress and multi-tenant routing architecture for the entire Vialiq platform**. It applies universally across **all current applications, all user types, and all future product suites** (`ctms`, `rtsm`, `etmf`, `epro`, etc.). It is not an app-specific utility—it is the foundational routing fabric connecting frontend micro-frontends, edge proxies, and shared backend API pods.

To achieve **100% parity with production cloud ingress** (AWS ALB / CloudFront / Kubernetes Ingress NGINX), both local development (via Docker NGINX) and production clusters enforce:

1. **Strict 3-Tier Routing & Origin Isolation:**
   - **Tier 1 — Platform Operations (Super Admin):** `http://admin.vialiq.localhost` (`admin.vialiq.com` in prod) — **Zero client/tenant slug in URL**. Strictly isolated operational boundary.
   - **Tier 2 — Customer Organization Control Plane (Tenant Admin):** `http://manage.{tenantSlug}.vialiq.localhost` (`manage.{tenantSlug}.vialiq.com` in prod) — Tenant-scoped organization console for configuring users and product entitlements.
   - **Tier 3 — Multi-Product Business Suites (EDC, CTMS, RTSM, etc.):** `http://{tenantSlug}.vialiq.localhost` (or `{product}.{tenantSlug}.vialiq.com` in prod) — Extensible domain where clinical end-users interact with entitled products.
   - **Identity Plane:** `http://auth.vialiq.localhost` (`auth.vialiq.com` in prod) — Keycloak identity server broker.
2. **Zero-Configuration Wildcard DNS (RFC 6761):** Utilizes browser-native `*.localhost` loopback resolution. No `/etc/hosts` edits or local DNS servers required for any current or future tenant.
3. **Automated Tenant Header Injection:** NGINX regex captures `{tenantSlug}` from the `Host` header and attaches `X-Tenant-Slug` on all upstream proxy requests to backend APIs.
4. **Shared Backend, Virtual Multi-Tenancy:** Routes different client subdomains through the **same shared backend API pool**, mirroring the production architecture where large and small clients share container pods while remaining strictly tenant-isolated at the database/query layer.
5. **Future Product Extensibility (Zero Ingress Restructuring):** When a new product (e.g. `ctms`) is added to the monorepo, it plugs into this exact ingress pattern with zero changes to existing routing rules.

---

## 2. System Topology & Traffic Routing Flow

```mermaid
flowchart TB
    subgraph CLIENT["Developer Browser (RFC 6761 Loopback)"]
        U_SA["admin.vialiq.localhost"]
        U_TA["manage.novartis.vialiq.localhost"]
        U_EDC["novartis.vialiq.localhost"]
        U_AUTH["auth.vialiq.localhost"]
    end

    subgraph GW["Docker Edge Gateway (Port 80) — NGINX"]
        NG_PROXY["NGINX Reverse Proxy<br/>tools/docker/nginx/nginx.conf"]
    end

    subgraph FE["Frontend Hosts (Angular / Vite)"]
        FE_SA["apps/platform/super-admin<br/>(Port 4220)"]
        FE_TA["apps/platform/tenant-admin<br/>(Port 4221)"]
        FE_EDC["apps/shell<br/>(Port 4200)"]
    end

    subgraph BE["Backend APIs (.NET 9)"]
        BE_SA["Vialiq.SuperAdmin.Api<br/>(Port 5001)"]
        BE_TA["Vialiq.TenantAdmin.Api<br/>(Port 5002)"]
        BE_EDC["Vialiq.Edc.Api<br/>(Port 5003)"]
    end

    subgraph IDP["Identity & Storage Infrastructure"]
        KC["Keycloak (Port 8080)<br/>realms: platform-admin, realm_*"]
        DB0[("Cluster 0: rs-admin:27017")]
        DB12[("Cluster 1 & 2: rs-dev / rs-prod")]
    end

    U_SA -->|Host: admin.vialiq.localhost| NG_PROXY
    U_TA -->|Host: manage.novartis.vialiq.localhost| NG_PROXY
    U_EDC -->|Host: novartis.vialiq.localhost| NG_PROXY
    U_AUTH -->|Host: auth.vialiq.localhost| NG_PROXY

    NG_PROXY -->|UI / | FE_SA
    NG_PROXY -->|API /api/v1/super-admin/*| BE_SA

    NG_PROXY -->|UI / | FE_TA
    NG_PROXY -->|API + X-Tenant-Slug: novartis| BE_TA

    NG_PROXY -->|UI / | FE_EDC
    NG_PROXY -->|API + X-Tenant-Slug: novartis| BE_EDC

    NG_PROXY -->|Auth /*| KC

    BE_SA --> DB0
    BE_TA --> DB0
    BE_EDC --> DB0
    BE_EDC --> DB12
```

---

## 3. Local Wildcard DNS Mechanics (RFC 6761)

Developers often dread local multi-tenant testing because of tedious `/etc/hosts` maintenance. We eliminate this by leveraging **RFC 6761 Section 6.3**:

> *"Name resolution APIs and libraries SHOULD recognize localhost names as special and SHOULD always return the IP loopback address for them... Synonyms for localhost include any name ending in .localhost."*

All modern operating systems (macOS, Linux, Windows 11) and web browsers (Chromium, Firefox, Safari) automatically resolve **any arbitrary prefix ending in `.localhost` directly to `127.0.0.1`** entirely inside the local resolver without hitting network DNS.

### Verified Resolving Domain Names
- `admin.vialiq.localhost` $\rightarrow$ `127.0.0.1`
- `manage.novartis.vialiq.localhost` $\rightarrow$ `127.0.0.1`
- `manage.pfizer.vialiq.localhost` $\rightarrow$ `127.0.0.1`
- `novartis.vialiq.localhost` $\rightarrow$ `127.0.0.1`
- `pfizer.vialiq.localhost` $\rightarrow$ `127.0.0.1`
- `auth.vialiq.localhost` $\rightarrow$ `127.0.0.1`

Zero `/etc/hosts` configuration required.

---

## 4. NGINX Gateway Configuration (`nginx.conf`)

The NGINX configuration file is structured into four distinct, regex-based server blocks:

```nginx
# tools/docker/nginx/nginx.conf

user  nginx;
worker_processes  auto;

error_log  /var/log/nginx/error.log warn;
pid        /var/run/nginx.pid;

events {
    worker_connections  1024;
}

http {
    include       /etc/nginx/mime.types;
    default_type  application/octet-stream;

    log_format  main  '$remote_addr - $remote_user [$time_local] "$request" '
                      '$status $body_bytes_sent "$http_referer" '
                      '"$http_user_agent" "$http_x_forwarded_for" '
                      'Host:"$http_host" Tenant:"$http_x_tenant_slug"';

    access_log  /var/log/nginx/access.log  main;

    sendfile        on;
    tcp_nopush      on;
    tcp_nodelay     on;
    keepalive_timeout  65;
    gzip  on;

    # Upstream Definitions (Docker network aliases or host.docker.internal)
    upstream super_admin_fe  { server host.docker.internal:4220; }
    upstream super_admin_be  { server host.docker.internal:5001; }

    upstream tenant_admin_fe { server host.docker.internal:4221; }
    upstream tenant_admin_be { server host.docker.internal:5002; }

    # Pattern 1 Multi-Product Upstreams (Development Ports)
    upstream edc_shell_fe    { server host.docker.internal:4200; }
    upstream edc_remote1_fe  { server host.docker.internal:4201; }
    upstream edc_api_be      { server host.docker.internal:5003; }

    upstream ctms_shell_fe   { server host.docker.internal:4240; }
    upstream ctms_api_be     { server host.docker.internal:5004; }

    upstream keycloak_idp    { server host.docker.internal:8080; }

    # Common Proxy Headers
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # =========================================================================
    # 1. SUPER ADMIN (Platform Control Plane — Zero Client Context)
    # URL: http://admin.vialiq.localhost
    # =========================================================================
    server {
        listen 80;
        server_name admin.vialiq.localhost;

        # Explicitly remove any incoming tenant headers to maintain isolation
        proxy_set_header X-Tenant-Slug "";
        proxy_set_header X-Tenant-Id "";
        proxy_set_header Host $host;

        # Backend API Routing
        location /api/ {
            proxy_pass http://super_admin_be;
        }

        # Health probe
        location /health {
            proxy_pass http://super_admin_be/health;
        }

        # Frontend SPA Routing + HMR / WebSocket support
        location / {
            proxy_pass http://super_admin_fe;
        }
    }

    # =========================================================================
    # 2. TENANT ADMIN CONSOLE (Customer Org Management)
    # URL: http://manage.{tenantSlug}.vialiq.localhost
    # =========================================================================
    server {
        listen 80;
        server_name ~^manage\.(?<tenant_slug>[a-z0-9-]+)\.vialiq\.localhost$;

        # Inject captured tenant slug into upstream headers
        proxy_set_header X-Tenant-Slug $tenant_slug;
        proxy_set_header Host $host;

        # Backend API Routing
        location /api/ {
            proxy_pass http://tenant_admin_be;
        }

        # Frontend SPA Routing
        location / {
            proxy_pass http://tenant_admin_fe;
        }
    }

    # =========================================================================
    # 3. PATTERN 1: MULTI-PRODUCT BUSINESS SUITE (Tenant Subdomain + Product Path)
    # URL: http://{tenantSlug}.vialiq.localhost/{productKey}/*
    # Examples:
    #   - http://novartis.vialiq.localhost/edc/studies/...
    #   - http://novartis.vialiq.localhost/ctms/trials/...
    # =========================================================================
    server {
        listen 80;
        # Match any single-tier subdomain except 'admin' or 'auth'
        server_name ~^(?!(?:admin|auth)\.)(?<tenant_slug>[a-z0-9-]+)\.vialiq\.localhost$;

        # Common tenant header for all products under this client
        proxy_set_header X-Tenant-Slug $tenant_slug;
        proxy_set_header Host $host;

        # Root redirect: lands on primary product or app launcher
        location = / {
            return 302 /edc/;
        }

        # ---------------------------------------------------------------------
        # Product 1: EDC (Electronic Data Capture)
        # ---------------------------------------------------------------------
        # Clinical SignalR WebSockets (form locks, queries, live updates)
        location /edc/hubs/ {
            proxy_pass http://edc_api_be/hubs/;
            proxy_set_header X-Product-Key "edc";
            proxy_read_timeout 3600s;
            proxy_send_timeout 3600s;
        }

        # Backend Clinical EDC API Routing
        location /edc/api/ {
            proxy_pass http://edc_api_be/api/;
            proxy_set_header X-Product-Key "edc";
        }

        # Frontend SPA Routing (EDC Shell)
        location /edc/ {
            proxy_pass http://edc_shell_fe;
        }

        # ---------------------------------------------------------------------
        # Product 2: CTMS (Clinical Trial Management System)
        # ---------------------------------------------------------------------
        location /ctms/api/ {
            proxy_pass http://ctms_api_be/api/;
            proxy_set_header X-Product-Key "ctms";
        }

        location /ctms/ {
            proxy_pass http://ctms_shell_fe;
        }
    }

    # =========================================================================
    # 4. IDENTITY PLANE (Keycloak IAM Broker)
    # URL: http://auth.vialiq.localhost
    # =========================================================================
    server {
        listen 80;
        server_name auth.vialiq.localhost;

        proxy_set_header Host $host;
        proxy_buffer_size 128k;
        proxy_buffers 4 256k;
        proxy_busy_buffers_size 256k;

        location / {
            proxy_pass http://keycloak_idp;
        }
    }

    # =========================================================================
    # 5. CATCH-ALL (Invalid / Unknown Domain Handling)
    # =========================================================================
    server {
        listen 80 default_server;
        server_name _;

        return 404 '{"status": 404, "error": "Invalid Domain", "message": "The requested domain is not a recognized Vialiq endpoint."}';
        default_type application/json;
    }
}
```

---

## 5. Docker Compose Orchestration (`docker-compose.gateway.yml`)

The gateway runs as a standalone docker service alongside the existing 3-layer MongoDB and Redis infrastructure:

```yaml
# tools/docker/docker-compose.gateway.yml
version: '3.8'

services:
  vialiq-edge-gateway:
    image: nginx:1.27-alpine
    container_name: vialiq-edge-gateway
    restart: unless-stopped
    ports:
      - "80:80"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - nginx-logs:/var/log/nginx
    extra_hosts:
      # Allows NGINX inside Docker container to reach host-running Angular & .NET processes
      - "host.docker.internal:host-gateway"
    networks:
      - vialiq-local-net

networks:
  vialiq-local-net:
    name: vialiq-local-net
    driver: bridge

volumes:
  nginx-logs:
    name: vialiq-nginx-logs
```

---

## 6. Backend Integration: `TenantContextResolutionMiddleware`

When requests pass through NGINX, the backend C# API receives both the original `Host` header and the injected `X-Tenant-Slug` header. The middleware securely resolves this context:

```csharp
// backend/libs/Vialiq.Infrastructure/Middleware/TenantContextResolutionMiddleware.cs

public class TenantContextResolutionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<TenantContextResolutionMiddleware> _logger;

    public TenantContextResolutionMiddleware(RequestDelegate next, ILogger<TenantContextResolutionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(
        HttpContext context, 
        ITenantStudyContextAccessor contextAccessor,
        ITenantLookupCache tenantCache)
    {
        // 1. Super Admin API Host has ZERO tenant context resolution
        if (context.Request.Path.StartsWithSegments("/api/v1/super-admin"))
        {
            await _next(context);
            return;
        }

        // 2. Extract tenant slug from NGINX injected header or Host fallback
        string? tenantSlug = context.Request.Headers["X-Tenant-Slug"].FirstOrDefault();

        if (string.IsNullOrWhiteSpace(tenantSlug))
        {
            var host = context.Request.Host.Host;
            tenantSlug = ExtractSlugFromHostname(host);
        }

        if (string.IsNullOrWhiteSpace(tenantSlug))
        {
            context.Response.StatusCode = StatusCodes.Status400BadRequest;
            await context.Response.WriteAsJsonAsync(new 
            { 
                errorCode = "TENANT_CONTEXT_MISSING",
                message = "A valid tenant context could not be identified from the request." 
            });
            return;
        }

        // 3. Resolve Tenant Metadata (Cluster 0 cache)
        var tenant = await tenantCache.GetBySlugAsync(tenantSlug, context.RequestAborted);
        if (tenant == null || tenant.Status != TenantStatus.Active)
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            await context.Response.WriteAsJsonAsync(new 
            { 
                errorCode = "TENANT_NOT_FOUND",
                message = $"Tenant '{tenantSlug}' was not found or is currently inactive." 
            });
            return;
        }

        // 4. Validate caller's JWT matches the resolved tenant (Defense-in-Depth: fail closed if claim missing or mismatched)
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var jwtTenantId = context.User.FindFirst("tenant_id")?.Value;
            if (string.IsNullOrWhiteSpace(jwtTenantId) || !string.Equals(jwtTenantId, tenant.Id, StringComparison.Ordinal))
            {
                _logger.LogWarning("Security Violation: JWT tenant_id '{JwtTenant}' is missing or does not match requested tenant '{ReqTenant}'", 
                    jwtTenantId ?? "<missing>", tenant.Id);

                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                return;
            }
        }

        // 5. Populate ambient scoped context
        contextAccessor.SetContext(new TenantStudyContext
        {
            TenantId = tenant.Id,
            TenantSlug = tenant.Slug,
            ZoneId = tenant.ResidencyAndCrypto.DefaultZoneId
        });

        // Attach correlation & resolved tenant on response for developer tracing
        context.Response.Headers["X-Resolved-Tenant"] = tenant.Slug;

        await _next(context);
    }

    private static string? ExtractSlugFromHostname(string host)
    {
        // manage.novartis.vialiq.localhost -> novartis
        if (host.StartsWith("manage.", StringComparison.OrdinalIgnoreCase))
        {
            var parts = host.Split('.');
            return parts.Length >= 2 ? parts[1] : null;
        }

        // novartis.vialiq.localhost -> novartis
        var domainParts = host.Split('.');
        return domainParts.Length >= 3 ? domainParts[0] : null;
    }
}
```

---

## 7. Frontend Integration: Subdomain Detection in Angular

In `libs/platform-auth`, the `TenantAuthDiscoveryService` operates seamlessly against these URLs:

```typescript
// libs/platform-auth/src/services/tenant-auth-discovery.service.ts

export class TenantAuthDiscoveryService {
  /**
   * Resolves auth configuration based on browser location.
   */
  async resolveFromCurrentLocation(clientId: string): Promise<TenantAuthDiscoveryResult> {
    const hostname = window.location.hostname;

    // 1. Super Admin boundary check
    if (hostname === 'admin.vialiq.localhost' || hostname.startsWith('admin.')) {
      throw new Error('Super Admin must use static PlatformAuthConfig, not TenantAuthDiscovery.');
    }

    // 2. Fetch public configuration from current origin (proxied by NGINX to correct backend)
    const response = await fetch(`/api/public/tenant-auth-config?clientId=${encodeURIComponent(clientId)}`);

    if (!response.ok) {
      throw new Error(`Failed to resolve tenant auth for ${hostname} (${response.status})`);
    }

    return response.json() as Promise<TenantAuthDiscoveryResult>;
  }
}
```

---

## 8. Pattern 1 Implementation Details — Development & Multi-Product Execution

As decided, the platform adopts **Pattern 1: Tenant Subdomain + Product Path** (`http://{tenantSlug}.vialiq.localhost/{productKey}/*`).

### 8.1 Why Pattern 1 is the Chosen Architecture
1. **Single Origin, Zero SSO Friction:** All products (`edc`, `ctms`, `rtsm`) share the exact same browser origin (`http://novartis.vialiq.localhost`). Keycloak session cookies are first-party. Switching between products in different tabs or via the top navbar requires **zero re-login** and **zero cross-domain handshakes**.
2. **Seamless "Waffle" App Switcher:** The top navigation header includes a 9-dot grid icon (like Google Workspace / Office 365) that queries the tenant's entitlements and allows instant navigation between `/edc/` $\leftrightarrow$ `/ctms/` $\leftrightarrow$ `/rtsm/`.
3. **SSL Certificate Coverage:** A single wildcard certificate (`*.vialiq.com`) covers single-label product origins (`{tenant}.vialiq.com`, `admin.vialiq.com`). Because `manage.{tenant}.vialiq.com` is a two-label subdomain not covered by `*.vialiq.com`, production deployments either issue per-tenant SAN certificates via cert-manager / ACME DNS-01 or route Tenant Admin through a single-label hostname (`{tenant}-admin.vialiq.com`).

### 8.2 Development Port & Base Href Mapping

During local development, each application runs on a dedicated port on the host machine. NGINX acts as the unified reverse proxy mapping paths to these ports:

| Application | Monorepo Path | Dev Host Port | URL via NGINX Gateway | Angular `baseHref` |
|---|---|---|---|---|
| **Super Admin UI** | `apps/platform/super-admin` | `4220` | `http://admin.vialiq.localhost/` | `/` |
| **Super Admin API** | `backend/apps/platform/Vialiq.SuperAdmin.Api` | `5001` | `http://admin.vialiq.localhost/api/*` | N/A |
| **Tenant Admin UI** | `apps/platform/tenant-admin` | `4221` | `http://manage.{tenant}.vialiq.localhost/` | `/` |
| **Tenant Admin API** | `backend/apps/platform/Vialiq.TenantAdmin.Api` | `5002` | `http://manage.{tenant}.vialiq.localhost/api/*` | N/A |
| **EDC Shell UI** | `apps/shell` | `4200` | `http://{tenant}.vialiq.localhost/edc/` | `/edc/` |
| **EDC Remote 1 (MFE)** | `apps/edc/remote1` | `4201` | `http://{tenant}.vialiq.localhost/edc/remote1/` | `/remote1/` |
| **EDC Clinical API** | `backend/apps/edc/Vialiq.Edc.Api` | `5003` | `http://{tenant}.vialiq.localhost/edc/api/*` | N/A |
| **CTMS Shell UI** | `apps/ctms/shell` | `4240` | `http://{tenant}.vialiq.localhost/ctms/` | `/ctms/` |
| **CTMS API** | `backend/apps/ctms/Vialiq.Ctms.Api` | `5004` | `http://{tenant}.vialiq.localhost/ctms/api/*` | N/A |

### 8.3 Angular Configuration for Sub-Path Products (`/edc/`, `/ctms/`)

To support running under a path prefix without breaking asset loading or client-side routing:

1. **Angular `project.json` or `ng serve` parameter:**
   ```bash
   # In apps/shell/project.json or CLI
   nx serve shell --port=4200 --base-href=/edc/
   ```

2. **Angular Router Configuration (`apps/shell/src/app/app.config.ts`):**
   ```typescript
   export const appConfig: ApplicationConfig = {
     providers: [
       provideRouter(
         appRoutes, 
         withComponentInputBinding(),
         withRouterConfig({ urlUpdateStrategy: 'eager' })
       ),
       provideHttpClient(withInterceptorsFromDi()),
       { provide: APP_BASE_HREF, useValue: '/edc/' }
     ]
   };
   ```

### 8.4 How Single Sign-On (SSO) Works Across Products in Dev
1. Developer opens `http://novartis.vialiq.localhost/edc/`.
2. App prompts for login using `libs/platform-auth` against `realm_novartis`.
3. User signs in $\rightarrow$ Keycloak session cookie (`AUTH_SESSION_ID`) is established on domain `novartis.vialiq.localhost`.
4. User clicks the App Switcher and selects **CTMS** $\rightarrow$ browser navigates to `http://novartis.vialiq.localhost/ctms/`.
5. CTMS loads, initializes `libs/platform-auth` targeting `realm_novartis` on the **same origin**.
6. The Keycloak session is already active $\rightarrow$ silent renew immediately issues tokens for `ctms` $\rightarrow$ **instant sign-in with zero user interaction**.

---

## 9. Developer Quickstart Runbook

### Step 1: Start Databases & NGINX Gateway
```bash
# 1. Start MongoDB 3-Layer + Redis
docker compose -f tools/docker/docker-compose.3layer.yml --profile all up -d

# 2. Start NGINX Edge Gateway
docker compose -f tools/docker/docker-compose.gateway.yml up -d
```

### Step 2: Start Frontend & Backend Services
Run local development servers on their default mapped ports:
- **Super Admin Frontend:** `nx serve super-admin` *(runs on port 4220)*
- **Tenant Admin Frontend:** `nx serve tenant-admin` *(runs on port 4221)*
- **EDC Shell Frontend:** `nx serve shell` *(runs on port 4200)*
- **EDC Remote 1 MFE:** `nx serve remote1` *(runs on port 4201)*
- **CTMS Shell Frontend (when active):** `nx serve ctms` *(runs on port 4240)*
- **Super Admin API:** `dotnet run --project backend/apps/platform/Vialiq.SuperAdmin.Api --urls=http://localhost:5001`
- **Tenant Admin API:** `dotnet run --project backend/apps/platform/Vialiq.TenantAdmin.Api --urls=http://localhost:5002`
- **EDC API:** `dotnet run --project backend/apps/edc/Vialiq.Edc.Api --urls=http://localhost:5003`

### Step 3: Open in Browser
Open standard browser tabs without port numbers:
- Platform Operations: `http://admin.vialiq.localhost`
- Novartis Admin: `http://manage.novartis.vialiq.localhost`
- Novartis EDC: `http://novartis.vialiq.localhost/edc/`
- Novartis CTMS: `http://novartis.vialiq.localhost/ctms/`
- Pfizer EDC: `http://pfizer.vialiq.localhost/edc/`

---

## 10. Verification & Smoke Test Matrix

| URL Tested | Expected Destination | Injected Headers | Result |
|---|---|---|---|
| `curl -I http://admin.vialiq.localhost/health` | `Vialiq.SuperAdmin.Api` | `X-Tenant-Slug: ""` | 200 OK |
| `curl -I http://manage.novartis.vialiq.localhost/api/v1/tenant-admin/health` | `Vialiq.TenantAdmin.Api` | `X-Tenant-Slug: novartis` | 200 OK |
| `curl -I http://novartis.vialiq.localhost/edc/api/health` | `Vialiq.Edc.Api` | `X-Tenant-Slug: novartis`, `X-Product-Key: edc` | 200 OK |
| `curl -I http://novartis.vialiq.localhost/ctms/api/health` | `Vialiq.Ctms.Api` | `X-Tenant-Slug: novartis`, `X-Product-Key: ctms` | 200 OK |
| `curl -I http://unknown.domain.localhost` | NGINX Default | None | 404 Invalid Domain |
