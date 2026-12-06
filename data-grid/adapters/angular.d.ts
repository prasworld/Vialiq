import { ViGridFrameworkAdapter } from '../types.js';
/** Minimal structural shape of Angular's `ComponentRef<T>`. */
export interface AngularGridComponentRefLike<T = any> {
    instance: T;
    hostView: unknown;
    location: {
        nativeElement: HTMLElement;
    };
    changeDetectorRef: {
        detectChanges(): void;
        markForCheck(): void;
    };
    setInput?(name: string, value: unknown): void;
    destroy(): void;
}
/** Minimal structural shape of Angular's `ApplicationRef`. */
export interface AngularGridApplicationRefLike {
    readonly destroyed?: boolean;
    attachView(viewRef: unknown): void;
    detachView(viewRef: unknown): void;
}
/** Minimal options passed to Angular's `createComponent`. */
export interface AngularGridCreateComponentOptions<TEnvInjector = any, TElementInjector = any> {
    environmentInjector: TEnvInjector;
    elementInjector?: TElementInjector;
    hostElement?: Element;
}
/** Angular primitives supplied by the host Angular MFE at bootstrap. */
export interface AngularGridAPIs<TEnvInjector = any, TElementInjector = any> {
    /** `createComponent` from `@angular/core`. */
    createComponent: <C>(component: new (...args: any[]) => C, options: AngularGridCreateComponentOptions<TEnvInjector, TElementInjector>) => AngularGridComponentRefLike<C>;
    /** `inject(ApplicationRef)` from `@angular/core`. */
    appRef: AngularGridApplicationRefLike;
    /** `inject(EnvironmentInjector)` from `@angular/core`. */
    envInjector: TEnvInjector;
    /** Optional `inject(Injector)` for component/route-scoped hierarchical DI resolution. */
    elementInjector?: TElementInjector;
    /** Optional legacy `NgZone.run` wrapper for Zone.js apps (omit in zoneless Angular 21+/22+ apps). */
    runInZone?: <T>(fn: () => T) => T;
    /** Optional legacy `NgZone.runOutsideAngular` wrapper for Zone.js apps (omit in zoneless Angular 21+/22+ apps). */
    runOutsideZone?: <T>(fn: () => T) => T;
    /** Adapter evaluation priority (default: 200). */
    priority?: number;
}
/**
 * Creates a `ViGridFrameworkAdapter` capable of mounting Angular standalone
 * or NgModule components inside `<vi-data-grid>` with full DI, Signals, and Pipes.
 */
export declare function createAngularGridAdapter<TEnvInjector = any, TElementInjector = any>(apis: AngularGridAPIs<TEnvInjector, TElementInjector>): ViGridFrameworkAdapter;
//# sourceMappingURL=angular.d.ts.map