import type { Meta, StoryObj } from '@storybook/web-components';
import { html } from 'lit';
import './index.js';
import '../badge/vi-badge.js';
import '../button/vi-button.js';
import '../kebab-menu/vi-kebab-menu.js';
import '../tag/vi-tag.js';
import type {
  ViList,
  ViListInfiniteScrollConfig,
  ViListScrollEventDetail,
} from './index.js';

interface SiteItem {
  id: string;
  name: string;
  region: string;
  status: 'Active' | 'Pending';
  subjects: number;
}

const SAMPLE_SITES: SiteItem[] = [
  {
    id: 's-1',
    name: 'Site 001 — Boston General',
    region: 'North America',
    status: 'Active',
    subjects: 48,
  },
  {
    id: 's-2',
    name: 'Site 002 — Zurich Med',
    region: 'Europe',
    status: 'Active',
    subjects: 32,
  },
  {
    id: 's-3',
    name: 'Site 003 — Tokyo Central',
    region: 'APAC',
    status: 'Pending',
    subjects: 12,
  },
  {
    id: 's-4',
    name: 'Site 004 — London Royal',
    region: 'Europe',
    status: 'Active',
    subjects: 27,
  },
];

const meta: Meta = {
  title: 'Components/List',
  component: 'vi-list',
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  argTypes: {
    layout: { control: 'radio', options: ['vertical', 'grid'] },
    size: { control: 'radio', options: ['sm', 'md', 'lg'] },
    bordered: { control: 'boolean' },
    split: { control: 'boolean' },
    loading: { control: 'boolean' },
    showHeader: { control: 'boolean' },
    gridColumns: { control: 'number' },
  },
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  args: {
    layout: 'vertical',
    size: 'md',
    bordered: true,
    split: true,
    loading: false,
    showHeader: false,
    gridColumns: 3,
  },
  render: (args) => html`
    <vi-list
      layout=${args['layout']}
      size=${args['size']}
      ?bordered=${args['bordered']}
      ?split=${args['split']}
      ?loading=${args['loading']}
      grid-columns=${args['gridColumns']}
    >
      ${args['showHeader']
        ? html`<div slot="header">Clinical Study Sites</div>`
        : ''}
      ${SAMPLE_SITES.map(
        (site) => html`
          <vi-list-item id=${site.id} .data=${site} clickable>
            <vi-list-item-meta
              heading=${site.name}
              description=${site.region}
            ></vi-list-item-meta>
            <vi-badge
              slot="extra"
              variant=${site.status === 'Active' ? 'success' : 'warning'}
              dot
            >
              ${site.status}
            </vi-badge>
            <vi-kebab-menu
              slot="actions"
              aria-label=${`${site.name} actions`}
              .items=${[
                { id: 'edit', label: 'Edit Site' },
                { id: 'audit', label: 'View Audit Trail' },
              ]}
            ></vi-kebab-menu>
          </vi-list-item>
        `,
      )}
      <div slot="footer">${SAMPLE_SITES.length} sites shown</div>
    </vi-list>
  `,
};

export const GridLayout: Story = {
  render: () => html`
    <vi-list layout="grid" bordered grid-columns="2">
      <div slot="header">Sites Grid</div>
      ${SAMPLE_SITES.map(
        (site) => html`
          <vi-list-item id=${site.id} .data=${site} clickable>
            <vi-list-item-meta
              heading=${site.name}
              description=${`${site.region} · ${site.subjects} subjects`}
            ></vi-list-item-meta>
            <vi-tag slot="extra" variant="info" size="sm">
              ${site.status}
            </vi-tag>
          </vi-list-item>
        `,
      )}
    </vi-list>
  `,
};

export const Loading: Story = {
  render: () => html`
    <vi-list bordered loading>
      <div slot="header">Loading Sites</div>
    </vi-list>
  `,
};

export const Empty: Story = {
  render: () => html`
    <vi-list bordered empty-text="No matching sites found.">
      <div slot="header">Sites</div>
    </vi-list>
  `,
};

