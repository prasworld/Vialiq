import type {
  AgPromise,
  ColDef,
  ColGroupDef,
  ComponentType,
  GridApi,
  GridOptions,
  ICellRendererParams,
  IDatasource,
  IGetRowsParams,
  RowModelType,
  SortModelItem,
} from 'ag-grid-community';
import type { TemplateResult } from 'lit';

export type { IDatasource, IGetRowsParams, RowModelType, SortModelItem };

/** Density preset controlling row height, header height, and cell padding. */
export type ViDataGridDensity = 'compact' | 'default' | 'comfortable';

/** Supported AG Grid visual theme preset. */
export type ViDataGridThemePreset = 'alpine' | 'material';

/** Color scheme mode for `<vi-data-grid>` surfaces and overlays. */
export type ViDataGridColorScheme = 'auto' | 'light' | 'dark';

/** Supported cell/editor/filter component input accepted by ViColDef. */
export type ViGridComponentInput = unknown;

/**
 * Extended column definition allowing framework components (Angular @Component,
 * React FC/Class, Lit litCell() templates, Custom Elements, or vanilla AG Grid classes)
 * without requiring type casts in consumer apps.
 */
export type ViColDef<TData = any, TValue = any> = Omit<
  ColDef<TData, TValue>,
  | 'cellRenderer'
  | 'cellEditor'
  | 'filter'
  | 'floatingFilterComponent'
  | 'headerComponent'
  | 'tooltipComponent'
> & {
  cellRenderer?: ColDef<TData, TValue>['cellRenderer'] | ViGridComponentInput;
  cellEditor?: ColDef<TData, TValue>['cellEditor'] | ViGridComponentInput;
  filter?: ColDef<TData, TValue>['filter'] | ViGridComponentInput;
  floatingFilterComponent?:
    | ColDef<TData, TValue>['floatingFilterComponent']
    | ViGridComponentInput;
  headerComponent?:
    | ColDef<TData, TValue>['headerComponent']
    | ViGridComponentInput;
  tooltipComponent?:
    | ColDef<TData, TValue>['tooltipComponent']
    | ViGridComponentInput;
};

/** Extended column group definition supporting ViColDef children. */
export interface ViColGroupDef<TData = any>
  extends Omit<ColGroupDef<TData>, 'children' | 'headerGroupComponent'> {
  children: Array<ViColDef<TData> | ViColGroupDef<TData>>;
  headerGroupComponent?:
    | ColGroupDef<TData>['headerGroupComponent']
    | ViGridComponentInput;
}

/** Mounted component handle returned by a ViGridFrameworkAdapter. */
export interface ViGridMountedHandle {
  /** Root DOM node handed to AG Grid (`IComponent.getGui()`). */
  getGui(): HTMLElement;
  /** Optional promise awaited by AG Grid before invoking post-init lifecycle hooks. */
  ready?: AgPromise<void> | PromiseLike<void>;
  /** Whether the mounted component implements an optional/mandatory AG Grid method. */
  hasMethod(name: string): boolean;
  /** Invokes a method on the mounted framework component instance. */
  callMethod(name: string, args: IArguments | readonly unknown[]): unknown;
  /** Returns the underlying framework component instance (for `getCellRendererInstances()`). */
  getFrameworkComponentInstance?(): unknown;
  /** Tears down the mounted component and cleans up views/portals/listeners. */
  destroy(): void;
}

/**
 * Pluggable framework adapter contract.
 * Implemented by built-in Lit/WC support and optional Angular/React subpath adapters.
 */
export interface ViGridFrameworkAdapter {
  /** Unique adapter identifier (e.g. 'angular', 'react', 'lit'). */
  readonly id: string;
  /** Evaluation order when multiple adapters are registered; higher wins. */
  readonly priority?: number;
  /** Returns true if this adapter owns mounting `component`. */
  canHandle(component: unknown): boolean;
  /** Resolves named components from gridOptions.components when updated dynamically. */
  frameworkComponent?(
    name: string,
    components?: Record<string, unknown>,
    propertyName?: string,
  ): unknown;
  /** Instantiates & mounts `component` with AG Grid `params`. */
  mount(
    component: unknown,
    params: unknown,
    componentType: ComponentType,
  ): ViGridMountedHandle;
  /** Optional zone/scheduler wrapper for AG Grid incoming callbacks. */
  wrapIncoming?<T>(callback: () => T): T;
  /** Optional zone/scheduler wrapper for outgoing AG Grid event/user callbacks. */
  wrapOutgoing?<T>(callback: () => T): T;
  /** Enables batching framework component creation where supported. */
  readonly batchFrameworkComps?: boolean;
}

/** Symbol marker identifying `litCell()` template functions. */
export const LIT_CELL_MARKER = Symbol.for('@vialiq/web-components/lit-cell');

/** Symbol marker identifying explicit plain JS `vanillaCell()` callback renderers. */
export const VANILLA_CELL_MARKER = Symbol.for(
  '@vialiq/web-components/vanilla-cell',
);

/** A Lit TemplateResult factory marked for `<vi-data-grid>` recognition. */
export type ViLitTemplateCell<TParams = ICellRendererParams> = ((
  params: TParams,
) => TemplateResult) & {
  readonly [LIT_CELL_MARKER]: true;
};

/** A plain AG Grid JS renderer callback explicitly opted out of React wrapping. */
export type ViVanillaFunctionCell<TParams = ICellRendererParams> = ((
  params: TParams,
) => string | HTMLElement) & {
  readonly [VANILLA_CELL_MARKER]: true;
};

/** Column item descriptor used by the built-in Column Chooser UI. */
export interface ViGridColumnVisibilityItem {
  colId: string;
  headerName: string;
  visible: boolean;
  locked: boolean;
}

/** Event detail emitted by `vi-grid-ready`. */
export interface ViGridReadyDetail<TData = any> {
  api: GridApi<TData>;
}

/** Event detail emitted by `vi-grid-selection-change`. */
export interface ViGridSelectionChangeDetail<TData = any> {
  selectedRows: TData[];
}

/** Event detail emitted by `vi-grid-cell-value-changed`. */
export interface ViGridCellValueChangedDetail<TData = any> {
  field?: string;
  oldValue: unknown;
  newValue: unknown;
  data: TData;
}

/** Event detail emitted by `vi-grid-density-change`. */
export interface ViGridDensityChangeDetail {
  density: ViDataGridDensity;
  previousDensity: ViDataGridDensity;
}

/** Event detail emitted by `vi-grid-reset`. */
export interface ViGridResetDetail<TData = any> {
  api?: GridApi<TData>;
}

/** Extended GridOptions supporting ViColDef definitions. */
export type ViGridOptions<TData = any> = Omit<
  GridOptions<TData>,
  'columnDefs' | 'defaultColDef'
> & {
  columnDefs?: Array<ViColDef<TData> | ViColGroupDef<TData>> | null;
  defaultColDef?: ViColDef<TData>;
};
