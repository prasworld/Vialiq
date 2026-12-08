# SAS-BOOT-001: Alpha User Bootstrap & Platform Operator Lifecycle

> **Document ID:** `SAS-BOOT-001`  
> **Status:** Accepted  
> **Date:** 2026-11-24  
> **Domain:** Platform Operations — Day-0 Bootstrap, Operator Account Seeding, Identity Provisioning  
> **Target Subsystems:**
> - Backend Service: `backend/apps/platform/Vialiq.SuperAdmin.Api/Services/AlphaUserBootstrapper.cs`
> - Cluster 0 Collection: `admin_db.platform_operators`
> - Keycloak Identity Plane: Realm `platform-admin`
> - Frontend UI: `apps/platform/super-admin/src/app/auth/`
> **Related Documents:**
> - [ADR-005: Multi-Product Platform Architecture](../../adr/005-multi-product-platform-and-workspace-layout-adr.md)
> - [SAS-AUTH-001: Shared Platform Auth Library](./03-shared-platform-auth-library.md)
> - [SAS-INFRA-001: Platform Ingress & NGINX Gateway](./04-local-docker-subdomain-emulation-nginx.md)

---

## 1. Executive Decision: Automated Startup Bootstrap (Option A)

To eliminate manual backend scripts and human error during deployment, the platform adopts **Automated Startup Bootstrap (Option A)**. 

On application startup, `Vialiq.SuperAdmin.Api` executes an idempotent bootstrap sequence that checks whether the **Alpha User** (the root platform operator) exists.

```mermaid
flowchart TD
    START["Vialiq.SuperAdmin.Api Startup"] --> CHECK{"Any operator in Cluster 0<br/>'platform_operators'?"}
    
    CHECK -->|Yes| NOOP["Bootstrap skipped<br/>(System already initialized)"]
    CHECK -->|No| ENV_CHECK{"app.Environment.IsDevelopment()?"}
    
    ENV_CHECK -->|True (Local Dev)| DEV_SEED["Development Mode:<br/>1. Create 'admin@vialiq.local' in Keycloak platform-admin<br/>2. Set default password 'Vialiq@Dev123!'<br/>3. Assign 'platform-alpha-admin' role<br/>4. Insert active record in Cluster 0<br/>5. Ready for instant login!"]
    
    ENV_CHECK -->|False (Production)| PROD_SEED["Production Mode (Zero-Touch):<br/>1. Read BOOTSTRAP_ALPHA_EMAIL from Vault/Env<br/>2. Create Keycloak account with TEMPORARY flag<br/>3. Generate single-use signed activation link (48h TTL)<br/>4. Emit link to secure container stdout<br/>5. Insert 'PendingActivation' record in Cluster 0"]
```

---

## 2. Development Mode Execution (`IsDevelopment()`)

### 2.1 Frictionless Zero-Touch Dev Seeding
In development mode, developers do **not** run manual database scripts or Keycloak admin console setups. The API automatically provisions the dev Alpha user on boot:

1. **Idempotent Check:** Reads `admin_db.platform_operators` collection.
2. **Keycloak User Provisioning:** Calls Keycloak Admin REST API on `auth.vialiq.localhost`:
   - Target realm: `platform-admin`
   - Username / Email: `admin@vialiq.local`
   - Default Password: `Vialiq@Dev123!` (temporary = `false`)
   - Realm Role: `platform-alpha-admin`
   - Email Verified: `true`
3. **Cluster 0 Record Insertion:**
   ```json
   {
     "_id": "op_alpha_001",
     "email": "admin@vialiq.local",
     "fullName": "Platform Alpha Admin (Local Dev)",
     "role": "platform-alpha-admin",
     "keycloakUserId": "kc-usr-alpha-uuid",
     "status": "Active",
     "mfaEnrolled": false,
     "createdAtUtc": "2026-11-24T00:00:00Z"
   }
   ```
4. **Log Output:** Outputs confirmation to application log:
   `[INFO] [Bootstrap] Development Alpha Operator seeded: admin@vialiq.local`

Developers can immediately open `http://admin.vialiq.localhost` and sign in.

---

## 3. Production Mode Execution (Strict Security)

In staging/production environments (`ASPNETCORE_ENVIRONMENT=Production`):

1. **Zero Hardcoded Passwords:** Reads `BOOTSTRAP_ALPHA_EMAIL` from Vault / KMS / Environment variable.
2. **Account Creation in `PendingActivation` State:**
   - Creates Keycloak user in `platform-admin` realm with no password.
   - Generates a cryptographically random, single-use activation nonce (SHA-256 hashed, 48-hour TTL).
3. **Secure Activation Link:**
   - Outputs the signed activation link to the container's stdout:
     `https://admin.vialiq.com/auth/activate?token=act_01JCC5N8K3M7V2P4Q9R0S1T2UV`