function makePageItems(page: number, pageSize: number): SiteItem[] {
  const start = (page - 1) * pageSize;
  return Array.from({ length: pageSize }, (_, i) => {
    const n = start + i + 1;
    return {
      id: `item-${n}`,
      name: `Site ${String(n).padStart(3, '0')}`,
      region: n % 2 === 0 ? 'Europe' : 'North America',
      status: n % 3 === 0 ? 'Pending' : 'Active',
      subjects: (n * 7) % 90,
    };
  });
}

export const InfiniteScrollWithTemplate: Story = {
  name: 'Infinite Scroll (itemTemplate)',
  render: () => {
    const pageSize = 10;
    const maxPages = 4;
    let currentPage = 1;
    let loadedItems = makePageItems(1, pageSize);

    const handleScroll = (e: CustomEvent<ViListScrollEventDetail>) => {
      const list = e.target as ViList<SiteItem>;
      const readout = list.parentElement?.querySelector('.scroll-readout');
      if (readout) {
        readout.textContent = `Last event → direction: "${e.detail.direction}", page: ${e.detail.page}, pageSize: ${e.detail.pageSize}`;
      }
      if (e.detail.direction !== 'down' || currentPage >= maxPages) return;

      list.infiniteScrollConfig = {
        ...list.infiniteScrollConfig,
        loading: true,
      };

      setTimeout(() => {
        currentPage += 1;
        loadedItems = [...loadedItems, ...makePageItems(currentPage, pageSize)];
        list.items = loadedItems;
        const nextCfg: ViListInfiniteScrollConfig = {
          enabled: true,
          offset: 80,
          page: currentPage,
          pageSize,
          hasMore: currentPage < maxPages,
          loading: false,
          direction: 'both',
          debounceMs: 120,
        };
        list.infiniteScrollConfig = nextCfg;
      }, 450);
    };

    const initialConfig: ViListInfiniteScrollConfig = {
      enabled: true,
      offset: 80,
      page: currentPage,
      pageSize,
      hasMore: true,
      loading: false,
      direction: 'both',
      debounceMs: 120,
    };

    return html`
      <div
        style="display: flex; flex-direction: column; gap: 10px; max-width: 560px;"
      >
        <div
          class="scroll-readout"
          style="font-size: 13px; color: var(--vi-text-secondary);"
        >
          Scroll down within 80px of the bottom to load the next page.
        </div>
        <vi-list
          bordered
          max-height="320px"
          .items=${loadedItems}
          .itemTemplate=${(item: SiteItem) => html`
            <vi-list-item id=${item.id} .data=${item} split clickable>
              <vi-list-item-meta
                heading=${item.name}
                description=${`${item.region} · ${item.subjects} subjects`}
              ></vi-list-item-meta>
              <vi-badge
                slot="extra"
                variant=${item.status === 'Active' ? 'success' : 'warning'}
                dot
              >
                ${item.status}
              </vi-badge>
            </vi-list-item>
          `}
          .infiniteScrollConfig=${initialConfig}
          @vi-list-scroll=${handleScroll}
        >
          <div slot="header">Paginated Sites (Infinite Scroll)</div>
        </vi-list>
      </div>
    `;
  },
};

export const Virtualized10k: Story = {
  name: 'Virtualized (10,000 items)',
  render: () => {
    const items = makePageItems(1, 10000);
    return html`
      <div
        style="display: flex; flex-direction: column; gap: 10px; max-width: 560px;"
      >
        <div style="font-size: 13px; color: var(--vi-text-secondary);">
          10,000 items rendered with opt-in <code>virtualized</code> mode (only
          visible rows mounted in DOM).
        </div>
        <vi-list
          bordered
          virtualized
          max-height="360px"
          .items=${items}
          .itemTemplate=${(item: SiteItem) => html`
            <vi-list-item id=${item.id} .data=${item} split clickable>
              <vi-list-item-meta
                heading=${item.name}
                description=${`${item.region} · ${item.subjects} subjects`}
              ></vi-list-item-meta>
              <vi-badge
                slot="extra"
                variant=${item.status === 'Active' ? 'success' : 'warning'}
                dot
              >
                ${item.status}
              </vi-badge>
            </vi-list-item>
          `}
        ></vi-list>
      </div>
    `;
  },
};

