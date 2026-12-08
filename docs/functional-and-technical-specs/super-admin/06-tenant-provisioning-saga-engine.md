# SAS-SAGA-001: Asynchronous Tenant Provisioning Saga Engine & Testing Blueprint

> **Document ID:** `SAS-SAGA-001`  
> **Status:** Accepted (Option B)  
> **Date:** 2026-11-25  
> **Domain:** Platform Control Plane — Tenant Provisioning, Distributed Transaction Saga, State-Machine Orchestrator  
> **Target Subsystems:**
> - Backend Service: `backend/apps/platform/Vialiq.SuperAdmin.Api/Sagas/`
> - Domain Core: `backend/libs/Vialiq.Platform.Core/Models/Provisioning/`
> - Cluster 0 Datastores: `admin_db.tenants`, `admin_db.tenant_provisioning_jobs`, `admin_db.control_plane_audit`
> - Frontend UI: `apps/platform/super-admin/src/app/tenants/provision-stepper/`
> **Related Documents:**
> - [ADR-005: Multi-Product Platform Architecture](../../adr/005-multi-product-platform-and-workspace-layout-adr.md)
> - [SAS-INFRA-001: Platform Ingress & Subdomain Emulation](./04-local-docker-subdomain-emulation-nginx.md)
> - [SAS-BOOT-001: Alpha User Bootstrap](./05-alpha-bootstrap-and-operator-lifecycle.md)

---

## 1. Executive Summary & Design Decision

Tenant creation is a **critical, multi-step infrastructure transaction** that sets up client encryption, provisions isolated Keycloak identity realms, clones baseline CDISC standards, and creates initial administrator accounts.

We adopt **Option B: Asynchronous State-Machine Saga with Persistent Job Ledger**:
1. **Immediate Non-Blocking API:** `POST /api/v1/super-admin/tenants` returns `202 Accepted` in **< 50ms** with a `jobId`.
2. **Persistent State Machine (`vialiq_control_plane.tenant_provisioning_jobs`):** Every step's status (`Pending`, `InProgress`, `Succeeded`, `Failed`), lease owner, execution duration, and error diagnostics are persisted to Cluster 0.
3. **Durable Dispatch & Recovery:** Local development can fast-path via an in-process `System.Threading.Channels.Channel<ProvisioningJobTask>`, while multi-replica Staging/Production deployments back `tenant_provisioning_jobs` with a transactional outbox / lease-recovery poller (or durable queue) so pod restarts never leave `Queued` jobs orphaned.
4. **Resilient Stepper UI:** The Super Admin UI renders a live step-by-step progress checklist with live badges, retry buttons, and automatic navigation upon completion.
5. **Fault-Tolerant & Idempotent:** Steps can be retried individually without tearing down previously completed resources.

---

## 2. The Control Plane Provisioning Saga Pipeline

```mermaid
flowchart TD
    API["POST /api/v1/super-admin/tenants"] -->|50ms| RESP["HTTP 202 Accepted<br/>{ jobId: 'job_01JCC...', status: 'Queued' }"]
    API -->|Write Initial Job| JOB_DB[("vialiq_control_plane.tenant_provisioning_jobs")]

    subgraph ORCHESTRATOR["Saga Orchestrator (Outbox / Durable Recovery Worker)"]
        S1["Step 1: Reserve Tenant & Security Profile<br/>(Cluster 0: tenants record created in 'Provisioning' state)"]
        S2["Step 2: Provision Keycloak Realm & Clients<br/>(Create realm_{tenantSlug}, brute-force rules, OIDC clients)"]
        S3["Step 3: Provision Tenant Administrator<br/>(Create admin account + generate 48h activation token)"]
        S4["Step 4: Emit Product-Plane Initialization Event<br/>(Trigger EDC/clinical study provisioning & Tier 2 CRF/codelist seeds out-of-plane)"]
        S5["Step 5: Activate Tenant & Commit Audit<br/>(Mark tenant 'Active', commit SHA-256 hash-chained audit record)"]
        
        S1 --> S2 --> S3 --> S4 --> S5
    end

    JOB_DB --> ORCHESTRATOR
    ORCHESTRATOR -.->|Updates progress per step| JOB_DB

    UI["Super Admin UI Stepper"] -->|Serialized poll GET /jobs/{jobId}| JOB_DB
```

