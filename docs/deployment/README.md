# Vialiq EDC — Enterprise Deployment Framework

This directory contains the operational and architectural specifications for packaging, containerizing, configuring, and deploying the **Vialiq Electronic Data Capture (EDC)** platform across cloud-native (Linux/Kubernetes) and on-premise enterprise (Windows Server/IIS) infrastructure.

---

## Document Catalog

```
docs/deployment/
├── README.md                                                     # You are here (Master Index & Architecture Overview)
├── 001-web-and-api-enterprise-deployment-framework.md           # VIALIQ-DEPLOY-001: Web & API Enterprise Deployment Framework
├── 002-load-balancer-ingress-and-traffic-routing-guide.md      # VIALIQ-DEPLOY-002: Load Balancer, Ingress & Traffic Routing
├── 003-vialiq-to-xencet-rebrand-and-package-publishing-guide.md  # XC-DEP-003: Rebrand, NPM Publishing & Infrastructure Transition
├── 004-database-security-and-cicd-configuration-guide.md       # VIALIQ-DEPLOY-004: Database Secrets, Security & CI/CD Config
├── 005-database-migrations-and-seeding-deployment-guide.md     # VIALIQ-DEPLOY-005: Database Migrations, Seeding & Environment Deployment
└── 006-codelist-architecture-multilingual-and-seeding-guide.md # VIALIQ-DEPLOY-006: Codelist Architecture, Multilingual & Seeding Guide
```

---

## Document Summaries

### 📄 [001: Web & API Enterprise Deployment Framework](./001-web-and-api-enterprise-deployment-framework.md)
* **Document ID:** `VIALIQ-DEPLOY-001`
* **Status:** Sealed & Approved
* **Key Scope:**
  * **Dual-Platform Architecture:** Complete deployment parity between modern cloud-native Linux containers (Kubernetes, Nginx, Ubuntu Chiseled) and enterprise pharma Windows Server (2022/2025, IIS 10, ASP.NET Core Module ANCM v2 In-Process).
  * **Zero Code Divergence:** 0% changes to Angular 21 or .NET 9 C# source code between platforms.
  * **"Build Once, Deploy Everywhere" (GAMP 5):** Runtime environment and remote module injection via dynamic `env.json` and `loadManifest()`, guaranteeing that exact UAT-validated binaries are promoted to Production.
  * **Hardened Chiseled Containers:** Zero shell, non-root (`UID 1654: app`), ~110 MB minimal attack surface for ASP.NET Core 9.
  * **IIS Performance Optimization:** In-Process hosting (`hostingModel="inprocess"`) running .NET directly inside `w3wp.exe` with native memory bridges.
  * **WebSockets & Concurrency:** Real-time review locks across Nginx proxies and IIS `Web-WebSockets`.
  * **Regulatory Compliance:** CycloneDX Software Bill of Materials (SBOM), Cosign cryptographic image signing, and 21 CFR Part 11 audit logging integration.

---

### 📄 [002: Enterprise Load Balancer, Ingress & Traffic Routing Guide](./002-load-balancer-ingress-and-traffic-routing-guide.md)
* **Document ID:** `VIALIQ-DEPLOY-002`
* **Status:** Sealed & Approved
* **Key Scope:**
  * **Single Ingress Hostname:** Path-based routing for static assets (`/*`), REST API (`/api/*`), and real-time SignalR (`/hubs/*`).
  * **Kubernetes Ingress Manifest:** Production `k8s/vialiq-ingress.yaml` featuring TLS 1.3 termination, EWMA least-connections balancing, 30MB payload bounds, and Part 11 header injection.
  * **Enterprise Windows Server / ARR 3.0:** Dual-pattern guide for hardware load balancers (F5 BIG-IP / Citrix) and software IIS Application Request Routing (ARR 3.0) server farms.
  * **Zero-CORS Local Developer Gateway:** Dockerized Nginx reverse proxy on `http://localhost:80` unifying frontend (`:4200`) and backend (`:5000`) with zero CORS friction.
  * **SignalR WebSocket Routing:** Persistent TCP streaming with distributed state fan-out via the Redis Sentinel backplane.
  * **Health Probes & Draining:** Automatic 2-second eviction via `GET /healthz/ready` and 30-second graceful connection draining.

---

### 📄 [003: Rebrand, NPM Package Publishing & Infrastructure Migration Guide](./003-vialiq-to-xencet-rebrand-and-package-publishing-guide.md)
* **Document ID:** `XC-DEP-003` (Formerly `VIALIQ-DEP-003`)
* **Status:** Sealed & Approved Blueprint
* **Key Scope:**
  * **NPM Registry & OIDC Provenance:** Setup of `@xencet` scope on npmjs.com with keyless GitHub Actions OIDC Trusted Publishing and legacy `@vialiq/*` deprecation shims.
  * **GitHub Repository Parity:** Guidance for keeping or renaming `prasworld/Vialiq` to `prasworld/Xencet`.
  * **Frontend Monorepo Transition:** Updating 8 libraries to `@xencet/*`, `tsconfig.base.json` path mappings, root `package.json`, and `sync-peer-deps.mjs`.
  * **Custom Element Dual-Aliasing:** Seamless `<xc-*>` adoption with automatic `<vi-*>` backward-compatibility alias for zero-breakage on existing CRF forms.
  * **Backend .NET 9 API:** Solution and project renaming (`Xencet.Api.sln`), namespace find-and-replace, `TenantDiscoveryService` update, and Redis prefix update.
  * **Docker Dev Topology:** Container and network renaming (`xencet-mongo-*`, `xencet-redis-*`, `xencet-network`) and package script updates.
  * **Ingress & TLS:** `*.xencet.com` wildcard certificate provisioning, dual-host ingress routing, and sponsor IdP redirect URI whitelisting.
  * **21 CFR Part 11 Audit Integrity:** Formal GxP Change Control procedure (`CR-XC-2026-001`) and dual-trust verification ensuring historical audit logs signed by `vialiq-api` remain valid.

