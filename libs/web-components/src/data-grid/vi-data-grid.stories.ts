import type { Meta, StoryObj } from '@storybook/web-components';
import { html } from 'lit';
import '../badge/vi-badge.js';
import '../button/vi-button.js';
import '../input/vi-input.js';
import '../spin/vi-spin.js';
import '../tag/vi-tag.js';
import './index.js';
import {
  litCell,
  type IDatasource,
  type IGetRowsParams,
  type ViColDef,
  type ViDataGrid,
  type ViGridOptions,
} from './index.js';

interface StudyRow {
  code: string;
  title: string;
  sponsor: string;
  phase: string;
  status: 'Active' | 'Enrolling' | 'Completed';
  subjects: number;
  sites: number;
}

const sampleRows: StudyRow[] = [
  {
    code: 'ONCO-301',
    title: 'Phase III Adaptive Oncology Basket',
    sponsor: 'Acme Pharmaceuticals',
    phase: 'Phase III',
    status: 'Active',
    subjects: 1240,
    sites: 48,
  },
  {
    code: 'CARD-204',
    title: 'Global Cardiovascular Outcomes Registry',
    sponsor: 'NovaBio Labs',
    phase: 'Phase II',
    status: 'Enrolling',
    subjects: 480,
    sites: 22,
  },
  {
    code: 'NEURO-102',
    title: 'CNS Biomarker Extension Study',
    sponsor: 'Acme Pharmaceuticals',
    phase: 'Phase I/II',
    status: 'Completed',
    subjects: 165,
    sites: 11,
  },
  {
    code: 'IMM-410',
    title: 'Autoimmune Long-Term Safety Cohort',
    sponsor: 'Helios Biotech',
    phase: 'Phase III',
    status: 'Active',
    subjects: 890,
    sites: 34,
  },
  {
    code: 'DERM-118',
    title: 'Topical Biologics Dose Ranging Trial',
    sponsor: 'NovaBio Labs',
    phase: 'Phase II',
    status: 'Enrolling',
    subjects: 310,
    sites: 16,
  },
  {
    code: 'RESP-209',
    title: 'Pulmonary Fibrosis Longitudinal Study',
    sponsor: 'Vialiq Research',
    phase: 'Phase III',
    status: 'Active',
    subjects: 640,
    sites: 29,
  },
];

const columns: ViColDef<StudyRow>[] = [
  { field: 'code', headerName: 'Study Code', width: 140, lockVisible: true },
  { field: 'title', headerName: 'Protocol Title', flex: 1.8, minWidth: 240 },
  {
    field: 'sponsor',
    headerName: 'Sponsor',
    width: 180,
    hide: true,
  },
  {
    field: 'phase',
    headerName: 'Phase',
    width: 130,
    cellRenderer: litCell(
      (p) => html`<vi-tag variant="info" size="sm">${p.value}</vi-tag>`,
    ),
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 140,
    cellRenderer: litCell((p) => {
      const variant =
        p.value === 'Active'
          ? 'success'
          : p.value === 'Enrolling'
            ? 'warning'
            : 'neutral';
      return html`<vi-badge variant=${variant} dot>${p.value}</vi-badge>`;
    }),
  },
  {
    field: 'subjects',
    headerName: 'Enrolled',
    width: 120,
    type: 'numericColumn',
  },
  {
    field: 'sites',
    headerName: 'Sites',
    width: 100,
    type: 'numericColumn',
    editable: true,
  },
];

const meta: Meta = {
  title: 'Components/DataGrid',
  component: 'vi-data-grid',
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  argTypes: {
    gridTheme: {
      control: 'radio',
      options: ['alpine', 'material'],
    },
    colorScheme: {
      control: 'radio',
      options: ['auto', 'light', 'dark'],
    },
    density: {
      control: 'radio',
      options: ['compact', 'default', 'comfortable'],
    },
    autoHeight: { control: 'boolean' },
    showToolbar: { control: 'boolean' },
    loading: { control: 'boolean' },
    pagination: { control: 'boolean' },
    rowModelType: {
      control: 'radio',
      options: ['clientSide', 'infinite'],
    },
  },
};

export default meta;
type Story = StoryObj;