---

## 3. Data Schema: `tenant_provisioning_jobs` (Cluster 0)

Every provisioning transaction is tracked in MongoDB:

```json
{
  "_id": "job_01JCC5N8K3M7V2P4Q9R0S1T2UV",
  "tenantSlug": "novartis",
  "legalName": "Novartis Pharma AG",
  "status": "InProgress",
  "initiatedByOperatorId": "op_alpha_001",
  "initiatedAtUtc": "2026-11-25T10:00:00Z",
  "completedAtUtc": null,
  "currentStep": 3,
  "steps": [
    {
      "stepNumber": 1,
      "name": "ReserveTenantAndCryptoProfile",
      "displayName": "Reserve tenant profile & crypto keys",
      "status": "Succeeded",
      "startedAtUtc": "2026-11-25T10:00:00.050Z",
      "completedAtUtc": "2026-11-25T10:00:00.120Z",
      "errorDetails": null
    },
    {
      "stepNumber": 2,
      "name": "ProvisionKeycloakRealm",
      "displayName": "Initialize Keycloak realm & OIDC clients",
      "status": "Succeeded",
      "startedAtUtc": "2026-11-25T10:00:00.125Z",
      "completedAtUtc": "2026-11-25T10:00:01.450Z",
      "errorDetails": null
    },
    {
      "stepNumber": 3,
      "name": "SeedStandardsLibrary",
      "displayName": "Seed global standards library & forms",
      "status": "InProgress",
      "startedAtUtc": "2026-11-25T10:00:01.455Z",
      "completedAtUtc": null,
      "errorDetails": null
    },
    {
      "stepNumber": 4,
      "name": "SeedControlledTerminology",
      "displayName": "Seed CDISC controlled terminology",
      "status": "Pending",
      "startedAtUtc": null,
      "completedAtUtc": null,
      "errorDetails": null
    },
    {
      "stepNumber": 5,
      "name": "ProvisionTenantAdmin",
      "displayName": "Create initial tenant administrator (48h token)",
      "status": "Pending",
      "startedAtUtc": null,
      "completedAtUtc": null,
      "errorDetails": null
    },
    {
      "stepNumber": 6,
      "name": "ActivateAndCommitAudit",
      "displayName": "Activate tenant & commit tamper-evident audit",
      "status": "Pending",
      "startedAtUtc": null,
      "completedAtUtc": null,
      "errorDetails": null
    }
  ]
}
```

---

## 4. In-Process .NET 9 Channel Architecture (Zero Extra Infra for Dev)

To make development completely frictionless without spinning up RabbitMQ or external messaging brokers, we use .NET's native **`System.Threading.Channels`**:

```csharp
// backend/apps/platform/Vialiq.SuperAdmin.Api/Sagas/ProvisioningJobQueue.cs

public interface IProvisioningJobQueue
{
    ValueTask EnqueueAsync(string jobId, CancellationToken cancellationToken = default);
    IAsyncEnumerable<string> ReadAllAsync(CancellationToken cancellationToken = default);
}

public class ChannelProvisioningJobQueue : IProvisioningJobQueue
{
    private readonly Channel<string> _channel;

    public ChannelProvisioningJobQueue()
    {
        // Unbounded channel for local dev / single instance; bounded options can be configured for prod
        _channel = Channel.CreateUnbounded<string>(new UnboundedChannelOptions
        {
            SingleReader = true,
            SingleWriter = false
        });
    }

    public ValueTask EnqueueAsync(string jobId, CancellationToken cancellationToken = default) =>
        _channel.Writer.WriteAsync(jobId, cancellationToken);

    public IAsyncEnumerable<string> ReadAllAsync(CancellationToken cancellationToken = default) =>
        _channel.Reader.ReadAllAsync(cancellationToken);
}
```

