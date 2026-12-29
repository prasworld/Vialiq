export interface ViTreeNode<T = unknown> {
    /** Required unique identifier for selection, expand state, and automation testing. */
    id: string;
    /** Display label for the tree node. */
    label: string;
    /** Nested child nodes. */
    children?: ViTreeNode<T>[];
    /** Distinguishes async lazy-loading branches from leaves before children load. */
    hasChildren?: boolean;
    /** Disables interaction on this node. */
    disabled?: boolean;
    /** Overrides selection capability for this node. */
    selectable?: boolean;
    /** Overrides checkbox visibility for this node when tree is `checkable`. */
    checkable?: boolean;
    /** Optional icon name rendered via `<vi-icon>`. */
    icon?: string;
    /** Arbitrary record metadata emitted in events. */
    data?: T;
}
export interface ViTreeExpandChangeDetail<T = unknown> {
    expandedIds: string[];
    nodeId: string;
    expanded: boolean;
    data?: T;
}
export interface ViTreeSelectionChangeDetail<T = unknown> {
    selectedIds: string[];
    selectedId: string;
    selected: boolean;
    data?: T;
    mode: 'single' | 'multiple';
}
export interface ViTreeCheckChangeDetail<T = unknown> {
    checkedIds: string[];
    halfCheckedIds: string[];
    nodeId: string;
    checked: boolean;
    data?: T;
}
export type ViTreeDropPosition = 'before' | 'inside' | 'after';
export interface ViTreeDropDetail<T = unknown> {
    draggedId: string;
    targetId: string;
    position: ViTreeDropPosition;
    draggedData?: T;
    targetData?: T;
}
export interface ViTreeLoadErrorDetail<T = unknown> {
    nodeId: string;
    error: unknown;
    data?: T;
}
//# sourceMappingURL=types.d.ts.map