# `vi-data-grid` — Enterprise Data Grid

**Package:** `@vialiq/web-components/data-grid`  
**Element:** `<vi-data-grid>`  
**Styling:** Self-contained shadow chrome + `alpine` (default) / `material` mapped to `@vialiq/flux-ui` `--vi-*` & `--ag-*` tokens  

---

## Purpose

`<vi-data-grid>` wraps **AG Grid Community** with `@vialiq/flux-ui` design token theming (`themeAlpine` default mapped to `--vi-*` / `--ag-*` CSS variables) and **pluggable zero-dependency adapters** allowing Angular (zoneless 22+ and legacy Zone.js), React, and Lit teams to pass native components directly into `columnDefs` (`cellRenderer`, `cellEditor`, `filter`, `headerComponent`, `tooltipComponent`, and overlays). Persistence of layout, sorting, or filters is intentionally left to host applications via `gridApi` and AG Grid callbacks.

---

## Framework Setup (Once Per Micro-Frontend)

### Angular MFE (`app.config.ts` — Zoneless / Angular 22+ Default)
```ts
import {
  ApplicationRef,
  EnvironmentInjector,
  createComponent,
  inject,
  provideAppInitializer,
} from '@angular/core';
import { registerViGridAdapter } from '@vialiq/web-components/data-grid';
import { createAngularGridAdapter } from '@vialiq/web-components/data-grid/angular';

provideAppInitializer(() => {
  registerViGridAdapter(
    createAngularGridAdapter({
      createComponent,
      appRef: inject(ApplicationRef),
      envInjector: inject(EnvironmentInjector),
      // Optional hierarchical DI scope:
      // elementInjector: inject(Injector),
      // Legacy Zone.js apps only:
      // runOutsideZone: (fn) => zone.runOutsideAngular(fn),
      // runInZone: (fn) => zone.run(fn),
    }),
  );
});
```

### React MFE (`App.tsx`)
```tsx
import { createElement, Fragment, useLayoutEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { registerViGridAdapter } from '@vialiq/web-components/data-grid';
import { createReactGridAdapter } from '@vialiq/web-components/data-grid/react';

const { adapter, PortalHost } = createReactGridAdapter({
  createElement,
  Fragment,
  useLayoutEffect,
  useSyncExternalStore,
  createPortal,
});
registerViGridAdapter(adapter);
```

- Render `<PortalHost />` once inside your React provider tree.
- Functional `cellEditor` components receive `initialValue` and `onValueChange(nextValue)` props automatically (alongside standard `forwardRef` / class imperative editors).
- Plain AG Grid JS callback functions can opt out of the React adapter with `vanillaCell((params) => '<span>...</span>')`.

### Lit / Vanilla MFE
Zero setup required. Use `litCell((params) => html\`...\`)`, `vanillaCell((params) => ...)`, or Custom Element constructors directly.

---

## Attributes & Properties

| Property | Attribute | Type | Default | Description |
|---|---|---|---|---|
| `columnDefs` | — | `ViColDef[]` | `[]` | Column schema accepting native Angular, React, Lit, or vanilla renderers/editors |
| `rowData` | — | `TData[]` | `[]` | Row dataset (`clientSide` row model) |
| `rowModelType` | `row-model-type` | `'clientSide' \| 'infinite'` | `'clientSide'` | AG Grid row model (`'infinite'` enables virtualized block loading via `datasource`) |
| `datasource` | — | `IDatasource` | `undefined` | Block datasource used when `row-model-type="infinite"` |
| `density` | `density` | `'compact' \| 'default' \| 'comfortable'` | `'default'` | Controls row height, header height, and cell padding |
| `gridTheme` | `grid-theme` | `'alpine' \| 'material'` | `'alpine'` | AG Grid visual theme preset (`themeAlpine` or `themeMaterial`) |
| `colorScheme` | `color-scheme` | `'auto' \| 'light' \| 'dark'` | `'auto'` | Surface color scheme (`'auto'` follows Flux UI `[data-theme="dark"]` automatically) |
| `autoHeight` | `auto-height` | `boolean` | `false` | Expands vertically to fit rows without internal vertical scroll |
| `loading` | `loading` | `boolean` | `false` | Displays loading overlay |
| `showToolbar` | `show-toolbar` | `boolean` | `false` | Renders optional Density, Column Chooser, and Reset toolbar |
| `showColumnChooser` | `show-column-chooser` | `boolean` | `true` | Shows column visibility toggle in toolbar |
| `showDensitySelector` | `show-density-selector` | `boolean` | `true` | Shows density switcher in toolbar |
| `showReset` | `show-reset` | `boolean` | `true` | Shows Reset button in toolbar |

