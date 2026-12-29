import { css, html, nothing, unsafeCSS, type TemplateResult } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { styleMap } from 'lit/directives/style-map.js';
import { virtualize } from '@lit-labs/virtualizer/virtualize.js';
import { ViElement } from '../base/vi-element.js';
import '../skeleton/vi-skeleton.js';
import '../spin/vi-spin.js';
import {
  DEFAULT_INFINITE_SCROLL_CONFIG,
  type ListLayout,
  type ListScrollDirection,
  type ListSize,
  type ViListInfiniteScrollConfig,
  type ViListItemTemplate,
  type ViListScrollEventDetail,
  type ViListSelectionChangeEventDetail,
} from './types.js';
import listStyles from './vi-list.scss?inline';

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
@customElement('vi-list')
export class ViList<T = unknown> extends ViElement {
  static override styles = css`
    ${unsafeCSS(listStyles)}
  `;

  @property({ type: String, reflect: true }) accessor layout: ListLayout =
    'vertical';
  @property({ type: String, reflect: true }) accessor size: ListSize = 'md';
  @property({ type: Boolean, reflect: true }) accessor bordered = false;
  @property({ type: Boolean, reflect: true }) accessor split = true;
  @property({ type: Boolean, reflect: true }) accessor loading = false;
  @property({ type: String, attribute: 'empty-text' })
  accessor emptyText = 'No items to display';
  @property({ type: Number, attribute: 'grid-columns' })
  accessor gridColumns = 3;
  @property({ type: String, attribute: 'max-height' })
  accessor maxHeight = '';
  /** Currently selected `<vi-list-item>` `id` (preserved across infinite/virtualized scrolling). */
  @property({ type: String, attribute: 'selected-id', reflect: true })
  accessor selectedId = '';
  /** Enables multi-selection mode (tracks `selectedIds`). */
  @property({ type: Boolean, reflect: true }) accessor multiple = false;
  /** Selected item IDs when `multiple` is enabled. */
  @property({ attribute: false }) accessor selectedIds: string[] = [];

  /** Optional data array for template-driven rendering. */
  @property({ attribute: false }) accessor items: readonly T[] | undefined;

  /** Template callback used to render each item when `items` is provided. */
  @property({ attribute: false })
  accessor itemTemplate: ViListItemTemplate<T> | undefined;

  /** Infinite scroll configuration object (offset, page, pageSize, direction, etc.). */
  @property({ attribute: false })
  accessor infiniteScrollConfig: ViListInfiniteScrollConfig | undefined;

  /** Enables DOM virtualization via `@lit-labs/virtualizer` for very large lists (e.g. 10k+ items). */
  @property({ type: Boolean, reflect: true }) accessor virtualized = false;

  @query('.vi-list__body') private accessor _bodyEl: HTMLDivElement | null =
    null;
  @query('.vi-list__items') private accessor _itemsEl: HTMLDivElement | null =
    null;

  @state() private accessor _hasHeader = false;
  @state() private accessor _hasFooter = false;
  @state() private accessor _hasLoadMore = false;
  @state() private accessor _hasSlottedItems = false;
  @state() private accessor _hasClickableItems = false;

  private _lastScrollTop = 0;
  private _lastEmitTimestamp = 0;
  private _activeItemId = '';

  private get _scrollConfig(): Required<ViListInfiniteScrollConfig> {
    return {
      ...DEFAULT_INFINITE_SCROLL_CONFIG,
      ...this.infiniteScrollConfig,
    };
  }

  private _handleHeaderSlotChange(e: Event): void {
    const slot = e.target as HTMLSlotElement;
    this._hasHeader = slot.assignedNodes({ flatten: true }).length > 0;
  }

  private _handleFooterSlotChange(e: Event): void {
    const slot = e.target as HTMLSlotElement;
    this._hasFooter = slot.assignedNodes({ flatten: true }).length > 0;
  }

  private _handleLoadMoreSlotChange(e: Event): void {
    const slot = e.target as HTMLSlotElement;
    this._hasLoadMore = slot.assignedNodes({ flatten: true }).length > 0;
  }

