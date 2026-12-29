import { css, html, nothing, unsafeCSS, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { ViElement } from '../base/vi-element.js';
import type { ListSize, ViListItemClickEventDetail } from './types.js';
import itemStyles from './vi-list-item.scss?inline';

/**
 * vi-list-item
 *
 * A single structured row or grid card inside `<vi-list>`.
 * Supports default content, trailing `extra`, and `actions` slots.
 *
 * @element vi-list-item
 * @slot - Main item content (e.g. `<vi-list-item-meta>`)
 * @slot extra - Trailing visual, badge, or timestamp
 * @slot actions - Action controls (e.g. `<vi-button>`, `<vi-kebab-menu>`)
 * @fires vi-list-item-click - Fired when clicked/activated in `clickable` mode
 */
@customElement('vi-list-item')
export class ViListItem extends ViElement {
  static override styles = css`
    ${unsafeCSS(itemStyles)}
  `;

  @property({ type: String, reflect: true }) accessor size: ListSize = 'md';
  @property({ type: Boolean, reflect: true }) accessor clickable = false;
  @property({ type: Boolean, reflect: true }) accessor selected = false;
  @property({ type: Boolean, reflect: true }) accessor selectable = false;
  @property({ type: Boolean, reflect: true }) accessor disabled = false;
  @property({ type: Boolean, reflect: true }) accessor split = false;
  @property({ type: Boolean, reflect: true }) accessor bordered = false;
  /** Controlled tab stop for roving tabindex inside a `<vi-list>` listbox. */
  @property({ attribute: false }) accessor tabStop: number | undefined;
  /** Record object / arbitrary metadata emitted in `vi-list-item-click` detail. */
  @property({ attribute: false }) accessor data: unknown;

  @state() private accessor _hasExtra = false;
  @state() private accessor _hasActions = false;

  private static _nextId = 1;
  private _hasCustomRole = false;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) {
      this._syncAriaRole();
    } else {
      const current = this.getAttribute('role');
      this._hasCustomRole = current !== 'listitem' && current !== 'option';
    }
    if (!this.id) {
      this.id = `vi-list-item-${ViListItem._nextId++}`;
    }
  }

  private _syncAriaRole(): void {
    if (this._hasCustomRole) return;
    if (this.selectable || this.selected) {
      this.setAttribute('role', 'option');
      this.setAttribute('aria-selected', this.selected ? 'true' : 'false');
    } else {
      this.setAttribute('role', 'listitem');
      this.removeAttribute('aria-selected');
    }
  }

  override updated(changed: Map<PropertyKey, unknown>): void {
    super.updated(changed);
    if (changed.has('selectable') || changed.has('selected')) {
      this._syncAriaRole();
    }
  }

  private _isFromActionsSlot(e: Event): boolean {
    return e
      .composedPath()
      .some(
        (node) =>
          node instanceof HTMLElement &&
          node.getAttribute('slot') === 'actions',
      );
  }

  private _handleExtraSlotChange(e: Event): void {
    const slot = e.target as HTMLSlotElement;
    this._hasExtra = slot.assignedNodes({ flatten: true }).length > 0;
  }

  private _handleActionsSlotChange(e: Event): void {
    const slot = e.target as HTMLSlotElement;
    this._hasActions = slot.assignedNodes({ flatten: true }).length > 0;
    this.dispatchEvent(
      new CustomEvent('vi-list-item-actions-change', {
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _emitClick(): void {
    if (this.disabled || !this.clickable) return;
    this.dispatchEvent(
      new CustomEvent<ViListItemClickEventDetail>('vi-list-item-click', {
        detail: {
          id: this.id,
          selected: this.selected,
          data: this.data,
          element: this,
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _handleClick(e: Event): void {
    if (!this.clickable || this.disabled) return;
    // Don't treat clicks inside the actions slot as item clicks
    if (this._isFromActionsSlot(e)) {
      return;
    }
    this._emitClick();
  }

  private _handleKeyDown(e: KeyboardEvent): void {
    if (!this.clickable || this.disabled) return;
    if (this._isFromActionsSlot(e)) {
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this._emitClick();
    }
  }

  override render(): TemplateResult {
    const classes = {
      'vi-list-item': true,
      [`vi-list-item--${this.size}`]: true,
      'vi-list-item--clickable': this.clickable,
      'vi-list-item--selected': this.selected,
      'vi-list-item--disabled': this.disabled,
    };

    return html`
      <div
        class=${classMap(classes)}
        part="item"
        tabindex=${this.clickable && !this.disabled
          ? String(this.tabStop ?? 0)
          : nothing}
        aria-disabled=${this.disabled ? 'true' : nothing}
        @click=${this._handleClick}
        @keydown=${this._handleKeyDown}
      >
        <div class="vi-list-item__content" part="content">
          <slot></slot>
        </div>
        <div
          class="vi-list-item__extra"
          part="extra"
          ?hidden=${!this._hasExtra}
        >
          <slot name="extra" @slotchange=${this._handleExtraSlotChange}></slot>
        </div>
        <div
          class="vi-list-item__actions"
          part="actions"
          ?hidden=${!this._hasActions}
        >
          <slot
            name="actions"
            @slotchange=${this._handleActionsSlotChange}
          ></slot>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'vi-list-item': ViListItem;
  }
}
