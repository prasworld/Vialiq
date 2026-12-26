import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { html } from 'lit';
import type { ICellRendererParams } from 'ag-grid-community';
import { TranslatePipe, TranslationService } from '@vialiq/utilities';
import {
  litCell,
  type ViColDef,
  type ViDataGrid,
  type ViGridOptions,
} from '@vialiq/web-components/data-grid';
import { ContextualPanelService } from '../../services/contextual-panel.service';

interface TenantRecord {
  slug: string;
  name: string;
  authMode: string;
  status: string;
  tier: string;
  replicaHealth: string;
}

@Component({
  selector: 'vi-tenants',
  standalone: true,
  imports: [TranslatePipe],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="tenants-page">
      <!-- Page Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">
            {{ 'SUPER_ADMIN.TENANTS.TITLE' | translate }}
          </h1>
          <p class="page-subtitle">
            {{ 'SUPER_ADMIN.TENANTS.SUBTITLE' | translate }}
          </p>
        </div>
        <vi-button variant="primary">
          <vi-icon
            name="plus"
            slot="icon-start"
            style="--vi-icon-size: 16px"
          ></vi-icon>
          {{ 'SUPER_ADMIN.TENANTS.NEW_TENANT' | translate }}
        </vi-button>
      </div>

      <!-- Filter Toolbar -->
      <div class="filter-toolbar">
        <div class="search-box">
          <vi-icon
            name="search"
            style="--vi-icon-size: 14px; color: var(--vi-text-tertiary)"
          ></vi-icon>
          <vi-input
            size="sm"
            class="filter-search-input"
            [value]="searchQuery()"
            (vi-input-input)="onSearchInput($event)"
            (input)="onSearchInput($event)"
            [placeholder]="'SUPER_ADMIN.TENANTS.SEARCH_PLACEHOLDER' | translate"
            [attr.aria-label]="
              'SUPER_ADMIN.TENANTS.FILTER_ARIA_LABEL' | translate
            "
          ></vi-input>
        </div>
        <div class="filter-selects">
          <vi-select
            size="sm"
            class="filter-select"
            [value]="selectedStatus()"
            (vi-select-change)="onStatusChange($event)"
          >
            <vi-select-option
              value=""
              [label]="'SUPER_ADMIN.TENANTS.FILTER_ALL_STATUS' | translate"
            ></vi-select-option>
            <vi-select-option
              value="Active"
              [label]="'SUPER_ADMIN.TENANTS.STATUS_ACTIVE' | translate"
            ></vi-select-option>
            <vi-select-option
              value="Provisioning"
              [label]="'SUPER_ADMIN.TENANTS.STATUS_PROVISIONING' | translate"
            ></vi-select-option>
          </vi-select>
          <vi-select
            size="sm"
            class="filter-select"
            [value]="selectedTier()"
            (vi-select-change)="onTierChange($event)"
          >
            <vi-select-option
              value=""
              [label]="'SUPER_ADMIN.TENANTS.FILTER_ALL_TIERS' | translate"
            ></vi-select-option>
            <vi-select-option
              value="Enterprise Plus"
              [label]="'SUPER_ADMIN.TIERS.ENTERPRISE_PLUS' | translate"
            ></vi-select-option>
            <vi-select-option
              value="Global Enterprise"
              [label]="'SUPER_ADMIN.TIERS.GLOBAL_ENTERPRISE' | translate"
            ></vi-select-option>
            <vi-select-option
              value="Standard Dedicated"
              [label]="'SUPER_ADMIN.TIERS.STANDARD_DEDICATED' | translate"
            ></vi-select-option>
          </vi-select>
          <vi-button variant="ghost" size="sm" (click)="resetFilters()">
            <vi-icon name="repeat" style="--vi-icon-size: 14px"></vi-icon>
          </vi-button>
        </div>
      </div>

      <!-- Enterprise Data Grid -->
      <vi-data-grid
        #tenantsGrid
        auto-height
        density="comfortable"
        [columnDefs]="columnDefs()"
        [rowData]="filteredTenants()"
        [defaultColDef]="defaultColDef"
        [gridOptions]="gridOptions"
      ></vi-data-grid>
    </div>
  `,
  styles: [
    `
      @use '@vialiq/flux-ui/styles/variables' as tokens;

      .tenants-page {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
      }

      .page-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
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

      /* Filter Toolbar */
      .filter-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
        flex-wrap: wrap;
      }

      .search-box {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        background-color: tokens.$layer-01;
        border: 1px solid tokens.$color-border;
        border-radius: 6px;
        padding: 0 0.75rem;
        width: 320px;
        height: 36px;
      }

      .filter-search-input {
        flex: 1;
        --vi-input-border: none;
        --vi-input-border-width: 0;
        --vi-input-bg: transparent;
        --vi-input-padding: 0;
      }

      .filter-selects {
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }

      .filter-select {
        min-width: 150px;
      }

      :host ::ng-deep {
        .ag-row.selected-row {
          background-color: tokens.$bg-info;
        }

        .tenant-name-stack {
          display: flex;
          flex-direction: column;
          gap: 0.125rem;
          line-height: 1.3;
          padding: 0.35rem 0;
        }

        .tenant-name {
          font-weight: 600;
          color: tokens.$color-foreground;
        }

        .tenant-slug-badge code {
          font-family: tokens.$font-family-mono;
          font-size: 0.75rem;
          color: tokens.$color-primary;
          background-color: var(--vi-bg-info, rgba(59, 130, 246, 0.08));
          padding: 0.0625rem 0.375rem;
          border-radius: 4px;
        }

        .action-buttons-cell {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: tokens.$spacing-xs;
          height: 100%;
        }
      }

      @media (max-width: 1024px) {
        .search-box {
          width: 100%;
        }
      }
    `,
  ],
})
export class TenantsComponent {
  readonly contextualPanel = inject(ContextualPanelService);
  private readonly i18n = inject(TranslationService);
  private readonly tenantsGrid =
    viewChild<ElementRef<ViDataGrid<TenantRecord>>>('tenantsGrid');

  readonly searchQuery = signal('');
  readonly selectedStatus = signal('');
  readonly selectedTier = signal('');

  readonly defaultColDef: ViColDef<TenantRecord> = {
    sortable: true,
    resizable: true,
  };

  readonly gridOptions: ViGridOptions<TenantRecord> = {
    rowHeight: 60,
    suppressCellFocus: true,
    getRowId: (params) => params.data.slug,
    rowClassRules: {
      'selected-row': (params) =>
        this.contextualPanel.currentContext()?.recordId === params.data?.slug,
    },
  };

  readonly columnDefs = computed<ViColDef<TenantRecord>[]>(() => {
    const nameHeader = `${this.i18n.instant('SUPER_ADMIN.TENANTS.COL_NAME')} / ${this.i18n.instant('SUPER_ADMIN.TENANTS.COL_SLUG')}`;
    const tierHeader = this.i18n.instant('SUPER_ADMIN.TENANTS.COL_TIER');
    const healthHeader = this.i18n.instant(
      'SUPER_ADMIN.TENANTS.COL_REPLICA_HEALTH',
    );
    const statusHeader = this.i18n.instant('SUPER_ADMIN.TENANTS.COL_STATUS');
    const actionsHeader = this.i18n.instant('SUPER_ADMIN.TENANTS.COL_ACTIONS');
    const activeLabel = this.i18n.instant('SUPER_ADMIN.TENANTS.STATUS_ACTIVE');
    const provisioningLabel = this.i18n.instant(
      'SUPER_ADMIN.TENANTS.STATUS_PROVISIONING',
    );
    const editLabel = this.i18n.instant('SUPER_ADMIN.TENANTS.ACTION_EDIT');
    const queriesLabel = this.i18n.instant(
      'SUPER_ADMIN.TENANTS.ACTION_QUERIES',
    );
    const auditLabel = this.i18n.instant('SUPER_ADMIN.TENANTS.ACTION_AUDIT');

    return [
      {
        headerName: nameHeader,
        field: 'name',
        flex: 2,
        minWidth: 220,
        cellRenderer: litCell<ICellRendererParams<TenantRecord>>((params) => {
          const tenant = params.data;
          if (!tenant) return html``;
          return html`
            <div class="tenant-name-stack">
              <span class="tenant-name">${tenant.name}</span>
              <span class="tenant-slug-badge"><code>${tenant.slug}</code></span>
            </div>
          `;
        }),
      },
      {
        headerName: tierHeader,
        field: 'tier',
        flex: 1.2,
        minWidth: 160,
        cellRenderer: litCell<ICellRendererParams<TenantRecord>>((params) => {
          const tenant = params.data;
          if (!tenant) return html``;
          return html`
            <vi-tag
              variant=${tenant.tier === 'Enterprise Plus'
                ? 'info'
                : 'secondary'}
              size="sm"
            >
              ${tenant.tier}
            </vi-tag>
          `;
        }),
      },
      {
        headerName: healthHeader,
        field: 'replicaHealth',
        flex: 1.3,
        minWidth: 160,
        cellRenderer: litCell<ICellRendererParams<TenantRecord>>((params) => {
          const tenant = params.data;
          if (!tenant) return html``;
          return html`
            <vi-tag variant="success" size="sm">
              <vi-icon
                name="circle-dot"
                slot="icon-start"
                style="--vi-icon-size: 10px"
              ></vi-icon>
              ${tenant.replicaHealth}
            </vi-tag>
          `;
        }),
      },
      {
        headerName: statusHeader,
        field: 'status',
        flex: 1,
        minWidth: 130,
        cellRenderer: litCell<ICellRendererParams<TenantRecord>>((params) => {
          const tenant = params.data;
          if (!tenant) return html``;
          const isActive = tenant.status === 'Active';
          return html`
            <vi-badge variant=${isActive ? 'success' : 'warning'} dot>
              ${isActive ? activeLabel : provisioningLabel}
            </vi-badge>
          `;
        }),
      },
      {
        headerName: actionsHeader,
        colId: 'actions',
        flex: 2.2,
        minWidth: 250,
        sortable: false,
        cellRenderer: litCell<ICellRendererParams<TenantRecord>>((params) => {
          const tenant = params.data;
          if (!tenant) return html``;
          return html`
            <div class="action-buttons-cell">
              <vi-button
                variant="secondary"
                size="sm"
                @click=${() => this.openEdit(tenant)}
              >
                <vi-icon
                  name="pencil"
                  slot="icon-start"
                  style="--vi-icon-size: 13px"
                ></vi-icon>
                ${editLabel}
              </vi-button>
              <vi-button
                variant="ghost"
                size="sm"
                @click=${() => this.openQueries(tenant)}
              >
                <vi-icon
                  name="query"
                  slot="icon-start"
                  style="--vi-icon-size: 13px"
                ></vi-icon>
                ${queriesLabel}
              </vi-button>
              <vi-button
                variant="ghost"
                size="sm"
                @click=${() => this.openAudit(tenant)}
              >
                <vi-icon
                  name="time-past"
                  slot="icon-start"
                  style="--vi-icon-size: 13px"
                ></vi-icon>
                ${auditLabel}
              </vi-button>
            </div>
          `;
        }),
      },
    ];
  });

  private redrawGridRows(): void {
    this.tenantsGrid()?.nativeElement.gridApi?.redrawRows();
  }

  readonly tenants: TenantRecord[] = [
    {
      slug: 'acme-pharma',
      name: 'Acme Pharmaceuticals',
      authMode: 'Direct',
      status: 'Active',
      tier: 'Enterprise Plus',
      replicaHealth: 'rs0: 3/3 Healthy',
    },
    {
      slug: 'novabio',
      name: 'NovaBio Labs',
      authMode: 'Direct',
      status: 'Active',
      tier: 'Global Enterprise',
      replicaHealth: 'rs0: 3/3 Healthy',
    },
    {
      slug: 'vialiq-dev',
      name: 'Vialiq Development Tenant',
      authMode: 'Direct',
      status: 'Provisioning',
      tier: 'Standard Dedicated',
      replicaHealth: 'rs0: 2/3 Syncing',
    },
  ];

  readonly filteredTenants = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const status = this.selectedStatus();
    const tier = this.selectedTier();

    return this.tenants.filter((tenant) => {
      if (status && tenant.status !== status) return false;
      if (tier && tenant.tier !== tier) return false;
      if (
        query &&
        !tenant.name.toLowerCase().includes(query) &&
        !tenant.slug.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  });

  onSearchInput(event: Event): void {
    const custom = event as CustomEvent<{ value: string }>;
    const input = event.target as HTMLInputElement & { value?: string };
    const query = custom.detail?.value ?? input?.value ?? '';
    this.searchQuery.set(query);
  }

  onStatusChange(event: Event): void {
    const customEvent = event as CustomEvent<{ value: string; label: string }>;
    this.selectedStatus.set(customEvent.detail?.value ?? '');
  }

  onTierChange(event: Event): void {
    const customEvent = event as CustomEvent<{ value: string; label: string }>;
    this.selectedTier.set(customEvent.detail?.value ?? '');
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedStatus.set('');
    this.selectedTier.set('');
  }

  openEdit(tenant: TenantRecord): void {
    const editLabel = this.i18n.instant('SUPER_ADMIN.TENANTS.ACTION_EDIT');
    this.contextualPanel.open({
      mode: 'edit',
      recordId: tenant.slug,
      recordType: 'tenant',
      title: `${editLabel}: ${tenant.name}`,
      subtitle: `${tenant.slug} • ${tenant.tier}`,
      data: {
        name: tenant.name,
        slug: tenant.slug,
        tier: tenant.tier,
        status: tenant.status,
      },
    });
    this.redrawGridRows();
  }

  openQueries(tenant: TenantRecord): void {
    const queriesLabel = this.i18n.instant(
      'SUPER_ADMIN.TENANTS.ACTION_QUERIES',
    );
    this.contextualPanel.open({
      mode: 'queries',
      recordId: tenant.slug,
      recordType: 'tenant',
      title: `${queriesLabel}: ${tenant.name}`,
      subtitle: tenant.slug,
      data: {
        name: tenant.name,
        slug: tenant.slug,
      },
    });
    this.redrawGridRows();
  }

  openAudit(tenant: TenantRecord): void {
    const auditLabel = this.i18n.instant('SUPER_ADMIN.TENANTS.ACTION_AUDIT');
    this.contextualPanel.open({
      mode: 'audit',
      recordId: tenant.slug,
      recordType: 'tenant',
      title: `${auditLabel}: ${tenant.name}`,
      subtitle: `21 CFR Part 11 Ledger • ${tenant.slug}`,
      data: {
        name: tenant.name,
        slug: tenant.slug,
      },
    });
    this.redrawGridRows();
  }
}