export const MultipleSelection: Story = {
  render: () => {
    const items = makePageItems(1, 8);
    return html`
      <div style="max-width: 640px; display: grid; gap: 12px;">
        <div
          id="multiple-selection-output"
          style="font-size: 13px; color: var(--vi-text-secondary); padding: 8px 12px; border: 1px solid var(--vi-border-02); border-radius: 6px;"
        >
          Click rows to toggle selection.
        </div>
        <vi-list
          bordered
          multiple
          .items=${items}
          .selectedIds=${[]}
          .itemTemplate=${(item: SiteItem) => html`
            <vi-list-item id=${item.id} .data=${item} split clickable>
              <vi-list-item-meta
                heading=${item.name}
                description=${`${item.region} · ${item.subjects} subjects`}
              ></vi-list-item-meta>
              <vi-badge
                slot="extra"
                variant=${item.status === 'Active' ? 'success' : 'warning'}
                dot
              >
                ${item.status}
              </vi-badge>
            </vi-list-item>
          `}
          @vi-list-selection-change=${(
            e: CustomEvent<{
              selectedIds: string[];
              selectedId: string;
              selected: boolean;
              data?: SiteItem;
              mode: 'single' | 'multiple';
            }>,
          ) => {
            const output = document.getElementById('multiple-selection-output');
            if (output) {
              const { selectedIds, selectedId, selected, mode, data } =
                e.detail;
              output.textContent = `mode=${mode} | toggled=${selectedId} (selected=${selected}) | data=${data?.name ?? '—'} | selectedIds=[${selectedIds.join(', ')}]`;
            }
          }}
        ></vi-list>
      </div>
    `;
  },
};

export const CustomItemTemplateKeyboard: Story = {
  name: 'Custom Item Template (Keyboard & Actions)',
  render: () => {
    const items = makePageItems(1, 5);
    const menuItems = [
      { id: 'view', label: 'View details' },
      { id: 'edit', label: 'Edit site' },
      { id: 'assign', label: 'Assign investigators' },
      { id: 'export', label: 'Export subjects' },
      { id: 'audit', label: 'View audit log' },
      { id: 'lock', label: 'Lock site', disabled: true },
      { id: 'divider-1', label: '', divider: true },
      { id: 'archive', label: 'Archive', danger: true },
    ];
    return html`
      <div style="max-width: 640px; display: grid; gap: 12px;">
        <div
          id="custom-template-kb-output"
          style="font-size: 13px; color: var(--vi-text-secondary); padding: 8px 12px; border: 1px solid var(--vi-border-02); border-radius: 6px;"
        >
          Use ArrowUp/ArrowDown/Home/End/Enter/Space on rows, or open a row's kebab menu to verify arrows stay inside the menu.
        </div>
        <vi-list
          bordered
          .items=${items}
          .itemTemplate=${(item: SiteItem) => html`
            <vi-list-item id=${item.id} .data=${item} clickable>
              <vi-list-item-meta
                heading=${item.name}
                description=${`${item.region} · ${item.subjects} subjects`}
              ></vi-list-item-meta>
              <vi-kebab-menu
                slot="actions"
                aria-label=${`Actions for ${item.name}`}
                .items=${menuItems}
                @vi-kebab-menu-select=${(
                  e: CustomEvent<{ id: string }>,
                ) => {
                  const output = document.getElementById(
                    'custom-template-kb-output',
                  );
                  if (output) {
                    output.textContent = `Action "${e.detail.id}" triggered on ${item.name}`;
                  }
                }}
              ></vi-kebab-menu>
            </vi-list-item>
          `}
          @vi-list-selection-change=${(
            e: CustomEvent<{ selectedId: string; data?: SiteItem }>,
          ) => {
            const output = document.getElementById(
              'custom-template-kb-output',
            );
            if (output) {
              output.textContent = `Selected row: ${e.detail.data?.name ?? e.detail.selectedId}`;
            }
          }}
        ></vi-list>
      </div>
    `;
  },
};
