import {
  BaseComponentWrapper,
  VanillaFrameworkOverrides,
  type AgPromise,
  type ComponentType,
  type FrameworkComponentWrapper,
  type ICellRendererParams,
  type WrappableInterface,
} from 'ag-grid-community';
import { nothing, render, type TemplateResult } from 'lit';
import {
  LIT_CELL_MARKER,
  VANILLA_CELL_MARKER,
  type ViGridFrameworkAdapter,
  type ViGridMountedHandle,
  type ViLitTemplateCell,
  type ViVanillaFunctionCell,
} from './types.js';

const globalAdapters = new Map<string, ViGridFrameworkAdapter>();

function sortAdapters(
  adapters: Iterable<ViGridFrameworkAdapter>,
): ViGridFrameworkAdapter[] {
  return [...adapters].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
}

/**
 * Registers a framework adapter globally for all `<vi-data-grid>` instances
 * in the current micro-frontend runtime. Returns an unregister callback.
 */
export function registerViGridAdapter(
  adapter: ViGridFrameworkAdapter,
): () => void {
  globalAdapters.set(adapter.id, adapter);
  return () => unregisterViGridAdapter(adapter.id);
}

/** Removes a globally registered framework adapter by id. */
export function unregisterViGridAdapter(id: string): void {
  globalAdapters.delete(id);
}

/** Returns all globally registered adapters sorted by priority descending. */
export function getRegisteredViGridAdapters(): readonly ViGridFrameworkAdapter[] {
  return sortAdapters(globalAdapters.values());
}

/** Clears all globally registered adapters (intended primarily for test isolation). */
export function clearViGridAdapters(): void {
  globalAdapters.clear();
}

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
export function litCell<TParams = ICellRendererParams>(
  renderFn: (params: TParams) => TemplateResult,
): ViLitTemplateCell<TParams> {
  const marked = renderFn as ViLitTemplateCell<TParams>;
  Object.defineProperty(marked, LIT_CELL_MARKER, {
    value: true,
    enumerable: false,
    configurable: false,
  });
  return marked;
}

/**
 * Marks a plain AG Grid vanilla JS renderer callback so it runs natively via
 * AG Grid's function adapter even when a React adapter is globally registered.
 */
export function vanillaCell<TParams = ICellRendererParams>(
  renderFn: (params: TParams) => string | HTMLElement,
): ViVanillaFunctionCell<TParams> {
  const marked = renderFn as ViVanillaFunctionCell<TParams>;
  Object.defineProperty(marked, VANILLA_CELL_MARKER, {
    value: true,
    enumerable: false,
    configurable: false,
  });
  return marked;
}

function isCustomElementConstructor(
  candidate: unknown,
): candidate is new () => HTMLElement & Record<string, unknown> {
  return (
    typeof candidate === 'function' &&
    typeof HTMLElement !== 'undefined' &&
    candidate.prototype instanceof HTMLElement
  );
}

function isLitCellTemplate(
  candidate: unknown,
): candidate is ViLitTemplateCell<unknown> {
  return (
    typeof candidate === 'function' &&
    Boolean((candidate as unknown as Record<symbol, unknown>)[LIT_CELL_MARKER])
  );
}

/**
 * Built-in Lit / Custom Element adapter supporting:
 * 1. `litCell((params) => html\`...\`)` template functions
 * 2. Custom Element classes (`class MyCell extends LitElement / HTMLElement`)
 */
export const litGridAdapter: ViGridFrameworkAdapter = {
  id: 'lit',
  priority: 100,

  canHandle(component: unknown): boolean {
    return isLitCellTemplate(component) || isCustomElementConstructor(component);
  },

  mount(
    component: unknown,
    params: unknown,
    componentType: ComponentType,
  ): ViGridMountedHandle {
    if (isLitCellTemplate(component)) {
      const container = document.createElement('div');
      container.style.display =
        componentType.requiresBlockWrapper || componentType.name === 'cellEditor'
          ? 'block'
          : 'contents';

      let currentParams = params;
      render(component(currentParams), container);

      return {
        getGui: () => container,
        hasMethod: (name) => name === 'refresh',
        callMethod(name, args) {
          if (name === 'refresh') {
            currentParams = args[0];
            render(component(currentParams), container);
            return true;
          }
          return undefined;
        },
        getFrameworkComponentInstance: () =>
          container.firstElementChild ?? container,
        destroy() {
          render(nothing, container);
        },
      };
    }

    if (isCustomElementConstructor(component)) {
      const el = new component();
      if (
        (componentType.requiresBlockWrapper ||
          componentType.name === 'cellEditor') &&
        !el.style.display
      ) {
        el.style.display = 'block';
      }
      const elAny = el as unknown as Record<string, unknown>;
      if (typeof elAny['agInit'] === 'function') {
        (elAny['agInit'] as (p: unknown) => void).call(el, params);
      } else {
        elAny['params'] = params;
      }

      return {
        getGui: () => el,
        hasMethod: (name) =>
          name === 'refresh' || typeof elAny[name] === 'function',
        callMethod(name, args) {
          if (typeof elAny[name] === 'function') {
            return (elAny[name] as (...a: unknown[]) => unknown).apply(
              el,
              Array.from(args),
            );
          }
          if (name === 'refresh') {
            elAny['params'] = args[0];
            return true;
          }
          return undefined;
        },
        getFrameworkComponentInstance: () => el,
        destroy() {
          if (typeof elAny['destroy'] === 'function') {
            (elAny['destroy'] as () => void)();
          }
        },
      };
    }

    throw new Error(
      '[vi-data-grid] litGridAdapter received an unsupported component.',
    );
  },
};

