import { css, html, nothing, unsafeCSS, type CSSResultGroup } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { Placement } from '@floating-ui/dom';
import { ViElement } from '../base/vi-element.js';
import '../button/vi-button.js';
import '../divider/vi-divider.js';
import '../dropdown/vi-dropdown.js';
import '../icons/vi-icon.js';
import '../menu/vi-menu.js';
import '../menu/vi-menu-item.js';
import type { ViMenuItemClickEventDetail } from '../menu/vi-menu-item.js';
import kebabMenuStyles from './vi-kebab-menu.scss?inline';

export type KebabMenuSize = 'sm' | 'md' | 'lg';

export interface KebabMenuItem {
  id: string;
  label: string;
  icon?: string;
  disabled?: boolean;
  danger?: boolean;
  divider?: boolean;
}

export interface ViKebabMenuSelectDetail {
  id: string;
  item?: KebabMenuItem;
}

export interface ViKebabMenuOpenChangeDetail {
  open: boolean;
}

/**
 * vi-kebab-menu
 *
 * A compact 3-dot ("kebab") action menu built by composing `vi-dropdown`,
 * `vi-button`, and `vi-menu`. Supports both data-driven `items` (ideal for
 * AG Grid `litCell` columns) and declarative slotted `<vi-menu-item>` children.
 *
 * @element vi-kebab-menu
 * @attr placement - Floating UI placement (default: 'bottom-end')
 * @attr size - Trigger button size: 'sm' | 'md' | 'lg' (default: 'sm')
 * @attr disabled - Disables the trigger button
 * @attr aria-label - Accessible label for the trigger button (default: 'More actions')
 * @attr open - Whether the menu is currently open
 *
 * @slot - Optional declarative `<vi-menu-item>` / `<vi-divider>` children
 *
 * @fires vi-kebab-menu-select - Fired when an item is selected
 * @fires vi-kebab-menu-open-change - Fired when menu open state changes
 */
@customElement('vi-kebab-menu')
export class ViKebabMenu extends ViElement {
  static override shadowRootOptions: ShadowRootInit = {
    ...ViElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles: CSSResultGroup = css`
    ${unsafeCSS(kebabMenuStyles)}
  `;

  @property({ type: String }) accessor placement: Placement = 'bottom-end';
  @property({ type: String }) accessor size: KebabMenuSize = 'sm';
  @property({ type: Boolean, reflect: true }) accessor disabled = false;
  @property({ type: String, attribute: 'aria-label' })
  override accessor ariaLabel = 'More actions';
  @property({ type: Boolean, reflect: true }) accessor open = false;
  @property({ attribute: false }) accessor items: KebabMenuItem[] | undefined;

  private _handleOpenChange = (e: CustomEvent<{ open: boolean }>) => {
    e.stopPropagation();
    const nextOpen = Boolean(e.detail?.open);
    if (this.open === nextOpen) return;
    this.open = nextOpen;
    this.dispatchEvent(
      new CustomEvent<ViKebabMenuOpenChangeDetail>(
        'vi-kebab-menu-open-change',
        {
          detail: { open: nextOpen },
          bubbles: true,
          composed: true,
        },
      ),
    );
  };

  private _restoreTriggerFocusIfInsideMenu() {
    const active = this.shadowRoot?.activeElement;
    const isInsideMenu =
      active?.tagName === 'VI-MENU' || active?.tagName === 'VI-MENU-ITEM';
    if (isInsideMenu) {
      const trigger = this.shadowRoot?.querySelector(
        'vi-button',
      ) as HTMLElement | null;
      trigger?.focus();
    }
  }

  private _handleItemClick = (e: CustomEvent<ViMenuItemClickEventDetail>) => {
    e.stopPropagation();
    const id = e.detail?.value ?? '';
    const item = this.items?.find((entry) => entry.id === id);
    // Restore focus before emitting selection so if a consumer opens a modal
    // or drawer and moves focus there, the consumer's focus wins.
    this._restoreTriggerFocusIfInsideMenu();
    if (this.open) {
      this.open = false;
      this.dispatchEvent(
        new CustomEvent<ViKebabMenuOpenChangeDetail>(
          'vi-kebab-menu-open-change',
          {
            detail: { open: false },
            bubbles: true,
            composed: true,
          },
        ),
      );
    }
    this.dispatchEvent(
      new CustomEvent<ViKebabMenuSelectDetail>('vi-kebab-menu-select', {
        detail: { id, item },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private _renderTriggerIcon() {
    return html`
      <svg
        slot="icon"
        class="kebab-trigger-icon"
        viewBox="0 0 16 16"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="8" cy="3" r="1.4"></circle>
        <circle cx="8" cy="8" r="1.4"></circle>
        <circle cx="8" cy="13" r="1.4"></circle>
      </svg>
    `;
  }

  private _renderDataItems(items: KebabMenuItem[]) {
    return items.map((item) =>
      item.divider
        ? html`<vi-divider aria-hidden="true"></vi-divider>`
        : html`
            <vi-menu-item
              .value=${item.id}
              ?disabled=${Boolean(item.disabled)}
              ?danger=${Boolean(item.danger)}
            >
              ${item.icon
                ? html`<vi-icon
                    name=${item.icon}
                    style="--vi-icon-size: 14px"
                  ></vi-icon>`
                : nothing}
              <span>${item.label}</span>
            </vi-menu-item>
          `,
    );
  }

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'tabindex'];
  }

  private _resolveInnerTabIndex(raw: string | null): string {
    if (raw === null) return '0';
    const trimmed = raw.trim();
    return /^-?\d+$/.test(trimmed) ? trimmed : '0';
  }

  override attributeChangedCallback(
    name: string,
    oldVal: string | null,
    newVal: string | null,
  ): void {
    super.attributeChangedCallback(name, oldVal, newVal);
    if (name === 'tabindex' && oldVal !== newVal) {
      const btn = this.shadowRoot?.querySelector('vi-button') as HTMLElement | null;
      if (btn) {
        btn.setAttribute('tabindex', this._resolveInnerTabIndex(newVal));
      }
    }
  }

  override render() {
    const hasDataItems = Array.isArray(this.items) && this.items.length > 0;

    return html`
      <vi-dropdown
        .placement=${this.placement}
        ?open=${this.open}
        @vi-dropdown-open-change=${this._handleOpenChange}
        @vi-menu-item-click=${this._handleItemClick}
      >
        <vi-button
          variant="ghost"
          icon-only
          .size=${this.size}
          ?disabled=${this.disabled}
          tabindex=${this._resolveInnerTabIndex(this.getAttribute('tabindex'))}
          aria-label=${this.ariaLabel}
          aria-haspopup="menu"
          aria-expanded=${this.open ? 'true' : 'false'}
        >
          ${this._renderTriggerIcon()}
        </vi-button>

        <vi-menu slot="content" aria-label=${this.ariaLabel}>
          ${hasDataItems ? this._renderDataItems(this.items!) : html`<slot></slot>`}
        </vi-menu>
      </vi-dropdown>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'vi-kebab-menu': ViKebabMenu;
  }
}
