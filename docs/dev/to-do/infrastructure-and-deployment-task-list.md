# Vialiq Infrastructure, Docker, Redis HA & Deployment — Master Task List

This document serves as the master implementation and operations backlog for the containerized local development infrastructure, High-Availability Redis Sentinel clusters, 3-layer MongoDB replica sets, Nginx developer gateway, container packaging, and deployment pipelines.

---

## 🏛️ Infrastructure Invariants & Standards
* **Cross-Platform ARM64/x86 Parity**: All images must run seamlessly on Apple Silicon (ARM64) and Linux CI/CD (x86_64) without emulation errors.
* **Network Namespace Sharing**: Redis containers share `redis-net` via `network_mode: "service:redis-net"` advertising `127.0.0.1` for transparent host connectivity.
* **Infra-TDD Gate**: No infrastructure or deployment configuration change is complete without executing the 24-point automated validation harness (`npm run test:infra`).
* **Linux Chiseled Non-Root Runtime**: Production API containers must run as non-root users on minimal chiseled runtime images (`mcr.microsoft.com/dotnet/aspnet:9.0-chiseled`) for maximum security and minimal attack surface.

---

## 1. 3-Layer MongoDB Replica Sets
*Area: `tools/docker/docker-compose.3layer.yml`, `tools/scripts/`*

- [✅] **Layer 1: Admin / Control Plane (`rs-admin:27017`)**
  - [✅] Single-node replica set on port `27017`.
  - [✅] Dedicated bridge network: `vialiq-mongo-admin-net`.
  - [✅] Automatic replica set initialization (`rs.initiate()`) via healthcheck script.
  - [✅] Hosts global tenant catalog, study registry, Key Vault, and user accounts.
  - [✅] Verified zero clinical study or patient data.

- [✅] **Layer 2: Dev & Sandbox (`rs-dev:27027`)**
  - [✅] Single-node replica set on port `27027`.
  - [✅] Dedicated bridge network: `vialiq-mongo-dev-net`.
  - [✅] Automatic replica set initialization (`rs.initiate()`) via healthcheck script.
  - [✅] Hosts non-live study sandbox databases (`vialiq_study_sandbox`).

- [✅] **Layer 3: Live Production GxP Default (`rs-prod:27037`)**
  - [✅] Single-node replica set on port `27037`.
  - [✅] Dedicated bridge network: `vialiq-mongo-prod-net`.
  - [✅] Automatic replica set initialization (`rs.initiate()`) via healthcheck script.
  - [✅] Hosts qualified GxP clinical trial databases (`study_{studyId}_prod`).

- [✅] **Dynamic Multi-Cluster Farm Expansion Topology**
  - [✅] Support dynamic replica set endpoint binding via `MongoMultiClusterOptions:Clusters` in .NET 9.
  - [✅] Sovereign regional cluster routing (e.g. `rs-prod-us-01`, `rs-prod-eu-01`, `rs-prod-cn-01`).

---

## 2. High-Availability Redis Sentinel Cluster
*Area: `tools/docker/docker-compose.redis-ha.yml`, `tools/docker/redis-prod.conf`, `tools/scripts/`*

- [✅] **Redis Master & Replica Nodes**
  - [✅] Redis Master on port `6379` configured with AOF (`appendonly yes`, `appendfsync everysec`).
  - [✅] Redis Replica on port `6380` replicating from Master via `replicaof 127.0.0.1 6379`.
  - [✅] Shared network namespace (`redis-net`) advertising `127.0.0.1`.
  - [✅] Production Redis configuration (`tools/docker/redis-prod.conf`) enforcing 15-minute key TTLs and eviction policies.

- [✅] **3-Node Sentinel Quorum**
  - [✅] Sentinel 1 on port `26379` (`quorum = 2`, `down-after-milliseconds 2000`).
  - [✅] Sentinel 2 on port `26380` (`quorum = 2`, `failover-timeout 10000`).
  - [✅] Sentinel 3 on port `26381` (`quorum = 2`, split-brain tiebreaker).
  - [✅] Automatic master discovery and failover promotion.

- [✅] **Fallback & Diagnostic Tooling**
  - [✅] Standalone single-node Redis fallback on port `6379` (`tools/docker/docker-compose.redis-dev.yml`).
  - [✅] Environment doctor check script (`tools/scripts/dev-doctor.mjs` / `npm run dev:doctor`).
  - [✅] Automated Sentinel failover test script (`tools/scripts/test-redis-ha-failover.sh` / `npm run test:redis:ha`).
  - [✅] 24-point automated infrastructure validation suite (`tools/scripts/test-docker-infra.mjs` / `npm run test:infra`).

- [✅] **Application Integration (.NET 9)**
  - [✅] Resilient failover multiplexer in `RedisConnectionFactory.cs`.
  - [✅] Automatic fallback to Sentinel quorum via `ConnectionStrings:RedisSentinel`.
  - [✅] Exponential backoff retry policy (`ExponentialRetry(500, 3000)`).

---

## 3. Developer Gateway & Full-Stack Orchestration
*Area: `tools/docker/nginx/`, `tools/docker/docker-compose.fullstack.yml`*

- [ ] **Zero-CORS Local Developer Gateway (`tools/docker/nginx/nginx.dev.conf`)**
  - [ ] Nginx reverse proxy running on single port `80`:
    - `/` $\rightarrow$ Angular Dev Server (`http://host.docker.internal:4200` or web container `4200`).
    - `/api/` $\rightarrow$ .NET 9 API Host (`http://host.docker.internal:5000` or edc-api container `5000`).
    - `/hubs/` $\rightarrow$ SignalR WebSockets with `proxy_set_header Upgrade $http_upgrade` and `Connection "upgrade"`.
  - [ ] Eliminate CORS pre-flight latency (`OPTIONS` requests) during local full-stack development.
  - [ ] Support transparent cookie forwarding and same-site session state without third-party cookie restrictions.

