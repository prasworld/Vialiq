import { expect } from '@wdio/globals';
import { render, html } from 'lit';
import './index.js';
import type {
  ViList,
  ViListItem,
  ViListItemClickEventDetail,
  ViListScrollEventDetail,
  ViListSelectionChangeEventDetail,
} from './index.js';

interface DemoItem {
  id: string;
  label: string;
}

const DEMO_ITEMS: DemoItem[] = Array.from({ length: 20 }, (_, i) => ({
  id: `id-${i + 1}`,
  label: `Row ${i + 1}`,
}));

const getInnerItem = (item: Element): HTMLElement =>
  item.shadowRoot?.querySelector('.vi-list-item') as HTMLElement;

const flush = () => new Promise<void>((r) => setTimeout(r, 0));

const ignoreBenignResizeObserverError = (): (() => void) => {
  const OriginalResizeObserver = window.ResizeObserver;
  if (!OriginalResizeObserver) return () => {};
  window.ResizeObserver = class extends OriginalResizeObserver {
    constructor(callback: ResizeObserverCallback) {
      super((entries, observer) => {
        requestAnimationFrame(() => callback(entries, observer));
      });
    }
  };
  return () => {
    window.ResizeObserver = OriginalResizeObserver;
  };
};

describe('vi-list', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  describe('slots, layout, and states', () => {
    it('should render slotted items and hide empty header/footer/extra/actions slots', async () => {
      render(
        html`
          <vi-list bordered>
            <vi-list-item id="a">
              <vi-list-item-meta
                heading="Alpha"
                description="First item"
              ></vi-list-item-meta>
            </vi-list-item>
          </vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList;
      await list.updateComplete;

      expect(
        list.shadowRoot
          ?.querySelector('.vi-list__header')
          ?.hasAttribute('hidden'),
      ).toBe(true);
      expect(
        list.shadowRoot
          ?.querySelector('.vi-list__footer')
          ?.hasAttribute('hidden'),
      ).toBe(true);

      const itemsContainer = list.shadowRoot?.querySelector('.vi-list__items');
      expect(itemsContainer?.getAttribute('role')).toBe('list');
      expect(itemsContainer?.hasAttribute('aria-multiselectable')).toBe(false);

      const item = list.querySelector('vi-list-item') as ViListItem;
      await item.updateComplete;
      expect(item.getAttribute('role')).toBe('listitem');
      expect(item.hasAttribute('aria-selected')).toBe(false);
      expect(
        item.shadowRoot
          ?.querySelector('.vi-list-item__extra')
          ?.hasAttribute('hidden'),
      ).toBe(true);
      expect(
        item.shadowRoot
          ?.querySelector('.vi-list-item__actions')
          ?.hasAttribute('hidden'),
      ).toBe(true);
    });

    it('should show header, footer, extra, and actions slots when assigned', async () => {
      render(
        html`
          <vi-list>
            <div slot="header">Header</div>
            <vi-list-item id="a">
              Main
              <span slot="extra">Extra</span>
              <button slot="actions" type="button">Edit</button>
            </vi-list-item>
            <div slot="footer">Footer</div>
          </vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList;
      await list.updateComplete;
      const item = list.querySelector('vi-list-item') as ViListItem;
      await item.updateComplete;

      expect(
        list.shadowRoot
          ?.querySelector('.vi-list__header')
          ?.hasAttribute('hidden'),
      ).toBe(false);
      expect(
        list.shadowRoot
          ?.querySelector('.vi-list__footer')
          ?.hasAttribute('hidden'),
      ).toBe(false);
      expect(
        item.shadowRoot
          ?.querySelector('.vi-list-item__extra')
          ?.hasAttribute('hidden'),
      ).toBe(false);
      expect(
        item.shadowRoot
          ?.querySelector('.vi-list-item__actions')
          ?.hasAttribute('hidden'),
      ).toBe(false);
    });

    it('should sync size, split, and bordered properties in vertical and grid layouts', async () => {
      render(
        html`
          <vi-list layout="grid" size="sm" .gridColumns=${4} split>
            <vi-list-item id="g-1">Grid 1</vi-list-item>
            <vi-list-item id="g-2">Grid 2</vi-list-item>
          </vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList;
      await list.updateComplete;

      const root = list.shadowRoot?.querySelector('.vi-list') as HTMLElement;
      expect(root.classList.contains('vi-list--grid')).toBe(true);
      expect(
        root.style.getPropertyValue('--vi-list-grid-columns'),
      ).toBe('4');

      const item = list.querySelector('vi-list-item') as ViListItem;
      expect(item.size).toBe('sm');
      expect(item.split).toBe(false);
      expect(item.bordered).toBe(true);

      list.layout = 'vertical';
      list.size = 'lg';
      await list.updateComplete;
      expect(item.size).toBe('lg');
      expect(item.split).toBe(true);
      expect(item.bordered).toBe(false);
    });

    it('should render emptyText and custom empty slot when there are no items', async () => {
      render(
        html`<vi-list empty-text="Nothing here"></vi-list>`,
        container,
      );

      const list = container.querySelector('vi-list') as ViList;
      await list.updateComplete;
      expect(
        list.shadowRoot?.querySelector('.vi-list__empty')?.textContent?.trim(),
      ).toBe('Nothing here');

      const customDiv = document.createElement('div');
      customDiv.slot = 'empty';
      customDiv.textContent = 'Custom empty state';
      list.appendChild(customDiv);
      await list.updateComplete;
      expect(list.querySelector('[slot="empty"]')?.textContent?.trim()).toBe(
        'Custom empty state',
      );
    });

    it('should show skeleton loader only when loading with no items', async () => {
      render(html`<vi-list loading></vi-list>`, container);
      const list = container.querySelector('vi-list') as ViList;
      await list.updateComplete;
      expect(
        list.shadowRoot?.querySelectorAll('vi-skeleton').length,
      ).toBeGreaterThan(0);

      list.items = DEMO_ITEMS.slice(0, 2);
      await list.updateComplete;
      expect(list.shadowRoot?.querySelectorAll('vi-skeleton').length).toBe(0);
    });
  });

  describe('data-driven rendering and IDs', () => {
    it('should render data-driven items via itemTemplate', async () => {
      render(
        html`
          <vi-list
            .items=${DEMO_ITEMS.slice(0, 3)}
            .itemTemplate=${(item: DemoItem) =>
              html`<vi-list-item id=${item.id} .data=${item}
                >${item.label}</vi-list-item
              >`}
          ></vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList<DemoItem>;
      await list.updateComplete;

      const rendered = list.shadowRoot?.querySelectorAll('vi-list-item');
      expect(rendered?.length).toBe(3);
      expect(rendered?.[0].textContent?.trim()).toBe('Row 1');
    });

    it('should fall back to default string template when itemTemplate is omitted', async () => {
      render(
        html`<vi-list .items=${['One', 'Two']}></vi-list>`,
        container,
      );

      const list = container.querySelector('vi-list') as ViList<string>;
      await list.updateComplete;

      const rendered = list.shadowRoot?.querySelectorAll('vi-list-item');
      expect(rendered?.length).toBe(2);
      expect(rendered?.[0].textContent?.trim()).toBe('One');
      expect(rendered?.[1].textContent?.trim()).toBe('Two');
    });

    it('should auto-generate unique ids when omitted on vi-list-item', async () => {
      render(
        html`
          <vi-list>
            <vi-list-item>First</vi-list-item>
            <vi-list-item>Second</vi-list-item>
          </vi-list>
        `,
        container,
      );

      const items = Array.from(container.querySelectorAll('vi-list-item'));
      expect(items[0].id).toMatch(/^vi-list-item-\d+$/);
      expect(items[1].id).toMatch(/^vi-list-item-\d+$/);
      expect(items[0].id).not.toBe(items[1].id);
    });
  });

  describe('click, disabled, and actions slot guards', () => {
    it('should emit vi-list-item-click when clickable item is activated', async () => {
      let clicked: ViListItemClickEventDetail | undefined;

      const record = { id: 'site-1', name: 'Boston General' };
      render(
        html`
          <vi-list
            @vi-list-item-click=${(
              e: CustomEvent<ViListItemClickEventDetail>,
            ) => {
              clicked = e.detail;
            }}
          >
            <vi-list-item id="site-1" .data=${record} clickable
              >Site 1</vi-list-item
            >
          </vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList;
      await list.updateComplete;
      const item = list.querySelector('vi-list-item') as ViListItem;
      await item.updateComplete;

      getInnerItem(item).click();
      expect(clicked?.id).toBe('site-1');
      expect(clicked?.data).toEqual(record);
      expect(clicked?.selected).toBe(false);
      expect(clicked?.element).toBe(item);
    });

    it('should not emit click or keydown events when item is disabled', async () => {
      let count = 0;
      render(
        html`
          <vi-list @vi-list-item-click=${() => (count += 1)}>
            <vi-list-item id="d-1" clickable disabled>Disabled</vi-list-item>
          </vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList;
      await list.updateComplete;
      const item = list.querySelector('vi-list-item') as ViListItem;
      await item.updateComplete;

      const inner = getInnerItem(item);
      expect(inner.hasAttribute('tabindex')).toBe(false);
      expect(inner.getAttribute('aria-disabled')).toBe('true');

      inner.click();
      inner.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      inner.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      expect(count).toBe(0);
    });

    it('should ignore mouse clicks and Enter/Space keydown inside slot="actions"', async () => {
      let itemClicks = 0;
      render(
        html`
          <vi-list @vi-list-item-click=${() => (itemClicks += 1)}>
            <vi-list-item id="act-1" clickable>
              Row with action
              <button slot="actions" type="button">Action</button>
            </vi-list-item>
          </vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList;
      await list.updateComplete;
      const actionBtn = list.querySelector('button[slot="actions"]') as HTMLButtonElement;

      actionBtn.click();
      actionBtn.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true }),
      );
      actionBtn.dispatchEvent(
        new KeyboardEvent('keydown', { key: ' ', bubbles: true, composed: true }),
      );

      expect(itemClicks).toBe(0);
    });
  });

  describe('selection (single & multiple)', () => {
    it('should support single selection with listbox/option ARIA roles and ignore no-op re-click', async () => {
      const events: ViListSelectionChangeEventDetail<DemoItem>[] = [];
      render(
        html`
          <vi-list
            .items=${DEMO_ITEMS.slice(0, 3)}
            .itemTemplate=${(item: DemoItem) =>
              html`<vi-list-item id=${item.id} .data=${item} clickable
                >${item.label}</vi-list-item
              >`}
            @vi-list-selection-change=${(
              e: CustomEvent<ViListSelectionChangeEventDetail<DemoItem>>,
            ) => {
              events.push(e.detail);
            }}
          ></vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList<DemoItem>;
      await list.updateComplete;

      const items = Array.from(
        list.shadowRoot?.querySelectorAll('vi-list-item') ?? [],
      ) as ViListItem[];
      await Promise.all(items.map((i) => i.updateComplete));

      // Click first item
      getInnerItem(items[0]).click();
      await list.updateComplete;
      await Promise.all(items.map((i) => i.updateComplete));

      expect(events.length).toBe(1);
      expect(events[0]).toEqual({
        selectedIds: ['id-1'],
        selectedId: 'id-1',
        selected: true,
        data: DEMO_ITEMS[0],
        mode: 'single',
      });
      expect(
        list.shadowRoot?.querySelector('.vi-list__items')?.getAttribute('role'),
      ).toBe('listbox');
      expect(items[0].getAttribute('role')).toBe('option');
      expect(items[0].getAttribute('aria-selected')).toBe('true');
      expect(items[1].getAttribute('role')).toBe('option');
      expect(items[1].getAttribute('aria-selected')).toBe('false');

      // Clicking already-selected item in single mode is a no-op
      getInnerItem(items[0]).click();
      await list.updateComplete;
      expect(events.length).toBe(1);

      // Selecting another item switches selection
      getInnerItem(items[1]).click();
      await list.updateComplete;
      await Promise.all(items.map((i) => i.updateComplete));
      expect(events.length).toBe(2);
      expect(events[1].selectedIds).toEqual(['id-2']);
      expect(items[0].getAttribute('aria-selected')).toBe('false');
      expect(items[1].getAttribute('aria-selected')).toBe('true');
    });

    it('should support multiple selection toggling with aria-multiselectable', async () => {
      const events: ViListSelectionChangeEventDetail<DemoItem>[] = [];
      render(
        html`
          <vi-list
            multiple
            .selectedIds=${['id-1', 'id-3']}
            .items=${DEMO_ITEMS.slice(0, 4)}
            .itemTemplate=${(item: DemoItem) =>
              html`<vi-list-item id=${item.id} .data=${item} clickable
                >${item.label}</vi-list-item
              >`}
            @vi-list-selection-change=${(
              e: CustomEvent<ViListSelectionChangeEventDetail<DemoItem>>,
            ) => {
              events.push(e.detail);
            }}
          ></vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList<DemoItem>;
      await list.updateComplete;

      const itemsContainer = list.shadowRoot?.querySelector('.vi-list__items');
      expect(itemsContainer?.getAttribute('role')).toBe('listbox');
      expect(itemsContainer?.getAttribute('aria-multiselectable')).toBe('true');

      const items = Array.from(
        list.shadowRoot?.querySelectorAll('vi-list-item') ?? [],
      ) as ViListItem[];
      await Promise.all(items.map((i) => i.updateComplete));

      expect(items[0].selected).toBe(true);
      expect(items[1].selected).toBe(false);
      expect(items[2].selected).toBe(true);

      // Toggle id-2 ON
      getInnerItem(items[1]).click();
      await list.updateComplete;
      expect(events[0]).toEqual({
        selectedIds: ['id-1', 'id-3', 'id-2'],
        selectedId: 'id-2',
        selected: true,
        data: DEMO_ITEMS[1],
        mode: 'multiple',
      });

      // Toggle id-3 OFF
      getInnerItem(items[2]).click();
      await list.updateComplete;
      expect(events[1]).toEqual({
        selectedIds: ['id-1', 'id-2'],
        selectedId: 'id-3',
        selected: false,
        data: DEMO_ITEMS[2],
        mode: 'multiple',
      });
    });
  });

  describe('keyboard navigation', () => {
    it('should navigate with ArrowDown, ArrowUp, Home, End and activate with Enter/Space', async () => {
      const selected: string[] = [];
      render(
        html`
          <vi-list
            selected-id="k-2"
            @vi-list-selection-change=${(
              e: CustomEvent<ViListSelectionChangeEventDetail>,
            ) => {
              selected.push(e.detail.selectedId);
            }}
          >
            <vi-list-item id="k-1" clickable>Item 1</vi-list-item>
            <vi-list-item id="k-2" clickable>Item 2</vi-list-item>
            <vi-list-item id="k-3" clickable>Item 3</vi-list-item>
          </vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList;
      await list.updateComplete;
      const items = Array.from(
        list.querySelectorAll('vi-list-item'),
      ) as ViListItem[];
      await Promise.all(items.map((i) => i.updateComplete));

      const body = list.shadowRoot?.querySelector('.vi-list__body') as HTMLElement;

      // No item focused -> ArrowDown starts from selectedId ('k-2') and moves to 'k-3'
      body.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
      );
      expect(items[2].shadowRoot?.activeElement).toBe(getInnerItem(items[2]));

      // ArrowDown wraps from last to first
      getInnerItem(items[2]).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }),
      );
      expect(items[0].shadowRoot?.activeElement).toBe(getInnerItem(items[0]));

      // ArrowUp wraps from first to last
      getInnerItem(items[0]).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, composed: true }),
      );
      expect(items[2].shadowRoot?.activeElement).toBe(getInnerItem(items[2]));

      // Home jumps to first
      getInnerItem(items[2]).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Home', bubbles: true, composed: true }),
      );
      expect(items[0].shadowRoot?.activeElement).toBe(getInnerItem(items[0]));

      // End jumps to last
      getInnerItem(items[0]).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'End', bubbles: true, composed: true }),
      );
      expect(items[2].shadowRoot?.activeElement).toBe(getInnerItem(items[2]));

      // Enter selects focused item
      getInnerItem(items[2]).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true }),
      );
      expect(selected).toEqual(['k-3']);

      // Space selects focused item
      getInnerItem(items[0]).dispatchEvent(
        new KeyboardEvent('keydown', { key: ' ', bubbles: true, composed: true }),
      );
      expect(selected).toEqual(['k-3', 'k-1']);
    });

    it('should maintain roving tabindex in listbox mode', async () => {
      render(
        html`
          <vi-list selected-id="r-2">
            <vi-list-item id="r-1" clickable>Item 1</vi-list-item>
            <vi-list-item id="r-2" clickable>Item 2</vi-list-item>
            <vi-list-item id="r-3" clickable>Item 3</vi-list-item>
          </vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList;
      await list.updateComplete;
      const items = Array.from(
        list.querySelectorAll('vi-list-item'),
      ) as ViListItem[];
      await Promise.all(items.map((i) => i.updateComplete));

      expect(getInnerItem(items[0]).getAttribute('tabindex')).toBe('-1');
      expect(getInnerItem(items[1]).getAttribute('tabindex')).toBe('0');
      expect(getInnerItem(items[2]).getAttribute('tabindex')).toBe('-1');

      getInnerItem(items[1]).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }),
      );
      await list.updateComplete;
      await Promise.all(items.map((i) => i.updateComplete));

      expect(getInnerItem(items[0]).getAttribute('tabindex')).toBe('-1');
      expect(getInnerItem(items[1]).getAttribute('tabindex')).toBe('-1');
      expect(getInnerItem(items[2]).getAttribute('tabindex')).toBe('0');
    });

    it('should ignore ArrowDown/ArrowUp originating inside slot="actions"', async () => {
      render(
        html`
          <vi-list selected-id="a-1">
            <vi-list-item id="a-1" clickable>
              Item 1
              <button slot="actions" id="act-btn" type="button">Menu</button>
            </vi-list-item>
            <vi-list-item id="a-2" clickable>Item 2</vi-list-item>
          </vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList;
      await list.updateComplete;
      const items = Array.from(
        list.querySelectorAll('vi-list-item'),
      ) as ViListItem[];
      await Promise.all(items.map((i) => i.updateComplete));

      const actionBtn = list.querySelector('#act-btn') as HTMLButtonElement;
      actionBtn.focus();
      actionBtn.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          bubbles: true,
          composed: true,
        }),
      );
      await list.updateComplete;

      expect(document.activeElement).toBe(actionBtn);
      expect(items[1].shadowRoot?.activeElement).toBeNull();
    });
  });

  describe('infinite scroll & virtualization', () => {
    let cleanupResizeObserver: (() => void) | undefined;

    before(() => {
      cleanupResizeObserver = ignoreBenignResizeObserverError();
    });

    after(async () => {
      await new Promise((r) => requestAnimationFrame(() => r(undefined)));
      cleanupResizeObserver?.();
    });
    it('should emit vi-list-scroll with direction, page, and pageSize on scroll threshold', async () => {
      const events: ViListScrollEventDetail[] = [];

      render(
        html`
          <vi-list
            max-height="160px"
            .items=${DEMO_ITEMS}
            .itemTemplate=${(item: DemoItem) =>
              html`<vi-list-item id=${item.id} split
                >${item.label}</vi-list-item
              >`}
            .infiniteScrollConfig=${{
              enabled: true,
              offset: 60,
              page: 2,
              pageSize: 20,
              hasMore: true,
              loading: false,
              direction: 'both',
              debounceMs: 0,
            }}
            @vi-list-scroll=${(e: CustomEvent<ViListScrollEventDetail>) => {
              events.push(e.detail);
            }}
          ></vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList<DemoItem>;
      await list.updateComplete;
      const items = Array.from(
        list.shadowRoot?.querySelectorAll('vi-list-item') ?? [],
      ) as ViListItem[];
      await Promise.all(items.map((i) => i.updateComplete));
      await new Promise((r) => requestAnimationFrame(() => r(undefined)));

      const scroller = list.scrollContainer!;
      expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);

      scroller.scrollTop = scroller.scrollHeight;
      scroller.dispatchEvent(new Event('scroll'));

      expect(events.length).toBe(1);
      expect(events[0]).toEqual({ direction: 'down', page: 2, pageSize: 20 });

      scroller.scrollTop = 0;
      scroller.dispatchEvent(new Event('scroll'));

      expect(events.length).toBe(2);
      expect(events[1]).toEqual({ direction: 'up', page: 2, pageSize: 20 });
    });

    it('should suppress vi-list-scroll when hasMore is false or loading is true and show vi-spin', async () => {
      const events: ViListScrollEventDetail[] = [];

      render(
        html`
          <vi-list
            max-height="160px"
            .items=${DEMO_ITEMS}
            .itemTemplate=${(item: DemoItem) =>
              html`<vi-list-item id=${item.id} split
                >${item.label}</vi-list-item
              >`}
            .infiniteScrollConfig=${{
              enabled: true,
              offset: 60,
              page: 1,
              pageSize: 20,
              hasMore: true,
              loading: true,
              direction: 'down',
              debounceMs: 0,
            }}
            @vi-list-scroll=${(e: CustomEvent<ViListScrollEventDetail>) => {
              events.push(e.detail);
            }}
          ></vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList<DemoItem>;
      await list.updateComplete;

      expect(list.shadowRoot?.querySelector('vi-spin')).toBeTruthy();

      const scroller = list.scrollContainer!;
      scroller.scrollTop = scroller.scrollHeight;
      scroller.dispatchEvent(new Event('scroll'));
      expect(events.length).toBe(0);

      list.infiniteScrollConfig = {
        enabled: true,
        offset: 60,
        page: 1,
        pageSize: 20,
        hasMore: false,
        loading: false,
        direction: 'down',
        debounceMs: 0,
      };
      await list.updateComplete;

      scroller.dispatchEvent(new Event('scroll'));
      expect(events.length).toBe(0);
    });

    // Skipped in WDIO Chrome because @lit-labs/virtualizer triggers Chrome's
    // benign "ResizeObserver loop completed" notification, which crashes
    // @wdio/browser-runner's preload error handler (event.error is null).
    it.skip('should virtualize large item arrays and fire infinite scroll from the virtualizer scroller', async () => {
      const scrollEvents: ViListScrollEventDetail[] = [];
      const large: DemoItem[] = Array.from({ length: 1000 }, (_, i) => ({
        id: `v-${i + 1}`,
        label: `Virtual Row ${i + 1}`,
      }));

      render(
        html`
          <vi-list
            virtualized
            max-height="200px"
            .items=${large}
            .itemTemplate=${(item: DemoItem) =>
              html`<vi-list-item id=${item.id} split
                >${item.label}</vi-list-item
              >`}
            .infiniteScrollConfig=${{
              enabled: true,
              offset: 120,
              page: 3,
              pageSize: 50,
              hasMore: true,
              loading: false,
              direction: 'down',
              debounceMs: 0,
            }}
            @vi-list-scroll=${(e: CustomEvent<ViListScrollEventDetail>) => {
              scrollEvents.push(e.detail);
            }}
          ></vi-list>
        `,
        container,
      );

      const list = container.querySelector('vi-list') as ViList<DemoItem>;
      await list.updateComplete;
      await new Promise((r) => setTimeout(r, 100));

      const mounted = list.shadowRoot?.querySelectorAll('vi-list-item') ?? [];
      expect(mounted.length).toBeGreaterThan(0);
      expect(mounted.length).toBeLessThan(large.length);
      expect(mounted[0].getAttribute('id')).toBe('v-1');

      const scroller = list.scrollContainer!;
      expect(scroller.classList.contains('vi-list__items')).toBe(true);

      scroller.scrollTop = scroller.scrollHeight;
      scroller.dispatchEvent(new Event('scroll'));
      await flush();
      await list.updateComplete;

      expect(scrollEvents.length).toBe(1);
      expect(scrollEvents[0]).toEqual({
        direction: 'down',
        page: 3,
        pageSize: 50,
      });
    });
  });
});