### The Background Worker
```csharp
// backend/apps/platform/Vialiq.SuperAdmin.Api/Sagas/TenantProvisioningBackgroundWorker.cs

public class TenantProvisioningBackgroundWorker : BackgroundService
{
    private readonly IProvisioningJobQueue _queue;
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<TenantProvisioningBackgroundWorker> _logger;

    public TenantProvisioningBackgroundWorker(
        IProvisioningJobQueue queue,
        IServiceProvider serviceProvider,
        ILogger<TenantProvisioningBackgroundWorker> logger)
    {
        _queue = queue;
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("Tenant Provisioning Saga Worker started.");

        await foreach (var jobId in _queue.ReadAllAsync(stoppingToken))
        {
            try
            {
                using var scope = _serviceProvider.CreateScope();
                var orchestrator = scope.ServiceProvider.GetRequiredService<ITenantProvisioningOrchestrator>();
                await orchestrator.ExecuteSagaAsync(jobId, stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Unexpected error executing provisioning saga for job '{JobId}'", jobId);
            }
        }
    }
}
```

---

## 5. API Endpoints Contract

All endpoints require `platform-alpha-admin` or `platform-operator` role.

| Method & Route | Purpose | Response |
|---|---|---|
| `POST /api/v1/super-admin/tenants` | Enqueue new tenant creation saga | `202 Accepted` $\rightarrow$ `{ jobId, tenantSlug, status: "Queued" }` |
| `GET /api/v1/super-admin/tenants/provisioning-jobs/{jobId}` | Poll saga execution state | `200 OK` $\rightarrow$ full job document with per-step progress |
| `POST /api/v1/super-admin/tenants/provisioning-jobs/{jobId}/actions/retry` | Resume a failed saga from its failed step | `202 Accepted` |
| `POST /api/v1/super-admin/tenants/provisioning-jobs/{jobId}/actions/rollback` | Manually roll back any partial resources | `200 OK` (GxP 428 Reason for Change required) |

---

## 6. Frontend Live Stepper Component (`vi-tenant-provision-stepper`)

The frontend component wraps `<vi-modal>` and presents the 6 steps using `<vi-*>` web components:

```html
<!-- apps/platform/super-admin/src/app/tenants/provision-stepper/provision-stepper.component.html -->
<vi-modal [open]="isOpen()" (close)="onClose()">
  <div class="provision-stepper">
    <div class="provision-stepper__header">
      <h2>Provisioning Tenant: {{ job()?.tenantSlug }}</h2>
      <p class="text-secondary">Executing infrastructure and identity configuration saga...</p>
    </div>

    <!-- Overall Progress Bar -->
    <vi-progress [value]="progressPercentage()" max="100"></vi-progress>

    <div class="provision-stepper__steps">
      @for (step of job()?.steps; track step.stepNumber) {
        <div class="step-row" [class.step-row--failed]="step.status === 'Failed'">
          <div class="step-row__icon">
            @switch (step.status) {
              @case ('Succeeded') { <vi-badge variant="success">✓</vi-badge> }
              @case ('InProgress') { <vi-spin size="small"></vi-spin> }
              @case ('Failed') { <vi-badge variant="danger">✗</vi-badge> }
              @default { <vi-badge variant="neutral">{{ step.stepNumber }}</vi-badge> }
            }
          </div>

          <div class="step-row__content">
            <span class="step-row__title">{{ step.displayName }}</span>
            @if (step.errorDetails) {
              <vi-alert type="error" class="step-row__error">
                {{ step.errorDetails }}
              </vi-alert>
            }
          </div>

          <div class="step-row__duration text-secondary">
            @if (step.completedAtUtc && step.startedAtUtc) {
              {{ getDuration(step.startedAtUtc, step.completedAtUtc) }}ms
            }
          </div>
        </div>
      }
    </div>

    <div class="provision-stepper__actions">
      @if (job()?.status === 'Succeeded') {
        <vi-button variant="primary" (click)="navigateToTenant()">
          Go to Tenant Console →
        </vi-button>
      }

      @if (job()?.status === 'Failed') {
        <vi-button variant="danger" (click)="retryFailedStep()" [loading]="isRetrying()">
          Retry Failed Step
        </vi-button>
        <vi-button variant="secondary" (click)="confirmRollback()">
          Rollback & Discard
        </vi-button>
      }
    </div>
  </div>
</vi-modal>
```

