# `vi-tree` & `vi-tree-select` — Implementation Plan

Status: **Planned** (Roadmap item **10.7** in `docs/dev/to-do/to-do-task-list.md`)

Clinical use cases: coding medical dictionaries (MedDRA system organ classes, WHODrug hierarchies), study site trees, and nested permission/entity selectors.

---

## 1. File Layout

- **Flux UI:** `libs/flux-ui/components/_tree.scss` (forwarded in `_index.scss`, using Flux UI tokens and `@include scrollbar.vi-scrollbar`).
- **Web Components:**
  - `libs/web-components/src/tree/` — `<vi-tree>` (data-driven hierarchical tree with optional `@lit-labs/virtualizer` virtualization).
  - `libs/web-components/src/tree-select/` — `<vi-tree-select>` (reuses `<vi-popover>`, `<vi-input>`, `<vi-tag>`, and `<vi-tree>`).
- **Exports:** Wire both into `libs/web-components/src/index.ts`, `libs/web-components/vite.config.ts`, and `libs/web-components/package.json`.

---

## 2. Core Data Model (`src/tree/types.ts`)

Follows the `id` + `data` convention established in `<vi-list>`:

```ts
export interface ViTreeNode<T = unknown> {
  /** Required for selection, expand state, and automation testing. */
  id: string;
  label: string;
  children?: ViTreeNode<T>[];
  /** Used for async lazy loading to distinguish branches from leaves. */
  hasChildren?: boolean;
  disabled?: boolean;
  selectable?: boolean;
  checkable?: boolean;
  icon?: string;
  /** Arbitrary record metadata emitted in events. */
  data?: T;
}
```

---

## 3. Variations & Features

| Variation | Key Props / Behavior |
| --- | --- |
| **Basic / Expand-Collapse** | `expandedIds`, `defaultExpandAll`, `showLines` (optional connector lines), `showIcons` |
| **Single & Multiple Selection** | `selectable`, `multiple`, `selectedId` / `selectedIds` (styled with `tokens.$bg-info` + `tokens.$text-primary`, matching List, Data Grid, Select, and Combobox) |
| **Checkable (Cascading)** | `checkable`, `checkedIds`, `checkStrictly` (when `false`, parent shows checked / indeterminate and cascades to children) |
| **Search / Filtering** | `searchQuery`, `filterFn` — highlights matches, auto-expands matching ancestor paths, shows empty state when no match |
| **Async Lazy Loading** | `loadChildren?: (node: ViTreeNode<T>) => Promise<ViTreeNode<T>[]>` with per-node `<vi-spin size="sm">` indicator |
| **Drag-and-Drop Reordering** | Opt-in `draggable` emitting `vi-tree-drop` (`{ draggedId, targetId, position: 'before' \| 'inside' \| 'after' }`) |
| **Virtualized** | Opt-in `virtualized` mode flattening visible nodes into a flat array fed to `@lit-labs/virtualizer` for large dictionaries |
| **`<vi-tree-select>`** | Single or multi-select dropdown with search input, `<vi-tag>` chips, clear button, `maxTagCount`, and `disabled` state |

---

## 4. Events

- `vi-tree-expand-change`: `{ expandedIds, nodeId, expanded, data }`
- `vi-tree-selection-change`: `{ selectedIds, selectedId, selected, data, mode }`
- `vi-tree-check-change`: `{ checkedIds, halfCheckedIds, nodeId, checked, data }`
- `vi-tree-drop`: `{ draggedId, targetId, position, draggedData, targetData }`
- `vi-tree-select-change`: `{ value, selectedNodes }` (on `<vi-tree-select>`)

---

## 5. Accessibility (WAI-ARIA TreeView Pattern)

- **Container:** `role="tree"`, `aria-multiselectable` when `multiple`.
- **Nodes:** `role="treeitem"`, `aria-expanded` (branches), `aria-selected` (selectable), `aria-checked="true" \| "false" \| "mixed"` (checkable), `aria-level`.
- **Keyboard:** `ArrowDown`/`ArrowUp` (visible nodes), `ArrowRight` (expand or move to first child), `ArrowLeft` (collapse or move to parent), `Home`/`End`, `Enter`/`Space` (select/toggle).

---

## 6. Phased Delivery

1. **Phase 1 — Core `<vi-tree>`:** `_tree.scss`, data model, expand/collapse, single/multi selection, cascading checkboxes (with indeterminate), keyboard navigation, ARIA, Storybook stories, and WDIO tests.
2. **Phase 2 — Power Features:** Search filtering, async lazy loading (`loadChildren`), optional `showLines`, and opt-in `virtualized` mode.
3. **Phase 3 — Drag-and-Drop & `<vi-tree-select>`:** Reordering (`vi-tree-drop`), then `<vi-tree-select>` dropdown integrating `<vi-tree>`, search, and `<vi-tag>` chips.