  private _handleDefaultSlotChange(e: Event): void {
    const slot = e.target as HTMLSlotElement;
    const assigned = slot.assignedElements({ flatten: true });
    this._hasSlottedItems = assigned.length > 0;
    this._syncSlottedItems(assigned);
  }

  private get _isSelectionActive(): boolean {
    return (
      this._hasClickableItems ||
      this.multiple ||
      Boolean(this.selectedId) ||
      this.selectedIds.length > 0
    );
  }

  private _isItemSelected(id: string): boolean {
    if (!id) return false;
    return this.multiple
      ? this.selectedIds.includes(id)
      : id === this.selectedId;
  }

  private _syncRovingTabIndex(
    elements: Array<
      HTMLElement & {
        clickable?: boolean;
        disabled?: boolean;
        tabStop?: number;
      }
    >,
  ): void {
    const focusable = elements.filter((el) => el.clickable && !el.disabled);
    if (!focusable.length) return;
    if (!this._isSelectionActive) {
      for (const el of focusable) {
        el.tabStop = undefined;
      }
      return;
    }
    const activeId = focusable.some((el) => el.id === this._activeItemId)
      ? this._activeItemId
      : focusable.some((el) => el.id === this.selectedId)
        ? this.selectedId
        : focusable[0].id;
    this._activeItemId = activeId;
    for (const el of focusable) {
      const isActive = el.id === activeId;
      el.tabStop = isActive ? 0 : -1;
      const actions = el.querySelectorAll<HTMLElement>('[slot="actions"]');
      for (const action of actions) {
        if (!action.hasAttribute('disabled')) {
          action.tabIndex = isActive ? 0 : -1;
        }
      }
    }
  }

  private _syncSlottedItems(elements: Element[]): void {
    const selectionActive = this._isSelectionActive;
    const listItems: Array<
      HTMLElement & {
        size?: ListSize;
        split?: boolean;
        bordered?: boolean;
        selected?: boolean;
        selectable?: boolean;
        clickable?: boolean;
        disabled?: boolean;
        tabStop?: number;
      }
    > = [];
    for (const el of elements) {
      if (el.tagName === 'VI-LIST-ITEM') {
        const item = el as HTMLElement & {
          size?: ListSize;
          split?: boolean;
          bordered?: boolean;
          selected?: boolean;
          selectable?: boolean;
          clickable?: boolean;
          disabled?: boolean;
          tabStop?: number;
        };
        if (this.layout === 'grid') {
          item.split = false;
          item.bordered = true;
        } else {
          item.split = this.split;
          item.bordered = false;
        }
        item.size = this.size;
        item.selectable = selectionActive;
        item.selected = this._isItemSelected(item.id);
        listItems.push(item);
      }
    }
    const hasClickable = listItems.some((item) => Boolean(item.clickable));
    if (hasClickable !== this._hasClickableItems) {
      this._hasClickableItems = hasClickable;
    }
    this._syncRovingTabIndex(listItems);
  }

  private _syncShadowItems(): void {
    if (!this.shadowRoot) return;
    const selectionActive = this._isSelectionActive;
    const shadowItems = Array.from(
      this.shadowRoot.querySelectorAll('vi-list-item'),
    ) as Array<
      HTMLElement & {
        size?: ListSize;
        split?: boolean;
        bordered?: boolean;
        selected?: boolean;
        selectable?: boolean;
        clickable?: boolean;
        disabled?: boolean;
        tabStop?: number;
      }
    >;
    const hasClickable = shadowItems.some((item) => Boolean(item.clickable));
    if (hasClickable !== this._hasClickableItems) {
      this._hasClickableItems = hasClickable;
    }
    for (const item of shadowItems) {
      if (this.layout === 'grid') {
        item.split = false;
        item.bordered = true;
      } else {
        item.split = this.split;
        item.bordered = false;
      }
      item.size = this.size;
      item.selectable = selectionActive || hasClickable;
      item.selected = this._isItemSelected(item.id);
    }
    this._syncRovingTabIndex(shadowItems);
  }

  private _handleRangeChanged = (): void => {
    queueMicrotask(() => this._syncShadowItems());
  };

