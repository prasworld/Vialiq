/**
 * Angular adapter for `@vialiq/web-components/data-grid`.
 *
 * Uses a **dependency-injection factory pattern** (mirroring `@vialiq/state-fp/adapter`):
 * consumers pass Angular primitives at bootstrap so `@vialiq/web-components` retains
 * **zero compile-time dependency on `@angular/core`**.
 *
 * Designed **zoneless-first** for Angular 22+ (where `zone.js` is removed by
 * default and Signal inputs / template bindings schedule change detection
 * natively), while keeping optional `runInZone` / `runOutsideZone` hooks for
 * older Zone.js applications.
 *
 * Supports all AG Grid extension points (`cellRenderer`, `cellEditor`, `filter`,
 * `floatingFilterComponent`, `headerComponent`, `tooltipComponent`, overlays) using
 * either Signal `input()` (`params = input(...)`) or classic `agInit(params)`.
 *
 * ## Setup (`app.config.ts` — Zoneless / Angular 22+ Default)
 *
 * ```ts
 * import {
 *   ApplicationRef,
 *   EnvironmentInjector,
 *   createComponent,
 *   inject,
 *   provideAppInitializer,
 * } from '@angular/core';
 * import { registerViGridAdapter } from '@vialiq/web-components/data-grid';
 * import { createAngularGridAdapter } from '@vialiq/web-components/data-grid/angular';
 *
 * provideAppInitializer(() => {
 *   registerViGridAdapter(
 *     createAngularGridAdapter({
 *       createComponent,
 *       appRef: inject(ApplicationRef),
 *       envInjector: inject(EnvironmentInjector),
 *     })
 *   );
 * });
 * ```
 *
 * @module
 */

import type { ComponentType } from 'ag-grid-community';
import type { ViGridFrameworkAdapter, ViGridMountedHandle } from '../types.js';

// ─── Minimal Angular API shapes (zero @angular/core import) ───────────────────