```typescript
// apps/platform/super-admin/src/app/tenants/provision-stepper/provision-stepper.component.ts (Polling loop)
export class ProvisionStepperComponent {
  private readonly jobService = inject(ProvisioningJobService);
  private readonly router = inject(Router);

  readonly jobId = input.required<string>();
  protected readonly job = signal<ProvisioningJob | null>(null);
  protected readonly isOpen = signal(true);

  // Computed progress percentage
  protected readonly progressPercentage = computed(() => {
    const steps = this.job()?.steps ?? [];
    if (steps.length === 0) return 0;
    const completed = steps.filter(s => s.status === 'Succeeded').length;
    return Math.round((completed / steps.length) * 100);
  });

  constructor() {
    // Serialized polling effect: waits for each request to settle before scheduling the next tick.
    effect((onCleanup) => {
      const id = this.jobId();
      if (!id) return;

      let cancelled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;

      const pollOnce = async (): Promise<void> => {
        try {
          const result = await this.jobService.getJobById(id);
          if (cancelled) return;

          if (result.isSuccess) {
            this.job.set(result.value);
            if (result.value.status === 'Succeeded' || result.value.status === 'Failed') {
              return;
            }
          }
        } catch {
          // Surface transient polling errors via jobService or retry on next tick.
        }

        if (!cancelled) {
          timer = setTimeout(() => { void pollOnce(); }, 1000);
        }
      };

      void pollOnce();

      onCleanup(() => {
        cancelled = true;
        if (timer) clearTimeout(timer);
      });
    });
  }

  navigateToTenant(): void {
    const slug = this.job()?.tenantSlug;
    if (slug) this.router.navigate(['/tenants', slug]);
  }
}
```

---

## 7. How It Is Developed & Tested During Development

To ensure the team can build and verify this without manual friction or complex test setup, we employ a 4-tier testing strategy:

### 7.1 Development Fault-Injection Header (`X-Simulate-Failure-Step`)
In local development (`IsDevelopment()`), we provide a built-in simulation hook so developers can **test UI failure states, error banners, and retry buttons instantly without breaking real Keycloak instances**:

```csharp
// Inside Step Executor:
if (_env.IsDevelopment() && context.RequestHeaders.TryGetValue("X-Simulate-Failure-Step", out var failStep))
{
    if (int.TryParse(failStep, out var stepNum) && stepNum == currentStepNumber)
    {
        throw new InvalidOperationException($"[DEV SIMULATION] Synthetic failure injected at Step {stepNum}");
    }
}
```

**How to use in dev:**
- Pass header `X-Simulate-Failure-Step: 3` when submitting the wizard.
- Steps 1 & 2 succeed instantly (green checkmarks).
- Step 3 immediately displays a red ✗ with the simulated error alert.
- Click **[Retry Failed Step]** without the header $\rightarrow$ Step 3 resumes and succeeds!

---

### 7.2 Automated Unit Testing (Step-Level Isolation)
Each saga step is an isolated, testable unit implementing `ISagaStep`:

```csharp
[Test]
public async Task Step2_KeycloakProvisioning_Should_Be_Idempotent_If_Realm_Already_Exists()
{
    // Arrange
    var mockKeycloak = new Mock<IKeycloakAdminClient>();
    mockKeycloak
        .Setup(k => k.RealmExistsAsync("realm_novartis", It.IsAny<CancellationToken>()))
        .ReturnsAsync(true); // Realm already exists from previous attempt

    var step = new ProvisionKeycloakRealmStep(mockKeycloak.Object, Mock.Of<ILogger<ProvisionKeycloakRealmStep>>());
    var context = new SagaContext { TenantSlug = "novartis" };

    // Act
    var result = await step.ExecuteAsync(context, CancellationToken.None);

    // Assert
    Assert.That(result.IsSuccess, Is.True);
    mockKeycloak.Verify(k => k.CreateRealmAsync(It.IsAny<RealmRepresentation>(), It.IsAny<CancellationToken>()), Times.Never);
}
```