- [ ] **Full-Stack Compose Orchestrator (`tools/docker/docker-compose.fullstack.yml`)**
  - [ ] Single compose manifest orchestrating all local dependencies:
    - 3-Layer MongoDB (`rs-admin`, `rs-dev`, `rs-prod`).
    - Redis HA Sentinel cluster (Master, Replica, 3 Sentinels).
    - .NET 9 EDC API (`Vialiq.Edc.Api`).
    - Local Nginx Gateway (`vialiq-gateway`).
  - [ ] Unified healthcheck dependency chain (`depends_on` with `condition: service_healthy`).
  - [ ] Add npm convenience scripts to `package.json`:
    - `npm run fullstack:up`
    - `npm run fullstack:down`
    - `npm run fullstack:logs`

---

## 4. Container Packaging & Health Probes
*Area: `backend/apps/edc/Vialiq.Edc.Api/Dockerfile`, `backend/apps/edc/Vialiq.Edc.Api/Program.cs`*

- [ ] **Multi-Stage Linux Chiseled Dockerfile (`backend/apps/edc/Vialiq.Edc.Api/Dockerfile`)**
  - [ ] Stage 1: Build & Publish:
    - Base: `mcr.microsoft.com/dotnet/sdk:9.0` (ARM64 & x86_64).
    - Restore projects with layer caching (`dotnet restore backend/apps/edc/Vialiq.Edc.Api/Vialiq.Edc.Api.csproj`).
    - Publish optimized binary (`dotnet publish -c Release -o /app/publish /p:UseAppHost=false`).
  - [ ] Stage 2: Runtime Container:
    - Base: `mcr.microsoft.com/dotnet/aspnet:9.0-chiseled` (non-root `app` user, zero package manager, minimal CVE footprint).
    - Port: Expose `5000` (HTTP) and `5001` (HTTPS).
    - Entrypoint: `dotnet Vialiq.Edc.Api.dll`.

- [ ] **3-Tier Kubernetes & Container Health Probes**
  - [ ] `/healthz/live`: Liveness probe:
    - Lightweight, non-blocking check verifying process responsiveness.
  - [ ] `/healthz/ready`: Readiness probe:
    - Actively validates connectivity to MongoDB Primary (`PingClusterAsync`) and Redis Sentinel master.
    - Fails with `503 Service Unavailable` if database or cache tier is unreachable.
  - [ ] `/healthz/startup`: Startup probe:
    - Allows connection pool warming and schema pre-warming before Kubernetes routes production traffic.

---

## 5. Deployment Pipelines & Production Readiness
*Area: `.github/workflows/`, `tools/deploy/`*

- [ ] **Continuous Integration (CI) Workflow**
  - [ ] GitHub Actions workflow compiling `backend/Vialiq.Platform.sln`.
  - [ ] Automated execution of `dotnet test` across all 6 test assemblies.
  - [ ] Automated execution of `tools/scripts/test-docker-infra.mjs` against containerized MongoDB and Redis in CI runner.

- [ ] **Container Image Scanning & Registry Publishing**
  - [ ] Docker build and push to container registry (GHCR / Artifact Registry).
  - [ ] Trivy vulnerability scanning for zero High/Critical CVEs.
  - [ ] Multi-architecture image manifests (linux/amd64, linux/arm64).

- [ ] **Secrets & Environment Governance**
  - [ ] Production Helm charts / Kubernetes manifests with SecretManager / KeyVault integration.
  - [ ] Strict enforcement: Zero plaintext passwords or connection strings in committed YAML or appsettings.

---

## 📊 Infrastructure Status Matrix

| Component | Technology | Local Dev Port | Status | Verification Tool |
| :--- | :--- | :---: | :---: | :--- |
| **Layer 1 Admin Mongo** | MongoDB 7.0 Replica Set (`rs-admin`) | `27017` | ✅ Ready | `npm run test:infra` (Checks 1–8) |
| **Layer 2 Dev Mongo** | MongoDB 7.0 Replica Set (`rs-dev`) | `27027` | ✅ Ready | `npm run test:infra` (Checks 9–16) |
| **Layer 3 Prod Mongo** | MongoDB 7.0 Replica Set (`rs-prod`) | `27037` | ✅ Ready | `npm run test:infra` (Checks 17–24) |
| **Redis Master** | Redis 7.2 (AOF everysec) | `6379` | ✅ Ready | `npm run test:infra`, `npm run dev:doctor` |
| **Redis Replica** | Redis 7.2 (`PSYNC`) | `6380` | ✅ Ready | `npm run test:infra`, `npm run dev:doctor` |
| **Redis Sentinels (1-3)** | Redis Sentinel Quorum (2/3) | `26379–26381` | ✅ Ready | `npm run test:redis:ha` |
| **Nginx Developer Gateway** | Nginx Reverse Proxy (CORS-free) | `80` | ⚪ Pending | Gateway tests |
| **Full-Stack Orchestrator** | Docker Compose Fullstack | N/A | ⚪ Pending | `npm run fullstack:up` |
| **Chiseled API Container** | ASP.NET 9 Chiseled Non-Root | `5000` | ⚪ Pending | Container scan & `/healthz/*` |
