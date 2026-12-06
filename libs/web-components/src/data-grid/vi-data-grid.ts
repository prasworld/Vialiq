import {
  AllCommunityModule,
  ModuleRegistry,
  createGrid,
  type CellValueChangedEvent,
  type GridApi,
  type GridOptions,
  type GridReadyEvent,
  type IDatasource,
  type ManagedGridOptionKey,
  type Module,
  type RowModelType,
  type SelectionChangedEvent,
} from 'ag-grid-community';
import {
  css,
  html,
  nothing,
  unsafeCSS,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { ViElement } from '../base/vi-element.js';
import gridStyles from './vi-data-grid.scss?inline';

import '../button/vi-button.js';
import '../checkbox/vi-checkbox.js';
import '../content-switcher/vi-content-switcher.js';
import '../icons/vi-icon.js';
import '../popover/vi-popover.js';
import '../spin/vi-spin.js';
import { registerIcons } from '../icons/registry.js';
import { columnsIcon, repeatIcon } from '@vialiq/icons';

import {
  CompositeFrameworkComponentWrapper,
  VialiqFrameworkOverrides,
} from './framework-wrapper.js';
import { createVialiqGridTheme } from './theme.js';
import type {
  ViColDef,
  ViColGroupDef,
  ViDataGridColorScheme,
  ViDataGridDensity,
  ViDataGridThemePreset,
  ViGridCellValueChangedDetail,
  ViGridColumnVisibilityItem,
  ViGridDensityChangeDetail,
  ViGridFrameworkAdapter,
  ViGridOptions,
  ViGridReadyDetail,
  ViGridResetDetail,
  ViGridSelectionChangeDetail,
} from './types.js';

registerIcons([columnsIcon, repeatIcon]);

let defaultModulesRegistered = false;
function ensureDefaultModulesRegistered(): void {
  if (!defaultModulesRegistered) {
    ModuleRegistry.registerModules([AllCommunityModule]);
    defaultModulesRegistered = true;
  }
}

const UNSET_COLUMN_DEFS: never[] = [];
const UNSET_ROW_DATA: never[] = [];

/**
 * vi-data-grid
 *
 * Enterprise data grid web component powered by AG Grid Community with
 * pluggable zero-dependency adapters for Angular, React, and Lit components,
 * and Flux UI design token theming.
 *
 * @element vi-data-grid
 *
 * @attr {string}  density                - Row density preset: 'compact' | 'default' | 'comfortable'
 * @attr {string}  grid-theme             - AG Grid preset: 'alpine' | 'material' (default: 'alpine')
 * @attr {string}  color-scheme           - Color scheme: 'auto' | 'light' | 'dark' (default: 'auto')
 * @attr {boolean} auto-height            - Expands grid vertically to fit rows (no internal v-scroll)
 * @attr {boolean} loading                - Displays loading overlay over viewport
 * @attr {string}  row-model-type         - AG Grid row model: 'clientSide' | 'infinite' (default: 'clientSide')
 * @attr {boolean} pagination             - Enables client-side pagination
 * @attr {number}  pagination-page-size   - Rows per page when pagination is enabled (default: 20)
 * @attr {boolean} show-toolbar           - Shows optional toolbar (columns, density, reset)
 * @attr {boolean} show-column-chooser    - Shows column visibility toggle in toolbar (default: true)
 * @attr {boolean} show-density-selector  - Shows density switcher in toolbar (default: true)
 * @attr {boolean} show-reset             - Shows reset button in toolbar (default: true)
 *
 * @slot toolbar-start - Custom controls on the left side of the toolbar
 * @slot toolbar-end   - Custom controls on the right side of the toolbar
 * @slot grid          - Internal Light DOM viewport mount point (managed automatically)
 *
 * @fires {CustomEvent<ViGridReadyDetail>}            vi-grid-ready
 * @fires {CustomEvent<ViGridSelectionChangeDetail>}  vi-grid-selection-change
 * @fires {CustomEvent<ViGridCellValueChangedDetail>} vi-grid-cell-value-changed
 * @fires {CustomEvent<ViGridDensityChangeDetail>}    vi-grid-density-change
 * @fires {CustomEvent<ViGridResetDetail>}            vi-grid-reset
 *
 * @csspart container - Outer grid card wrapper
 * @csspart toolbar   - Top grid toolbar
 * @csspart viewport  - Grid viewport wrapper
 */
@customElement('vi-data-grid')
export class ViDataGrid<TData = any> extends ViElement {
  static override styles = css`
    ${unsafeCSS(gridStyles)}
  `;

  // ── Data & Schema Properties ──────────────────────────────────────────────

  @property({ attribute: false })
  accessor columnDefs: Array<ViColDef<TData> | ViColGroupDef<TData>> =
    UNSET_COLUMN_DEFS;

  @property({ attribute: false })
  accessor rowData: TData[] = UNSET_ROW_DATA;

  @property({ type: String, attribute: 'row-model-type', reflect: true })
  accessor rowModelType: RowModelType | undefined = undefined;

  @property({ attribute: false })
  accessor datasource: IDatasource | undefined = undefined;

  @property({ attribute: false })
  accessor defaultColDef: ViColDef<TData> = {};

  @property({ attribute: false })
  accessor gridOptions: ViGridOptions<TData> = {};

  @property({ attribute: false })
  accessor modules: Module[] | undefined = undefined;

  /** Per-instance framework adapters (supplements globally registered adapters). */
  @property({ attribute: false })
  accessor adapters: ViGridFrameworkAdapter[] = [];

  // ── Visual & Behavior Attributes ──────────────────────────────────────────

  @property({ type: String, reflect: true })
  accessor density: ViDataGridDensity = 'default';

  @property({ type: String, attribute: 'grid-theme', reflect: true })
  accessor gridTheme: ViDataGridThemePreset = 'alpine';

  @property({ type: String, attribute: 'color-scheme', reflect: true })
  accessor colorScheme: ViDataGridColorScheme = 'auto';

  @property({ type: Boolean, attribute: 'auto-height', reflect: true })
  accessor autoHeight = false;

  @property({ type: Boolean, reflect: true })
  accessor loading = false;

  @property({ type: Boolean, reflect: true })
  accessor pagination = false;

  @property({ type: Number, attribute: 'pagination-page-size' })
  accessor paginationPageSize = 20;

  // ── Toolbar Configuration ─────────────────────────────────────────────────

  @property({ type: Boolean, attribute: 'show-toolbar', reflect: true })
  accessor showToolbar = false;

  @property({ type: Boolean, attribute: 'show-column-chooser' })
  accessor showColumnChooser = true;

  @property({ type: Boolean, attribute: 'show-density-selector' })
  accessor showDensitySelector = true;

  @property({ type: Boolean, attribute: 'show-reset' })
  accessor showReset = true;

  // ── Internal Reactive State ───────────────────────────────────────────────

  @state()
  private accessor _columnItems: ViGridColumnVisibilityItem[] = [];

  /** Exposed AG Grid instance API once initialized. */
  public gridApi?: GridApi<TData>;

  private _viewportEl?: HTMLDivElement;
  private _syncColumnsPending = false;
  private _isDestroyed = false;
  private _themeObserver?: MutationObserver;
  private _hasExplicitColumnDefs = false;
  private _hasExplicitRowData = false;
  private _previousGridOptions: Record<string, unknown> = {};
  private _skipNextDensityThemeSync = false;
  private _activeRowModelType: RowModelType = 'clientSide';

  private readonly _frameworkOverrides = new VialiqFrameworkOverrides(
    () => this.adapters,
  );
  private readonly _componentWrapper = new CompositeFrameworkComponentWrapper(
    () => this.adapters,
  );

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  override connectedCallback(): void {
    super.connectedCallback();
    this._isDestroyed = false;
    this._ensureLightDomViewport();
    this._syncViewportThemeMode();
    this._observeHostAndRootTheme();
    if (this.hasUpdated && !this.gridApi && this._viewportEl) {
      this._initGrid();
    }
  }

  private _syncExplicitDataFlags(changedProperties: PropertyValues): void {
    if (changedProperties.has('columnDefs')) {
      this._hasExplicitColumnDefs =
        this.columnDefs != null && this.columnDefs !== UNSET_COLUMN_DEFS;
    }
    if (changedProperties.has('rowData')) {
      this._hasExplicitRowData =
        this.rowData != null && this.rowData !== UNSET_ROW_DATA;
    }
  }

  private _resolveEffectiveColumnDefs(): GridOptions<TData>['columnDefs'] {
    return (
      this._hasExplicitColumnDefs
        ? (this.columnDefs ?? [])
        : (this.gridOptions?.columnDefs ?? [])
    ) as GridOptions<TData>['columnDefs'];
  }

  private _resolveEffectiveRowData(): TData[] {
    return this._hasExplicitRowData
      ? (this.rowData ?? [])
      : (this.gridOptions?.rowData ?? []);
  }

  override firstUpdated(changedProperties: PropertyValues): void {
    this._syncExplicitDataFlags(changedProperties);
    this._ensureLightDomViewport();
    this._syncViewportThemeMode();
    this._initGrid();
  }

  override disconnectedCallback(): void {
    this._isDestroyed = true;
    this._themeObserver?.disconnect();
    this._themeObserver = undefined;
    this._destroyGrid();
    super.disconnectedCallback();
  }

  override updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties);
    this._syncExplicitDataFlags(changedProperties);
    if (!this.gridApi) return;

    // rowModelType is immutable in AG Grid; recreate the grid when it changes.
    if (this._getEffectiveRowModelType() !== this._activeRowModelType) {
      this._recreateGrid();
      return;
    }

    if (changedProperties.has('columnDefs')) {
      this.gridApi.setGridOption(
        'columnDefs',
        this._resolveEffectiveColumnDefs(),
      );
      this._syncColumnItems();
    }

    if (
      changedProperties.has('rowData') &&
      this._getEffectiveRowModelType() === 'clientSide'
    ) {
      this.gridApi.setGridOption('rowData', this._resolveEffectiveRowData());
    }

    if (changedProperties.has('datasource')) {
      this.gridApi.setGridOption(
        'datasource',
        this.datasource ?? this.gridOptions?.datasource,
      );
    }

    if (changedProperties.has('defaultColDef')) {
      this.gridApi.setGridOption(
        'defaultColDef',
        this._buildDefaultColDef() as GridOptions<TData>['defaultColDef'],
      );
    }

    if (
      changedProperties.has('density') ||
      changedProperties.has('gridTheme') ||
      changedProperties.has('colorScheme')
    ) {
      this._syncViewportThemeMode();
      if (changedProperties.has('colorScheme') && this.colorScheme === 'auto') {
        this._observeHostAndRootTheme();
      }
      if (this._skipNextDensityThemeSync) {
        this._skipNextDensityThemeSync = false;
      } else if (!this.gridOptions?.theme) {
        this.gridApi.setGridOption('theme', this._resolveGridTheme());
      }
    }

    if (changedProperties.has('autoHeight')) {
      if (this._viewportEl) {
        this._viewportEl.style.height = this.autoHeight ? '' : '100%';
      }
      this.gridApi.setGridOption(
        'domLayout',
        this.autoHeight ? 'autoHeight' : 'normal',
      );
    }

    if (changedProperties.has('pagination')) {
      this.gridApi.setGridOption('pagination', this.pagination);
    }

    if (changedProperties.has('paginationPageSize')) {
      this.gridApi.setGridOption('paginationPageSize', this.paginationPageSize);
    }

    if (changedProperties.has('gridOptions')) {
      this._applyUpdatedGridOptions();
    }
  }

  // ── Public Grid Actions ───────────────────────────────────────────────────

  /** Resets column state, active filters, and density back to defaults. */
  resetLayout(): void {
    if (this.gridApi) {
      this.gridApi.resetColumnState();
      const activeFilters = this.gridApi.getFilterModel?.();
      if (activeFilters && Object.keys(activeFilters).length > 0) {
        this.gridApi.setFilterModel(null);
      }
    }
    if (this.density !== 'default') {
      const previousDensity = this.density;
      this.density = 'default';
      if (!this.gridOptions?.theme) {
        this._skipNextDensityThemeSync = true;
        this.gridApi?.setGridOption('theme', this._resolveGridTheme());
      }
      this._emit<ViGridDensityChangeDetail>('vi-grid-density-change', {
        density: 'default',
        previousDensity,
      });
    }
    this._syncColumnItems();
    this._emit<ViGridResetDetail<TData>>('vi-grid-reset', {
      api: this.gridApi,
    });
  }

  // ── Grid Initialization ───────────────────────────────────────────────────

  private _resolveEffectiveColorScheme(): 'light' | 'dark' {
    if (this.colorScheme === 'dark') return 'dark';
    if (this.colorScheme === 'light') return 'light';

    if (typeof document !== 'undefined') {
      const themedAncestor = this.closest?.('[data-theme]');
      const attrTheme =
        this.getAttribute('data-theme') ??
        themedAncestor?.getAttribute('data-theme') ??
        document.body?.getAttribute('data-theme') ??
        document.documentElement?.getAttribute('data-theme');
      if (attrTheme === 'dark') return 'dark';
    }
    return 'light';
  }

  private _syncViewportThemeMode(): void {
    if (!this._viewportEl) return;
    this._viewportEl.classList.add('ag-theme-mode');
    this._viewportEl.setAttribute(
      'data-ag-theme-mode',
      this._resolveEffectiveColorScheme(),
    );
  }

  private _observeHostAndRootTheme(): void {
    if (typeof MutationObserver === 'undefined') return;
    this._themeObserver?.disconnect();
    this._themeObserver = new MutationObserver(() => {
      if (this.colorScheme === 'auto') {
        this._syncViewportThemeMode();
      }
    });

    const opts: MutationObserverInit = {
      attributes: true,
      attributeFilter: ['data-theme'],
    };
    const observed = new Set<Node>();
    const observeTarget = (target: Node | null | undefined) => {
      if (target && !observed.has(target)) {
        observed.add(target);
        this._themeObserver?.observe(target, opts);
      }
    };

    observeTarget(this);
    let ancestor: HTMLElement | null = this.parentElement;
    while (ancestor) {
      observeTarget(ancestor);
      ancestor = ancestor.parentElement;
    }
    if (typeof document !== 'undefined') {
      observeTarget(document.documentElement);
      observeTarget(document.body);
    }
  }

  private _resolveGridTheme() {
    return createVialiqGridTheme({
      density: this.density,
      preset: this.gridTheme,
      colorScheme: this.colorScheme,
    });
  }

  private _ensureLightDomViewport(): void {
    const existing = this.querySelector<HTMLDivElement>(
      ':scope > [slot="grid"][data-vi-grid-viewport]',
    );
    if (existing) {
      this._viewportEl = existing;
      this._viewportEl.style.height = this.autoHeight ? '' : '100%';
      this._syncViewportThemeMode();
      return;
    }

    const viewport = document.createElement('div');
    viewport.setAttribute('slot', 'grid');
    viewport.setAttribute('data-vi-grid-viewport', 'true');
    viewport.className = 'vi-data-grid__ag-viewport ag-theme-mode';
    viewport.style.width = '100%';
    viewport.style.height = this.autoHeight ? '' : '100%';
    this.appendChild(viewport);
    this._viewportEl = viewport;
    this._syncViewportThemeMode();
  }

  private _getEffectiveRowModelType(): RowModelType {
    return this.rowModelType ?? this.gridOptions?.rowModelType ?? 'clientSide';
  }

  private _buildDefaultColDef(): ViColDef<TData> {
    return {
      sortable: true,
      resizable: true,
      filter: true,
      ...(this.gridOptions?.defaultColDef ?? {}),
      ...(this.defaultColDef ?? {}),
    };
  }

  private _buildMergedGridOptions(): GridOptions<TData> {
    const userOptions = (this.gridOptions ?? {}) as GridOptions<TData>;
    const effectiveRowModelType = this._getEffectiveRowModelType();
    const resolvedColumnDefs = this._resolveEffectiveColumnDefs();
    const resolvedRowData = this._resolveEffectiveRowData();
    const resolvedDatasource = this.datasource ?? userOptions.datasource;

    const merged: GridOptions<TData> = {
      ...userOptions,
      theme: userOptions.theme ?? this._resolveGridTheme(),
      domLayout:
        userOptions.domLayout ?? (this.autoHeight ? 'autoHeight' : 'normal'),
      rowModelType: effectiveRowModelType,
      columnDefs: resolvedColumnDefs,
      defaultColDef: this._buildDefaultColDef() as GridOptions<TData>['defaultColDef'],
      pagination: userOptions.pagination ?? this.pagination,
      paginationPageSize:
        userOptions.paginationPageSize ?? this.paginationPageSize,
      suppressFieldDotNotation: userOptions.suppressFieldDotNotation ?? false,

      onGridReady: (event: GridReadyEvent<TData>) => {
        this.gridApi = event.api;
        this._syncColumnItems();
        this.gridOptions?.onGridReady?.(event);
        this._emit<ViGridReadyDetail<TData>>('vi-grid-ready', {
          api: event.api,
        });
      },

      onSelectionChanged: (event: SelectionChangedEvent<TData>) => {
        this.gridOptions?.onSelectionChanged?.(event);
        this._emit<ViGridSelectionChangeDetail<TData>>(
          'vi-grid-selection-change',
          {
            selectedRows: event.api.getSelectedRows(),
          },
        );
      },

      onCellValueChanged: (event: CellValueChangedEvent<TData>) => {
        this.gridOptions?.onCellValueChanged?.(event);
        this._emit<ViGridCellValueChangedDetail<TData>>(
          'vi-grid-cell-value-changed',
          {
            field: event.colDef.field,
            oldValue: event.oldValue,
            newValue: event.newValue,
            data: event.data,
          },
        );
      },

      onColumnMoved: (event) => {
        this.gridOptions?.onColumnMoved?.(event);
        if (event.finished) this._syncColumnItems();
      },
      onColumnVisible: (event) => {
        this.gridOptions?.onColumnVisible?.(event);
        this._syncColumnItems();
      },
      onNewColumnsLoaded: (event) => {
        this.gridOptions?.onNewColumnsLoaded?.(event);
        this._syncColumnItems();
      },
      onGridColumnsChanged: (event) => {
        this.gridOptions?.onGridColumnsChanged?.(event);
        this._syncColumnItems();
      },
    };

    if (effectiveRowModelType === 'clientSide') {
      merged.rowData = resolvedRowData;
    } else {
      delete merged.rowData;
    }

    if (resolvedDatasource !== undefined) {
      merged.datasource = resolvedDatasource;
    }

    return merged;
  }

  private _destroyGrid(): void {
    if (this.gridApi) {
      this.gridApi.destroy();
      this.gridApi = undefined;
    }
  }

  private _recreateGrid(): void {
    this._destroyGrid();
    this._ensureLightDomViewport();
    this._syncViewportThemeMode();
    this._initGrid();
  }

  private _initGrid(): void {
    if (!this._viewportEl || this.gridApi) return;

    if (!this.modules) {
      ensureDefaultModulesRegistered();
    }

    const gridParams: NonNullable<Parameters<typeof createGrid>[2]> & {
      frameworkOverrides: VialiqFrameworkOverrides;
      providedBeanInstances: {
        frameworkCompWrapper: CompositeFrameworkComponentWrapper;
      };
    } = {
      frameworkOverrides: this._frameworkOverrides,
      providedBeanInstances: {
        frameworkCompWrapper: this._componentWrapper,
      },
      modules: this.modules ?? [AllCommunityModule],
    };

    this._previousGridOptions = {
      ...((this.gridOptions ?? {}) as Record<string, unknown>),
    };
    const options = this._buildMergedGridOptions();
    this._activeRowModelType = options.rowModelType ?? 'clientSide';
    this.gridApi = createGrid(this._viewportEl, options, gridParams);
  }

  private _applyUpdatedGridOptions(): void {
    if (!this.gridApi) return;
    const nextOpts = (this.gridOptions ?? {}) as Record<string, unknown>;
    const prevOpts = this._previousGridOptions;

    const managedCallbacks = new Set([
      'onGridReady',
      'onSelectionChanged',
      'onCellValueChanged',
      'onColumnMoved',
      'onColumnVisible',
      'onNewColumnsLoaded',
      'onGridColumnsChanged',
    ]);

    const setOptionSafely = (key: string, value: unknown) => {
      try {
        this.gridApi?.setGridOption(
          key as ManagedGridOptionKey,
          value as never,
        );
      } catch {
        // Ignore immutable initial-only options on runtime updates
      }
    };

    for (const prevKey of Object.keys(prevOpts)) {
      if (prevKey in nextOpts || managedCallbacks.has(prevKey)) continue;
      if (prevKey === 'rowModelType') continue;
      if (prevKey === 'columnDefs') {
        if (!this._hasExplicitColumnDefs) {
          setOptionSafely('columnDefs', []);
          this._syncColumnItems();
        }
        continue;
      }
      if (prevKey === 'rowData') {
        if (
          !this._hasExplicitRowData &&
          this._getEffectiveRowModelType() === 'clientSide'
        ) {
          setOptionSafely('rowData', []);
        }
        continue;
      }
      if (prevKey === 'defaultColDef') {
        setOptionSafely('defaultColDef', this._buildDefaultColDef());
        continue;
      }
      if (prevKey === 'theme') {
        setOptionSafely('theme', this._resolveGridTheme());
        continue;
      }
      if (prevKey === 'domLayout') {
        setOptionSafely('domLayout', this.autoHeight ? 'autoHeight' : 'normal');
        continue;
      }
      if (prevKey === 'datasource') {
        setOptionSafely('datasource', this.datasource);
        continue;
      }
      if (prevKey === 'pagination') {
        setOptionSafely('pagination', this.pagination);
        continue;
      }
      if (prevKey === 'paginationPageSize') {
        setOptionSafely('paginationPageSize', this.paginationPageSize);
        continue;
      }
      if (prevKey === 'suppressFieldDotNotation') {
        setOptionSafely('suppressFieldDotNotation', false);
        continue;
      }
      setOptionSafely(prevKey, undefined);
    }

    for (const [key, value] of Object.entries(nextOpts)) {
      if (managedCallbacks.has(key) || key === 'rowModelType') continue;
      if (
        Object.prototype.hasOwnProperty.call(prevOpts, key) &&
        Object.is(prevOpts[key], value)
      ) {
        continue;
      }
      if (key === 'columnDefs') {
        if (!this._hasExplicitColumnDefs) {
          setOptionSafely('columnDefs', value ?? []);
          this._syncColumnItems();
        }
        continue;
      }
      if (key === 'rowData') {
        if (
          !this._hasExplicitRowData &&
          this._getEffectiveRowModelType() === 'clientSide'
        ) {
          setOptionSafely('rowData', value ?? []);
        }
        continue;
      }
      if (key === 'defaultColDef') {
        setOptionSafely('defaultColDef', this._buildDefaultColDef());
        continue;
      }
      if (key === 'datasource' && this.datasource !== undefined) continue;
      if (key === 'pagination') {
        setOptionSafely('pagination', value ?? this.pagination);
        continue;
      }
      if (key === 'paginationPageSize') {
        setOptionSafely('paginationPageSize', value ?? this.paginationPageSize);
        continue;
      }
      if (key === 'theme') {
        setOptionSafely('theme', value ?? this._resolveGridTheme());
        continue;
      }
      if (key === 'domLayout') {
        setOptionSafely(
          'domLayout',
          value ?? (this.autoHeight ? 'autoHeight' : 'normal'),
        );
        continue;
      }
      if (key === 'suppressFieldDotNotation') {
        setOptionSafely('suppressFieldDotNotation', value ?? false);
        continue;
      }
      setOptionSafely(key, value);
    }

    this._previousGridOptions = { ...nextOpts };
  }

  // ── Toolbar Helpers ───────────────────────────────────────────────────────

  private _syncColumnItems(): void {
    if (!this.gridApi || this._syncColumnsPending) return;
    this._syncColumnsPending = true;
    queueMicrotask(() => {
      this._syncColumnsPending = false;
      if (this._isDestroyed || !this.gridApi) return;
      const cols = this.gridApi.getColumns() ?? [];
      this._columnItems = cols
        .filter((col) => {
          const def = col.getColDef();
          return (
            !col.getColId().startsWith('ag-Grid-') &&
            Boolean(def.headerName || def.field)
          );
        })
        .map((col) => {
          const def = col.getColDef();
          return {
            colId: col.getColId(),
            headerName: def.headerName ?? def.field ?? col.getColId(),
            visible: col.isVisible(),
            locked: Boolean(def.lockVisible),
          };
        });
    });
  }

  private _handleColumnToggle(colId: string, event: Event): void {
    const custom = event as CustomEvent<{ checked: boolean }>;
    const target = event.target as HTMLElement & { checked?: boolean };
    const checked = custom.detail?.checked ?? Boolean(target.checked);
    this.gridApi?.setColumnsVisible([colId], checked);
    this._syncColumnItems();
  }

  private _handleDensitySwitch(event: Event): void {
    const custom = event as CustomEvent<{
      value: string;
      previousValue: string;
    }>;
    const nextDensity = custom.detail?.value as ViDataGridDensity | undefined;
    if (!nextDensity || nextDensity === this.density) return;
    const previousDensity = this.density;
    this.density = nextDensity;
    this._emit<ViGridDensityChangeDetail>('vi-grid-density-change', {
      density: nextDensity,
      previousDensity,
    });
  }

  private _emit<T>(name: string, detail: T): void {
    this.dispatchEvent(
      new CustomEvent<T>(name, {
        detail,
        bubbles: true,
        composed: true,
      }),
    );
  }

  // ── Rendering ─────────────────────────────────────────────────────────────

  private _renderToolbar(): TemplateResult | typeof nothing {
    if (!this.showToolbar) return nothing;

    return html`
      <div class="vi-data-grid__toolbar" part="toolbar">
        <div class="vi-data-grid__toolbar-start">
          <slot name="toolbar-start"></slot>
        </div>

        <div class="vi-data-grid__toolbar-end">
          <slot name="toolbar-end"></slot>

          ${this.showDensitySelector
            ? html`
                <vi-content-switcher
                  size="sm"
                  .value=${this.density}
                  aria-label="Grid row density"
                  @vi-content-switcher-change=${this._handleDensitySwitch}
                >
                  <vi-switcher-item value="compact">Compact</vi-switcher-item>
                  <vi-switcher-item value="default">Default</vi-switcher-item>
                  <vi-switcher-item value="comfortable"
                    >Comfortable</vi-switcher-item
                  >
                </vi-content-switcher>
              `
            : nothing}
          ${this.showColumnChooser
            ? html`
                <vi-popover trigger="click" placement="bottom-end">
                  <vi-button variant="secondary" size="sm">
                    <vi-icon
                      name="columns"
                      slot="icon-start"
                      style="--vi-icon-size: 14px"
                    ></vi-icon>
                    Columns
                  </vi-button>
                  <div slot="content">
                    <div class="vi-data-grid__column-chooser-header">
                      <span>Visible Columns</span>
                    </div>
                    <div class="vi-data-grid__column-list">
                      ${this._columnItems.map(
                        (col) => html`
                          <div class="vi-data-grid__column-item">
                            <vi-checkbox
                              size="sm"
                              .checked=${col.visible}
                              ?disabled=${col.locked}
                              @vi-checkbox-change=${(e: Event) =>
                                this._handleColumnToggle(col.colId, e)}
                            >
                              ${col.headerName}
                            </vi-checkbox>
                          </div>
                        `,
                      )}
                    </div>
                  </div>
                </vi-popover>
              `
            : nothing}
          ${this.showReset
            ? html`
                <vi-button
                  variant="ghost"
                  size="sm"
                  title="Reset grid layout"
                  @click=${() => this.resetLayout()}
                >
                  <vi-icon
                    name="repeat"
                    slot="icon-start"
                    style="--vi-icon-size: 14px"
                  ></vi-icon>
                  Reset
                </vi-button>
              `
            : nothing}
        </div>
      </div>
    `;
  }

  override render(): TemplateResult {
    return html`
      <div class="vi-data-grid" part="container">
        ${this._renderToolbar()}
        <div class="vi-data-grid__viewport-wrapper" part="viewport">
          <slot name="grid"></slot>
          ${this.loading
            ? html`
                <div
                  class="vi-data-grid__loading-overlay"
                  role="status"
                  aria-label="Loading grid data"
                >
                  <vi-spin size="md"></vi-spin>
                </div>
              `
            : nothing}
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'vi-data-grid': ViDataGrid;
  }
}
