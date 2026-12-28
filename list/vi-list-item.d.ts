import { TemplateResult } from 'lit';
import { ViElement } from '../base/vi-element.js';
import { ListSize } from './types.js';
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
export declare class ViListItem extends ViElement {
    static styles: import('lit').CSSResult;
    accessor size: ListSize;
    accessor clickable: boolean;
    accessor selected: boolean;
    accessor selectable: boolean;
    accessor disabled: boolean;
    accessor split: boolean;
    accessor bordered: boolean;
    /** Controlled tab stop for roving tabindex inside a `<vi-list>` listbox. */
    accessor tabStop: number | undefined;
    /** Record object / arbitrary metadata emitted in `vi-list-item-click` detail. */
    accessor data: unknown;
    private accessor _hasExtra;
    private accessor _hasActions;
    private static _nextId;
    private _hasCustomRole;
    connectedCallback(): void;
    private _syncAriaRole;
    updated(changed: Map<PropertyKey, unknown>): void;
    private _isFromActionsSlot;
    private _handleExtraSlotChange;
    private _handleActionsSlotChange;
    private _emitClick;
    private _handleClick;
    private _handleKeyDown;
    render(): TemplateResult;
}
declare global {
    interface HTMLElementTagNameMap {
        'vi-list-item': ViListItem;
    }
}
//# sourceMappingURL=vi-list-item.d.ts.map