import { BaseComponentWrapper, VanillaFrameworkOverrides, ComponentType, FrameworkComponentWrapper, ICellRendererParams, WrappableInterface } from 'ag-grid-community';
import { TemplateResult } from 'lit';
import { ViGridFrameworkAdapter, ViLitTemplateCell, ViVanillaFunctionCell } from './types.js';
/**
 * Registers a framework adapter globally for all `<vi-data-grid>` instances
 * in the current micro-frontend runtime. Returns an unregister callback.
 */
export declare function registerViGridAdapter(adapter: ViGridFrameworkAdapter): () => void;
/** Removes a globally registered framework adapter by id. */
export declare function unregisterViGridAdapter(id: string): void;
/** Returns all globally registered adapters sorted by priority descending. */
export declare function getRegisteredViGridAdapters(): readonly ViGridFrameworkAdapter[];
/** Clears all globally registered adapters (intended primarily for test isolation). */
export declare function clearViGridAdapters(): void;
/**
 * Marks a Lit `TemplateResult` factory so `<vi-data-grid>` renders and refreshes
 * it via `lit-html` without requiring a custom element wrapper class.
 *
 * @example
 * ```ts
 * {
 *   field: 'status',
 *   cellRenderer: litCell((p) => html`<vi-badge variant="success">${p.value}</vi-badge>`),
 * }
 * ```
 */
export declare function litCell<TParams = ICellRendererParams>(renderFn: (params: TParams) => TemplateResult): ViLitTemplateCell<TParams>;
/**
 * Marks a plain AG Grid vanilla JS renderer callback so it runs natively via
 * AG Grid's function adapter even when a React adapter is globally registered.
 */
export declare function vanillaCell<TParams = ICellRendererParams>(renderFn: (params: TParams) => string | HTMLElement): ViVanillaFunctionCell<TParams>;
/**
 * Built-in Lit / Custom Element adapter supporting:
 * 1. `litCell((params) => html\`...\`)` template functions
 * 2. Custom Element classes (`class MyCell extends LitElement / HTMLElement`)
 */
export declare const litGridAdapter: ViGridFrameworkAdapter;
/**
 * AG Grid `IFrameworkOverrides` implementation delegating framework detection
 * to registered `ViGridFrameworkAdapter` instances.
 */
export declare class VialiqFrameworkOverrides extends VanillaFrameworkOverrides {
    private readonly getLocalAdapters;
    constructor(getLocalAdapters: () => readonly ViGridFrameworkAdapter[]);
    isFrameworkComponent(comp: unknown): boolean;
    frameworkComponent(name: string, components?: Record<string, unknown>, propertyName?: string): unknown;
    wrapIncoming: <T>(callback: () => T) => T;
    wrapOutgoing: <T>(callback: () => T) => T;
}
/**
 * AG Grid `BaseComponentWrapper` implementation routing all 9+ AG Grid
 * extension points (cellRenderer, cellEditor, filter, header, tooltip, overlay, etc.)
 * to whichever `ViGridFrameworkAdapter` owns the passed component.
 */
export declare class CompositeFrameworkComponentWrapper extends BaseComponentWrapper<WrappableInterface> implements FrameworkComponentWrapper {
    private readonly getLocalAdapters;
    constructor(getLocalAdapters: () => readonly ViGridFrameworkAdapter[]);
    protected createWrapper(OriginalConstructor: new () => unknown, componentType: ComponentType): WrappableInterface;
}
//# sourceMappingURL=framework-wrapper.d.ts.map