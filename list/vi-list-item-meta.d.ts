import { TemplateResult } from 'lit';
import { ViElement } from '../base/vi-element.js';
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
export declare class ViListItemMeta extends ViElement {
    static styles: import('lit').CSSResult;
    accessor heading: string;
    accessor description: string;
    private accessor _hasAvatar;
    private accessor _hasTitleSlot;
    private accessor _hasDescriptionSlot;
    private _handleAvatarSlotChange;
    private _handleTitleSlotChange;
    private _handleDescriptionSlotChange;
    render(): TemplateResult;
}
declare global {
    interface HTMLElementTagNameMap {
        'vi-list-item-meta': ViListItemMeta;
    }
}
//# sourceMappingURL=vi-list-item-meta.d.ts.map