export const DefaultWithToolbar: Story = {
  args: {
    gridTheme: 'alpine',
    colorScheme: 'auto',
    density: 'default',
    autoHeight: true,
    showToolbar: true,
    loading: false,
    pagination: false,
  },
  render: (args) => html`
    <vi-data-grid
      grid-theme=${args['gridTheme']}
      color-scheme=${args['colorScheme']}
      density=${args['density']}
      ?auto-height=${args['autoHeight']}
      ?show-toolbar=${args['showToolbar']}
      ?loading=${args['loading']}
      ?pagination=${args['pagination']}
      .columnDefs=${columns}
      .rowData=${sampleRows}
    ></vi-data-grid>
  `,
};

export const CompactDenseTable: Story = {
  render: () => html`
    <vi-data-grid
      density="compact"
      auto-height
      show-toolbar
      .columnDefs=${columns}
      .rowData=${sampleRows}
    ></vi-data-grid>
  `,
};

export const QuickFilterToolbarAndSelection: Story = {
  render: () => {
    const gridOptions: ViGridOptions<StudyRow> = {
      rowSelection: { mode: 'multiRow' },
    };

    const onSearch = (e: Event) => {
      const target = e.target as HTMLElement & { value?: string };
      const grid = target.closest('vi-data-grid') as ViDataGrid<StudyRow> | null;
      grid?.gridApi?.setGridOption('quickFilterText', target.value ?? '');
    };

    const onSelectionChange = (e: CustomEvent<{ selectedRows: StudyRow[] }>) => {
      const host = e.target as HTMLElement;
      const counter = host.parentElement?.querySelector('.selection-readout');
      if (counter) {
        counter.textContent = `Selected rows: ${e.detail.selectedRows.length}`;
      }
    };

    return html`
      <div style="display: flex; flex-direction: column; gap: 12px;">
        <div
          class="selection-readout"
          style="font-size: 13px; color: var(--vi-text-secondary, #4b5563);"
        >
          Selected rows: 0
        </div>
        <vi-data-grid
          auto-height
          show-toolbar
          .columnDefs=${columns}
          .rowData=${sampleRows}
          .gridOptions=${gridOptions}
          @vi-grid-selection-change=${onSelectionChange}
        >
          <vi-input
            slot="toolbar-start"
            size="sm"
            placeholder="Quick filter studies..."
            @vi-input-input=${onSearch}
            @input=${onSearch}
          ></vi-input>
        </vi-data-grid>
      </div>
    `;
  },
};

export const PaginationAndLoading: Story = {
  render: () => {
    const toggleLoading = (e: Event) => {
      const btn = e.target as HTMLElement;
      const grid = btn.closest('div')?.parentElement?.querySelector(
        'vi-data-grid',
      ) as ViDataGrid<StudyRow> | null;
      if (grid) {
        grid.loading = !grid.loading;
      }
    };

    return html`
      <div style="display: flex; flex-direction: column; gap: 12px;">
        <div>
          <vi-button size="sm" variant="secondary" @click=${toggleLoading}>
            Toggle Loading Overlay
          </vi-button>
        </div>
        <vi-data-grid
          style="--vi-data-grid-height: 300px;"
          show-toolbar
          pagination
          pagination-page-size="3"
          .columnDefs=${columns}
          .rowData=${sampleRows}
        ></vi-data-grid>
      </div>
    `;
  },
};

// ── Infinite Loading Datasets & Helpers ───────────────────────────────────────

interface InfiniteSubjectRow {
  subjectId: string;
  site: string;
  cohort: 'Oncology' | 'Cardiology' | 'Immunology' | 'Neurology';
  visit: 'Screening' | 'Baseline' | 'Week 12' | 'Follow-up';
  status: 'Enrolled' | 'Active' | 'Completed';
  score: number;
}

const COHORTS: InfiniteSubjectRow['cohort'][] = [
  'Oncology',
  'Cardiology',
  'Immunology',
  'Neurology',
];
const VISITS: InfiniteSubjectRow['visit'][] = [
  'Screening',
  'Baseline',
  'Week 12',
  'Follow-up',
];
const SUBJECT_STATUSES: InfiniteSubjectRow['status'][] = [
  'Enrolled',
  'Active',
  'Completed',
];

