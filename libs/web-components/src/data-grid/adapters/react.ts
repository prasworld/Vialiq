/**
 * React adapter for `@vialiq/web-components/data-grid`.
 *
 * Uses a **dependency-injection factory pattern** (mirroring `@vialiq/state-fp/adapter`)
 * plus a microtask-batched **Portal Manager** so all React cell renderers, editors,
 * filters, and headers render inside the host React MFE's single root tree — preserving
 * full React Context (Theme, Redux, Router, i18n) with zero `react` imports in this library.
 *
 * ## Setup (`App.tsx`)
 *
 * ```tsx
 * import { createElement, Fragment, useLayoutEffect, useSyncExternalStore } from 'react';
 * import { createPortal } from 'react-dom';
 * import { registerViGridAdapter } from '@vialiq/web-components/data-grid';
 * import { createReactGridAdapter } from '@vialiq/web-components/data-grid/react';
 *
 * const { adapter, PortalHost } = createReactGridAdapter({
 *   createElement,
 *   Fragment,
 *   useLayoutEffect,
 *   useSyncExternalStore,
 *   createPortal,
 * });
 * registerViGridAdapter(adapter);
 *
 * export function App() {
 *   return (
 *     <AppProviders>
 *       <PortalHost />
 *       <Routes />
 *     </AppProviders>
 *   );
 * }
 * ```
 *
 * @module
 */

import { AgPromise, type ComponentType } from 'ag-grid-community';
import {
  LIT_CELL_MARKER,
  VANILLA_CELL_MARKER,
  type ViGridFrameworkAdapter,
  type ViGridMountedHandle,
} from '../types.js';

// ─── Minimal React API shapes (zero react / react-dom import) ─────────────────

export interface ReactGridRefObject<T = any> {
  current: T | null;
}

/** Minimal React & ReactDOM primitives supplied by the host React MFE. */
export interface ReactGridAPIs {
  createElement: (type: any, props?: any, ...children: any[]) => any;
  Fragment: any;
  useSyncExternalStore: <T>(
    subscribe: (onStoreChange: () => void) => () => void,
    getSnapshot: () => T,
    getServerSnapshot?: () => T,
  ) => T;
  useLayoutEffect: (
    effect: () => void | (() => void),
    deps?: readonly any[],
  ) => void;
  createPortal: (children: any, container: any, key?: string | null) => any;
  /** Optional adapter evaluation priority (default: 150). */
  priority?: number;
}

export interface ReactGridAdapterResult {
  /** Adapter to register via `registerViGridAdapter(adapter)` or `.adapters`. */
  adapter: ViGridFrameworkAdapter;
  /** Render `<PortalHost />` once inside your React app's Provider tree. */
  PortalHost: () => unknown;
  /** Clears any active portals (primarily for unit test cleanup). */
  clearPortals: () => void;
}

interface PortalEntry {
  id: string;
  Component: unknown;
  props: Record<string, unknown>;
  container: HTMLElement;
  attachRef: boolean;
  ref: ReactGridRefObject<Record<string, unknown>>;
  onCommit: () => void;
  portalElement?: unknown;
}

const REACT_FORWARD_REF_TYPE = Symbol.for('react.forward_ref');
const REACT_MEMO_TYPE = Symbol.for('react.memo');
const REACT_LAZY_TYPE = Symbol.for('react.lazy');
const REACT_CONTEXT_TYPE = Symbol.for('react.context');
const REACT_CONSUMER_TYPE = Symbol.for('react.consumer');

const SUPPORTED_REACT_OBJECT_TYPES = new Set<symbol>([
  REACT_FORWARD_REF_TYPE,
  REACT_MEMO_TYPE,
  REACT_LAZY_TYPE,
  REACT_CONTEXT_TYPE,
  REACT_CONSUMER_TYPE,
]);

function supportsRefAttachment(component: unknown): boolean {
  if (typeof component === 'function') {
    const proto = (component as { prototype?: { isReactComponent?: unknown } })
      .prototype;
    return Boolean(proto?.isReactComponent);
  }
  if (component && typeof component === 'object') {
    const obj = component as { $$typeof?: symbol; type?: unknown };
    if (
      obj.$$typeof === REACT_FORWARD_REF_TYPE ||
      obj.$$typeof === REACT_LAZY_TYPE
    ) {
      return true;
    }
    if (obj.$$typeof === REACT_MEMO_TYPE && obj.type) {
      return supportsRefAttachment(obj.type);
    }
  }
  return false;
}