  private _handleActionsChange = (): void => {
    this._syncRovingTabIndex(this._getFocusableItems());
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener(
      'vi-list-item-actions-change',
      this._handleActionsChange,
    );
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener(
      'vi-list-item-actions-change',
      this._handleActionsChange,
    );
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    super.updated(changed);
    if (
      changed.has('split') ||
      changed.has('layout') ||
      changed.has('size') ||
      changed.has('selectedId') ||
      changed.has('selectedIds') ||
      changed.has('multiple') ||
      changed.has('items')
    ) {
      const slot = this.shadowRoot?.querySelector(
        'slot:not([name])',
      ) as HTMLSlotElement | null;
      if (slot) {
        this._syncSlottedItems(slot.assignedElements({ flatten: true }));
      }
      this._syncShadowItems();
    }
  }

  private _handleItemClick = (e: Event): void => {
    const detail = (e as CustomEvent<{ id?: string; data?: T }>).detail;
    const id = detail?.id;
    if (!id) return;

    let isSelected: boolean;
    let nextSelectedIds: string[];

    if (this.multiple) {
      const exists = this.selectedIds.includes(id);
      isSelected = !exists;
      nextSelectedIds = exists
        ? this.selectedIds.filter((entry) => entry !== id)
        : [...this.selectedIds, id];
      this.selectedIds = nextSelectedIds;
      this.selectedId = id;
    } else {
      if (this.selectedId === id) {
        return;
      }
      isSelected = true;
      nextSelectedIds = [id];
      this.selectedId = id;
      this.selectedIds = nextSelectedIds;
    }

    this.dispatchEvent(
      new CustomEvent<ViListSelectionChangeEventDetail<T>>(
        'vi-list-selection-change',
        {
          detail: {
            selectedIds: nextSelectedIds,
            selectedId: id,
            selected: isSelected,
            data: detail?.data,
            mode: this.multiple ? 'multiple' : 'single',
          },
          bubbles: true,
          composed: true,
        },
      ),
    );
  };