function createInfiniteDataset(count: number): InfiniteSubjectRow[] {
  return Array.from({ length: count }, (_, index) => {
    const idNum = String(index + 1).padStart(5, '0');
    const siteNum = String((index % 24) + 101);
    return {
      subjectId: `SUBJ-${idNum}`,
      site: `Site-${siteNum}`,
      cohort: COHORTS[index % COHORTS.length],
      visit: VISITS[index % VISITS.length],
      status: SUBJECT_STATUSES[index % SUBJECT_STATUSES.length],
      score: ((index * 17 + 23) % 100) + 1,
    };
  });
}

const DATASET_5000 = createInfiniteDataset(5000);
const DATASET_230 = createInfiniteDataset(230);

const infiniteColumns: ViColDef<InfiniteSubjectRow>[] = [
  {
    field: 'subjectId',
    headerName: 'Subject ID',
    width: 155,
    lockVisible: true,
    filter: 'agTextColumnFilter',
    cellRenderer: litCell((p) => {
      if (!p.data) {
        return html`
          <span
            style="display: inline-flex; align-items: center; gap: 6px; color: var(--vi-text-secondary, #6b7280);"
          >
            <vi-spin size="sm"></vi-spin>
            Loading…
          </span>
        `;
      }
      return html`<strong>${p.value}</strong>`;
    }),
  },
  {
    field: 'site',
    headerName: 'Clinical Site',
    width: 130,
    filter: 'agTextColumnFilter',
  },
  {
    field: 'cohort',
    headerName: 'Cohort',
    width: 150,
    filter: 'agTextColumnFilter',
    cellRenderer: litCell((p) =>
      p.data
        ? html`<vi-tag variant="info" size="sm">${p.value}</vi-tag>`
        : html`<span style="color: var(--vi-text-tertiary, #9ca3af);">—</span>`,
    ),
  },
  {
    field: 'visit',
    headerName: 'Visit Window',
    width: 140,
    filter: 'agTextColumnFilter',
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 140,
    filter: 'agTextColumnFilter',
    cellRenderer: litCell((p) => {
      if (!p.data) {
        return html`<span style="color: var(--vi-text-tertiary, #9ca3af);">—</span>`;
      }
      const variant =
        p.value === 'Active'
          ? 'success'
          : p.value === 'Enrolled'
            ? 'warning'
            : 'neutral';
      return html`<vi-badge variant=${variant} dot>${p.value}</vi-badge>`;
    }),
  },
  {
    field: 'score',
    headerName: 'Risk Index',
    width: 130,
    type: 'numericColumn',
    filter: 'agNumberColumnFilter',
  },
];

function applyTextFilter(
  cellValue: unknown,
  condition: Record<string, unknown>,
): boolean {
  const haystack = String(cellValue ?? '').toLowerCase();
  const needle = String(condition['filter'] ?? '').toLowerCase();
  const op = String(condition['type'] ?? 'contains');
  if (!needle) return true;
  if (op === 'equals') return haystack === needle;
  if (op === 'notEqual') return haystack !== needle;
  if (op === 'startsWith') return haystack.startsWith(needle);
  if (op === 'endsWith') return haystack.endsWith(needle);
  if (op === 'notContains') return !haystack.includes(needle);
  return haystack.includes(needle);
}

function applyNumberFilter(
  cellValue: unknown,
  condition: Record<string, unknown>,
): boolean {
  const num = Number(cellValue);
  const target = Number(condition['filter']);
  const op = String(condition['type'] ?? 'equals');
  if (Number.isNaN(target)) return true;
  if (op === 'greaterThan') return num > target;
  if (op === 'greaterThanOrEqual') return num >= target;
  if (op === 'lessThan') return num < target;
  if (op === 'lessThanOrEqual') return num <= target;
  if (op === 'notEqual') return num !== target;
  return num === target;
}

