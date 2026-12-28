import type { TemplateResult } from 'lit';

export type ListLayout = 'vertical' | 'grid';
export type ListSize = 'sm' | 'md' | 'lg';
export type ListScrollDirection = 'up' | 'down';
export type ListInfiniteScrollMode = 'down' | 'up' | 'both';

export interface ViListInfiniteScrollConfig {
  /** Enables infinite scroll detection on the list scroll container. */
  enabled?: boolean;
  /** Distance from top/bottom edge (in px) that triggers the event. */
  offset?: number;
  /** Current 1-indexed page number reported in emitted events. */
  page?: number;
  /** Number of items per page reported in emitted events. */
  pageSize?: number;
  /** Whether more pages are available to load. */
  hasMore?: boolean;
  /** Suppresses duplicate events and shows an inline loading indicator. */
  loading?: boolean;
  /** Which scroll direction(s) emit `vi-list-scroll`. */
  direction?: ListInfiniteScrollMode;
  /** Minimum delay (in ms) between emitted scroll events. */
  debounceMs?: number;
}

export interface ViListScrollEventDetail {
  direction: ListScrollDirection;
  page: number;
  pageSize: number;
}

export interface ViListItemClickEventDetail<T = unknown> {
  /** The element `id` (always present; auto-generated if omitted). */
  id: string;
  /** Whether the item is currently selected. */
  selected: boolean;
  /** Record object / custom metadata passed via `vi-list-item.data`. */
  data?: T;
  /** The `<vi-list-item>` element that was clicked. */
  element: HTMLElement;
}

export interface ViListSelectionChangeEventDetail<T = unknown> {
  /** All currently selected item IDs (length 0–1 in single mode). */
  selectedIds: string[];
  /** Most recently toggled item ID (empty string if cleared). */
  selectedId: string;
  /** Whether the toggled item is now selected. */
  selected: boolean;
  /** Record object / metadata of the toggled item (from `vi-list-item.data`). */
  data?: T;
  /** Current selection mode. */
  mode: 'single' | 'multiple';
}

export type ViListItemTemplate<T = unknown> = (
  item: T,
  index: number,
) => TemplateResult | unknown;

export const DEFAULT_INFINITE_SCROLL_CONFIG: Required<ViListInfiniteScrollConfig> =
  {
    enabled: false,
    offset: 120,
    page: 1,
    pageSize: 20,
    hasMore: true,
    loading: false,
    direction: 'down',
    debounceMs: 100,
  };
