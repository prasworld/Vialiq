import { css, html, unsafeCSS, type CSSResultGroup } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { ViElement } from '../base/vi-element.js';
import dropdownStyles from './vi-dropdown.scss?inline';
import type { Placement } from '@floating-ui/dom';
import type { ViMenu } from '../menu/vi-menu.js';
import '../popover/index.js';

/**
 * vi-dropdown
 *
 * A dropdown menu overlay that composes vi-popover and vi-menu.
 *
 * @element vi-dropdown
 * @attr placement - The placement of the dropdown (e.g., bottom-start)
 * @attr trigger - The interaction that triggers the dropdown (click, hover, focus, contextmenu)
 * @attr open - Whether the dropdown is open
 *
 * @slot - The trigger element
 * @slot content - The vi-menu element
 */
@customElement('vi-dropdown')
export class ViDropdown extends ViElement {
  static override styles: CSSResultGroup = css`
    ${unsafeCSS(dropdownStyles)}
  `;

  @property({ type: String }) accessor placement: Placement = 'bottom-start';
  @property({ type: String }) accessor trigger:
    | 'click'
    | 'hover'
    | 'focus'
    | 'contextmenu' = 'click';
  @property({ type: Boolean, reflect: true }) accessor open = false;
  @property({ type: String, reflect: true })
  accessor strategy: 'absolute' | 'fixed' = 'fixed';

  private _focusEdgeOnOpen: 'first' | 'last' | null = null;

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener('keydown', this._handleKeyDown);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this._handleKeyDown);
  }

  private _isFocusInMenu(e: KeyboardEvent): boolean {
    return e
      .composedPath()
      .some(
        (node) => node instanceof HTMLElement && node.tagName === 'VI-MENU',
      );
  }

  private _focusMenuEdge(edge: 'first' | 'last'): void {
    const menu = this.querySelector('vi-menu') as ViMenu | null;
    if (!menu) return;
    if (edge === 'last' && typeof menu.focusLastItem === 'function') {
      menu.focusLastItem();
    } else if (typeof menu.focusFirstItem === 'function') {
      menu.focusFirstItem();
    } else {
      const selector = 'vi-menu-item:not([disabled])';
      const items = menu.querySelectorAll(selector);
      const target = (
        edge === 'last' ? items[items.length - 1] : items[0]
      ) as HTMLElement | undefined;
      target?.focus();
    }
  }

  private _handleKeyDown = (e: KeyboardEvent) => {
    if (this._isFocusInMenu(e)) return;

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const edge: 'first' | 'last' = e.key === 'ArrowUp' ? 'last' : 'first';
      if (this.open) {
        this._focusMenuEdge(edge);
      } else {
        this._focusEdgeOnOpen = edge;
        this.open = true;
      }
      return;
    }

    if ((e.key === 'Enter' || e.key === ' ') && !this.open) {
      this._focusEdgeOnOpen = 'first';
    }
  };

  private _handleShow = () => {
    this.open = true;
    const edge =
      this._focusEdgeOnOpen ?? (this.trigger === 'hover' ? null : 'first');
    this._focusEdgeOnOpen = null;
    if (edge) {
      requestAnimationFrame(() => {
        if (this.open) this._focusMenuEdge(edge);
      });
    }
    this.dispatchEvent(
      new CustomEvent('vi-dropdown-open-change', {
        detail: { open: true },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private _handleHide = () => {
    this._focusEdgeOnOpen = null;
    this.open = false;
    this.dispatchEvent(
      new CustomEvent('vi-dropdown-open-change', {
        detail: { open: false },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private _handleMenuItemClick = () => {
    this.open = false;
  };

  override render() {
    return html`
      <vi-popover
        class="vi-dropdown-popover"
        panel-role=""
        .strategy=${this.strategy}
        .placement=${this.placement}
        .trigger=${this.trigger}
        ?open=${this.open}
        @vi-popover-show=${this._handleShow}
        @vi-popover-hide=${this._handleHide}
        @vi-menu-item-click=${this._handleMenuItemClick}
      >
        <slot></slot>
        <slot name="content" slot="content"></slot>
      </vi-popover>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'vi-dropdown': ViDropdown;
  }
}