  private _handleScroll = (e: Event): void => {
    const cfg = this._scrollConfig;
    const el = this.scrollContainer;
    if (!cfg.enabled || !el || cfg.loading || !cfg.hasMore) return;
    if (e.currentTarget && e.currentTarget !== el) return;

    const { scrollTop, scrollHeight, clientHeight } = el;
    const direction: ListScrollDirection =
      scrollTop >= this._lastScrollTop ? 'down' : 'up';
    this._lastScrollTop = scrollTop;

    const now = Date.now();
    if (now - this._lastEmitTimestamp < cfg.debounceMs) return;

    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
    const distanceFromTop = scrollTop;

    const shouldEmitDown =
      (cfg.direction === 'down' || cfg.direction === 'both') &&
      direction === 'down' &&
      distanceFromBottom <= cfg.offset;

    const shouldEmitUp =
      (cfg.direction === 'up' || cfg.direction === 'both') &&
      direction === 'up' &&
      distanceFromTop <= cfg.offset;

    if (!shouldEmitDown && !shouldEmitUp) return;

    this._lastEmitTimestamp = now;
    this.dispatchEvent(
      new CustomEvent<ViListScrollEventDetail>('vi-list-scroll', {
        detail: {
          direction,
          page: cfg.page,
          pageSize: cfg.pageSize,
        },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private _getFocusableItems(): HTMLElement[] {
    const slotted = Array.from(
      this.querySelectorAll('vi-list-item[clickable]:not([disabled])'),
    ) as HTMLElement[];
    if (slotted.length > 0) return slotted;
    return Array.from(
      this.shadowRoot?.querySelectorAll(
        'vi-list-item[clickable]:not([disabled])',
      ) ?? [],
    ) as HTMLElement[];
  }

  private _handleListKeyDown = (e: KeyboardEvent): void => {
    if (e.defaultPrevented) return;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    if (
      e
        .composedPath()
        .some(
          (node) =>
            node instanceof HTMLElement &&
            (node.getAttribute('slot') === 'actions' ||
              node.getAttribute('role') === 'menu' ||
              node.tagName === 'VI-MENU' ||
              node.tagName === 'VI-KEBAB-MENU'),
        )
    ) {
      return;
    }
    const items = this._getFocusableItems();
    if (!items.length) return;

    const currentItem = e
      .composedPath()
      .find(
        (node): node is HTMLElement =>
          node instanceof HTMLElement && node.tagName === 'VI-LIST-ITEM',
      );
    let currentIndex = currentItem ? items.indexOf(currentItem) : -1;
    // Start from the currently selected visible row if none is focused, else first row
    if (currentIndex === -1 && this.selectedId) {
      currentIndex = items.findIndex((item) => item.id === this.selectedId);
    }

    e.preventDefault();
    if (this.virtualized && (e.key === 'Home' || e.key === 'End')) {
      const scroller = this.scrollContainer;
      if (scroller) {
        scroller.scrollTop = e.key === 'Home' ? 0 : scroller.scrollHeight;
        scroller.dispatchEvent(new Event('scroll'));
      }
      requestAnimationFrame(() => {
        const mounted = this._getFocusableItems();
        if (!mounted.length) return;
        const target =
          e.key === 'Home' ? mounted[0] : mounted[mounted.length - 1];
        const inner = target?.shadowRoot?.querySelector(
          '.vi-list-item',
        ) as HTMLElement | null;
        (inner ?? target)?.focus();
      });
      return;
    }

    let targetIndex = 0;
    if (e.key === 'ArrowDown') {
      if (this.virtualized && currentIndex === items.length - 1) {
        const scroller = this.scrollContainer;
        const rowHeight = currentItem?.getBoundingClientRect().height || 64;
        if (scroller && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight) {
          scroller.scrollTop += rowHeight;
          scroller.dispatchEvent(new Event('scroll'));
          requestAnimationFrame(() => {
            const mounted = this._getFocusableItems();
            const currentPos = currentItem ? mounted.indexOf(currentItem) : -1;
            const next =
              currentPos >= 0 && currentPos < mounted.length - 1
                ? mounted[currentPos + 1]
                : mounted[mounted.length - 1];
            if (next) {
              this._activeItemId = next.id;
              this._syncRovingTabIndex(mounted);
              const inner = next.shadowRoot?.querySelector(
                '.vi-list-item',
              ) as HTMLElement | null;
              (inner ?? next).focus();
            }
          });
          return;
        }
      }
      targetIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
    } else if (e.key === 'ArrowUp') {
      if (this.virtualized && currentIndex === 0) {
        const scroller = this.scrollContainer;
        const rowHeight = currentItem?.getBoundingClientRect().height || 64;
        if (scroller && scroller.scrollTop > 0) {
          scroller.scrollTop = Math.max(0, scroller.scrollTop - rowHeight);
          scroller.dispatchEvent(new Event('scroll'));
          requestAnimationFrame(() => {
            const mounted = this._getFocusableItems();
            const currentPos = currentItem ? mounted.indexOf(currentItem) : -1;
            const prev =
              currentPos > 0 ? mounted[currentPos - 1] : mounted[0];
            if (prev) {
              this._activeItemId = prev.id;
              this._syncRovingTabIndex(mounted);
              const inner = prev.shadowRoot?.querySelector(
                '.vi-list-item',
              ) as HTMLElement | null;
              (inner ?? prev).focus();
            }
          });
          return;
        }
      }
      targetIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
    } else if (e.key === 'Home') {
      targetIndex = 0;
    } else if (e.key === 'End') {
      targetIndex = items.length - 1;
    }

    const target = items[targetIndex];
    if (target) {
      this._activeItemId = target.id;
      this._syncRovingTabIndex(items);
    }
    const inner = target?.shadowRoot?.querySelector(
      '.vi-list-item',
    ) as HTMLElement | null;
    target?.scrollIntoView?.({ block: 'nearest' });
    (inner ?? target)?.focus();
  };

  /** Exposes scroll container for programmatic positioning (e.g. jump to top). */
  get scrollContainer(): HTMLElement | null {
    return this.virtualized && this._itemsEl ? this._itemsEl : this._bodyEl;
  }

  private _renderBodyContent(): TemplateResult {
    const isDataMode = Array.isArray(this.items);
    const hasItems = isDataMode
      ? this.items!.length > 0
      : this._hasSlottedItems;

    if (this.loading && !hasItems) {
      return html`
        <div class="vi-list__skeleton-group" part="loading">
          <vi-skeleton></vi-skeleton>
          <vi-skeleton></vi-skeleton>
          <vi-skeleton></vi-skeleton>
        </div>
      `;
    }

    if (isDataMode && this.items!.length > 0) {
      const renderItem = (item: T, index: number) => {
        if (this.itemTemplate) {
          return this.itemTemplate(item, index);
        }
        const itemId =
          item && typeof item === 'object' && 'id' in item
            ? String((item as { id: unknown }).id)
            : `vi-list-item-${index}`;
        return html`
          <vi-list-item
            id=${itemId}
            .data=${item}
            size=${this.size}
            ?clickable=${this._isSelectionActive}
            ?split=${this.layout === 'vertical' && this.split}
            ?bordered=${this.layout === 'grid'}
          >
            ${String(item)}
          </vi-list-item>
        `;
      };

      return html`
        <div
          class="vi-list__items"
          role=${this._isSelectionActive ? 'listbox' : 'list'}
          aria-label=${this.ariaLabel || this.getAttribute('aria-label') || nothing}
          aria-labelledby=${this.getAttribute('aria-labelledby') || nothing}
          aria-multiselectable=${this._isSelectionActive && this.multiple
            ? 'true'
            : nothing}
          part="items"
          style=${this.virtualized
            ? styleMap({
                height: this.maxHeight || '100%',
                overflowY: 'auto',
                flex: '1 1 auto',
              })
            : nothing}
          @scroll=${this.virtualized ? this._handleScroll : nothing}
          @rangeChanged=${this.virtualized ? this._handleRangeChanged : nothing}
        >
          ${this.virtualized
            ? virtualize({
                scroller: true,
                items: this.items as T[],
                renderItem,
              })
            : this.items!.map((item, index) => renderItem(item, index))}
        </div>
      `;
    }

    return html`
      <div
        class="vi-list__items"
        role=${this._isSelectionActive ? 'listbox' : 'list'}
        aria-label=${this.ariaLabel || this.getAttribute('aria-label') || nothing}
        aria-labelledby=${this.getAttribute('aria-labelledby') || nothing}
        aria-multiselectable=${this._isSelectionActive && this.multiple
          ? 'true'
          : nothing}
        part="items"
        ?hidden=${!hasItems}
      >
        <slot @slotchange=${this._handleDefaultSlotChange}></slot>
      </div>
      ${!hasItems && !this.loading
        ? html`
            <div class="vi-list__empty" part="empty">
              <slot name="empty">${this.emptyText}</slot>
            </div>
          `
        : nothing}
    `;
  }

  override render(): TemplateResult {
    const cfg = this._scrollConfig;
    const classes = {
      'vi-list': true,
      'vi-list--bordered': this.bordered,
      'vi-list--grid': this.layout === 'grid',
    };

    const bodyStyle = this.maxHeight ? { maxHeight: this.maxHeight } : {};
    const hostStyle =
      this.layout === 'grid'
        ? { '--vi-list-grid-columns': String(this.gridColumns) }
        : {};

    return html`
      <div class=${classMap(classes)} style=${styleMap(hostStyle)} part="list">
        <div class="vi-list__header" part="header" ?hidden=${!this._hasHeader}>
          <slot
            name="header"
            @slotchange=${this._handleHeaderSlotChange}
          ></slot>
        </div>

        <div
          class="vi-list__body"
          part="body"
          style=${styleMap(bodyStyle)}
          @scroll=${this._handleScroll}
          @keydown=${this._handleListKeyDown}
          @vi-list-item-click=${this._handleItemClick}
        >
          ${this._renderBodyContent()}
          ${cfg.enabled && cfg.loading
            ? html`
                <div class="vi-list__loading-inline" part="loading-more">
                  <vi-spin size="sm"></vi-spin>
                  <span>Loading more…</span>
                </div>
              `
            : nothing}

          <div
            class="vi-list__load-more"
            part="load-more"
            ?hidden=${!this._hasLoadMore}
          >
            <slot
              name="load-more"
              @slotchange=${this._handleLoadMoreSlotChange}
            ></slot>
          </div>
        </div>

        <div class="vi-list__footer" part="footer" ?hidden=${!this._hasFooter}>
          <slot
            name="footer"
            @slotchange=${this._handleFooterSlotChange}
          ></slot>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'vi-list': ViList;
  }
}
