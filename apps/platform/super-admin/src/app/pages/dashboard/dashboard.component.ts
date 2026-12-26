import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@vialiq/utilities';
import {
  ControlPlaneApiService,
  type ControlPlaneDashboardSummaryDto,
} from '../../services/control-plane-api.service';

@Component({
  selector: 'vi-dashboard',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="dashboard-page">
      <!-- Page Header & Action Controls -->
      <div class="page-header">
        <div>
          <h1 class="page-title">{{ 'SUPER_ADMIN.DASHBOARD.TITLE' | translate }}</h1>
          <p class="page-subtitle">{{ 'SUPER_ADMIN.DASHBOARD.SUBTITLE' | translate }}</p>
        </div>
        <div class="header-actions">
          <vi-badge variant="success" dot class="live-sync-badge">
            {{ 'SUPER_ADMIN.DASHBOARD.LIVE_SYNC' | translate }}
          </vi-badge>
          <vi-select
            size="sm"
            class="time-range-select"
            [value]="selectedTimeRange()"
            (vi-select-change)="onTimeRangeChange($event)"
          >
            <vi-select-option value="24h" [label]="'SUPER_ADMIN.DASHBOARD.TIME_RANGE_24H' | translate"></vi-select-option>
            <vi-select-option value="7d" [label]="'SUPER_ADMIN.DASHBOARD.TIME_RANGE_7D' | translate"></vi-select-option>
            <vi-select-option value="30d" [label]="'SUPER_ADMIN.DASHBOARD.TIME_RANGE_30D' | translate"></vi-select-option>
          </vi-select>
          <vi-button variant="ghost" size="sm" (click)="refreshSummary()">
            <vi-icon name="repeat" style="--vi-icon-size: 14px"></vi-icon>
          </vi-button>
          <vi-button variant="primary" routerLink="/tenants">
            <vi-icon name="plus" slot="icon-start" style="--vi-icon-size: 16px"></vi-icon>
            {{ 'SUPER_ADMIN.DASHBOARD.PROVISION_TENANT' | translate }}
          </vi-button>
        </div>
      </div>

      <!-- Telemetry KPI Cards with SVG Spline Wave Sparklines -->
      <div class="metrics-grid">
        <!-- Metric 1: Active Tenants -->
        <vi-card>
          <div class="metric-card">
            <div class="metric-top">
              <span class="metric-label">{{ 'SUPER_ADMIN.DASHBOARD.ACTIVE_TENANTS' | translate }}</span>
              <vi-tag variant="success" size="sm">{{ 'SUPER_ADMIN.DASHBOARD.ALL_HEALTHY' | translate }}</vi-tag>
            </div>
            <div class="metric-value-row">
              <div class="metric-value">3</div>
              <span class="metric-trend text-success">{{ 'SUPER_ADMIN.DASHBOARD.TREND_POSITIVE' | translate }}</span>
            </div>
            <!-- Spline Sparkline (Emerald) -->
            <div class="sparkline-wrapper">
              <svg viewBox="0 0 100 28" class="sparkline" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="gradEmerald" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#10b981" stop-opacity="0.3" />
                    <stop offset="100%" stop-color="#10b981" stop-opacity="0.0" />
                  </linearGradient>
                </defs>
                <path d="M0,22 Q15,8 30,16 T60,10 T85,18 T100,6 L100,28 L0,28 Z" fill="url(#gradEmerald)" />
                <path d="M0,22 Q15,8 30,16 T60,10 T85,18 T100,6" fill="none" stroke="#10b981" stroke-width="2" stroke-linecap="round" />
              </svg>
            </div>
          </div>
        </vi-card>

        <!-- Metric 2: Platform Operators -->
        <vi-card>
          <div class="metric-card">
            <div class="metric-top">
              <span class="metric-label">{{ 'SUPER_ADMIN.DASHBOARD.PLATFORM_OPERATORS' | translate }}</span>
              <vi-tag variant="info" size="sm">{{ 'SUPER_ADMIN.DASHBOARD.DIRECT_AUTH_MODE' | translate }}</vi-tag>
            </div>
            <div class="metric-value-row">
              <div class="metric-value">{{ summary()?.operatorCount ?? 0 }}</div>
              <span class="metric-subtext">{{ summary()?.alphaStatus ?? ('SUPER_ADMIN.DASHBOARD.SUBTEXT_OPERATORS' | translate) }}</span>
            </div>
            <!-- Spline Sparkline (Azure) -->
            <div class="sparkline-wrapper">
              <svg viewBox="0 0 100 28" class="sparkline" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="gradAzure" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.3" />
                    <stop offset="100%" stop-color="#3b82f6" stop-opacity="0.0" />
                  </linearGradient>
                </defs>
                <path d="M0,18 Q20,12 40,16 T70,14 T100,12 L100,28 L0,28 Z" fill="url(#gradAzure)" />
                <path d="M0,18 Q20,12 40,16 T70,14 T100,12" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" />
              </svg>
            </div>
          </div>
        </vi-card>

        <!-- Metric 3: Registered Products -->
        <vi-card>
          <div class="metric-card">
            <div class="metric-top">
              <span class="metric-label">{{ 'SUPER_ADMIN.DASHBOARD.REGISTERED_PRODUCTS' | translate }}</span>
              <vi-tag variant="secondary" size="sm">{{ 'SUPER_ADMIN.DASHBOARD.CATALOG_READY' | translate }}</vi-tag>
            </div>
            <div class="metric-value-row">
              <div class="metric-value">4</div>
              <span class="metric-subtext">EDC, CTMS, eTMF, RTSM</span>
            </div>
            <!-- Spline Sparkline (Violet) -->
            <div class="sparkline-wrapper">
              <svg viewBox="0 0 100 28" class="sparkline" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="gradViolet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.3" />
                    <stop offset="100%" stop-color="#8b5cf6" stop-opacity="0.0" />
                  </linearGradient>
                </defs>
                <path d="M0,24 Q25,18 50,20 T75,12 T100,8 L100,28 L0,28 Z" fill="url(#gradViolet)" />
                <path d="M0,24 Q25,18 50,20 T75,12 T100,8" fill="none" stroke="#8b5cf6" stroke-width="2" stroke-linecap="round" />
              </svg>
            </div>
          </div>
        </vi-card>

        <!-- Metric 4: GxP Ledger Integrity -->
        <vi-card>
          <div class="metric-card">
            <div class="metric-top">
              <span class="metric-label">{{ 'SUPER_ADMIN.DASHBOARD.INTEGRITY_LEDGER' | translate }}</span>
              <vi-tag variant="success" size="sm">{{ 'SUPER_ADMIN.DASHBOARD.ZERO_TAMPER' | translate }}</vi-tag>
            </div>
            <div class="metric-value-row">
              <div class="metric-value">100%</div>
              <span class="metric-subtext">{{ 'SUPER_ADMIN.DASHBOARD.SUBTEXT_INTEGRITY' | translate }}</span>
            </div>
            <!-- Spline Sparkline (Cyan) -->
            <div class="sparkline-wrapper">
              <svg viewBox="0 0 100 28" class="sparkline" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="gradCyan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#06b6d4" stop-opacity="0.3" />
                    <stop offset="100%" stop-color="#06b6d4" stop-opacity="0.0" />
                  </linearGradient>
                </defs>
                <path d="M0,14 Q30,12 60,14 T100,10 L100,28 L0,28 Z" fill="url(#gradCyan)" />
                <path d="M0,14 Q30,12 60,14 T100,10" fill="none" stroke="#06b6d4" stroke-width="2" stroke-linecap="round" />
              </svg>
            </div>
          </div>
        </vi-card>
      </div>

      <!-- Infrastructure Quorum & Verification Status Card -->
      <vi-card>
        <div class="status-card-content">
          <h3 class="status-card-title">{{ 'SUPER_ADMIN.DASHBOARD.SYSTEM_HEALTH_TITLE' | translate }}</h3>
          <div class="status-rows">
            <div class="status-row">
              <div class="status-info">
                <vi-icon name="circle-dot" style="--vi-icon-size: 14px; color: var(--vi-color-success, #10b981)"></vi-icon>
                <span class="status-name">{{ 'SUPER_ADMIN.DASHBOARD.REPLICA_QUORUM' | translate }}</span>
              </div>
              <vi-tag variant="success" size="sm">{{ 'SUPER_ADMIN.DASHBOARD.REPLICA_QUORUM_OK' | translate }}</vi-tag>
            </div>

            <div class="status-row">
              <div class="status-info">
                <vi-icon name="circle-dot" style="--vi-icon-size: 14px; color: var(--vi-color-success, #10b981)"></vi-icon>
                <span class="status-name">{{ 'SUPER_ADMIN.DASHBOARD.AUTH_GATEWAY' | translate }}</span>
              </div>
              <vi-tag variant="success" size="sm">{{ 'SUPER_ADMIN.DASHBOARD.AUTH_GATEWAY_OK' | translate }}</vi-tag>
            </div>

            <div class="status-row">
              <div class="status-info">
                <vi-icon name="lock" style="--vi-icon-size: 14px; color: var(--vi-color-primary, #3b82f6)"></vi-icon>
                <span class="status-name">{{ 'SUPER_ADMIN.DASHBOARD.ENCRYPTION_STATUS' | translate }}</span>
              </div>
              <vi-tag variant="info" size="sm">{{ 'SUPER_ADMIN.DASHBOARD.ENCRYPTION_STATUS_OK' | translate }}</vi-tag>
            </div>
          </div>
        </div>
      </vi-card>

      <!-- Welcome Alert -->
      <vi-alert variant="info">
        {{ 'SUPER_ADMIN.DASHBOARD.WELCOME_ALERT' | translate }}
      </vi-alert>
    </div>
  `,
  styles: [`
    @use '@vialiq/flux-ui/styles/variables' as tokens;

    .dashboard-page {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: tokens.$spacing-md;
    }

    .page-title {
      font-size: 1.5rem;
      font-weight: 700;
      color: tokens.$color-foreground;
      margin: 0;
      letter-spacing: -0.02em;
    }

    .page-subtitle {
      font-size: 0.875rem;
      color: tokens.$text-tertiary;
      margin: 0.25rem 0 0 0;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: tokens.$spacing-sm;
      flex-wrap: wrap;
    }

    .live-sync-badge {
      font-size: 0.75rem;
    }

    .time-range-select {
      min-width: 140px;
    }

    /* Telemetry Metrics Grid */
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1rem;
    }

    .metric-card {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 1.25rem;
      background: tokens.$color-background;
      position: relative;
      overflow: hidden;
    }

    .metric-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .metric-label {
      font-size: 0.8125rem;
      color: tokens.$text-tertiary;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .metric-value-row {
      display: flex;
      align-items: baseline;
      gap: 0.5rem;
    }

    .metric-value {
      font-size: 2rem;
      font-weight: 800;
      color: tokens.$color-foreground;
      line-height: 1;
      letter-spacing: -0.02em;
    }

    .metric-trend {
      font-size: 0.75rem;
      font-weight: 600;

      &.text-success {
        color: tokens.$color-success;
      }
    }

    .metric-subtext {
      font-size: 0.75rem;
      color: tokens.$text-tertiary;
    }

    /* Spline Sparkline */
    .sparkline-wrapper {
      height: 36px;
      margin-top: 0.25rem;
      position: relative;
    }

    .sparkline {
      width: 100%;
      height: 100%;
      display: block;
    }

    /* Infrastructure Quorum Card */
    .status-card-content {
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .status-card-title {
      margin: 0;
      font-size: 0.95rem;
      font-weight: 700;
      color: tokens.$color-foreground;
    }

    .status-rows {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .status-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.625rem 0.875rem;
      border-radius: tokens.$border-radius-md;
      background: tokens.$layer-02;
      border: 1px solid tokens.$color-border;
    }

    .status-info {
      display: flex;
      align-items: center;
      gap: tokens.$spacing-xs;
    }

    .status-name {
      font-size: 0.8125rem;
      font-weight: 600;
      color: tokens.$color-foreground;
    }

    @media (max-width: 1024px) {
      .metrics-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 640px) {
      .metrics-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ControlPlaneApiService);

  readonly selectedTimeRange = signal('24h');
  readonly summary = signal<ControlPlaneDashboardSummaryDto | null>(null);

  ngOnInit(): void {
    this.refreshSummary();
  }

  refreshSummary(): void {
    this.api.getDashboardSummary().subscribe({
      next: (data) => this.summary.set(data),
      error: () => this.summary.set(null),
    });
  }

  onTimeRangeChange(event: Event): void {
    const customEvent = event as CustomEvent<{ value: string; label: string }>;
    if (customEvent.detail?.value) {
      this.selectedTimeRange.set(customEvent.detail.value);
    }
  }
}