function resolveAdapters(
  localAdapters?: readonly ViGridFrameworkAdapter[],
): ViGridFrameworkAdapter[] {
  const merged = new Map<string, ViGridFrameworkAdapter>();
  merged.set(litGridAdapter.id, litGridAdapter);
  for (const adapter of globalAdapters.values()) {
    merged.set(adapter.id, adapter);
  }
  if (localAdapters) {
    for (const adapter of localAdapters) {
      merged.set(adapter.id, adapter);
    }
  }
  return sortAdapters(merged.values());
}

/**
 * AG Grid `IFrameworkOverrides` implementation delegating framework detection
 * to registered `ViGridFrameworkAdapter` instances.
 */
export class VialiqFrameworkOverrides extends VanillaFrameworkOverrides {
  constructor(
    private readonly getLocalAdapters: () => readonly ViGridFrameworkAdapter[],
  ) {
    super('javascript');
  }

  override isFrameworkComponent(comp: unknown): boolean {
    if (comp == null || typeof comp === 'string' || typeof comp === 'boolean') {
      return false;
    }
    return resolveAdapters(this.getLocalAdapters()).some((adapter) =>
      adapter.canHandle(comp),
    );
  }

  override frameworkComponent(
    name: string,
    components?: Record<string, unknown>,
    propertyName?: string,
  ): unknown {
    const adapters = resolveAdapters(this.getLocalAdapters());
    for (const adapter of adapters) {
      if (typeof adapter.frameworkComponent === 'function') {
        const resolved = adapter.frameworkComponent(
          name,
          components,
          propertyName,
        );
        if (resolved != null) {
          return resolved;
        }
      }
    }
    const candidate = components?.[name];
    if (candidate != null && this.isFrameworkComponent(candidate)) {
      return candidate;
    }
    return null;
  }

  override wrapIncoming = <T>(callback: () => T): T => {
    const adapterWithWrapper = resolveAdapters(this.getLocalAdapters()).find(
      (a) => typeof a.wrapIncoming === 'function',
    );
    return adapterWithWrapper?.wrapIncoming
      ? adapterWithWrapper.wrapIncoming(callback)
      : callback();
  };

  override wrapOutgoing = <T>(callback: () => T): T => {
    const adapterWithWrapper = resolveAdapters(this.getLocalAdapters()).find(
      (a) => typeof a.wrapOutgoing === 'function',
    );
    return adapterWithWrapper?.wrapOutgoing
      ? adapterWithWrapper.wrapOutgoing(callback)
      : callback();
  };
}

interface InternalWrappedBean extends WrappableInterface {
  init(params: unknown): AgPromise<void> | PromiseLike<void> | void;
  getGui(): HTMLElement;
  destroy(): void;
  getFrameworkComponentInstance(): unknown;
  [methodName: string]: unknown;
}

/**
 * AG Grid `BaseComponentWrapper` implementation routing all 9+ AG Grid
 * extension points (cellRenderer, cellEditor, filter, header, tooltip, overlay, etc.)
 * to whichever `ViGridFrameworkAdapter` owns the passed component.
 */
export class CompositeFrameworkComponentWrapper
  extends BaseComponentWrapper<WrappableInterface>
  implements FrameworkComponentWrapper
{
  constructor(
    private readonly getLocalAdapters: () => readonly ViGridFrameworkAdapter[],
  ) {
    super();
  }

  protected override createWrapper(
    OriginalConstructor: new () => unknown,
    componentType: ComponentType,
  ): WrappableInterface {
    const adapters = resolveAdapters(this.getLocalAdapters());
    const adapter = adapters.find((a) => a.canHandle(OriginalConstructor));

    if (!adapter) {
      throw new Error(
        `[vi-data-grid] No framework adapter registered for component "${
          (OriginalConstructor as { name?: string })?.name ?? String(OriginalConstructor)
        }". Register an adapter via registerViGridAdapter() or the .adapters property.`,
      );
    }

    let handle: ViGridMountedHandle | undefined;

    const bean: InternalWrappedBean = {
      init(params: unknown) {
        handle = adapter.mount(OriginalConstructor, params, componentType);
        return handle.ready;
      },

      getGui(): HTMLElement {
        if (!handle) {
          throw new Error(
            '[vi-data-grid] getGui() called before init() on wrapped component.',
          );
        }
        return handle.getGui();
      },

      getFrameworkComponentInstance(): unknown {
        return handle?.getFrameworkComponentInstance?.() ?? bean;
      },

      hasMethod(name: string): boolean {
        return handle ? handle.hasMethod(name) : false;
      },

      callMethod(name: string, args: IArguments): unknown {
        return handle?.callMethod(name, args);
      },

      addMethod(name: string, callback: (...args: unknown[]) => unknown): void {
        bean[name] = callback;
      },

      destroy(): void {
        handle?.destroy();
        handle = undefined;
      },
    };

    return bean;
  }
}