function queryInfiniteDataset(
  rows: readonly InfiniteSubjectRow[],
  params: IGetRowsParams,
  cohortFilter: InfiniteSubjectRow['cohort'] | 'All' = 'All',
): { slice: InfiniteSubjectRow[]; totalCount: number } {
  let result =
    cohortFilter === 'All'
      ? [...rows]
      : rows.filter((row) => row.cohort === cohortFilter);

  const filterModel = (params.filterModel ?? {}) as Record<
    string,
    Record<string, unknown>
  >;

  for (const [field, model] of Object.entries(filterModel)) {
    const key = field as keyof InfiniteSubjectRow;
    const conditions = Array.isArray(model['conditions'])
      ? (model['conditions'] as Record<string, unknown>[])
      : [model];
    const joinOperator = String(model['operator'] ?? 'AND');

    result = result.filter((row) => {
      const value = row[key];
      const matches = (cond: Record<string, unknown>) =>
        model['filterType'] === 'number'
          ? applyNumberFilter(value, cond)
          : applyTextFilter(value, cond);

      return joinOperator === 'OR'
        ? conditions.some(matches)
        : conditions.every(matches);
    });
  }

  if (params.sortModel.length > 0) {
    result.sort((a, b) => {
      for (const { colId, sort } of params.sortModel) {
        const key = colId as keyof InfiniteSubjectRow;
        const left = a[key];
        const right = b[key];
        const cmp =
          typeof left === 'number' && typeof right === 'number'
            ? left - right
            : String(left).localeCompare(String(right));
        if (cmp !== 0) {
          return sort === 'desc' ? -cmp : cmp;
        }
      }
      return 0;
    });
  }

  return {
    slice: result.slice(params.startRow, params.endRow),
    totalCount: result.length,
  };
}

function findDemoElements(trigger: EventTarget | null): {
  root: HTMLElement | null;
  grid: ViDataGrid<InfiniteSubjectRow> | null;
  readout: HTMLElement | null;
} {
  const el = trigger as HTMLElement | null;
  const root = el?.closest('.vi-infinite-demo') as HTMLElement | null;
  return {
    root,
    grid: root?.querySelector('vi-data-grid') as ViDataGrid<InfiniteSubjectRow> | null,
    readout: root?.querySelector('.infinite-readout') as HTMLElement | null,
  };
}

export const InfiniteScrollingSimulatedServer: Story = {
  render: () => {
    let requestCount = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();

    const updateReadout = (
      gridEl: Element | null,
      startRow: number,
      endRow: number,
      total: number,
    ) => {
      const readout = gridEl
        ?.closest('.vi-infinite-demo')
        ?.querySelector('.infinite-readout');
      const grid = gridEl as ViDataGrid<InfiniteSubjectRow> | null;
      if (readout) {
        readout.textContent = `Requests: ${requestCount} | Last block: ${startRow}–${endRow} of ${total.toLocaleString()} | Displayed rows: ${grid?.gridApi?.getDisplayedRowCount() ?? 0}`;
      }
    };

    let boundGridEl: HTMLElement | null = null;

    const datasource: IDatasource = {
      rowCount: DATASET_5000.length,
      getRows: (params) => {
        requestCount += 1;
        const currentReq = requestCount;
        const timer = setTimeout(() => {
          timers.delete(timer);
          const { slice, totalCount } = queryInfiniteDataset(
            DATASET_5000,
            params,
          );
          params.successCallback(slice, totalCount);
          queueMicrotask(() => {
            if (currentReq >= requestCount - 1) {
              updateReadout(boundGridEl, params.startRow, params.endRow, totalCount);
            }
          });
        }, 320);
        timers.add(timer);
      },
      destroy: () => {
        timers.forEach((t) => clearTimeout(t));
        timers.clear();
      },
    };

    const gridOptions: ViGridOptions<InfiniteSubjectRow> = {
      cacheBlockSize: 50,
      cacheOverflowSize: 2,
      maxConcurrentDatasourceRequests: 2,
      infiniteInitialRowCount: 50,
      maxBlocksInCache: 10,
      defaultColDef: { filter: false, sortable: true },
    };

    const onReady = (e: CustomEvent) => {
      boundGridEl = e.target as HTMLElement;
    };

    const onRefreshCache = (e: Event) => {
      const { grid } = findDemoElements(e.target);
      grid?.gridApi?.refreshInfiniteCache();
    };

    const onPurgeCache = (e: Event) => {
      const { grid } = findDemoElements(e.target);
      grid?.gridApi?.purgeInfiniteCache();
    };

    return html`
      <div
        class="vi-infinite-demo"
        style="display: flex; flex-direction: column; gap: 12px;"
      >
        <div
          class="infinite-readout"
          style="font-size: 13px; color: var(--vi-text-secondary, #4b5563);"
        >
          Initializing 5,000-row virtual datasource…
        </div>
        <vi-data-grid
          style="--vi-data-grid-height: 420px;"
          show-toolbar
          row-model-type="infinite"
          .columnDefs=${infiniteColumns}
          .datasource=${datasource}
          .gridOptions=${gridOptions}
          @vi-grid-ready=${onReady}
        >
          <div slot="toolbar-start" style="display: flex; gap: 8px;">
            <vi-button size="sm" variant="secondary" @click=${onRefreshCache}>
              Refresh Cache
            </vi-button>
            <vi-button size="sm" variant="ghost" @click=${onPurgeCache}>
              Purge Cache
            </vi-button>
          </div>
        </vi-data-grid>
      </div>
    `;
  },
};

