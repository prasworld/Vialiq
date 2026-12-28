import { css, html, nothing, unsafeCSS, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { ViElement } from '../base/vi-element.js';
import metaStyles from './vi-list-item-meta.scss?inline';

/**
 * vi-list-item-meta
 *
 * Structured identity block for `<vi-list-item>` with optional leading
 * `avatar`, `title` (or `heading` prop), and `description`.
 *
 * @element vi-list-item-meta
 * @slot avatar - Leading avatar/icon/thumbnail
 * @slot title - Custom title content (overrides `heading` prop)
 * @slot description - Custom description content (overrides `description` prop)
 */
@customElement('vi-list-item-meta')
export class ViListItemMeta extends ViElement {
  static override styles = css`
    ${unsafeCSS(metaStyles)}
  `;

  @property({ type: String }) accessor heading = '';
  @property({ type: String }) accessor description = '';

  @state() private accessor _hasAvatar = false;
  @state() private accessor _hasTitleSlot = false;
  @state() private accessor _hasDescriptionSlot = false;

  private _handleAvatarSlotChange(e: Event): void {
    const slot = e.target as HTMLSlotElement;
    this._hasAvatar = slot.assignedNodes({ flatten: true }).length > 0;
  }

  private _handleTitleSlotChange(e: Event): void {
    const slot = e.target as HTMLSlotElement;
    this._hasTitleSlot = slot.assignedNodes({ flatten: true }).length > 0;
  }

  private _handleDescriptionSlotChange(e: Event): void {
    const slot = e.target as HTMLSlotElement;
    this._hasDescriptionSlot = slot.assignedNodes({ flatten: true }).length > 0;
  }

  override render(): TemplateResult {
    const showTitle = Boolean(this.heading) || this._hasTitleSlot;
    const showDescription =
      Boolean(this.description) || this._hasDescriptionSlot;

    return html`
      <div class="vi-list-item-meta" part="meta">
        <div
          class="vi-list-item-meta__avatar"
          part="avatar"
          ?hidden=${!this._hasAvatar}
        >
          <slot
            name="avatar"
            @slotchange=${this._handleAvatarSlotChange}
          ></slot>
        </div>
        <div class="vi-list-item-meta__content" part="content">
          ${showTitle
            ? html`
                <div class="vi-list-item-meta__title" part="title">
                  <slot
                    name="title"
                    @slotchange=${this._handleTitleSlotChange}
                  >
                    ${this.heading}
                  </slot>
                </div>
              `
            : html`<slot
                name="title"
                hidden
                @slotchange=${this._handleTitleSlotChange}
              ></slot>`}
          ${showDescription
            ? html`
                <div class="vi-list-item-meta__description" part="description">
                  <slot
                    name="description"
                    @slotchange=${this._handleDescriptionSlotChange}
                  >
                    ${this.description}
                  </slot>
                </div>
              `
            : html`<slot
                name="description"
                hidden
                @slotchange=${this._handleDescriptionSlotChange}
              ></slot>`}
          ${!showTitle && !showDescription ? nothing : nothing}
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'vi-list-item-meta': ViListItemMeta;
  }
}
