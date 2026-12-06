import { ViGridFrameworkAdapter } from '../types.js';
export interface ReactGridRefObject<T = any> {
    current: T | null;
}
/** Minimal React & ReactDOM primitives supplied by the host React MFE. */
export interface ReactGridAPIs {
    createElement: (type: any, props?: any, ...children: any[]) => any;
    Fragment: any;
    useSyncExternalStore: <T>(subscribe: (onStoreChange: () => void) => () => void, getSnapshot: () => T, getServerSnapshot?: () => T) => T;
    useLayoutEffect: (effect: () => void | (() => void), deps?: readonly any[]) => void;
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
/**
 * Creates a batched `ReactDOM.createPortal` adapter + `<PortalHost />` component
 * for `<vi-data-grid>`.
 */
export declare function createReactGridAdapter(apis: ReactGridAPIs): ReactGridAdapterResult;
//# sourceMappingURL=react.d.ts.map