## Infinite Loading Usage

> Keep a fixed height (`--vi-data-grid-height`) rather than `auto-height` when using `row-model-type="infinite"` so virtual scrolling fetches blocks on demand.

```ts
import type { IDatasource } from '@vialiq/web-components/data-grid';

const datasource: IDatasource = {
  getRows: async ({ startRow, endRow, sortModel, filterModel, successCallback, failCallback }) => {
    try {
      const { rows, total } = await fetchPage({ startRow, endRow, sortModel, filterModel });
      successCallback(rows, total);
    } catch {
      failCallback();
    }
  },
};
```

```html
<vi-data-grid
  style="--vi-data-grid-height: 420px;"
  row-model-type="infinite"
  .columnDefs=${columns}
  .datasource=${datasource}
  .gridOptions=${{ cacheBlockSize: 50, maxBlocksInCache: 10 }}
></vi-data-grid>
```

## Events

| Event | Detail | Description |
|---|---|---|
| `vi-grid-ready` | `{ api }` | Fired when AG Grid initializes and `gridApi` is ready |
| `vi-grid-selection-change` | `{ selectedRows }` | Fired when row selection changes |
| `vi-grid-cell-value-changed` | `{ field, oldValue, newValue, data }` | Fired when an edited cell commits |
| `vi-grid-density-change` | `{ density, previousDensity }` | Fired when row density changes |
| `vi-grid-reset` | `{ api }` | Fired when `resetLayout()` or the toolbar Reset button resets column state, filters, and density |

## Theming (Alpine / Material & Flux UI Light / Dark)

`<vi-data-grid>` defaults to AG Grid **Alpine** (`grid-theme="alpine"`) and supports switching dynamically to **Material** (`grid-theme="material"`). Instead of duplicating colors inside the component, `@vialiq/flux-ui` maps AG Grid's exposed `--ag-*` custom properties directly onto Flux UI design tokens on `:root`, `[data-theme="light"]`, and `[data-theme="dark"]` (via `@mixin vi-ag-grid-theme` inside `vi-theme(..., $emit-custom-properties: true)`):

- `--ag-accent-color` → `--vi-color-primary`
- `--ag-background-color`, `--ag-odd-row-background-color`, `--ag-menu-background-color` → `--vi-layer-01`
- `--ag-foreground-color`, `--ag-text-color`, `--ag-cell-text-color`, `--ag-menu-text-color` → `--vi-text-primary`
- `--ag-chrome-background-color`, `--ag-header-background-color` → `--vi-layer-02`
- `--ag-header-text-color` → `--vi-text-secondary`
- `--ag-border-color` → `--vi-border-02`
- `--ag-row-hover-color` → `--vi-layer-hover-01`
- `--ag-selected-row-background-color` → `--vi-bg-info`
- `--ag-input-background-color`, `--ag-input-text-color`, `--ag-input-border`, `--ag-input-placeholder-text-color`, `--ag-input-focus-border` → `--vi-input-*`
- `--ag-invalid-color`, `--ag-font-family`, `--ag-browser-color-scheme`

When `data-theme="dark"` is set on `<html>`, `<body>`, or any ancestor container, both Flux UI toolbar components and AG Grid's `--ag-*` variables switch automatically. For structural chrome on the `<vi-data-grid>` host itself, `--vi-data-grid-height`, `--vi-data-grid-bg`, `--vi-data-grid-border-color`, `--vi-data-grid-border-radius`, `--vi-data-grid-color`, and `--vi-data-grid-toolbar-bg` remain available and default directly to Flux UI tokens.
