import { TemplateResult } from 'lit';
import { ViElement } from '../base/vi-element.js';
import { ViTreeNode } from './types.js';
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
export declare class ViTree<T = unknown> extends ViElement {
    static styles: import('lit').CSSResult;
    accessor nodes: readonly ViTreeNode<T>[];
    accessor expandedIds: string[];
    accessor defaultExpandAll: boolean;
    accessor selectable: boolean;
    accessor multiple: boolean;
    accessor selectedId: string;
    accessor selectedIds: string[];
    accessor checkable: boolean;
    accessor checkedIds: string[];
    accessor checkStrictly: boolean;
    accessor showIcons: boolean;
    accessor emptyText: string;
    accessor accessibleName: string;
    accessor searchQuery: string;
    accessor filterFn: ((node: ViTreeNode<T>, query: string) => boolean) | undefined;
    accessor loadChildren: ((node: ViTreeNode<T>) => Promise<ViTreeNode<T>[]>) | undefined;
    accessor showLines: boolean;
    accessor expandOnClick: boolean;
    accessor draggableNodes: boolean;
    accessor virtualized: boolean;
    private accessor _activeId;
    private accessor _loadingIds;
    private accessor _loadedChildren;
    private accessor _draggedId;
    private accessor _dropTargetId;
    private accessor _dropPosition;
    private _didDefaultExpand;
    private _nodeMap;
    private _parentMap;
    private _typeaheadBuffer;
    private _typeaheadTimeout;
    private _loadGeneration;
    private _cancelledLoads;
    disconnectedCallback(): void;
    willUpdate(changed: Map<PropertyKey, unknown>): void;
    private _indexNodes;
    private _getChildren;
    private _nodeHasChildren;
    private _filterNodes;
    private _flattenVisible;
    private _getDescendantIds;
    private _computeCheckSets;
    private _toggleExpand;
    private _toggleSelect;
    private _toggleCheck;
    private _focusRow;
    private _handleKeyDown;
    private _handleTypeahead;
    private _renderLabel;
    private _renderSwitcherIcon;
    private _handleDragStart;
    private _handleDragOver;
    private _handleDrop;
    private _resetDragState;
    private _renderRow;
    render(): TemplateResult;
}
declare global {
    interface HTMLElementTagNameMap {
        'vi-tree': ViTree;
    }
}
//# sourceMappingURL=vi-tree.d.ts.map