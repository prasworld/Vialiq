import { GridApi, IDatasource, Module, RowModelType } from 'ag-grid-community';
import { PropertyValues, TemplateResult } from 'lit';
import { ViElement } from '../base/vi-element.js';
import { ViColDef, ViColGroupDef, ViDataGridColorScheme, ViDataGridDensity, ViDataGridThemePreset, ViGridFrameworkAdapter, ViGridOptions } from './types.js';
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
export declare class ViDataGrid<TData = any> extends ViElement {
    static styles: import('lit').CSSResult;
    accessor columnDefs: Array<ViColDef<TData> | ViColGroupDef<TData>>;
    accessor rowData: TData[];
    accessor rowModelType: RowModelType | undefined;
    accessor datasource: IDatasource | undefined;
    accessor defaultColDef: ViColDef<TData>;
    accessor gridOptions: ViGridOptions<TData>;
    accessor modules: Module[] | undefined;
    /** Per-instance framework adapters (supplements globally registered adapters). */
    accessor adapters: ViGridFrameworkAdapter[];
    accessor density: ViDataGridDensity;
    accessor gridTheme: ViDataGridThemePreset;
    accessor colorScheme: ViDataGridColorScheme;
    accessor autoHeight: boolean;
    accessor loading: boolean;
    accessor pagination: boolean;
    accessor paginationPageSize: number;
    accessor showToolbar: boolean;
    accessor showColumnChooser: boolean;
    accessor showDensitySelector: boolean;
    accessor showReset: boolean;
    private accessor _columnItems;
    /** Exposed AG Grid instance API once initialized. */
    gridApi?: GridApi<TData>;
    private _viewportEl?;
    private _syncColumnsPending;
    private _isDestroyed;
    private _themeObserver?;
    private _hasExplicitColumnDefs;
    private _hasExplicitRowData;
    private _previousGridOptions;
    private _skipNextDensityThemeSync;
    private _activeRowModelType;
    private readonly _frameworkOverrides;
    private readonly _componentWrapper;
    connectedCallback(): void;
    private _syncExplicitDataFlags;
    private _resolveEffectiveColumnDefs;
    private _resolveEffectiveRowData;
    firstUpdated(changedProperties: PropertyValues): void;
    disconnectedCallback(): void;
    updated(changedProperties: PropertyValues): void;
    /** Resets column state, active filters, and density back to defaults. */
    resetLayout(): void;
    private _resolveEffectiveColorScheme;
    private _syncViewportThemeMode;
    private _observeHostAndRootTheme;
    private _resolveGridTheme;
    private _ensureLightDomViewport;
    private _getEffectiveRowModelType;
    private _buildDefaultColDef;
    private _buildMergedGridOptions;
    private _destroyGrid;
    private _recreateGrid;
    private _initGrid;
    private _applyUpdatedGridOptions;
    private _syncColumnItems;
    private _handleColumnToggle;
    private _handleDensitySwitch;
    private _emit;
    private _renderToolbar;
    render(): TemplateResult;
}
declare global {
    interface HTMLElementTagNameMap {
        'vi-data-grid': ViDataGrid;
    }
}
//# sourceMappingURL=vi-data-grid.d.ts.map