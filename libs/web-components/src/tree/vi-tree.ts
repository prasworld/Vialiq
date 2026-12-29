import { css, html, nothing, unsafeCSS, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { styleMap } from 'lit/directives/style-map.js';
import { virtualize } from '@lit-labs/virtualizer/virtualize.js';
import { ViElement } from '../base/vi-element.js';
import '../checkbox/vi-checkbox.js';
import '../icons/vi-icon.js';
import '../spin/vi-spin.js';
import type {
  ViTreeCheckChangeDetail,
  ViTreeDropDetail,
  ViTreeDropPosition,
  ViTreeExpandChangeDetail,
  ViTreeLoadErrorDetail,
  ViTreeNode,
  ViTreeSelectionChangeDetail,
} from './types.js';
import treeStyles from './vi-tree.scss?inline';

interface FlatTreeRow<T = unknown> {
  node: ViTreeNode<T>;
  level: number;
  parentId: string | null;
  hasChildren: boolean;
  expanded: boolean;
  setSize: number;
  posInSet: number;
  /** Tracks for each ancestor column (index 0..level-2) whether that ancestor is the last sibling. */
  isLastInColumn: boolean[];
}

/**
 * vi-tree
 *
 * Hierarchical tree view supporting expand/collapse, single & multiple
 * selection, cascading checkboxes with indeterminate state, WAI-ARIA TreeView
 * semantics, and keyboard navigation with roving `tabindex`.
 *
 * @element vi-tree
 * @fires vi-tree-expand-change - Fired when a branch expands or collapses
 * @fires vi-tree-selection-change - Fired when selection changes
 * @fires vi-tree-check-change - Fired when checkbox state changes
 */
@customElement('vi-tree')
export class ViTree<T = unknown> extends ViElement {
  static override styles = css`
    ${unsafeCSS(treeStyles)}
  `;

  @property({ attribute: false }) accessor nodes: readonly ViTreeNode<T>[] = [];
  @property({ attribute: false }) accessor expandedIds: string[] = [];
  @property({ type: Boolean, attribute: 'default-expand-all' })
  accessor defaultExpandAll = false;
  @property({ type: Boolean, reflect: true }) accessor selectable = true;
  @property({ type: Boolean, reflect: true }) accessor multiple = false;
  @property({ type: String, attribute: 'selected-id', reflect: true })
  accessor selectedId = '';
  @property({ attribute: false }) accessor selectedIds: string[] = [];
  @property({ type: Boolean, reflect: true }) accessor checkable = false;
  @property({ attribute: false }) accessor checkedIds: string[] = [];
  @property({ type: Boolean, attribute: 'check-strictly' })
  accessor checkStrictly = false;
  @property({ type: Boolean, attribute: 'show-icons' })
  accessor showIcons = false;
  @property({ type: String, attribute: 'empty-text' })
  accessor emptyText = 'No items';
  @property({ type: String, attribute: 'accessible-name' })
  accessor accessibleName = '';
  @property({ type: String, attribute: 'search-query' })
  accessor searchQuery = '';
  @property({ attribute: false })
  accessor filterFn:
    | ((node: ViTreeNode<T>, query: string) => boolean)
    | undefined = undefined;
  @property({ attribute: false })
  accessor loadChildren:
    | ((node: ViTreeNode<T>) => Promise<ViTreeNode<T>[]>)
    | undefined = undefined;
  @property({ type: Boolean, attribute: 'show-lines', reflect: true })
  accessor showLines = false;
  @property({ type: Boolean, attribute: 'expand-on-click' })
  accessor expandOnClick = false;
  @property({ type: Boolean, attribute: 'draggable-nodes', reflect: true })
  accessor draggableNodes = false;
  @property({ type: Boolean, reflect: true })
  accessor virtualized = false;

  @state() private accessor _activeId = '';
  @state() private accessor _loadingIds = new Set<string>();
  @state() private accessor _loadedChildren = new Map<
    string,
    ViTreeNode<T>[]
  >();
  @state() private accessor _draggedId = '';
  @state() private accessor _dropTargetId = '';
  @state() private accessor _dropPosition: ViTreeDropPosition | null = null;
  private _didDefaultExpand = false;
  private _nodeMap = new Map<string, ViTreeNode<T>>();
  private _parentMap = new Map<string, string | null>();
  private _typeaheadBuffer = '';
  private _typeaheadTimeout = 0;
  private _loadGeneration = 0;
  private _cancelledLoads = new Set<string>();

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.clearTimeout(this._typeaheadTimeout);
  }

  override willUpdate(changed: Map<PropertyKey, unknown>): void {
    super.willUpdate(changed);
    if (changed.has('nodes')) {
      this._loadGeneration += 1;
      this._loadedChildren = new Map();
      this._loadingIds = new Set();
      this._cancelledLoads.clear();
      this._indexNodes();
      if (
        this.defaultExpandAll &&
        !this._didDefaultExpand &&
        this.nodes.length > 0
      ) {
        this._didDefaultExpand = true;
        const allBranches: string[] = [];
        for (const node of this._nodeMap.values()) {
          if (this._nodeHasChildren(node)) {
            if (
              this.loadChildren &&
              node.hasChildren &&
              !node.children?.length &&
              !this._loadedChildren.has(node.id)
            ) {
              this._toggleExpand(node);
            } else {
              allBranches.push(node.id);
            }
          }
        }
        this.expandedIds = allBranches;
      }
    }
  }

  private _indexNodes(): void {
    this._nodeMap.clear();
    this._parentMap.clear();
    const visited = new Set<string>();
    const visit = (list: readonly ViTreeNode<T>[], parentId: string | null) => {
      for (const node of list) {
        if (visited.has(node.id)) continue;
        visited.add(node.id);
        this._nodeMap.set(node.id, node);
        this._parentMap.set(node.id, parentId);
        const children = this._getChildren(node);
        if (children?.length) {
          visit(children, node.id);
        }
      }
    };
    visit(this.nodes, null);
  }

  private _getChildren(node: ViTreeNode<T>): ViTreeNode<T>[] | undefined {
    if (node.children?.length) return node.children;
    return this._loadedChildren.get(node.id);
  }

  private _nodeHasChildren(node: ViTreeNode<T>): boolean {
    const children = this._getChildren(node);
    return Boolean(node.hasChildren || (children && children.length > 0));
  }

  private _filterNodes(
    list: readonly ViTreeNode<T>[],
    query: string,
    visited: Set<string>,
  ): { nodes: ViTreeNode<T>[]; autoExpanded: Set<string> } {
    const lowerQuery = query.toLowerCase();
    const autoExpanded = new Set<string>();
    const result: ViTreeNode<T>[] = [];

    for (const node of list) {
      if (visited.has(node.id)) continue;
      visited.add(node.id);

      const matches = this.filterFn
        ? this.filterFn(node, query)
        : node.label.toLowerCase().includes(lowerQuery);

      let filteredChildren: ViTreeNode<T>[] = [];
      const children = this._getChildren(node);
      if (children?.length) {
        const childResult = this._filterNodes(children, query, visited);
        filteredChildren = childResult.nodes;
        for (const id of childResult.autoExpanded) {
          autoExpanded.add(id);
        }
      }

      if (matches || filteredChildren.length > 0) {
        if (filteredChildren.length > 0) {
          autoExpanded.add(node.id);
        }
        result.push({
          ...node,
          children: filteredChildren.length > 0 ? filteredChildren : undefined,
        });
      }
    }

    return { nodes: result, autoExpanded };
  }

  private _flattenVisible(): FlatTreeRow<T>[] {
    const query = this.searchQuery.trim();
    const expandedSet = new Set(this.expandedIds);
    let sourceNodes: readonly ViTreeNode<T>[] = this.nodes;

    if (query) {
      const filtered = this._filterNodes(this.nodes, query, new Set<string>());
      sourceNodes = filtered.nodes;
      for (const id of filtered.autoExpanded) {
        expandedSet.add(id);
      }
    }

    const visited = new Set<string>();
    const rows: FlatTreeRow<T>[] = [];
    const visit = (
      list: readonly ViTreeNode<T>[],
      level: number,
      parentId: string | null,
      ancestorLast: boolean[],
    ) => {
      const setSize = list.length;
      list.forEach((node, index) => {
        if (visited.has(node.id)) return;
        visited.add(node.id);
        const hasChildren = this._nodeHasChildren(node);
        const expanded = hasChildren && expandedSet.has(node.id);
        const isLast = index === setSize - 1;
        const isLastInColumn = level > 1 ? [...ancestorLast, isLast] : [];
        rows.push({
          node,
          level,
          parentId,
          hasChildren,
          expanded,
          setSize,
          posInSet: index + 1,
          isLastInColumn,
        });
        const children = this._getChildren(node);
        if (expanded && children?.length) {
          visit(children, level + 1, node.id, isLastInColumn);
        }
      });
    };
    visit(sourceNodes, 1, null, []);
    return rows;
  }

  private _getDescendantIds(node: ViTreeNode<T>): string[] {
    const ids: string[] = [];
    const visited = new Set<string>([node.id]);
    const visit = (children?: ViTreeNode<T>[]) => {
      if (!children) return;
      for (const child of children) {
        if (visited.has(child.id)) continue;
        visited.add(child.id);
        if (!child.disabled) {
          ids.push(child.id);
        }
        visit(this._getChildren(child));
      }
    };
    visit(this._getChildren(node));
    return ids;
  }

  private _computeCheckSets(): {
    checked: Set<string>;
    halfChecked: Set<string>;
  } {
    const explicitChecked = new Set(this.checkedIds);
    const checked = new Set(this.checkedIds);
    const halfChecked = new Set<string>();
    if (this.checkStrictly) {
      return { checked, halfChecked };
    }

    const visited = new Set<string>();
    const compute = (node: ViTreeNode<T>): 'all' | 'some' | 'none' => {
      if (visited.has(node.id)) {
        return checked.has(node.id) ? 'all' : 'none';
      }
      visited.add(node.id);
      const children =
        this._getChildren(node)?.filter((c) => !c.disabled) ?? [];
      if (children.length === 0) {
        return checked.has(node.id) ? 'all' : 'none';
      }
      let allCount = 0;
      let someCount = 0;
      for (const child of children) {
        const status = compute(child);
        if (status === 'all') allCount += 1;
        if (status === 'some') someCount += 1;
      }
      if (allCount === children.length) {
        checked.add(node.id);
        return 'all';
      }
      if (allCount > 0 || someCount > 0) {
        checked.delete(node.id);
        halfChecked.add(node.id);
        return 'some';
      }
      if (explicitChecked.has(node.id)) {
        checked.add(node.id);
        return 'all';
      }
      checked.delete(node.id);
      return 'none';
    };

    for (const root of this.nodes) {
      compute(root);
    }
    return { checked, halfChecked };
  }

  private _toggleExpand(node: ViTreeNode<T>): void {
    if (node.disabled || !this._nodeHasChildren(node)) return;
    const exists = this.expandedIds.includes(node.id);

    // Lazy-load children on first expand when `loadChildren` is provided.
    if (
      !exists &&
      this.loadChildren &&
      node.hasChildren &&
      !node.children?.length &&
      !this._loadedChildren.has(node.id) &&
      !this._loadingIds.has(node.id)
    ) {
      this._cancelledLoads.delete(node.id);
      const nextLoading = new Set(this._loadingIds);
      nextLoading.add(node.id);
      this._loadingIds = nextLoading;

      const loader = this.loadChildren;
      const generation = this._loadGeneration;
      Promise.resolve()
        .then(() => loader(node))
        .then((children) => {
          if (generation !== this._loadGeneration) return;
          const nextMap = new Map(this._loadedChildren);
          nextMap.set(node.id, children);
          this._loadedChildren = nextMap;
          this._indexNodes();
          if (
            !this._cancelledLoads.has(node.id) &&
            !this.expandedIds.includes(node.id)
          ) {
            const nextExpanded = [...this.expandedIds, node.id];
            this.expandedIds = nextExpanded;
            this.dispatchEvent(
              new CustomEvent<ViTreeExpandChangeDetail<T>>(
                'vi-tree-expand-change',
                {
                  detail: {
                    expandedIds: nextExpanded,
                    nodeId: node.id,
                    expanded: true,
                    data: node.data,
                  },
                  bubbles: true,
                  composed: true,
                },
              ),
            );
          }
        })
        .catch((error: unknown) => {
          if (generation !== this._loadGeneration) return;
          this.dispatchEvent(
            new CustomEvent<ViTreeLoadErrorDetail<T>>('vi-tree-load-error', {
              detail: {
                nodeId: node.id,
                error,
                data: node.data,
              },
              bubbles: true,
              composed: true,
            }),
          );
        })
        .finally(() => {
          if (generation !== this._loadGeneration) return;
          this._cancelledLoads.delete(node.id);
          const done = new Set(this._loadingIds);
          done.delete(node.id);
          this._loadingIds = done;
        });
      return;
    }

    if (exists && this._loadingIds.has(node.id)) {
      this._cancelledLoads.add(node.id);
    }

    const nextExpanded = exists
      ? this.expandedIds.filter((id) => id !== node.id)
      : [...this.expandedIds, node.id];
    this.expandedIds = nextExpanded;
    this.dispatchEvent(
      new CustomEvent<ViTreeExpandChangeDetail<T>>('vi-tree-expand-change', {
        detail: {
          expandedIds: nextExpanded,
          nodeId: node.id,
          expanded: !exists,
          data: node.data,
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _toggleSelect(node: ViTreeNode<T>): void {
    if (!this.selectable || node.disabled || node.selectable === false) return;
    this._activeId = node.id;
    let isSelected: boolean;
    let nextSelectedIds: string[];

    if (this.multiple) {
      const exists = this.selectedIds.includes(node.id);
      isSelected = !exists;
      nextSelectedIds = exists
        ? this.selectedIds.filter((id) => id !== node.id)
        : [...this.selectedIds, node.id];
      this.selectedIds = nextSelectedIds;
      this.selectedId = node.id;
    } else {
      if (this.selectedId === node.id) return;
      isSelected = true;
      nextSelectedIds = [node.id];
      this.selectedId = node.id;
      this.selectedIds = nextSelectedIds;
    }

    this.dispatchEvent(
      new CustomEvent<ViTreeSelectionChangeDetail<T>>(
        'vi-tree-selection-change',
        {
          detail: {
            selectedIds: nextSelectedIds,
            selectedId: node.id,
            selected: isSelected,
            data: node.data,
            mode: this.multiple ? 'multiple' : 'single',
          },
          bubbles: true,
          composed: true,
        },
      ),
    );
  }

  private _toggleCheck(node: ViTreeNode<T>): void {
    if (!this.checkable || node.disabled || node.checkable === false) return;
    const current = this._computeCheckSets().checked;
    const nextChecked = !current.has(node.id);
    const nextSet = new Set(this.checkedIds);

    if (nextChecked) {
      nextSet.add(node.id);
      if (!this.checkStrictly) {
        for (const id of this._getDescendantIds(node)) {
          nextSet.add(id);
        }
      }
    } else {
      nextSet.delete(node.id);
      if (!this.checkStrictly) {
        for (const id of this._getDescendantIds(node)) {
          nextSet.delete(id);
        }
      }
    }

    this.checkedIds = Array.from(nextSet);
    const { checked, halfChecked } = this._computeCheckSets();
    this.checkedIds = Array.from(checked);

    this.dispatchEvent(
      new CustomEvent<ViTreeCheckChangeDetail<T>>('vi-tree-check-change', {
        detail: {
          checkedIds: this.checkedIds,
          halfCheckedIds: Array.from(halfChecked),
          nodeId: node.id,
          checked: nextChecked,
          data: node.data,
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _focusRow(id: string): void {
    this._activeId = id;
    requestAnimationFrame(() => {
      const target = this.shadowRoot?.querySelector(
        `[data-node-id="${CSS.escape(id)}"]`,
      ) as HTMLElement | null;
      target?.scrollIntoView?.({ block: 'nearest' });
      target?.focus();
    });
  }

  private _handleKeyDown = (e: KeyboardEvent): void => {
    const rows = this._flattenVisible().filter((r) => !r.node.disabled);
    if (!rows.length) return;

    const currentEl = (e.target as HTMLElement | null)?.closest(
      '[data-node-id]',
    ) as HTMLElement | null;
    const currentId = currentEl?.getAttribute('data-node-id') ?? this._activeId;
    const currentIndex = rows.findIndex((r) => r.node.id === currentId);
    const current = currentIndex >= 0 ? rows[currentIndex] : rows[0];

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next =
        rows[Math.min(rows.length - 1, Math.max(0, currentIndex) + 1)];
      if (next) this._focusRow(next.node.id);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev =
        rows[Math.max(0, (currentIndex >= 0 ? currentIndex : 1) - 1)];
      if (prev) this._focusRow(prev.node.id);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (current.hasChildren && !current.expanded) {
        this._toggleExpand(current.node);
      } else if (current.expanded && currentIndex < rows.length - 1) {
        this._focusRow(rows[currentIndex + 1].node.id);
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (current.hasChildren && current.expanded) {
        this._toggleExpand(current.node);
      } else if (current.parentId) {
        this._focusRow(current.parentId);
      }
    } else if (e.key === 'Home') {
      e.preventDefault();
      this._focusRow(rows[0].node.id);
    } else if (e.key === 'End') {
      e.preventDefault();
      this._focusRow(rows[rows.length - 1].node.id);
    } else if (e.key === '*') {
      e.preventDefault();
      const siblings = rows.filter(
        (r) => r.parentId === current.parentId && r.hasChildren && !r.expanded,
      );
      for (const sibling of siblings) {
        this._toggleExpand(sibling.node);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (this.checkable && current.node.checkable !== false && e.key === ' ') {
        this._toggleCheck(current.node);
      } else if (this.selectable) {
        this._toggleSelect(current.node);
      } else if (current.hasChildren) {
        this._toggleExpand(current.node);
      }
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      this._handleTypeahead(e.key, rows, currentIndex);
    }
  };

  private _handleTypeahead(
    key: string,
    rows: FlatTreeRow<T>[],
    currentIndex: number,
  ): void {
    this._typeaheadBuffer += key.toLowerCase();
    window.clearTimeout(this._typeaheadTimeout);
    this._typeaheadTimeout = window.setTimeout(() => {
      this._typeaheadBuffer = '';
    }, 500);

    const search =
      this._typeaheadBuffer.length > 1 &&
      this._typeaheadBuffer
        .split('')
        .every((ch) => ch === this._typeaheadBuffer[0])
        ? this._typeaheadBuffer[0]
        : this._typeaheadBuffer;

    const startIndex = currentIndex >= 0 ? currentIndex + 1 : 0;
    for (let i = 0; i < rows.length; i++) {
      const candidate = rows[(startIndex + i) % rows.length];
      if (candidate.node.label.toLowerCase().startsWith(search)) {
        this._focusRow(candidate.node.id);
        break;
      }
    }
  }

  private _renderLabel(label: string): TemplateResult | string {
    const query = this.searchQuery.trim();
    if (!query) return label;

    const lowerLabel = label.toLowerCase();
    const lowerQuery = query.toLowerCase();
    const parts: Array<string | TemplateResult> = [];
    let cursor = 0;

    while (cursor < label.length) {
      const index = lowerLabel.indexOf(lowerQuery, cursor);
      if (index === -1) {
        parts.push(label.slice(cursor));
        break;
      }
      if (index > cursor) {
        parts.push(label.slice(cursor, index));
      }
      parts.push(
        html`<mark class="vi-tree-node__highlight"
          >${label.slice(index, index + query.length)}</mark
        >`,
      );
      cursor = index + query.length;
    }

    return html`${parts}`;
  }

  private _renderSwitcherIcon(): TemplateResult {
    return html`
      <svg
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M4.5 2.5L8 6L4.5 9.5"></path>
      </svg>
    `;
  }

  private _handleDragStart = (e: DragEvent, node: ViTreeNode<T>): void => {
    if (!this.draggableNodes || node.disabled) {
      e.preventDefault();
      return;
    }
    this._draggedId = node.id;
    e.dataTransfer?.setData('text/plain', node.id);
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
    }
  };

  private _handleDragOver = (e: DragEvent, node: ViTreeNode<T>): void => {
    if (
      !this.draggableNodes ||
      !this._draggedId ||
      this._draggedId === node.id ||
      node.disabled
    ) {
      return;
    }
    const draggedNode = this._nodeMap.get(this._draggedId);
    if (draggedNode && this._getDescendantIds(draggedNode).includes(node.id)) {
      return;
    }
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move';
    }
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const ratio = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5;
    const position: ViTreeDropPosition =
      ratio < 0.25 ? 'before' : ratio > 0.75 ? 'after' : 'inside';

    if (this._dropTargetId !== node.id || this._dropPosition !== position) {
      this._dropTargetId = node.id;
      this._dropPosition = position;
    }
  };

  private _handleDrop = (e: DragEvent, target: ViTreeNode<T>): void => {
    e.preventDefault();
    const draggedId = this._draggedId;
    const position = this._dropPosition ?? 'inside';
    this._resetDragState();

    if (
      !this.draggableNodes ||
      !draggedId ||
      draggedId === target.id ||
      target.disabled
    ) {
      return;
    }
    const draggedNode = this._nodeMap.get(draggedId);
    if (
      draggedNode &&
      this._getDescendantIds(draggedNode).includes(target.id)
    ) {
      return;
    }

    this.dispatchEvent(
      new CustomEvent<ViTreeDropDetail<T>>('vi-tree-drop', {
        detail: {
          draggedId,
          targetId: target.id,
          position,
          draggedData: draggedNode?.data,
          targetData: target.data,
        },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private _resetDragState = (): void => {
    this._draggedId = '';
    this._dropTargetId = '';
    this._dropPosition = null;
  };

  private _renderRow(
    row: FlatTreeRow<T>,
    checked: Set<string>,
    halfChecked: Set<string>,
    activeId: string,
  ): TemplateResult {
    const { node, level, hasChildren, expanded, setSize, posInSet } = row;
    const isSelected = this.multiple
      ? this.selectedIds.includes(node.id)
      : this.selectedId === node.id;
    const isChecked = checked.has(node.id);
    const isIndeterminate = halfChecked.has(node.id);
    const isFocusable = !node.disabled && node.id === activeId;
    const isLoading = this._loadingIds.has(node.id);

    return html`
      <div
        class=${classMap({
          'vi-tree-node': true,
          'vi-tree-node--selected': this.selectable && isSelected,
          'vi-tree-node--disabled': Boolean(node.disabled),
          'vi-tree-node--dragging': this._draggedId === node.id,
          'vi-tree-node--drop-before':
            this._dropTargetId === node.id && this._dropPosition === 'before',
          'vi-tree-node--drop-inside':
            this._dropTargetId === node.id && this._dropPosition === 'inside',
          'vi-tree-node--drop-after':
            this._dropTargetId === node.id && this._dropPosition === 'after',
        })}
        part="node"
        role="treeitem"
        data-node-id=${node.id}
        draggable=${this.draggableNodes && !node.disabled ? 'true' : nothing}
        tabindex=${isFocusable ? '0' : '-1'}
        @dragstart=${(e: DragEvent) => this._handleDragStart(e, node)}
        @dragover=${(e: DragEvent) => this._handleDragOver(e, node)}
        @drop=${(e: DragEvent) => this._handleDrop(e, node)}
        @dragend=${this._resetDragState}
        aria-level=${String(level)}
        aria-setsize=${String(setSize)}
        aria-posinset=${String(posInSet)}
        aria-expanded=${hasChildren ? String(expanded) : nothing}
        aria-selected=${this.selectable ? String(isSelected) : nothing}
        aria-checked=${this.checkable
          ? isIndeterminate
            ? 'mixed'
            : String(isChecked)
          : nothing}
        aria-disabled=${node.disabled ? 'true' : nothing}
        @click=${() => {
          if (node.disabled) return;
          this._activeId = node.id;
          if (this.checkable && node.checkable !== false) {
            return;
          }
          if (this.selectable) {
            this._toggleSelect(node);
          }
          if ((this.expandOnClick || !this.selectable) && hasChildren) {
            this._toggleExpand(node);
          }
        }}
      >
        <span
          class="vi-tree-node__indent"
          style=${styleMap({ width: `${(level - 1) * 18}px` })}
          aria-hidden="true"
        >
          ${this.showLines && level > 1
            ? row.isLastInColumn.map(
                (colIsLast, i) => html`
                  <span
                    class=${classMap({
                      'vi-tree-node__line': true,
                      'vi-tree-node__line--current': i === level - 2,
                      'vi-tree-node__line--last': colIsLast,
                    })}
                  ></span>
                `,
              )
            : nothing}
        </span>
        <span
          class=${classMap({
            'vi-tree-node__switcher': true,
            'vi-tree-node__switcher--expanded': expanded && !isLoading,
            'vi-tree-node__switcher--leaf': !hasChildren,
          })}
          aria-hidden="true"
          @click=${(e: Event) => {
            e.stopPropagation();
            if (node.disabled || isLoading) return;
            this._toggleExpand(node);
          }}
        >
          ${isLoading
            ? html`<vi-spin size="sm"></vi-spin>`
            : this._renderSwitcherIcon()}
        </span>
        ${this.checkable && node.checkable !== false
          ? html`
              <vi-checkbox
                class="vi-tree-node__checkbox"
                size="sm"
                tabindex="-1"
                .checked=${isChecked}
                .indeterminate=${isIndeterminate}
                ?disabled=${Boolean(node.disabled)}
                @click=${(e: Event) => e.stopPropagation()}
                @vi-checkbox-change=${() => this._toggleCheck(node)}
              >
                ${this.showIcons && node.icon
                  ? html`
                      <span class="vi-tree-node__icon" aria-hidden="true">
                        <vi-icon
                          name=${node.icon}
                          style="--vi-icon-size: 14px"
                        ></vi-icon>
                      </span>
                    `
                  : nothing}
                <span class="vi-tree-node__label"
                  >${this._renderLabel(node.label)}</span
                >
              </vi-checkbox>
            `
          : html`
              ${this.showIcons && node.icon
                ? html`
                    <span class="vi-tree-node__icon" aria-hidden="true">
                      <vi-icon
                        name=${node.icon}
                        style="--vi-icon-size: 14px"
                      ></vi-icon>
                    </span>
                  `
                : nothing}
              <span class="vi-tree-node__label"
                >${this._renderLabel(node.label)}</span
              >
            `}
      </div>
    `;
  }

  override render(): TemplateResult {
    const rows = this._flattenVisible();
    if (!rows.length) {
      return html`
        <div
          class="vi-tree"
          role="tree"
          part="tree"
          aria-label=${this.accessibleName ||
          this.getAttribute('aria-label') ||
          nothing}
          aria-labelledby=${this.getAttribute('aria-labelledby') || nothing}
        >
          <div class="vi-tree__empty">${this.emptyText}</div>
        </div>
      `;
    }

    const { checked, halfChecked } = this._computeCheckSets();
    const firstEnabled = rows.find((r) => !r.node.disabled)?.node.id ?? '';
    const activeId = rows.some(
      (r) => r.node.id === this._activeId && !r.node.disabled,
    )
      ? this._activeId
      : firstEnabled;

    return html`
      <div
        class=${classMap({
          'vi-tree': true,
          'vi-tree--lines': this.showLines,
        })}
        role="tree"
        part="tree"
        aria-label=${this.accessibleName ||
        this.getAttribute('aria-label') ||
        nothing}
        aria-labelledby=${this.getAttribute('aria-labelledby') || nothing}
        aria-multiselectable=${this.multiple ? 'true' : nothing}
        @keydown=${this._handleKeyDown}
        @dragleave=${(e: DragEvent) => {
          const current = e.currentTarget as HTMLElement;
          if (!current.contains(e.relatedTarget as Node | null)) {
            this._dropTargetId = '';
            this._dropPosition = null;
          }
        }}
      >
        ${this.virtualized
          ? virtualize({
              scroller: true,
              items: rows,
              renderItem: (row) =>
                this._renderRow(row, checked, halfChecked, activeId),
            })
          : rows.map((row) =>
              this._renderRow(row, checked, halfChecked, activeId),
            )}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'vi-tree': ViTree;
  }
}
