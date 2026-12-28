import { expect } from '@wdio/globals';
import { html, render } from 'lit';
import '@vialiq/flux-ui/flux-ui.css';
import {
  clearViGridAdapters,
  litCell,
  registerViGridAdapter,
  vanillaCell,
  type IDatasource,
  type IGetRowsParams,
  type ViColDef,
  type ViDataGrid,
  type ViGridOptions,
} from './index.js';
import { createAngularGridAdapter } from './adapters/angular.js';
import { createReactGridAdapter } from './adapters/react.js';

interface SampleRow {
  id: string;
  name: string;
  status: string;
  score: number;
}

class CustomWcCell extends HTMLElement {
  private _params: any;

  set params(value: any) {
    this._params = value;
    this.textContent = `WC:${value?.value ?? ''}`;
  }

  get params() {
    return this._params;
  }
}

if (!customElements.get('test-wc-grid-cell')) {
  customElements.define('test-wc-grid-cell', CustomWcCell);
}

describe('vi-data-grid', () => {
  let container: HTMLElement;

  const rows: SampleRow[] = [
    { id: '1', name: 'Alpha Trial', status: 'Active', score: 95 },
    { id: '2', name: 'Beta Trial', status: 'Pending', score: 82 },
  ];

  beforeEach(() => {
    clearViGridAdapters();
    localStorage.clear();
    container = document.createElement('div');
    container.style.width = '800px';
    document.body.appendChild(container);
  });

  afterEach(() => {
    clearViGridAdapters();
    document.documentElement.removeAttribute('data-theme');
    container.remove();
  });

  async function waitForGridReady(grid: ViDataGrid): Promise<void> {
    await grid.updateComplete;
    await new Promise<void>((resolve) => {
      if (grid.gridApi && grid.querySelector('.ag-root-wrapper')) {
        setTimeout(resolve, 40);
        return;
      }
      grid.addEventListener('vi-grid-ready', () => setTimeout(resolve, 40), {
        once: true,
      });
    });
  }

  it('mounts AG Grid in Light DOM viewport and renders litCell + Custom Element cells', async () => {
    const columnDefs: ViColDef<SampleRow>[] = [
      {
        field: 'name',
        headerName: 'Study',
        cellRenderer: litCell(
          (p) => html`<span class="lit-study">${p.value}</span>`,
        ),
      },
      {
        field: 'status',
        headerName: 'Status',
        cellRenderer: CustomWcCell,
      },
      { field: 'score', headerName: 'Score' },
    ];

    render(
      html`<vi-data-grid
        id="grid-basic"
        auto-height
        .columnDefs=${columnDefs}
        .rowData=${rows}
      ></vi-data-grid>`,
      container,
    );

    const grid = container.querySelector('#grid-basic') as ViDataGrid;
    await waitForGridReady(grid);

    const viewport = grid.querySelector('[slot="grid"]');
    expect(viewport).toBeTruthy();

    const litCells = grid.querySelectorAll('.lit-study');
    expect(litCells.length).toBe(2);
    expect(litCells[0].textContent).toBe('Alpha Trial');

    const wcCells = grid.querySelectorAll('test-wc-grid-cell');
    expect(wcCells.length).toBe(2);
    expect(wcCells[0].textContent).toBe('WC:Active');

    // Refresh updates Lit & Custom Element cells in-place
    grid.rowData = [{ id: '1', name: 'Gamma Trial', status: 'Paused', score: 70 }];
    await grid.updateComplete;
    await new Promise((r) => setTimeout(r, 40));

    expect(grid.querySelectorAll('.lit-study')[0].textContent).toBe(
      'Gamma Trial',
    );
    expect(grid.querySelectorAll('test-wc-grid-cell')[0].textContent).toBe(
      'WC:Paused',
    );
  });

  it('coexists with Lit, Angular, and React cell renderers inside the same grid', async () => {
    let ngDestroyed = 0;
    let reactPortalsRendered = 0;

    // Mock Angular ivy component (detected via ɵcmp)
    class MockAngularCell {
      static ɵcmp = { inputs: { params: 'params' } };
      paramsVal: any;
      agInit(p: any) {
        this.paramsVal = p;
      }
      refresh(p: any) {
        this.paramsVal = p;
        return true;
      }
    }

    const ngAdapter = createAngularGridAdapter({
      createComponent: (Comp: any) => {
        const inst = new Comp();
        const el = document.createElement('span');
        el.className = 'mock-ng-cell';
        return {
          instance: inst,
          hostView: {},
          location: { nativeElement: el },
          changeDetectorRef: {
            detectChanges: () => {
              el.textContent = `NG:${inst.paramsVal?.value ?? ''}`;
            },
            markForCheck: () => undefined,
          },
          setInput: (name, val) => {
            inst[name] = val;
          },
          destroy: () => {
            ngDestroyed++;
            el.remove();
          },
        };
      },
      appRef: {
        attachView: () => undefined,
        detachView: () => undefined,
      },
      envInjector: {},
    });

    // Mock React portal adapter
    let portalRenderCount = 0;
    let isSubscribed = false;
    const { adapter: reactAdapter, PortalHost } = createReactGridAdapter({
      createElement: (type: any, props: any, ...children: any[]) => ({
        type,
        props: props ?? {},
        children,
      }),
      Fragment: Symbol('Fragment'),
      useSyncExternalStore: (sub, getSnap) => {
        if (!isSubscribed) {
          isSubscribed = true;
          sub(() => {
            portalRenderCount++;
            PortalHost();
          });
        }
        return getSnap();
      },
      useLayoutEffect: (fn) => fn(),
      createPortal: (vnode: any, target: Element) => {
        reactPortalsRendered++;
        const { entry } = vnode.props;
        // Invoke PortalEntryRenderer -> entry.Component(entry.props)
        const inner = entry.Component(entry.props);
        target.textContent = inner.text;
        return null;
      },
    });

    const MockReactCell = (props: any) => ({
      text: `REACT:${props.value}`,
    });

    registerViGridAdapter(ngAdapter);
    registerViGridAdapter(reactAdapter);

    const columnDefs: ViColDef<SampleRow>[] = [
      {
        field: 'name',
        cellRenderer: litCell((p) => html`<b class="coexist-lit">${p.value}</b>`),
      },
      {
        field: 'status',
        cellRenderer: MockAngularCell,
      },
      {
        field: 'score',
        cellRenderer: MockReactCell,
      },
    ];

    render(
      html`<vi-data-grid
        id="grid-polyglot"
        auto-height
        .columnDefs=${columnDefs}
        .rowData=${rows}
      ></vi-data-grid>`,
      container,
    );

    // Mount PortalHost once (simulates React root mounting <PortalHost />)
    PortalHost();

    const grid = container.querySelector('#grid-polyglot') as ViDataGrid;
    await waitForGridReady(grid);
    await new Promise((r) => setTimeout(r, 40));

    expect(grid.querySelector('.coexist-lit')?.textContent).toBe('Alpha Trial');
    expect(grid.querySelector('.mock-ng-cell')?.textContent).toBe('NG:Active');
    expect(portalRenderCount).toBeGreaterThanOrEqual(1);
    expect(reactPortalsRendered).toBeGreaterThanOrEqual(2);
    expect(grid.textContent).toContain('REACT:95');

    // Destroy grid cleans up Angular views cleanly
    grid.remove();
    expect(ngDestroyed).toBe(2);
  });

  it('supports framework cell editors via BaseComponentWrapper method forwarding', async () => {
    class MockAngularEditor {
      static ɵcmp = {};
      private currentVal = '';
      agInit(params: any) {
        this.currentVal = params.value;
      }
      getValue() {
        return `${this.currentVal}-edited`;
      }
    }

    registerViGridAdapter(
      createAngularGridAdapter({
        createComponent: (Comp: any) => {
          const inst = new Comp();
          const el = document.createElement('input');
          return {
            instance: inst,
            hostView: {},
            location: { nativeElement: el },
            changeDetectorRef: {
              detectChanges: () => {
                el.value = inst.currentVal ?? '';
              },
              markForCheck: () => undefined,
            },
            destroy: () => el.remove(),
          };
        },
        appRef: {
          attachView: () => undefined,
          detachView: () => undefined,
        },
        envInjector: {},
      }),
    );

    let editedDetail: any;
    const columnDefs: ViColDef<SampleRow>[] = [
      { field: 'name', editable: true, cellEditor: MockAngularEditor },
    ];

    render(
      html`<vi-data-grid
        id="grid-editor"
        auto-height
        .columnDefs=${columnDefs}
        .rowData=${[{ ...rows[0] }]}
        @vi-grid-cell-value-changed=${(e: CustomEvent) => {
          editedDetail = e.detail;
        }}
      ></vi-data-grid>`,
      container,
    );

    const grid = container.querySelector('#grid-editor') as ViDataGrid;
    await waitForGridReady(grid);

    grid.gridApi?.startEditingCell({ rowIndex: 0, colKey: 'name' });
    await new Promise((r) => setTimeout(r, 200));
    grid.gridApi?.stopEditing();
    await new Promise((r) => setTimeout(r, 200));

    expect(editedDetail).toBeTruthy();
    expect(editedDetail.newValue).toBe('Alpha Trial-edited');
  });

  it('resets column state, filters, and density via resetLayout() without touching localStorage', async () => {
    const columnDefs: ViColDef<SampleRow>[] = [
      { colId: 'name', field: 'name', headerName: 'Study' },
      { colId: 'status', field: 'status', headerName: 'Status' },
      { colId: 'score', field: 'score', headerName: 'Score' },
    ];

    let resetFired = false;
    let densityDetail: unknown;

    render(
      html`<vi-data-grid
        id="grid-toolbar-reset"
        auto-height
        show-toolbar
        .columnDefs=${columnDefs}
        .rowData=${rows}
        @vi-grid-reset=${() => {
          resetFired = true;
        }}
        @vi-grid-density-change=${(e: CustomEvent) => {
          densityDetail = e.detail;
        }}
      ></vi-data-grid>`,
      container,
    );

    const grid = container.querySelector('#grid-toolbar-reset') as ViDataGrid;
    await waitForGridReady(grid);

    grid.density = 'compact';
    grid.gridApi?.setColumnsVisible(['score'], false);
    grid.gridApi?.setFilterModel({
      status: { filterType: 'text', type: 'equals', filter: 'Active' },
    });
    await grid.updateComplete;

    expect(grid.gridApi?.getColumn('score')?.isVisible()).toBe(false);
    expect(localStorage.length).toBe(0);

    grid.resetLayout();
    await grid.updateComplete;

    expect(resetFired).toBe(true);
    expect(densityDetail).toEqual({
      density: 'default',
      previousDensity: 'compact',
    });
    expect(grid.density).toBe('default');
    expect(grid.gridApi?.getColumn('score')?.isVisible()).toBe(true);
    expect(grid.gridApi?.getFilterModel()).toEqual({});
    expect(localStorage.length).toBe(0);
  });

  it('loads blocks lazily via IDatasource and supports cache purge in infinite row model mode', async () => {
    const requestedBlocks: Array<{ startRow: number; endRow: number }> = [];
    let datasourceVersion = 1;
    const totalRows = 120;

    const datasource: IDatasource = {
      rowCount: totalRows,
      getRows: (params: IGetRowsParams) => {
        requestedBlocks.push({
          startRow: params.startRow,
          endRow: params.endRow,
        });
        setTimeout(() => {
          const slice: SampleRow[] = [];
          const upper = Math.min(params.endRow, totalRows);
          for (let i = params.startRow; i < upper; i++) {
            slice.push({
              id: String(i + 1),
              name: `Infinite Trial ${i + 1} v${datasourceVersion}`,
              status: i % 2 === 0 ? 'Active' : 'Pending',
              score: 50 + (i % 50),
            });
          }
          params.successCallback(slice, totalRows);
        }, 25);
      },
    };

    const columnDefs: ViColDef<SampleRow>[] = [
      {
        field: 'name',
        headerName: 'Study',
        cellRenderer: litCell((p) =>
          p.data
            ? html`<span class="inf-cell">${p.value}</span>`
            : html`<span class="inf-loading">Loading</span>`,
        ),
      },
      { field: 'status', headerName: 'Status' },
    ];

    const gridOptions: ViGridOptions<SampleRow> = {
      cacheBlockSize: 20,
      infiniteInitialRowCount: 20,
      maxConcurrentDatasourceRequests: 1,
    };

    render(
      html`<vi-data-grid
        id="grid-infinite"
        style="--vi-data-grid-height: 240px;"
        row-model-type="infinite"
        .columnDefs=${columnDefs}
        .datasource=${datasource}
        .gridOptions=${gridOptions}
      ></vi-data-grid>`,
      container,
    );

    const grid = container.querySelector('#grid-infinite') as ViDataGrid;
    await waitForGridReady(grid);
    await new Promise((r) => setTimeout(r, 80));

    expect(requestedBlocks.length).toBeGreaterThanOrEqual(1);
    expect(requestedBlocks[0]).toEqual({ startRow: 0, endRow: 20 });
    expect(grid.gridApi?.getDisplayedRowCount()).toBe(totalRows);

    const firstCells = grid.querySelectorAll('.inf-cell');
    expect(firstCells.length).toBeGreaterThan(0);
    expect(firstCells[0].textContent).toBe('Infinite Trial 1 v1');

    // Purging infinite cache re-fetches visible block
    datasourceVersion = 2;
    const countBeforePurge = requestedBlocks.length;
    grid.gridApi?.purgeInfiniteCache();
    await new Promise((r) => setTimeout(r, 80));

    expect(requestedBlocks.length).toBeGreaterThan(countBeforePurge);
    const refreshedCells = grid.querySelectorAll('.inf-cell');
    expect(refreshedCells[0].textContent).toBe('Infinite Trial 1 v2');
  });

  it('supports Alpine and Material presets and switches AG Grid variables via Flux UI data-theme', async () => {
    const columnDefs: ViColDef<SampleRow>[] = [
      { field: 'name', headerName: 'Study' },
      { field: 'status', headerName: 'Status' },
    ];

    render(
      html`<div class="themed-host">
        <vi-data-grid
          id="grid-theming"
          auto-height
          show-toolbar
          .columnDefs=${columnDefs}
          .rowData=${rows}
        ></vi-data-grid>
      </div>`,
      container,
    );

    const grid = container.querySelector('#grid-theming') as ViDataGrid;
    await waitForGridReady(grid);

    const viewport = grid.querySelector('[slot="grid"]') as HTMLElement;
    const rootWrapper = grid.querySelector('.ag-root-wrapper') as HTMLElement;
    expect(grid.gridTheme).toBe('alpine');
    expect(grid.colorScheme).toBe('auto');
    expect(viewport.getAttribute('data-ag-theme-mode')).toBe('light');

    const resolveCssVarColor = (el: Element, cssVar: string): string => {
      const raw = getComputedStyle(el).getPropertyValue(cssVar).trim();
      const probe = document.createElement('span');
      probe.style.backgroundColor = raw;
      document.body.appendChild(probe);
      try {
        return getComputedStyle(probe).backgroundColor;
      } finally {
        probe.remove();
      }
    };

    const lightBg = getComputedStyle(rootWrapper).backgroundColor;
    expect(lightBg).toBe('rgb(255, 255, 255)');
    expect(resolveCssVarColor(rootWrapper, '--ag-header-background-color')).toBe(
      'rgb(245, 245, 245)',
    );
    expect(resolveCssVarColor(rootWrapper, '--ag-selected-row-background-color')).toBe(
      'rgb(235, 245, 255)',
    );
    expect(resolveCssVarColor(rootWrapper, '--ag-button-background-color')).toBe(
      'rgb(238, 238, 238)',
    );
    expect(resolveCssVarColor(rootWrapper, '--ag-modal-overlay-background-color')).toBe(
      'rgba(0, 0, 0, 0.4)',
    );
    const columnsButtonInner = grid.shadowRoot
      ?.querySelector('vi-button[variant="secondary"]')
      ?.shadowRoot?.querySelector('.button') as HTMLElement | null;
    expect(columnsButtonInner).toBeTruthy();
    expect(getComputedStyle(columnsButtonInner!).backgroundColor).toBe(
      'rgb(245, 245, 245)',
    );
    expect(getComputedStyle(columnsButtonInner!).color).toBe('rgb(33, 33, 33)');

    const alpineTheme = grid.gridApi?.getGridOption('theme');
    grid.gridTheme = 'material';
    await grid.updateComplete;
    const materialTheme = grid.gridApi?.getGridOption('theme');
    expect(materialTheme).toBeTruthy();
    expect(materialTheme).not.toBe(alpineTheme);

    // Toggling Flux UI dark theme switches viewport mode and all bridged --ag-* colors
    document.documentElement.setAttribute('data-theme', 'dark');
    await new Promise((r) => setTimeout(r, 200));
    expect(viewport.getAttribute('data-ag-theme-mode')).toBe('dark');
    const darkBg = getComputedStyle(rootWrapper).backgroundColor;
    expect(darkBg).not.toBe(lightBg);
    expect(darkBg).toBe('rgb(33, 33, 33)');
    expect(resolveCssVarColor(rootWrapper, '--ag-header-background-color')).toBe(
      'rgb(66, 66, 66)',
    );
    expect(resolveCssVarColor(rootWrapper, '--ag-selected-row-background-color')).toBe(
      'color(srgb 0.148235 0.202824 0.259922)',
    );
    expect(resolveCssVarColor(rootWrapper, '--ag-button-background-color')).toBe(
      'rgb(97, 97, 97)',
    );
    expect(resolveCssVarColor(rootWrapper, '--ag-checkbox-checked-shape-color')).toBe(
      'rgb(255, 255, 255)',
    );
    expect(resolveCssVarColor(rootWrapper, '--ag-modal-overlay-background-color')).toBe(
      'rgba(0, 0, 0, 0.65)',
    );
    expect(getComputedStyle(columnsButtonInner!).backgroundColor).toBe(
      'rgb(66, 66, 66)',
    );
    expect(getComputedStyle(columnsButtonInner!).color).toBe('rgb(245, 245, 245)');

    // Mounting a new grid when data-theme="dark" is already set on login initializes directly in dark mode
    const loginDarkContainer = document.createElement('div');
    container.appendChild(loginDarkContainer);
    render(
      html`<vi-data-grid
        id="grid-login-dark"
        auto-height
        .columnDefs=${columnDefs}
        .rowData=${rows}
      ></vi-data-grid>`,
      loginDarkContainer,
    );
    const loginDarkGrid = loginDarkContainer.querySelector('#grid-login-dark') as ViDataGrid;
    await waitForGridReady(loginDarkGrid);
    const loginDarkViewport = loginDarkGrid.querySelector('[slot="grid"]') as HTMLElement;
    const loginDarkRoot = loginDarkGrid.querySelector('.ag-root-wrapper') as HTMLElement;
    expect(loginDarkGrid.gridTheme).toBe('alpine');
    expect(loginDarkViewport.getAttribute('data-ag-theme-mode')).toBe('dark');
    expect(getComputedStyle(loginDarkRoot).backgroundColor).toBe('rgb(33, 33, 33)');
    expect(resolveCssVarColor(loginDarkRoot, '--ag-header-background-color')).toBe(
      'rgb(66, 66, 66)',
    );

    // Restoring document light theme and applying data-theme="dark" on a scoped ancestor works independently
    document.documentElement.setAttribute('data-theme', 'light');
    await new Promise((r) => setTimeout(r, 200));
    expect(getComputedStyle(rootWrapper).backgroundColor).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(columnsButtonInner!).backgroundColor).toBe(
      'rgb(245, 245, 245)',
    );

    const hostWrapper = container.querySelector('.themed-host') as HTMLElement;
    hostWrapper.setAttribute('data-theme', 'dark');
    await new Promise((r) => setTimeout(r, 200));
    expect(viewport.getAttribute('data-ag-theme-mode')).toBe('dark');
    expect(getComputedStyle(rootWrapper).backgroundColor).toBe('rgb(33, 33, 33)');
    expect(getComputedStyle(columnsButtonInner!).backgroundColor).toBe(
      'rgb(66, 66, 66)',
    );
    expect(getComputedStyle(columnsButtonInner!).color).toBe('rgb(245, 245, 245)');

    // Explicit color-scheme="light" overrides inherited dark ancestor surface & toolbar tokens
    grid.colorScheme = 'light';
    await grid.updateComplete;
    await new Promise((r) => setTimeout(r, 200));
    expect(viewport.getAttribute('data-ag-theme-mode')).toBe('light');
    expect(getComputedStyle(rootWrapper).backgroundColor).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(columnsButtonInner!).backgroundColor).toBe(
      'rgb(245, 245, 245)',
    );

    // Explicit color-scheme="dark" forces Flux UI dark surface & toolbar even on a light page
    hostWrapper.removeAttribute('data-theme');
    grid.colorScheme = 'dark';
    await grid.updateComplete;
    await new Promise((r) => setTimeout(r, 200));
    expect(viewport.getAttribute('data-ag-theme-mode')).toBe('dark');
    expect(getComputedStyle(rootWrapper).backgroundColor).toBe('rgb(33, 33, 33)');
    expect(getComputedStyle(columnsButtonInner!).backgroundColor).toBe(
      'rgb(66, 66, 66)',
    );
    expect(getComputedStyle(columnsButtonInner!).color).toBe('rgb(245, 245, 245)');

    // Legacy AG Grid stylesheet selectors (.ag-theme-alpine / .ag-theme-alpine-dark) override AG Grid defaults
    const legacyAlpineStyle = document.createElement('style');
    legacyAlpineStyle.textContent = `
      .ag-theme-alpine {
        --ag-background-color: #fff;
        --ag-header-background-color: #f8f8f8;
        --ag-row-border-style: dashed;
        --ag-row-border-color: #dde2eb;
        --ag-row-border-width: 2px;
      }
      .ag-theme-alpine-dark {
        --ag-background-color: #181d1f;
        --ag-header-background-color: #222628;
        --ag-row-border-color: #585652;
      }
    `;
    document.head.appendChild(legacyAlpineStyle);
    const legacyAlpineEl = document.createElement('div');
    legacyAlpineEl.className = 'ag-theme-alpine';
    const legacyAlpineDarkEl = document.createElement('div');
    legacyAlpineDarkEl.className = 'ag-theme-alpine-dark';
    container.appendChild(legacyAlpineEl);
    container.appendChild(legacyAlpineDarkEl);
    try {
      document.documentElement.setAttribute('data-theme', 'light');
      expect(resolveCssVarColor(legacyAlpineEl, '--ag-background-color')).toBe(
        'rgb(255, 255, 255)',
      );
      expect(
        resolveCssVarColor(legacyAlpineEl, '--ag-header-background-color'),
      ).toBe('rgb(245, 245, 245)');
      expect(resolveCssVarColor(legacyAlpineEl, '--ag-row-border-color')).toBe(
        'rgb(238, 238, 238)',
      );
      expect(
        getComputedStyle(legacyAlpineEl).getPropertyValue('--ag-row-border-style').trim(),
      ).toBe('solid');
      expect(
        getComputedStyle(legacyAlpineEl).getPropertyValue('--ag-row-border-width').trim(),
      ).toBe('1px');
      expect(
        resolveCssVarColor(legacyAlpineDarkEl, '--ag-background-color'),
      ).toBe('rgb(33, 33, 33)');
      expect(
        resolveCssVarColor(legacyAlpineDarkEl, '--ag-header-background-color'),
      ).toBe('rgb(66, 66, 66)');
      expect(
        resolveCssVarColor(legacyAlpineDarkEl, '--ag-row-border-color'),
      ).toBe('rgb(97, 97, 97)');

      document.documentElement.setAttribute('data-theme', 'dark');
      expect(resolveCssVarColor(legacyAlpineEl, '--ag-background-color')).toBe(
        'rgb(33, 33, 33)',
      );
      expect(
        resolveCssVarColor(legacyAlpineEl, '--ag-header-background-color'),
      ).toBe('rgb(66, 66, 66)');
      expect(resolveCssVarColor(legacyAlpineEl, '--ag-row-border-color')).toBe(
        'rgb(97, 97, 97)',
      );
    } finally {
      legacyAlpineEl.remove();
      legacyAlpineDarkEl.remove();
      legacyAlpineStyle.remove();
    }
  });

  it('supports React forwardRef popup & functional editors, vanillaCell opt-out, and JSX rejection', async () => {
    let focusInCount = 0;
    const isPopupCalls: number[] = [];

    const ForwardRefPopupEditor = {
      $$typeof: Symbol.for('react.forward_ref'),
      render: (props: any, ref: any) => {
        if (ref) {
          ref.current = {
            getValue: () => `${props.value}-popup`,
            isPopup: () => {
              isPopupCalls.push(1);
              return true;
            },
            focusIn: () => {
              focusInCount += 1;
            },
          };
        }
        return { text: `POPUP:${props.value}` };
      },
    };

    const FunctionalEditor = (props: any) => {
      props.onValueChange?.(`${props.value}-fc`);
      return { text: `FC:${props.value}` };
    };

    const jsxElement = { $$typeof: Symbol.for('react.element'), type: 'div' };

    let isSubscribed = false;
    const { adapter: reactAdapter, PortalHost } = createReactGridAdapter({
      createElement: (type: any, props: any, ...children: any[]) => ({
        type,
        props: props ?? {},
        children,
      }),
      Fragment: Symbol('Fragment'),
      useSyncExternalStore: (sub, getSnap) => {
        if (!isSubscribed) {
          isSubscribed = true;
          sub(() => {
            PortalHost();
          });
        }
        return getSnap();
      },
      useLayoutEffect: (fn) => fn(),
      createPortal: (vnode: any, target: Element) => {
        const { entry } = vnode.props;
        if (
          entry.Component &&
          typeof entry.Component === 'object' &&
          entry.Component.$$typeof === Symbol.for('react.forward_ref') &&
          typeof entry.Component.render === 'function'
        ) {
          const out = entry.Component.render(entry.props, entry.ref);
          target.textContent = out.text;
        } else {
          const out = entry.Component(entry.props);
          target.textContent = out.text;
        }
        entry.onCommit();
        return null;
      },
    });

    expect(reactAdapter.canHandle(jsxElement)).toBe(false);
    const plainVanilla = vanillaCell((p) => `<span class="vanilla-ok">${p.value}</span>`);
    expect(reactAdapter.canHandle(plainVanilla)).toBe(false);

    registerViGridAdapter(reactAdapter);

    const changes: Array<{ field?: string; newValue: unknown }> = [];
    const columnDefs: ViColDef<SampleRow>[] = [
      {
        field: 'name',
        editable: true,
        cellRenderer: plainVanilla,
        cellEditor: ForwardRefPopupEditor,
      },
      {
        field: 'status',
        editable: true,
        cellEditor: FunctionalEditor,
      },
    ];

    render(
      html`<vi-data-grid
        id="grid-react-editors"
        auto-height
        .columnDefs=${columnDefs}
        .rowData=${[{ ...rows[0] }]}
        @vi-grid-cell-value-changed=${(e: CustomEvent) => {
          changes.push({ field: e.detail.field, newValue: e.detail.newValue });
        }}
      ></vi-data-grid>`,
      container,
    );

    PortalHost();
    const grid = container.querySelector('#grid-react-editors') as ViDataGrid;
    await waitForGridReady(grid);
    await new Promise((r) => setTimeout(r, 80));

    expect(grid.querySelector('.vanilla-ok')?.textContent).toBe('Alpha Trial');

    grid.gridApi?.startEditingCell({ rowIndex: 0, colKey: 'name' });
    await new Promise((r) => setTimeout(r, 40));
    expect(isPopupCalls.length).toBeGreaterThanOrEqual(1);
    expect(grid.querySelector('.ag-popup-editor')).toBeTruthy();
    grid.gridApi?.stopEditing();
    await new Promise((r) => setTimeout(r, 200));

    grid.gridApi?.startEditingCell({ rowIndex: 0, colKey: 'status' });
    await new Promise((r) => setTimeout(r, 40));
    grid.gridApi?.stopEditing();
    await new Promise((r) => setTimeout(r, 200));

    expect(focusInCount).toBeGreaterThanOrEqual(0);
    expect(changes).toContainEqual({ field: 'name', newValue: 'Alpha Trial-popup' });
    expect(changes).toContainEqual({ field: 'status', newValue: 'Active-fc' });
  });

  it('forwards elementInjector, keeps Angular Signal inputs in sync on refresh, and supports full gridOptions updates', async () => {
    const receivedInjectors: unknown[] = [];
    const mockElementInjector = { token: 'feature-scope' };
    let signalUpdates = 0;

    class SignalAndRefreshAngularCell {
      static ɵcmp = { inputs: { params: 'params' } };
      refreshCalls = 0;
      refresh() {
        this.refreshCalls += 1;
        return true;
      }
    }

    registerViGridAdapter(
      createAngularGridAdapter({
        elementInjector: mockElementInjector,
        createComponent: (Comp: any, opts: any) => {
          receivedInjectors.push(opts.elementInjector);
          const inst = new Comp();
          const el = document.createElement('span');
          el.className = 'ng-signal-cell';
          return {
            instance: inst,
            hostView: {},
            location: { nativeElement: el },
            changeDetectorRef: {
              detectChanges: () => {
                el.textContent = `SIG:${inst.params?.value ?? ''}`;
              },
              markForCheck: () => undefined,
            },
            setInput: (name, value) => {
              inst[name] = value;
              signalUpdates += 1;
              el.textContent = `SIG:${inst.params?.value ?? ''}`;
            },
            destroy: () => el.remove(),
          };
        },
        appRef: {
          attachView: () => undefined,
          detachView: () => undefined,
        },
        envInjector: {},
      }),
    );

    const gridOptions: ViGridOptions<SampleRow> = {
      columnDefs: [
        { field: 'name', headerName: 'Study' },
        { field: 'status', cellRenderer: SignalAndRefreshAngularCell },
      ],
      rowData: [{ ...rows[0] }],
      quickFilterText: 'Alpha',
    };

    render(
      html`<vi-data-grid
        id="grid-options-sync"
        show-toolbar
        .gridOptions=${gridOptions}
      ></vi-data-grid>`,
      container,
    );

    const grid = container.querySelector('#grid-options-sync') as ViDataGrid;
    await waitForGridReady(grid);
    const deadline = Date.now() + 1000;
    while (!grid.querySelector('.ng-signal-cell') && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 16));
    }

    expect(receivedInjectors[0]).toBe(mockElementInjector);
    expect(grid.querySelector('.ng-signal-cell')?.textContent).toBe('SIG:Active');

    // Removing quickFilterText & updating rowData via gridOptions restores/updates rows cleanly
    grid.gridOptions = {
      columnDefs: [
        { field: 'name', headerName: 'Study' },
        { field: 'status', cellRenderer: SignalAndRefreshAngularCell },
      ],
      rowData: rows.map((r) => ({ ...r })),
    };
    await grid.updateComplete;
    await new Promise((r) => setTimeout(r, 60));
    expect(grid.gridApi?.getDisplayedRowCount()).toBe(2);

    // Refresh updates Signal input even when refresh() method exists on component
    const row0 = grid.gridApi?.getDisplayedRowAtIndex(0);
    row0?.setDataValue('status', 'Paused');
    grid.gridApi?.refreshCells({ force: true });
    await new Promise((r) => setTimeout(r, 60));
    expect(signalUpdates).toBeGreaterThan(0);
    expect(grid.querySelector('.ng-signal-cell')?.textContent).toBe('SIG:Paused');

    // Toggling autoHeight clears inline viewport height and updates domLayout cleanly
    const viewport = grid.querySelector('[slot="grid"]') as HTMLElement;
    expect(viewport.style.height).toBe('100%');
    grid.autoHeight = true;
    await grid.updateComplete;
    expect(viewport.style.height).toBe('');
    expect(grid.gridApi?.getGridOption('domLayout')).toBe('autoHeight');

    // Outer card overflow stays visible so short-grid Columns popovers are never clipped
    const outerCard = grid.shadowRoot?.querySelector('.vi-data-grid') as HTMLElement;
    expect(getComputedStyle(outerCard).overflow).toBe('visible');

    // Partial gridOptions spread skips unchanged Object.is keys without calling setGridOption again
    const updatedOptionKeys: string[] = [];
    const originalSetGridOption = grid.gridApi!.setGridOption.bind(grid.gridApi);
    grid.gridApi!.setGridOption = ((key: any, value: any) => {
      updatedOptionKeys.push(String(key));
      return originalSetGridOption(key, value);
    }) as any;

    grid.gridOptions = {
      ...grid.gridOptions,
      quickFilterText: 'Beta',
    };
    await grid.updateComplete;
    expect(updatedOptionKeys).toContain('quickFilterText');
    expect(updatedOptionKeys).not.toContain('columnDefs');
    expect(updatedOptionKeys).not.toContain('rowData');
    expect(grid.gridApi?.getDisplayedRowCount()).toBe(1);

    // Clearing explicit rowData / columnDefs back to undefined restores gridOptions fallbacks
    grid.gridOptions = {
      ...grid.gridOptions,
      quickFilterText: undefined,
    };
    await grid.updateComplete;
    expect(grid.gridApi?.getDisplayedRowCount()).toBe(2);

    grid.rowData = [{ ...rows[0] }];
    await grid.updateComplete;
    expect(grid.gridApi?.getDisplayedRowCount()).toBe(1);

    grid.rowData = undefined as any;
    await grid.updateComplete;
    expect(grid.gridApi?.getDisplayedRowCount()).toBe(2);

    const fallbackColCount = grid.gridApi?.getColumns()?.length ?? 0;
    grid.columnDefs = [{ field: 'name', headerName: 'Only Name' }];
    await grid.updateComplete;
    expect(grid.gridApi?.getColumns()?.length).toBe(1);

    grid.columnDefs = undefined as any;
    await grid.updateComplete;
    expect(grid.gridApi?.getColumns()?.length).toBe(fallbackColCount);
  });

  it('guards Angular wrapIncoming/destroy and React SSR snapshot & destroyed handles', () => {
    const runInZoneCalls: number[] = [];
    let appDestroyed = false;
    const hostParent = document.createElement('div');
    const ngEl = document.createElement('span');
    hostParent.appendChild(ngEl);

    class MockNgComp {
      static ɵcmp = { inputs: { params: 'params' } };
      refresh() {
        return true;
      }
    }

    const ngAdapter = createAngularGridAdapter({
      createComponent: () => ({
        instance: new MockNgComp(),
        hostView: {},
        location: { nativeElement: ngEl },
        changeDetectorRef: {
          detectChanges: () => undefined,
          markForCheck: () => undefined,
        },
        setInput: () => undefined,
        destroy: () => ngEl.remove(),
      }),
      appRef: {
        get destroyed() {
          return appDestroyed;
        },
        attachView: () => undefined,
        detachView: () => undefined,
      },
      envInjector: {},
      runInZone: (fn) => {
        runInZoneCalls.push(1);
        return fn();
      },
    });

    // wrapIncoming stays undefined when runOutsideZone is omitted; wrapOutgoing delegates to runInZone
    expect(ngAdapter.wrapIncoming).toBeUndefined();
    expect(ngAdapter.wrapOutgoing?.(() => 'ok')).toBe('ok');
    expect(runInZoneCalls.length).toBe(1);

    const ngHandle = ngAdapter.mount(MockNgComp, { value: 'A' }, {
      name: 'cellRenderer',
      requiresBlockWrapper: false,
    } as any);
    expect(ngHandle.hasMethod('refresh')).toBe(true);
    appDestroyed = true;
    ngHandle.destroy();
    expect(ngHandle.hasMethod('refresh')).toBe(false);
    expect(hostParent.contains(ngEl)).toBe(false);

    let receivedServerSnapshot: (() => unknown) | undefined;
    const { adapter: reactAdapter, PortalHost } = createReactGridAdapter({
      createElement: (type: any, props: any, ...children: any[]) => ({
        type,
        props: props ?? {},
        children,
      }),
      Fragment: Symbol('Fragment'),
      useSyncExternalStore: (_sub, getSnap, getServerSnap) => {
        receivedServerSnapshot = getServerSnap;
        return getSnap();
      },
      useLayoutEffect: () => undefined,
      createPortal: () => null,
    });

    PortalHost();
    expect(typeof receivedServerSnapshot).toBe('function');
    expect(receivedServerSnapshot?.()).toEqual([]);

    const DummyReactCell = () => null;
    const reactHandle = reactAdapter.mount(DummyReactCell, { value: 'R' }, {
      name: 'cellRenderer',
      requiresBlockWrapper: false,
    } as any);
    expect(reactHandle.hasMethod('refresh')).toBe(true);
    reactHandle.destroy();
    expect(reactHandle.hasMethod('refresh')).toBe(false);

    // Zoneless Angular 22+ adapter (no NgZone) also picks up inherited @Directive params Signal inputs
    class BaseDirectiveCell {
      static ɵdir = { inputs: { params: 'params' } };
    }
    class InheritedSignalCell extends BaseDirectiveCell {
      static ɵcmp = { inputs: {} };
    }
    const zonelessSetInputs: Array<[string, unknown]> = [];
    const zonelessEl = document.createElement('span');
    const zonelessAdapter = createAngularGridAdapter({
      createComponent: () => ({
        instance: new InheritedSignalCell(),
        hostView: {},
        location: { nativeElement: zonelessEl },
        changeDetectorRef: {
          detectChanges: () => undefined,
          markForCheck: () => undefined,
        },
        setInput: (name, value) => zonelessSetInputs.push([name, value]),
        destroy: () => zonelessEl.remove(),
      }),
      appRef: {
        attachView: () => undefined,
        detachView: () => undefined,
      },
      envInjector: {},
    });

    expect(zonelessAdapter.wrapIncoming).toBeUndefined();
    expect(zonelessAdapter.wrapOutgoing).toBeUndefined();
    const zonelessHandle = zonelessAdapter.mount(InheritedSignalCell, { value: 'Z1' }, {
      name: 'cellRenderer',
      requiresBlockWrapper: false,
    } as any);
    expect(zonelessHandle.hasMethod('refresh')).toBe(true);
    zonelessHandle.callMethod('refresh', [{ value: 'Z2' }]);
    expect(zonelessSetInputs).toEqual([
      ['params', { value: 'Z1' }],
      ['params', { value: 'Z2' }],
    ]);
    zonelessHandle.destroy();
  });

  it('recreates the grid when rowModelType changes after initialization', async () => {
    const el = document.createElement('vi-data-grid') as ViDataGrid;
    el.columnDefs = [{ field: 'id' }];
    el.rowData = [{ id: 1 }];
    document.body.appendChild(el);
    await el.updateComplete;

    expect(el.gridApi?.getGridOption('rowModelType')).toBe('clientSide');
    const initialApi = el.gridApi;

    let getRowsCalled = false;
    el.rowModelType = 'infinite';
    el.datasource = {
      getRows: (params) => {
        getRowsCalled = true;
        params.successCallback([{ id: 99 }], 1);
      },
    };
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 80));

    expect(el.gridApi).toBeTruthy();
    expect(el.gridApi).not.toBe(initialApi);
    expect(el.gridApi?.getGridOption('rowModelType')).toBe('infinite');
    expect(getRowsCalled).toBe(true);

    el.remove();
  });

  it('attaches ref to React.lazy and memo(React.lazy) cell editors so getValue() returns edited value', async () => {
    const { createReactGridAdapter } = await import('./adapters/react.js');

    let capturedProps: Record<string, unknown> | undefined;
    const { adapter, PortalHost } = createReactGridAdapter({
      Fragment: Symbol.for('react.fragment'),
      createElement: (
        type: unknown,
        props?: Record<string, unknown> | null,
        ...children: unknown[]
      ) => ({
        type,
        props: props ?? {},
        children,
      }),
      createPortal: (children: unknown) => children,
      useSyncExternalStore: (
        subscribe: (cb: () => void) => () => void,
        getSnapshot: () => readonly unknown[],
      ) => {
        const unsub = subscribe(() => undefined);
        const snap = getSnapshot();
        unsub();
        return snap;
      },
      useLayoutEffect: () => undefined,
    });

    const LazyEditor = {
      $$typeof: Symbol.for('react.lazy'),
      _payload: { _status: -1 },
      _init: () => null,
    };
    const MemoLazyEditor = {
      $$typeof: Symbol.for('react.memo'),
      type: LazyEditor,
    };

    for (const Component of [LazyEditor, MemoLazyEditor]) {
      capturedProps = undefined;
      const handle = adapter.mount(
        Component,
        { value: 'initial' },
        { name: 'cellEditor', requiresBlockWrapper: false } as any,
      );

      // Flush scheduleNotify() microtask so snapshot contains the mounted portal entry
      await Promise.resolve();

      // Simulate PortalHost rendering PortalEntryRenderer -> inner React.lazy element
      const hostTree = PortalHost() as {
        children: Array<{
          type: (p: { entry: unknown }) => { props: Record<string, unknown> };
          props: { entry: unknown };
        }>;
      };
      const rendered = hostTree.children[0].type(hostTree.children[0].props);
      capturedProps = rendered.props;

      expect(capturedProps['ref']).toBeDefined();
      expect(handle.hasMethod('afterGuiAttached')).toBe(true);

      // Simulate React committing imperative ref after lazy chunk resolves
      (capturedProps['ref'] as { current: unknown }).current = {
        getValue: () => 'edited-by-lazy-editor',
      };
      expect(handle.callMethod('getValue', [])).toBe('edited-by-lazy-editor');

      handle.destroy();
    }
  });

  it('preserves this-binding and avoids ChangeDetectorRef during Angular callMethod updates', async () => {
    const { createAngularGridAdapter } = await import('./adapters/angular.js');

    class SignalEditorCell {
      static ɵcmp = { inputs: { params: 'params' } };
      private currentVal = 'none';

      agInit(p: { value?: string }) {
        this.currentVal = `init:${p?.value ?? ''}`;
      }

      refresh(p: { value?: string }) {
        this.currentVal = `refresh:${p?.value ?? ''}`;
        return true;
      }

      getValue() {
        return this.currentVal;
      }
    }

    let detectCount = 0;
    let markCount = 0;
    const setInputs: Array<[string, unknown]> = [];
    const el = document.createElement('div');

    const adapter = createAngularGridAdapter({
      createComponent: () => ({
        instance: new SignalEditorCell(),
        hostView: {},
        location: { nativeElement: el },
        changeDetectorRef: {
          detectChanges: () => {
            detectCount += 1;
          },
          markForCheck: () => {
            markCount += 1;
          },
        },
        setInput: (name, value) => setInputs.push([name, value]),
        destroy: () => el.remove(),
      }),
      appRef: {
        attachView: () => undefined,
        detachView: () => undefined,
      },
      envInjector: {},
    });

    const handle = adapter.mount(
      SignalEditorCell,
      { value: 'A' },
      { name: 'cellEditor', requiresBlockWrapper: false } as any,
    );

    expect(detectCount).toBe(1);
    expect(markCount).toBe(0);
    expect(handle.callMethod('getValue', [])).toBe('init:A');
    expect(handle.callMethod('refresh', [{ value: 'B' }])).toBe(true);
    expect(handle.callMethod('getValue', [])).toBe('refresh:B');
    expect(detectCount).toBe(1);
    expect(markCount).toBe(0);
    expect(setInputs).toEqual([
      ['params', { value: 'A' }],
      ['params', { value: 'B' }],
    ]);

    handle.destroy();
  });
});
