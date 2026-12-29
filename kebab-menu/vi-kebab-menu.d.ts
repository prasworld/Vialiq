import { CSSResultGroup } from 'lit';
import { Placement } from '@floating-ui/dom';
import { ViElement } from '../base/vi-element.js';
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
export declare class ViKebabMenu extends ViElement {
    static shadowRootOptions: ShadowRootInit;
    static styles: CSSResultGroup;
    accessor placement: Placement;
    accessor size: KebabMenuSize;
    accessor disabled: boolean;
    accessor ariaLabel: string;
    accessor open: boolean;
    accessor items: KebabMenuItem[] | undefined;
    private _handleOpenChange;
    private _restoreTriggerFocusIfInsideMenu;
    private _handleItemClick;
    private _renderTriggerIcon;
    private _renderDataItems;
    static get observedAttributes(): string[];
    private _resolveInnerTabIndex;
    attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void;
    render(): import('lit-html').TemplateResult<1>;
}
declare global {
    interface HTMLElementTagNameMap {
        'vi-kebab-menu': ViKebabMenu;
    }
}
//# sourceMappingURL=vi-kebab-menu.d.ts.map