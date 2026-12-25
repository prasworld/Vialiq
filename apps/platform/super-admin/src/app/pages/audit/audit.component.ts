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
  type ControlPlaneAuditDto,
} from '../../services/control-plane-api.service';

interface AuditRecord {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  actionVariant: 'info' | 'success' | 'secondary';
  target: string;
  details: string;
}

@Component({
  selector: 'vi-audit',
  standalone: true,
  imports: [TranslatePipe],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="audit-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">{{ 'SUPER_ADMIN.AUDIT.TITLE' | translate }}</h1>
          <p class="page-subtitle">{{ 'SUPER_ADMIN.AUDIT.SUBTITLE' | translate }}</p>
        </div>
      </div>

      <vi-data-grid
        auto-height
        density="comfortable"
        [columnDefs]="columnDefs()"
        [rowData]="auditRecords()"
        [defaultColDef]="defaultColDef"
        [gridOptions]="gridOptions"
      ></vi-data-grid>
    </div>
  `,
  styles: [`
    @use '@vialiq/flux-ui/styles/variables' as tokens;

    .audit-page {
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
      .audit-timestamp {
        font-size: 0.8125rem;
        color: tokens.$text-tertiary;
        font-family: monospace;
      }
      .actor-cell code {
        font-family: monospace;
        font-size: 0.78125rem;
        color: tokens.$color-primary;
      }
      .target-cell {
        font-weight: 500;
        color: tokens.$color-foreground;
        font-size: 0.8125rem;
      }
      .details-cell {
        font-size: 0.8125rem;
        color: tokens.$text-tertiary;
      }
    }
  `],
})
export class AuditComponent implements OnInit {
  private readonly i18n = inject(TranslationService);
  private readonly api = inject(ControlPlaneApiService);

  readonly auditRecords = signal<AuditRecord[]>([]);

  readonly defaultColDef: ViColDef<AuditRecord> = {
    sortable: true,
    resizable: true,
  };

  readonly gridOptions: ViGridOptions<AuditRecord> = {
    rowHeight: 52,
    suppressCellFocus: true,
    getRowId: (params) => params.data.id,
  };

  ngOnInit(): void {
    this.api.getAuditLogs().subscribe({
      next: (rows) => this.auditRecords.set(rows.map((r) => this.toRecord(r))),
      error: () => this.auditRecords.set([]),
    });
  }

  private toRecord(dto: ControlPlaneAuditDto): AuditRecord {
    const actionVariant = dto.eventType.includes('BOOTSTRAP')
      ? 'info'
      : dto.eventType.includes('ACTIVATED') || dto.eventType.includes('PROVISION')
        ? 'success'
        : 'secondary';

    return {
      id: dto.id,
      timestamp:
        new Date(dto.timestampUtc).toISOString().replace('T', ' ').slice(0, 19) +
        ' UTC',
      actor: dto.actorId,
      action: dto.eventType,
      actionVariant,
      target: dto.targetEntityId,
      details: `${dto.reasonForChange} (${dto.details})`,
    };
  }

  readonly columnDefs = computed<ViColDef<AuditRecord>[]>(() => {
    const colTimestamp = this.i18n.instant('SUPER_ADMIN.AUDIT.COL_TIMESTAMP');
    const colActor = this.i18n.instant('SUPER_ADMIN.AUDIT.COL_ACTOR');
    const colAction = this.i18n.instant('SUPER_ADMIN.AUDIT.COL_ACTION');
    const colTarget = this.i18n.instant('SUPER_ADMIN.AUDIT.COL_TARGET');
    const colDetails = this.i18n.instant('SUPER_ADMIN.AUDIT.COL_DETAILS');

    return [
      {
        headerName: colTimestamp,
        field: 'timestamp',
        flex: 1.5,
        minWidth: 180,
        cellClass: 'audit-timestamp',
      },
      {
        headerName: colActor,
        field: 'actor',
        flex: 1.5,
        minWidth: 160,
        cellRenderer: litCell<ICellRendererParams<AuditRecord>>((params) => {
          const rec = params.data;
          if (!rec) return html``;
          return html`<div class="actor-cell"><code>${rec.actor}</code></div>`;
        }),
      },
      {
        headerName: colAction,
        field: 'action',
        flex: 1.8,
        minWidth: 220,
        cellRenderer: litCell<ICellRendererParams<AuditRecord>>((params) => {
          const rec = params.data;
          if (!rec) return html``;
          return html`
            <vi-tag variant=${rec.actionVariant} size="sm">${rec.action}</vi-tag>
          `;
        }),
      },
      {
        headerName: colTarget,
        field: 'target',
        flex: 1.4,
        minWidth: 160,
        cellClass: 'target-cell',
      },
      {
        headerName: colDetails,
        field: 'details',
        flex: 2.5,
        minWidth: 240,
        cellClass: 'details-cell',
      },
    ];
  });
}