function isReactComponent(candidate: unknown): boolean {
  if (candidate == null) return false;
  if (typeof candidate === 'object') {
    const typeTag = (candidate as { $$typeof?: symbol }).$$typeof;
    return typeTag !== undefined && SUPPORTED_REACT_OBJECT_TYPES.has(typeTag);
  }
  if (typeof candidate !== 'function') return false;
  if ('ɵcmp' in candidate) return false;
  const markers = candidate as unknown as Record<symbol, unknown>;
  if (markers[LIT_CELL_MARKER] || markers[VANILLA_CELL_MARKER]) {
    return false;
  }
  if (
    typeof HTMLElement !== 'undefined' &&
    candidate.prototype instanceof HTMLElement
  ) {
    return false;
  }
  // Vanilla AG Grid IComponent classes define getGui on their prototype
  if (candidate.prototype && 'getGui' in candidate.prototype) {
    return false;
  }
  return true;
}

const KNOWN_REACT_LIFECYCLE_METHODS = new Set([
  'refresh',
  'getValue',
  'isPopup',
  'isCancelBeforeStart',
  'isCancelAfterEnd',
  'getPopupPosition',
  'focusIn',
  'focusOut',
  'afterGuiAttached',
  'getValidationErrors',
  'getValidationElement',
  'isFilterActive',
  'doesFilterPass',
  'getModel',
  'setModel',
  'onNewRowsLoaded',
  'onAnyFilterChanged',
  'getModelAsString',
  'onParentModelChanged',
  'getDate',
  'setDate',
  'setInputPlaceholder',
  'setInputAriaLabel',
  'setDisabled',
  'setIcon',
  'setLabel',
]);

const IMPERATIVE_VOID_METHODS = new Set([
  'afterGuiAttached',
  'focusIn',
  'focusOut',
  'setModel',
  'onParentModelChanged',
  'onNewRowsLoaded',
  'onAnyFilterChanged',
  'setDate',
  'setInputPlaceholder',
  'setInputAriaLabel',
  'setDisabled',
  'setIcon',
  'setLabel',
]);

/**
 * Creates a batched `ReactDOM.createPortal` adapter + `<PortalHost />` component
 * for `<vi-data-grid>`.
 */