export const InfiniteScrollingUnknownTotal: Story = {
  render: () => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let boundGridEl: HTMLElement | null = null;

    const datasource: IDatasource = {
      getRows: (params) => {
        const timer = setTimeout(() => {
          timers.delete(timer);
          const { slice, totalCount } = queryInfiniteDataset(DATASET_230, params);
          const reachedEnd =
            params.endRow >= totalCount || slice.length < params.endRow - params.startRow;
          const lastRow = reachedEnd ? totalCount : undefined;
          params.successCallback(slice, lastRow);

          queueMicrotask(() => {
            const readout = boundGridEl
              ?.closest('.vi-infinite-demo')
              ?.querySelector('.infinite-readout');
            const grid = boundGridEl as ViDataGrid<InfiniteSubjectRow> | null;
            if (readout) {
              readout.textContent = reachedEnd
                ? `Reached end of stream! Total discovered: ${totalCount} rows (Displayed: ${grid?.gridApi?.getDisplayedRowCount() ?? totalCount})`
                : `Fetched ${params.startRow}–${params.startRow + slice.length} (total still unknown) | Displayed rows: ${grid?.gridApi?.getDisplayedRowCount() ?? 0}`;
            }
          });
        }, 280);
        timers.add(timer);
      },
      destroy: () => {
        timers.forEach((t) => clearTimeout(t));
        timers.clear();
      },
    };

    const gridOptions: ViGridOptions<InfiniteSubjectRow> = {
      cacheBlockSize: 35,
      cacheOverflowSize: 1,
      infiniteInitialRowCount: 35,
      maxConcurrentDatasourceRequests: 1,
      defaultColDef: { filter: false, sortable: false },
    };

    return html`
      <div
        class="vi-infinite-demo"
        style="display: flex; flex-direction: column; gap: 12px;"
      >
        <div
          class="infinite-readout"
          style="font-size: 13px; color: var(--vi-text-secondary, #4b5563);"
        >
          Scroll down to discover the true end of the 230-row cursor stream…
        </div>
        <vi-data-grid
          style="--vi-data-grid-height: 380px;"
          show-toolbar
          row-model-type="infinite"
          .columnDefs=${infiniteColumns}
          .datasource=${datasource}
          .gridOptions=${gridOptions}
          @vi-grid-ready=${(e: CustomEvent) => {
            boundGridEl = e.target as HTMLElement;
          }}
        ></vi-data-grid>
      </div>
    `;
  },
};

