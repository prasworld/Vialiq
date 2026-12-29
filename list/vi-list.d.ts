import { TemplateResult } from 'lit';
import { ViElement } from '../base/vi-element.js';
import { ListLayout, ListSize, ViListInfiniteScrollConfig, ViListItemTemplate } from './types.js';
/**
 * vi-list
 *
 * Structured entity list supporting vertical & grid layouts, header/footer
 * slots, data-driven `items` + `itemTemplate` rendering, slotted `<vi-list-item>`
 * children, skeleton loading, empty state, and configurable infinite scroll.
 *
 * @element vi-list
 * @slot - `<vi-list-item>` children (when not using `items` / `itemTemplate`)
 * @slot header - Optional list header
 * @slot footer - Optional list footer
 * @slot empty - Custom empty state content
 * @slot load-more - Optional load-more trigger area
 *
 * @fires vi-list-scroll - Fired on infinite scroll threshold with `{ direction, page, pageSize }`
 * @fires vi-list-selection-change - Fired when selection changes with `{ selectedIds, selectedId, selected, data, mode }`
 */
export declare class ViList<T = unknown> extends ViElement {
    static styles: import('lit').CSSResult;
    accessor layout: ListLayout;
    accessor size: ListSize;
    accessor bordered: boolean;
    accessor split: boolean;
    accessor loading: boolean;
    accessor emptyText: string;
    accessor gridColumns: number;
    accessor maxHeight: string;
    /** Currently selected `<vi-list-item>` `id` (preserved across infinite/virtualized scrolling). */
    accessor selectedId: string;
    /** Enables multi-selection mode (tracks `selectedIds`). */
    accessor multiple: boolean;
    /** Selected item IDs when `multiple` is enabled. */
    accessor selectedIds: string[];
    /** Optional data array for template-driven rendering. */
    accessor items: readonly T[] | undefined;
    /** Template callback used to render each item when `items` is provided. */
    accessor itemTemplate: ViListItemTemplate<T> | undefined;
    /** Infinite scroll configuration object (offset, page, pageSize, direction, etc.). */
    accessor infiniteScrollConfig: ViListInfiniteScrollConfig | undefined;
    /** Enables DOM virtualization via `@lit-labs/virtualizer` for very large lists (e.g. 10k+ items). */
    accessor virtualized: boolean;
    private accessor _bodyEl;
    private accessor _itemsEl;
    private accessor _hasHeader;
    private accessor _hasFooter;
    private accessor _hasLoadMore;
    private accessor _hasSlottedItems;
    private accessor _hasClickableItems;
    private _lastScrollTop;
    private _lastEmitTimestamp;
    private _activeItemId;
    private get _scrollConfig();
    private _handleHeaderSlotChange;
    private _handleFooterSlotChange;
    private _handleLoadMoreSlotChange;
    private _handleDefaultSlotChange;
    private get _isSelectionActive();
    private _isItemSelected;
    private _syncRovingTabIndex;
    private _syncSlottedItems;
    private _syncShadowItems;
    private _handleRangeChanged;
    private _handleActionsChange;
    connectedCallback(): void;
    disconnectedCallback(): void;
    updated(changed: Map<PropertyKey, unknown>): void;
    private _handleItemClick;
    private _handleScroll;
    private _getFocusableItems;
    private _handleListKeyDown;
    /** Exposes scroll container for programmatic positioning (e.g. jump to top). */
    get scrollContainer(): HTMLElement | null;
    private _renderBodyContent;
    render(): TemplateResult;
}
declare global {
    interface HTMLElementTagNameMap {
        'vi-list': ViList;
    }
}
//# sourceMappingURL=vi-list.d.ts.map