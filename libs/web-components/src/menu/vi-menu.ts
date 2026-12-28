import { css, html, nothing, unsafeCSS } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { ViElement } from '../base/vi-element.js';
import { ViMenuItem } from './vi-menu-item.js';
import menuStyles from './vi-menu.scss?inline';

/**
 * vi-menu
 *
 * A versatile menu component for navigation and dropdowns.
 * Handles arrow key navigation natively across slotted items.
 *
 * @element vi-menu
 * @slot - Menu items (vi-menu-item, vi-menu-divider)
 */
@customElement('vi-menu')
export class ViMenu extends ViElement {
  static override styles = css`
    ${unsafeCSS(menuStyles)}
  `;

  /** Accessible name forwarded to the inner `<ul role="menu">`. */
  @property({ type: String, attribute: 'aria-label' })
  override accessor ariaLabel: string | null = null;

  private _typeaheadBuffer = '';
  private _typeaheadTimeout?: number;

  override disconnectedCallback() {
    super.disconnectedCallback();
    window.clearTimeout(this._typeaheadTimeout);
  }

  /** Moves focus to the first enabled menu item and updates roving tabindex. */
  focusFirstItem(): void {
    const items = this._getItems();
    if (!items.length) return;
    this._focusItem(items, items[0]);
  }

  /** Moves focus to the last enabled menu item and updates roving tabindex. */
  focusLastItem(): void {
    const items = this._getItems();
    if (!items.length) return;
    this._focusItem(items, items[items.length - 1]);
  }

  private _handleSlotChange = () => {
    this._resetTabIndexes();
  };

  private _resetTabIndexes() {
    const items = this._getItems();
    items.forEach((item, index) => {
      // Make only the first non-disabled item tabbable
      item.tabbable = index === 0;
    });
  }

  private _getItems(): ViMenuItem[] {
    return Array.from(
      this.querySelectorAll('vi-menu-item:not([disabled])'),
    ) as ViMenuItem[];
  }

  private _getActiveItem(e?: Event): ViMenuItem | null {
    const root = this.getRootNode() as Document | ShadowRoot;
    const rootActive = root.activeElement as HTMLElement | null;
    const fromRoot = rootActive?.closest?.('vi-menu-item') as ViMenuItem | null;
    if (fromRoot) return fromRoot;

    if (e) {
      const pathItem = e
        .composedPath()
        .find(
          (node): node is ViMenuItem =>
            node instanceof HTMLElement && node.tagName === 'VI-MENU-ITEM',
        );
      if (pathItem) return pathItem;
    }

    return (document.activeElement?.closest?.('vi-menu-item') ??
      null) as ViMenuItem | null;
  }

  private _focusItem(items: ViMenuItem[], target: ViMenuItem): void {
    items.forEach((item) => (item.tabbable = false));
    target.tabbable = true;
    target.focus();
  }

  private _handleTypeahead(e: KeyboardEvent, items: ViMenuItem[]) {
    this._typeaheadBuffer += e.key.toLowerCase();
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

    const activeItem = this._getActiveItem(e);
    const startIndex = activeItem ? items.indexOf(activeItem) + 1 : 0;

    for (let i = 0; i < items.length; i++) {
      const candidate = items[(startIndex + i) % items.length];
      const text = (candidate.textContent ?? '').trim().toLowerCase();
      if (text.startsWith(search)) {
        this._focusItem(items, candidate);
        break;
      }
    }
  }

  private _handleKeyDown = (e: KeyboardEvent) => {
    const items = this._getItems();
    if (!items.length) return;

    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      const activeItem = this._getActiveItem(e);
      const currentIndex = activeItem ? items.indexOf(activeItem) : -1;

      e.preventDefault();

      let newlyFocused: ViMenuItem | undefined;

      if (e.key === 'ArrowDown') {
        const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
        newlyFocused = items[nextIndex];
      } else if (e.key === 'ArrowUp') {
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
        newlyFocused = items[prevIndex];
      } else if (e.key === 'Home') {
        newlyFocused = items[0];
      } else if (e.key === 'End') {
        newlyFocused = items[items.length - 1];
      }

      if (newlyFocused) {
        this._focusItem(items, newlyFocused);
      }
      return;
    }

    // Printable character type-ahead (skip Space so it activates items)
    if (
      e.key.length === 1 &&
      e.key !== ' ' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey
    ) {
      this._handleTypeahead(e, items);
    }
  };

  private _handleFocusIn = (e: FocusEvent) => {
    const target = e.target as HTMLElement;
    const item = target.closest('vi-menu-item') as ViMenuItem | null;
    if (item && !item.disabled) {
      this._getItems().forEach((i) => (i.tabbable = false));
      item.tabbable = true;
    }
  };

  override render() {
    return html`
      <ul
        class="vi-menu"
        role="menu"
        aria-label=${this.ariaLabel ?? nothing}
        tabindex="-1"
        @keydown=${this._handleKeyDown}
        @focusin=${this._handleFocusIn}
      >
        <slot @slotchange=${this._handleSlotChange}></slot>
      </ul>
    `;
  }
}