export const InfiniteScrollingWithServerSortAndFilter: Story = {
  render: () => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let activeCohort: InfiniteSubjectRow['cohort'] | 'All' = 'All';
    let boundGridEl: HTMLElement | null = null;

    const datasource: IDatasource = {
      getRows: (params) => {
        const timer = setTimeout(() => {
          timers.delete(timer);
          const { slice, totalCount } = queryInfiniteDataset(
            DATASET_5000,
            params,
            activeCohort,
          );
          params.successCallback(slice, totalCount);

          queueMicrotask(() => {
            const readout = boundGridEl
              ?.closest('.vi-infinite-demo')
              ?.querySelector('.infinite-readout');
            const sortSummary =
              params.sortModel.length > 0
                ? params.sortModel.map((s) => `${s.colId}:${s.sort}`).join(', ')
                : 'none';
            const filterCount = Object.keys(params.filterModel ?? {}).length;
            if (readout) {
              readout.textContent = `Cohort: ${activeCohort} | Matching rows: ${totalCount.toLocaleString()} | Sort: ${sortSummary} | Column filters: ${filterCount}`;
            }
          });
        }, 250);
        timers.add(timer);
      },
      destroy: () => {
        timers.forEach((t) => clearTimeout(t));
        timers.clear();
      },
    };

    const gridOptions: ViGridOptions<InfiniteSubjectRow> = {
      cacheBlockSize: 50,
      cacheOverflowSize: 2,
      infiniteInitialRowCount: 50,
      defaultColDef: {
        sortable: true,
        filter: true,
        floatingFilter: true,
      },
    };

    const setCohort = (
      cohort: InfiniteSubjectRow['cohort'] | 'All',
      e: Event,
    ) => {
      activeCohort = cohort;
      const { root, grid } = findDemoElements(e.target);
      root?.querySelectorAll('vi-button[data-cohort]').forEach((btn) => {
        btn.setAttribute(
          'variant',
          btn.getAttribute('data-cohort') === cohort ? 'primary' : 'secondary',
        );
      });
      grid?.gridApi?.purgeInfiniteCache();
    };

    return html`
      <div
        class="vi-infinite-demo"
        style="display: flex; flex-direction: column; gap: 12px;"
      >
        <div
          class="infinite-readout"
          style="font-size: 13px; color: var(--vi-text-secondary, #4b5563);"
        >
          Click column headers to sort or use floating filters — queries run server-side against 5,000 rows.
        </div>
        <vi-data-grid
          style="--vi-data-grid-height: 440px;"
          show-toolbar
          row-model-type="infinite"
          .columnDefs=${infiniteColumns}
          .datasource=${datasource}
          .gridOptions=${gridOptions}
          @vi-grid-ready=${(e: CustomEvent) => {
            boundGridEl = e.target as HTMLElement;
          }}
        >
          <div slot="toolbar-start" style="display: flex; flex-wrap: wrap; gap: 6px;">
            ${(['All', ...COHORTS] as const).map(
              (cohort) => html`
                <vi-button
                  size="sm"
                  data-cohort=${cohort}
                  variant=${cohort === 'All' ? 'primary' : 'secondary'}
                  @click=${(e: Event) => setCohort(cohort, e)}
                >
                  ${cohort}
                </vi-button>
              `,
            )}
          </div>
        </vi-data-grid>
      </div>
    `;
  },
};

export const InfiniteScrollingErrorAndRecovery: Story = {
  render: () => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let simulateOutageForNextPage = true;
    let boundGridEl: HTMLElement | null = null;

    const updateStatus = (message: string) => {
      const readout = boundGridEl
        ?.closest('.vi-infinite-demo')
        ?.querySelector('.infinite-readout');
      if (readout) {
        readout.textContent = message;
      }
    };

    const syncToggleLabel = (root: HTMLElement | null) => {
      const btn = root?.querySelector('.outage-toggle-btn');
      if (btn) {
        btn.setAttribute(
          'variant',
          simulateOutageForNextPage ? 'danger' : 'secondary',
        );
        btn.textContent = simulateOutageForNextPage
          ? 'Simulated Outage: ARMED (blocks ≥ 40 fail)'
          : 'Simulated Outage: OFF (healthy)';
      }
    };

    const datasource: IDatasource = {
      rowCount: DATASET_5000.length,
      getRows: (params) => {
        const timer = setTimeout(() => {
          timers.delete(timer);
          if (simulateOutageForNextPage && params.startRow >= 40) {
            params.failCallback();
            updateStatus(
              `503 Service Unavailable for block ${params.startRow}–${params.endRow}. Toggle outage off or click Recover & Retry.`,
            );
            return;
          }

          const { slice, totalCount } = queryInfiniteDataset(DATASET_5000, params);
          params.successCallback(slice, totalCount);
          updateStatus(
            `Loaded block ${params.startRow}–${params.endRow} successfully (${totalCount.toLocaleString()} total rows).`,
          );
        }, 250);
        timers.add(timer);
      },
      destroy: () => {
        timers.forEach((t) => clearTimeout(t));
        timers.clear();
      },
    };

    const gridOptions: ViGridOptions<InfiniteSubjectRow> = {
      cacheBlockSize: 40,
      cacheOverflowSize: 1,
      infiniteInitialRowCount: 40,
      maxConcurrentDatasourceRequests: 1,
      defaultColDef: { filter: false, sortable: false },
    };

    const onToggleOutage = (e: Event) => {
      simulateOutageForNextPage = !simulateOutageForNextPage;
      const { root } = findDemoElements(e.target);
      syncToggleLabel(root);
    };

    const onRecoverAndRetry = (e: Event) => {
      simulateOutageForNextPage = false;
      const { root, grid } = findDemoElements(e.target);
      syncToggleLabel(root);
      grid?.gridApi?.purgeInfiniteCache();
    };

    return html`
      <div
        class="vi-infinite-demo"
        style="display: flex; flex-direction: column; gap: 12px;"
      >
        <div
          class="infinite-readout"
          style="font-size: 13px; color: var(--vi-text-secondary, #4b5563);"
        >
          First block (0–40) loads normally. Scroll past row 40 to see failCallback() handling, then click Recover & Retry.
        </div>
        <vi-data-grid
          style="--vi-data-grid-height: 380px;"
          show-toolbar
          row-model-type="infinite"
          .columnDefs=${infiniteColumns}
          .datasource=${datasource}
          .gridOptions=${gridOptions}
          @vi-grid-ready=${(e: CustomEvent) => {
            boundGridEl = e.target as HTMLElement;
          }}
        >
          <div slot="toolbar-start" style="display: flex; gap: 8px;">
            <vi-button
              size="sm"
              class="outage-toggle-btn"
              variant="danger"
              @click=${onToggleOutage}
            >
              Simulated Outage: ARMED (blocks ≥ 40 fail)
            </vi-button>
            <vi-button size="sm" variant="primary" @click=${onRecoverAndRetry}>
              Recover & Retry
            </vi-button>
          </div>
        </vi-data-grid>
      </div>
    `;
  },
};