export function createReactGridAdapter(
  apis: ReactGridAPIs,
): ReactGridAdapterResult {
  let nextPortalId = 1;
  const entries = new Map<string, PortalEntry>();
  const pendingReadyResolvers = new Map<string, () => void>();
  const emptySnapshot: readonly PortalEntry[] = [];
  let snapshot: readonly PortalEntry[] = emptySnapshot;
  const listeners = new Set<() => void>();
  let notifyScheduled = false;
  let warnedMissingHost = false;

  const resolvePendingReadyWaiters = () => {
    for (const resolve of Array.from(pendingReadyResolvers.values())) {
      resolve();
    }
  };

  const resolveUnmountedReadyWaiters = () => {
    if (entries.size > 0 && listeners.size === 0) {
      if (!warnedMissingHost && typeof console !== 'undefined') {
        warnedMissingHost = true;
        console.warn(
          '[vi-data-grid/react] React portals were scheduled before <PortalHost /> mounted. Render <PortalHost /> once in your React tree.',
        );
      }
      resolvePendingReadyWaiters();
    }
  };

  const flushNotifications = () => {
    notifyScheduled = false;
    snapshot = Array.from(entries.values());
    for (const listener of listeners) {
      listener();
    }
    resolveUnmountedReadyWaiters();
  };

  const scheduleNotify = () => {
    if (notifyScheduled) return;
    notifyScheduled = true;
    queueMicrotask(flushNotifications);
  };

  const subscribe = (listener: () => void): (() => void) => {
    if (typeof listener !== 'function') {
      return () => undefined;
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0 && pendingReadyResolvers.size > 0) {
        resolvePendingReadyWaiters();
      }
    };
  };

  const getSnapshot = (): readonly PortalEntry[] => snapshot;
  const getServerSnapshot = (): readonly PortalEntry[] => emptySnapshot;

  function PortalEntryRenderer({ entry }: { entry: PortalEntry }) {
    apis.useLayoutEffect(() => {
      entry.onCommit();
    }, [entry]);

    const props: Record<string, unknown> = entry.attachRef
      ? { ...entry.props, ref: entry.ref }
      : entry.props;

    return apis.createElement(entry.Component, props);
  }

  const createEntryVNode = (entry: PortalEntry): PortalEntry => {
    entry.portalElement = apis.createElement(PortalEntryRenderer, { entry });
    return entry;
  };

  function PortalHost() {
    const activePortals = apis.useSyncExternalStore(
      subscribe,
      getSnapshot,
      getServerSnapshot,
    );
    return apis.createElement(
      apis.Fragment,
      null,
      ...activePortals.map((entry) =>
        apis.createPortal(
          entry.portalElement ??
            apis.createElement(PortalEntryRenderer, { entry }),
          entry.container,
          entry.id,
        ),
      ),
    );
  }

  const adapter: ViGridFrameworkAdapter = {
    id: 'react',
    priority: apis.priority ?? 150,
    batchFrameworkComps: false,

    canHandle: isReactComponent,

    mount(
      component: unknown,
      params: unknown,
      componentType: ComponentType,
    ): ViGridMountedHandle {
      const id = `vi-grid-react-${nextPortalId++}`;
      const container = document.createElement('div');
      container.style.display =
        componentType.requiresBlockWrapper || componentType.name === 'cellEditor'
          ? 'block'
          : 'contents';

      const ref: ReactGridRefObject<Record<string, unknown>> = { current: null };
      const attachRef = supportsRefAttachment(component);
      const pendingCalls: Array<{ name: string; args: unknown[] }> = [];
      let destroyed = false;

      const isEditor = componentType.name === 'cellEditor';
      let currentEditorValue = isEditor
        ? (params as { value?: unknown } | undefined)?.value
        : undefined;

      const buildProps = (rawParams: unknown): Record<string, unknown> => {
        const record = (rawParams ?? {}) as Record<string, unknown>;
        if (!isEditor) return record;
        return {
          initialValue: currentEditorValue,
          onValueChange: (nextValue: unknown) => {
            currentEditorValue = nextValue;
          },
          ...record,
        };
      };

      let resolveReady: (() => void) | undefined;
      let readySettled = false;
      const needsCommitBarrier =
        attachRef &&
        (isEditor || Boolean(componentType.mandatoryMethods?.length));

      const ready = needsCommitBarrier
        ? new AgPromise<void>((resolve) => {
            resolveReady = () => {
              if (readySettled) return;
              readySettled = true;
              pendingReadyResolvers.delete(id);
              resolve();
            };
            pendingReadyResolvers.set(id, resolveReady);
          })
        : undefined;

      const entry: PortalEntry = createEntryVNode({
        id,
        Component: component,
        props: buildProps(params),
        container,
        attachRef,
        ref,
        onCommit: () => {
          if (destroyed) {
            resolveReady?.();
            return;
          }
          if (ref.current && pendingCalls.length > 0) {
            const queued = pendingCalls.splice(0, pendingCalls.length);
            for (const call of queued) {
              const fn = ref.current[call.name];
              if (typeof fn === 'function') {
                fn.apply(ref.current, call.args);
              }
            }
          }
          resolveReady?.();
        },
      });

      entries.set(id, entry);
      scheduleNotify();

      return {
        getGui: () => container,
        ready,

        getFrameworkComponentInstance: () => ref.current ?? undefined,

        hasMethod: (name: string): boolean => {
          if (destroyed) return false;
          if (name === 'refresh') return true;
          if (name === 'getValue' && isEditor) return true;
          if (ref.current) {
            return typeof ref.current[name] === 'function';
          }
          return attachRef && KNOWN_REACT_LIFECYCLE_METHODS.has(name);
        },

        callMethod(name: string, args: IArguments | readonly unknown[]) {
          if (destroyed) return undefined;
          const argList = Array.from(args);

          if (name === 'getValue' && isEditor) {
            if (ref.current && typeof ref.current['getValue'] === 'function') {
              return (ref.current['getValue'] as () => unknown)();
            }
            return currentEditorValue;
          }

          if (name === 'refresh') {
            const rawNext = argList[0];
            if (isEditor && rawNext && typeof rawNext === 'object' && 'value' in rawNext) {
              currentEditorValue = (rawNext as { value?: unknown }).value;
            }
            const nextProps = buildProps(rawNext);
            if (ref.current && typeof ref.current['refresh'] === 'function') {
              const result = (
                ref.current['refresh'] as (p: unknown) => unknown
              )(rawNext ?? {});
              if (result === false) return false;
              if (result === true) return true;
            }
            const updatedEntry = createEntryVNode({
              ...entry,
              props: nextProps,
            });
            entries.set(id, updatedEntry);
            entry.props = nextProps;
            entry.portalElement = updatedEntry.portalElement;
            scheduleNotify();
            return true;
          }

          if (ref.current) {
            const fn = ref.current[name];
            return typeof fn === 'function'
              ? fn.apply(ref.current, argList)
              : undefined;
          }

          if (IMPERATIVE_VOID_METHODS.has(name)) {
            pendingCalls.push({ name, args: argList });
          }

          return undefined;
        },

        destroy(): void {
          if (destroyed) return;
          destroyed = true;
          pendingCalls.length = 0;
          resolveReady?.();
          const existed = entries.delete(id);
          if (existed && snapshot.some((item) => item.id === id)) {
            scheduleNotify();
          }
        },
      };
    },
  };

  return {
    adapter,
    PortalHost,
    clearPortals: () => {
      for (const resolve of Array.from(pendingReadyResolvers.values())) {
        resolve();
      }
      pendingReadyResolvers.clear();
      entries.clear();
      flushNotifications();
    },
  };
}
