import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { html } from 'lit';
import type { ICellRendererParams } from 'ag-grid-community';
import { TranslatePipe, TranslationService } from '@vialiq/utilities';
import {
  litCell,
  type ViColDef,
  type ViGridOptions,
} from '@vialiq/web-components/data-grid';
import {
  ControlPlaneApiService,
  type PlatformOperatorDto,
} from '../../services/control-plane-api.service';

interface OperatorRecord {
  id: string;
  email: string;
  initial: string;
  displayName: string;
  role: string;
  authMethod: string;
  status: string;
  statusVariant: 'success' | 'warning' | 'danger' | 'neutral';
  createdAtUtc: string;
}

@Component({
  selector: 'vi-operators',
  standalone: true,
  imports: [TranslatePipe],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="operators-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">
            {{ 'SUPER_ADMIN.OPERATORS.TITLE' | translate }}
          </h1>
          <p class="page-subtitle">
            {{ 'SUPER_ADMIN.OPERATORS.SUBTITLE' | translate }}
          </p>
        </div>
        <vi-button variant="primary">
          <vi-icon
            name="plus"
            slot="icon-start"
            style="--vi-icon-size: 16px"
          ></vi-icon>
          {{ 'SUPER_ADMIN.OPERATORS.INVITE_OPERATOR' | translate }}
        </vi-button>
      </div>

      <vi-data-grid
        auto-height
        density="comfortable"
        [columnDefs]="columnDefs()"
        [rowData]="operators()"
        [defaultColDef]="defaultColDef"
        [gridOptions]="gridOptions"
      ></vi-data-grid>
    </div>
  `,
  styles: [
    `
      @use '@vialiq/flux-ui/styles/variables' as tokens;

      .operators-page {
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

      :host ::ng-deep {
        .operator-profile-cell {
          display: flex;
          align-items: center;
          gap: tokens.$spacing-sm;
          line-height: 1.3;
          padding: 0.35rem 0;
        }
        .operator-avatar {
          width: 28px;
          height: 28px;
          border-radius: tokens.$border-radius-full;
          background: tokens.$color-primary;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.75rem;
          font-weight: 700;
          flex-shrink: 0;
        }
        .sub-text {
          font-size: 0.75rem;
          color: tokens.$text-tertiary;
        }
        .text-right-cell {
          text-align: right;
          width: 100%;
        }
      }
    `,
  ],
})
export class OperatorsComponent implements OnInit {
  private readonly i18n = inject(TranslationService);
  private readonly api = inject(ControlPlaneApiService);

  readonly operators = signal<OperatorRecord[]>([]);

  readonly defaultColDef: ViColDef<OperatorRecord> = {
    sortable: true,
    resizable: true,
  };

  readonly gridOptions: ViGridOptions<OperatorRecord> = {
    rowHeight: 58,
    suppressCellFocus: true,
    getRowId: (params) => params.data.id,
  };

  ngOnInit(): void {
    this.api.getOperators().subscribe({
      next: (rows) => this.operators.set(rows.map((r) => this.toRecord(r))),
      error: () => this.operators.set([]),
    });
  }

  private toRecord(dto: PlatformOperatorDto): OperatorRecord {
    const initial = (dto.displayName || dto.email || 'A')
      .trim()
      .charAt(0)
      .toUpperCase();
    const statusVariant =
      dto.status === 'ACTIVE'
        ? 'success'
        : dto.status === 'PENDING_ACTIVATION'
          ? 'warning'
          : dto.status === 'SUSPENDED'
            ? 'danger'
            : 'neutral';
    const authMethod = dto.mfaRequired
      ? dto.mfaEnrolled
        ? 'OIDC + MFA Enrolled'
        : 'OIDC + MFA Required'
      : 'OIDC';

    return {
      id: dto.id,
      email: dto.email,
      initial,
      displayName: dto.displayName,
      role: dto.role,
      authMethod,
      status: dto.status,
      statusVariant,
      createdAtUtc: new Date(dto.createdAtUtc).toISOString().replace('T', ' ').slice(0, 16) + ' UTC',
    };
  }

  readonly columnDefs = computed<ViColDef<OperatorRecord>[]>(() => {
    const colOperator = this.i18n.instant('SUPER_ADMIN.OPERATORS.COL_OPERATOR');
    const colRole = this.i18n.instant('SUPER_ADMIN.OPERATORS.COL_ROLE');
    const colAuth = this.i18n.instant('SUPER_ADMIN.OPERATORS.COL_AUTH_METHOD');
    const colStatus = this.i18n.instant('SUPER_ADMIN.OPERATORS.COL_STATUS');
    const colLastActive = this.i18n.instant(
      'SUPER_ADMIN.OPERATORS.COL_LAST_ACTIVE',
    );

    return [
      {
        headerName: colOperator,
        field: 'email',
        flex: 2.5,
        minWidth: 240,
        cellRenderer: litCell<ICellRendererParams<OperatorRecord>>((params) => {
          const op = params.data;
          if (!op) return html``;
          return html`
            <div class="operator-profile-cell">
              <div class="operator-avatar">${op.initial}</div>
              <div>
                <strong>${op.email}</strong>
                <div class="sub-text">${op.displayName}</div>
              </div>
            </div>
          `;
        }),
      },
      {
        headerName: colRole,
        field: 'role',
        flex: 1.3,
        minWidth: 150,
        cellRenderer: litCell<ICellRendererParams<OperatorRecord>>((params) => {
          const op = params.data;
          if (!op) return html``;
          return html`
            <vi-tag variant="info" size="sm">${op.role}</vi-tag>
          `;
        }),
      },
      {
        headerName: colAuth,
        field: 'authMethod',
        flex: 1.5,
        minWidth: 160,
      },
      {
        headerName: colStatus,
        field: 'status',
        flex: 1.2,
        minWidth: 150,
        cellRenderer: litCell<ICellRendererParams<OperatorRecord>>((params) => {
          const op = params.data;
          if (!op) return html``;
          return html`
            <vi-badge variant=${op.statusVariant} dot>${op.status}</vi-badge>
          `;
        }),
      },
      {
        headerName: colLastActive,
        field: 'createdAtUtc',
        flex: 1.5,
        minWidth: 160,
        cellClass: 'text-right-cell',
      },
    ];
  });
}