---

### 📄 [004: Database Security, Secrets Management & CI/CD Configuration Guide](./004-database-security-and-cicd-configuration-guide.md)
* **Document ID:** `VIALIQ-DEPLOY-004`
* **Status:** Sealed & Approved Blueprint
* **Key Scope:**
  * **12-Factor Secrets Architecture:** Zero hardcoded passwords in Git, source code, or static `.conf` files. Runtime injection via Secret Managers (AWS, Azure, K8s).
  * **Zero-Friction Dev Turnaround:** Instant local developer onboarding with Compose fallbacks (`${VIALIQ_REDIS_PASSWORD:-VialiqDevSecret123!}`) and unauthenticated `localhost` loopback MongoDB (sub-3s boot time).
  * **Redis Production Hardening:** Removal of literal placeholders in `redis-prod.conf`; CLI runtime injection and Redis 7.2 SHA-256 ACL configuration.
  * **MongoDB GxP Isolation & Production RBAC:** Managed cloud cluster architecture (Atlas/DocumentDB) with TLS 1.3 and least-privilege database user scoping.
  * **ASP.NET Core 9 Configuration Mapping:** Standard `ConnectionStrings__*` environment variable overrides for zero-code promotion from local laptops to production.
  * **Turnkey CI/CD Workflow:** Reference GitHub Actions / GitLab CI pipeline with ephemeral test infrastructure and secrets injection.

---

### 📄 [005: Database Migrations, Stratified Seeding & Environment Deployment Guide](./005-database-migrations-and-seeding-deployment-guide.md)
* **Document ID:** `VIALIQ-DEPLOY-005`
* **Status:** Active Architecture Standard
* **Key Scope:**
  * **Dedicated `Vialiq.Migrator` Host:** Separates deploy-time DDL/seeding from multi-replica API startup to prevent race conditions and enforce least-privilege database credentials.
  * **Environment Execution Matrix:** Strict `DOTNET_ENVIRONMENT` isolation blocking `DevelopmentFixture` seeders and dev email fallbacks in Staging/Production.
  * **Kubernetes / CI/CD / Windows Server Rollout:** Helm `pre-install,pre-upgrade` Job manifest, CI/CD release gate sequence, and on-premise Windows Server execution.
  * **GxP Integrity Controls:** Immutable SHA-256 migration checksums (`__system_migrations`), idempotent seed ledger (`__system_seeds`), and hash-chained `control_plane_audit` bootstrapping.

---

### 📄 [006: Codelist Architecture, Multilingual Terminology & Seeding Guide](./006-codelist-architecture-multilingual-and-seeding-guide.md)
* **Document ID:** `VIALIQ-DEPLOY-006`
* **Status:** Active Architecture Standard
* **Key Scope:**
  * **Canonical Code vs. Localized Label Separation:** Language-independent `key`/`value` (`EDF -> FORMOID`) with BCP-47 `labels` and `descriptions` dictionaries.
  * **Multi-Layer Placement & Override Resolution:** Global `standard_codelists` in `vialiq_control_plane` (Tier 1) vs. study-specific `study_codelists` in `study_{id}_{env}` (Tier 2).
  * **GxP Versioning & Immutability:** Immutable published codelist versions, functional `sealed record` domain models, and hash-chained audit logging on edits.
  * **Migration vs. Seeding & Caching:** Unique index migrations (`__system_migrations`), non-destructive idempotent seeding (`__system_seeds`), deterministic locale fallback, and Redis invalidation.

---

## Quick Reference: Platform Configuration Files

| Purpose | Modern Linux / Kubernetes | Enterprise Windows Server / IIS | Local Developer Ingress |
|---|---|---|---|
| **Web Ingress & SPA Routing** | [`tools/docker/nginx/nginx.conf`](../../tools/docker/nginx/nginx.conf) | [`dist/apps/shell/web.config`](./001-web-and-api-enterprise-deployment-framework.md#34-windows-server--iis-web-deployment-manifest) | [`tools/docker/nginx/nginx.dev.conf`](./002-load-balancer-ingress-and-traffic-routing-guide.md#42-the-solution-local-dockerized-nginx-gateway) |
| **Backend API Hosting** | [`backend/api/Dockerfile`](./001-web-and-api-enterprise-deployment-framework.md#41-linux-container-packaging-hardened-distroless--chiseled) | [`w3wp.exe` + AspNetCoreModuleV2](./001-web-and-api-enterprise-deployment-framework.md#42-windows-server--iis-in-process-hosting) | `dotnet watch` on host port `5000` |
| **Load Balancing Manifest** | [`k8s/vialiq-ingress.yaml`](./002-load-balancer-ingress-and-traffic-routing-guide.md#21-complete-kubernetes-ingress-manifest-k8svialiq-ingressyaml) | IIS ARR Server Farm (`VialiqApiFarm`) | Local Nginx reverse proxy on port `80` |
| **WebSockets Handshake** | `nginx.ingress.kubernetes.io/websocket-services` | `Install-WindowsFeature Web-WebSockets` | Nginx `proxy_set_header Upgrade $http_upgrade;` |
| **Caching Engine** | Docker Compose / K8s Redis 7.2 Sentinel | Azure Cache for Redis / Microsoft Garnet | Docker Compose Redis HA (`6379`, `26379`) |
| **Database Engine** | Docker Compose / StatefulSet Mongo 7+ | Official MongoDB Windows Service (`.msi`) | Docker Compose 3-layer Mongo (`27017-37`) |
