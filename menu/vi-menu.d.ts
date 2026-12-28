import { ViElement } from '../base/vi-element.js';
/**
 * vi-menu
 *
 * A versatile menu component for navigation and dropdowns.
 * Handles arrow key navigation natively across slotted items.
 *
 * @element vi-menu
 * @slot - Menu items (vi-menu-item, vi-menu-divider)
 */
export declare class ViMenu extends ViElement {
    static styles: import('lit').CSSResult;
    /** Accessible name forwarded to the inner `<ul role="menu">`. */
    accessor ariaLabel: string | null;
    private _typeaheadBuffer;
    private _typeaheadTimeout?;
    disconnectedCallback(): void;
    /** Moves focus to the first enabled menu item and updates roving tabindex. */
    focusFirstItem(): void;
    /** Moves focus to the last enabled menu item and updates roving tabindex. */
    focusLastItem(): void;
    private _handleSlotChange;
    private _resetTabIndexes;
    private _getItems;
    private _getActiveItem;
    private _focusItem;
    private _handleTypeahead;
    private _handleKeyDown;
    private _handleFocusIn;
    render(): import('lit-html').TemplateResult<1>;
}
//# sourceMappingURL=vi-menu.d.ts.map