4. **First-Time Password & MFA Enrollment:**
   - Alpha user opens the link, sets their password (enforcing minimum 14 characters + complexity), and activates their session.

---

## 4. Platform Operator Role Hierarchy (RBAC)

Super Admin accounts are strictly segregated into three non-overlapping operator roles:

| Role Name | Scope & Privileges | Permitted Actions |
|---|---|---|
| `platform-alpha-admin` | **Root Operator** (Owner) | Full access. Can invite secondary operators, manage platform product catalog, provision/suspend tenants, and perform break-glass actions. |
| `platform-operator` | **Standard Platform Admin** | Tenant provisioning, entitlement quota management, tenant admin invites, identity configuration. **Cannot** invite other platform operators. |
| `platform-support-readonly` | **Platform Support / Auditor** | Read-only access to tenant lists, quotas, and control-plane audit logs. Cannot modify any configuration or reset credentials. |

> [!CRITICAL]
> **Strict Prohibition:** Platform operator roles **never grant access** to clinical trial data in Cluster 1 or Cluster 2. Operator JWTs are signed exclusively by `platform-admin` and rejected by `Vialiq.Edc.Api`.

---

## 5. C# Bootstrapper Implementation Blueprint

```csharp
// backend/apps/platform/Vialiq.SuperAdmin.Api/Services/AlphaUserBootstrapper.cs

public class AlphaUserBootstrapper : IHostedService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly IHostEnvironment _env;
    private readonly ILogger<AlphaUserBootstrapper> _logger;

    public AlphaUserBootstrapper(
        IServiceProvider serviceProvider, 
        IHostEnvironment env, 
        ILogger<AlphaUserBootstrapper> logger)
    {
        _serviceProvider = serviceProvider;
        _env = env;
        _logger = logger;
    }

    public async Task StartAsync(CancellationToken cancellationToken)
    {
        using var scope = _serviceProvider.CreateScope();
        var operatorRepo = scope.ServiceProvider.GetRequiredService<IPlatformOperatorRepository>();
        var keycloakClient = scope.ServiceProvider.GetRequiredService<IKeycloakAdminClient>();

        // Check if any platform operator already exists
        var existingOperatorsCount = await operatorRepo.GetCountAsync(cancellationToken);
        if (existingOperatorsCount > 0)
        {
            _logger.LogInformation("Super Admin bootstrap check: Platform operators exist ({Count}). Skipping.", existingOperatorsCount);
            return;
        }

        if (_env.IsDevelopment())
        {
            await SeedDevelopmentAlphaUserAsync(operatorRepo, keycloakClient, cancellationToken);
        }
        else
        {
            await BootstrapProductionAlphaUserAsync(operatorRepo, keycloakClient, cancellationToken);
        }
    }

    private async Task SeedDevelopmentAlphaUserAsync(
        IPlatformOperatorRepository repo, 
        IKeycloakAdminClient kc, 
        CancellationToken ct)
    {
        const string devEmail = "admin@vialiq.local";
        const string devPassword = "Vialiq@Dev123!";
        const string realm = "platform-admin";

        _logger.LogInformation("Seeding Development Alpha Operator for '{Realm}'...", realm);

        // 1. Provision Keycloak user
        var kcUserId = await kc.CreateOrUpdateUserAsync(realm, new KeycloakUserDto
        {
            Username = devEmail,
            Email = devEmail,
            EmailVerified = true,
            Enabled = true,
            Roles = new[] { "platform-alpha-admin" }
        }, devPassword, ct);

        // 2. Insert Cluster 0 Operator Document
        var alphaOp = new PlatformOperator
        {
            Id = "op_alpha_dev",
            Email = devEmail,
            FullName = "Alpha Administrator (Development)",
            Role = PlatformOperatorRole.AlphaAdmin,
            KeycloakUserId = kcUserId,
            Status = OperatorStatus.Active,
            CreatedAtUtc = DateTime.UtcNow
        };

        await repo.InsertAsync(alphaOp, ct);
        _logger.LogInformation("Development Alpha Operator seeded successfully: {Email}", devEmail);
    }

    private async Task BootstrapProductionAlphaUserAsync(
        IPlatformOperatorRepository repo, 
        IKeycloakAdminClient kc, 
        CancellationToken ct)
    {
        var bootstrapEmail = Environment.GetEnvironmentVariable("BOOTSTRAP_ALPHA_EMAIL");
        if (string.IsNullOrWhiteSpace(bootstrapEmail))
        {
            _logger.LogCritical("CRITICAL: BOOTSTRAP_ALPHA_EMAIL is not set in Production environment. Super Admin cannot be initialized.");
            return;
        }

        // Logic for single-use token generation + stdout activation link output...
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
```