export const AlpineAndDarkThemeSwitching: Story = {
  render: () => {
    const togglePreset = (preset: 'alpine' | 'material', e: Event) => {
      const el = e.target as HTMLElement;
      const wrapper = el.closest('.vi-theme-demo') as HTMLElement | null;
      const grid = wrapper?.querySelector('vi-data-grid') as ViDataGrid<StudyRow> | null;
      if (grid) {
        grid.gridTheme = preset;
      }
      wrapper?.querySelectorAll('vi-button[data-preset]').forEach((btn) => {
        btn.setAttribute(
          'variant',
          btn.getAttribute('data-preset') === preset ? 'primary' : 'secondary',
        );
      });
    };

    const toggleDark = (scheme: 'light' | 'dark', e: Event) => {
      const el = e.target as HTMLElement;
      const wrapper = el.closest('.vi-theme-demo') as HTMLElement | null;
      if (!wrapper) return;
      wrapper.setAttribute('data-theme', scheme);
      wrapper.style.background =
        scheme === 'dark' ? 'var(--vi-layer-01, #212121)' : 'transparent';
      wrapper.style.color =
        scheme === 'dark' ? 'var(--vi-text-primary, #f5f5f5)' : 'inherit';

      wrapper.querySelectorAll('vi-button[data-scheme]').forEach((btn) => {
        btn.setAttribute(
          'variant',
          btn.getAttribute('data-scheme') === scheme ? 'primary' : 'secondary',
        );
      });
    };

    return html`
      <div
        class="vi-theme-demo"
        data-theme="light"
        style="display: flex; flex-direction: column; gap: 12px; padding: 16px; border-radius: 8px;"
      >
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <vi-button
            size="sm"
            data-preset="alpine"
            variant="primary"
            @click=${(e: Event) => togglePreset('alpine', e)}
          >
            Alpine Theme
          </vi-button>
          <vi-button
            size="sm"
            data-preset="material"
            variant="secondary"
            @click=${(e: Event) => togglePreset('material', e)}
          >
            Material Theme
          </vi-button>
          <span style="width: 1px; height: 20px; background: var(--vi-border-02, #e5e7eb);"></span>
          <vi-button
            size="sm"
            data-scheme="light"
            variant="primary"
            @click=${(e: Event) => toggleDark('light', e)}
          >
            Light Mode
          </vi-button>
          <vi-button
            size="sm"
            data-scheme="dark"
            variant="secondary"
            @click=${(e: Event) => toggleDark('dark', e)}
          >
            Dark Mode (Flux UI)
          </vi-button>
        </div>
        <vi-data-grid
          auto-height
          show-toolbar
          grid-theme="alpine"
          color-scheme="auto"
          .columnDefs=${columns}
          .rowData=${sampleRows}
        ></vi-data-grid>
      </div>
    `;
  },
};