/** Minimal structural shape of Angular's `ComponentRef<T>`. */
export interface AngularGridComponentRefLike<T = any> {
  instance: T;
  hostView: unknown;
  location: { nativeElement: HTMLElement };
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
export interface AngularGridCreateComponentOptions<
  TEnvInjector = any,
  TElementInjector = any,
> {
  environmentInjector: TEnvInjector;
  elementInjector?: TElementInjector;
  hostElement?: Element;
}

/** Angular primitives supplied by the host Angular MFE at bootstrap. */
export interface AngularGridAPIs<
  TEnvInjector = any,
  TElementInjector = any,
> {
  /** `createComponent` from `@angular/core`. */
  createComponent: <C>(
    component: new (...args: any[]) => C,
    options: AngularGridCreateComponentOptions<TEnvInjector, TElementInjector>,
  ) => AngularGridComponentRefLike<C>;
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

interface AngularComponentMetadata {
  ɵcmp?: {
    inputs?: Record<string, unknown>;
  };
  ɵdir?: {
    inputs?: Record<string, unknown>;
  };
}

function isAngularComponent(
  candidate: unknown,
): candidate is (new (...args: unknown[]) => Record<string, unknown>) &
  AngularComponentMetadata {
  return typeof candidate === 'function' && 'ɵcmp' in candidate;
}

function hasDeclaredParamsInput(component: AngularComponentMetadata): boolean {
  let current: unknown = component;
  while (current && typeof current === 'function') {
    const meta = current as AngularComponentMetadata;
    if (
      (meta.ɵcmp?.inputs && 'params' in meta.ɵcmp.inputs) ||
      (meta.ɵdir?.inputs && 'params' in meta.ɵdir.inputs)
    ) {
      return true;
    }
    current = Object.getPrototypeOf(current);
  }
  return false;
}

/**
 * Creates a `ViGridFrameworkAdapter` capable of mounting Angular standalone
 * or NgModule components inside `<vi-data-grid>` with full DI, Signals, and Pipes.
 */
export function createAngularGridAdapter<
  TEnvInjector = any,
  TElementInjector = any,
>(
  apis: AngularGridAPIs<TEnvInjector, TElementInjector>,
): ViGridFrameworkAdapter {
  const run = <T>(fn: () => T): T =>
    apis.runInZone ? apis.runInZone(fn) : fn();

  return {
    id: 'angular',
    priority: apis.priority ?? 200,
    batchFrameworkComps: false,
    wrapIncoming: apis.runOutsideZone,
    wrapOutgoing: apis.runInZone,

    canHandle(component: unknown): boolean {
      return isAngularComponent(component);
    },

    mount(
      component: unknown,
      params: unknown,
      componentType: ComponentType,
    ): ViGridMountedHandle {
      if (!isAngularComponent(component)) {
        throw new Error(
          '[vi-data-grid/angular] Attempted to mount a non-Angular component.',
        );
      }

      const hasParamsInput = hasDeclaredParamsInput(component);

      let destroyed = false;
      const createOpts: AngularGridCreateComponentOptions<
        TEnvInjector,
        TElementInjector
      > = {
        environmentInjector: apis.envInjector,
        ...(apis.elementInjector !== undefined
          ? { elementInjector: apis.elementInjector }
          : {}),
      };

      const ref = run(() => apis.createComponent(component, createOpts));

      const instance = ref.instance as Record<string, unknown>;
      const nativeEl = ref.location.nativeElement;

      if (
        (componentType.requiresBlockWrapper ||
          componentType.name === 'cellEditor') &&
        !nativeEl.style.display
      ) {
        nativeEl.style.display = 'block';
      }

      let attached = false;
      try {
        run(() => {
          if (hasParamsInput && typeof ref.setInput === 'function') {
            ref.setInput('params', params);
          }
          if (typeof instance['agInit'] === 'function') {
            (instance['agInit'] as (p: unknown) => void)(params);
          }
          apis.appRef.attachView(ref.hostView);
          attached = true;
          ref.changeDetectorRef.markForCheck();
          ref.changeDetectorRef.detectChanges();
        });
      } catch (err) {
        if (!apis.appRef.destroyed) {
          if (attached) {
            try {
              apis.appRef.detachView(ref.hostView);
            } catch {
              // Ignore teardown errors during failed mount cleanup
            }
          }
          ref.destroy();
        }
        nativeEl.remove();
        throw err;
      }

      return {
        getGui: () => nativeEl,

        getFrameworkComponentInstance: () => instance,

        hasMethod: (name: string): boolean => {
          if (destroyed) return false;
          if (typeof instance[name] === 'function') return true;
          if (name === 'refresh' && hasParamsInput) return true;
          return false;
        },

        callMethod(name: string, args: IArguments | readonly unknown[]) {
          if (destroyed) return undefined;
          const argList = Array.from(args);

          return run(() => {
            if (typeof instance[name] === 'function') {
              const result = (instance[name] as (...a: unknown[]) => unknown)(
                ...argList,
              );
              if (
                name === 'refresh' &&
                result !== false &&
                hasParamsInput &&
                typeof ref.setInput === 'function'
              ) {
                ref.setInput('params', argList[0]);
              }
              ref.changeDetectorRef.markForCheck();
              ref.changeDetectorRef.detectChanges();
              return result;
            }

            if (
              name === 'refresh' &&
              hasParamsInput &&
              typeof ref.setInput === 'function'
            ) {
              ref.setInput('params', argList[0]);
              ref.changeDetectorRef.markForCheck();
              ref.changeDetectorRef.detectChanges();
              return true;
            }

            return undefined;
          });
        },

        destroy(): void {
          if (destroyed) return;
          destroyed = true;
          if (apis.appRef.destroyed) {
            nativeEl.remove();
            return;
          }
          run(() => {
            if (!apis.appRef.destroyed) {
              try {
                apis.appRef.detachView(ref.hostView);
              } finally {
                ref.destroy();
              }
            } else {
              nativeEl.remove();
            }
          });
        },
      };
    },
  };
}