---

### 7.3 Integration Testing with `WebApplicationFactory` & Mongo Layer 1
Integration tests execute the full end-to-end saga against the running Docker Layer 1 MongoDB instance (`mongodb://localhost:27017/?replicaSet=rs-admin`):

```csharp
[Test]
public async Task ProvisionTenant_Should_Return_202_And_Complete_All_Steps_To_Succeeded()
{
    // 1. Submit Provisioning Request using an authenticated platform-alpha-admin test client
    var client = _factory.CreateAuthenticatedClient(role: "platform-alpha-admin");
    var response = await client.PostAsJsonAsync("/api/v1/super-admin/tenants", new CreateTenantRequest
    {
        Slug = "integration-test-pharma",
        LegalName = "Integration Test Pharma Inc",
        DefaultZoneId = "ZONE_US",
        AdminEmail = "admin@integration-test.com"
    });

    Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Accepted));
    var payload = await response.Content.ReadFromJsonAsync<ProvisioningJobResponse>();

    // 2. Poll until job completes (max 10s timeout)
    var timeout = DateTime.UtcNow.AddSeconds(10);
    ProvisioningJobDto? job = null;

    while (DateTime.UtcNow < timeout)
    {
        var jobResponse = await client.GetAsync($"/api/v1/super-admin/tenants/provisioning-jobs/{payload!.JobId}");
        job = await jobResponse.Content.ReadFromJsonAsync<ProvisioningJobDto>();

        if (job?.Status is "Succeeded" or "Failed") break;
        await Task.Delay(500);
    }

    // 3. Verify Final State
    Assert.That(job?.Status, Is.EqualTo("Succeeded"));
    Assert.That(job?.Steps.All(s => s.Status == "Succeeded"), Is.True);

    // 4. Verify Cluster 0 Document was activated
    var tenantDoc = await _mongoDb.GetCollection<Tenant>("tenants")
        .Find(t => t.Slug == "integration-test-pharma")
        .FirstOrDefaultAsync();

    Assert.That(tenantDoc, Is.Not.Null);
    Assert.That(tenantDoc.Status, Is.EqualTo(TenantStatus.Active));
}
```

---

### 7.4 Manual Dev Testing (Curl & Browser Runbook)

```bash
# 1. Trigger Provisioning via Curl:
curl -X POST http://admin.vialiq.localhost/api/v1/super-admin/tenants \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "slug": "biotech-alpha",
    "legalName": "Biotech Alpha Ltd",
    "defaultZoneId": "ZONE_US",
    "adminEmail": "admin@biotech-alpha.com"
  }'

# Response:
# {"jobId":"job_01JCC5N8...","tenantSlug":"biotech-alpha","status":"Queued"}

# 2. Poll progress:
curl http://admin.vialiq.localhost/api/v1/super-admin/tenants/provisioning-jobs/job_01JCC5N8...

# 3. Simulate failure at Step 2 (Keycloak):
curl -X POST http://admin.vialiq.localhost/api/v1/super-admin/tenants \
  -H "X-Simulate-Failure-Step: 2" \
  -H "Content-Type: application/json" \
  -d '{"slug": "fail-test", ...}'
```

---

## 8. Summary of Benefits for Current & Future Products

- **Immune to Timeouts:** Seeding large clinical standards (FTS-001) or multi-product descriptors takes as long as needed without breaking HTTP connections.
- **Zero Overhead in Local Dev:** Runs entirely in-process using .NET `Channels` and the existing Layer 1 MongoDB container.
- **Deterministic Troubleshooting:** If any step fails, the exact error is logged and visible in the UI with instant retry capability.
