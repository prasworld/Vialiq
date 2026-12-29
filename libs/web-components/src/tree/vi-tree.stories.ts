import type { Meta, StoryObj } from '@storybook/web-components';
import { html } from 'lit';
import './index.js';
import '../input/index.js';
import type { ViTreeNode } from './index.js';

const MEDDRA_NODES: ViTreeNode[] = [
  {
    id: 'soc-1',
    label: 'Nervous system disorders (SOC)',
    children: [
      {
        id: 'hlt-1',
        label: 'Headaches (HLT)',
        children: [
          { id: 'pt-1', label: 'Migraine (PT)' },
          { id: 'pt-2', label: 'Tension headache (PT)' },
        ],
      },
      {
        id: 'hlt-2',
        label: 'Dizziness (HLT)',
        children: [{ id: 'pt-3', label: 'Vertigo (PT)' }],
      },
    ],
  },
  {
    id: 'soc-2',
    label: 'Gastrointestinal disorders (SOC)',
    children: [
      { id: 'pt-4', label: 'Nausea (PT)' },
      { id: 'pt-5', label: 'Vomiting (PT)', disabled: true },
    ],
  },
];

const meta: Meta = {
  title: 'Components/Tree',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Hierarchical tree view (`<vi-tree>`) supporting expand/collapse, single & multiple selection, cascading checkboxes with indeterminate state, and WAI-ARIA TreeView keyboard navigation.',
      },
    },
  },
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`
    <div style="width: 420px; max-width: 100%; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
      <vi-tree
        accessible-name="MedDRA hierarchy"
        default-expand-all
        .nodes=${MEDDRA_NODES}
      ></vi-tree>
    </div>
  `,
};

export const CheckableCascading: Story = {
  render: () => html`
    <div style="width: 420px; max-width: 100%; display: grid; gap: 8px;">
      <div id="tree-check-output" style="font-size: 13px; color: var(--vi-text-secondary);">
        Toggle checkboxes to test cascading parent/child selection.
      </div>
      <div style="border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
        <vi-tree
          accessible-name="Checkable MedDRA hierarchy"
          default-expand-all
          checkable
          .nodes=${MEDDRA_NODES}
          .checkedIds=${['pt-1']}
          @vi-tree-check-change=${(
            e: CustomEvent<{ checkedIds: string[]; halfCheckedIds: string[] }>,
          ) => {
            const out = document.getElementById('tree-check-output');
            if (out) {
              out.textContent = `checked=[${e.detail.checkedIds.join(', ')}] | half=[${e.detail.halfCheckedIds.join(', ')}]`;
            }
          }}
        ></vi-tree>
      </div>
    </div>
  `,
};

export const MultipleSelection: Story = {
  render: () => html`
    <div style="width: 420px; max-width: 100%; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
      <vi-tree
        accessible-name="Multi-select tree"
        default-expand-all
        multiple
        .nodes=${MEDDRA_NODES}
        .selectedIds=${['pt-1', 'pt-4']}
      ></vi-tree>
    </div>
  `,
};

export const SearchFiltering: Story = {
  render: () => html`
    <div style="width: 420px; max-width: 100%; display: grid; gap: 8px;">
      <vi-input
        placeholder="Search nodes (e.g. migraine, vertigo)..."
        clearable
        @vi-input-input=${(e: CustomEvent<{ value: string }>) => {
          const tree = document.getElementById('search-tree') as
            | (HTMLElement & { searchQuery: string })
            | null;
          if (tree) tree.searchQuery = e.detail.value;
        }}
        @vi-input-clear=${() => {
          const tree = document.getElementById('search-tree') as
            | (HTMLElement & { searchQuery: string })
            | null;
          if (tree) tree.searchQuery = '';
        }}
      ></vi-input>
      <div style="border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
        <vi-tree
          id="search-tree"
          accessible-name="Searchable MedDRA hierarchy"
          .nodes=${MEDDRA_NODES}
        ></vi-tree>
      </div>
    </div>
  `,
};

export const WithLines: Story = {
  render: () => html`
    <div style="width: 420px; max-width: 100%; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
      <vi-tree
        accessible-name="MedDRA hierarchy with connector lines"
        default-expand-all
        show-lines
        .nodes=${MEDDRA_NODES}
      ></vi-tree>
    </div>
  `,
};

export const LazyLoading: Story = {
  render: () => {
    const lazyNodes: ViTreeNode[] = [
      { id: 'study-1', label: 'Study 001 — Oncology', hasChildren: true },
      { id: 'study-2', label: 'Study 002 — Cardiology', hasChildren: true },
    ];
    const loadChildren = (node: ViTreeNode): Promise<ViTreeNode[]> =>
      new Promise((resolve) => {
        setTimeout(() => {
          resolve([
            { id: `${node.id}-site-a`, label: `${node.label.split(' ')[0]} Site A` },
            { id: `${node.id}-site-b`, label: `${node.label.split(' ')[0]} Site B` },
          ]);
        }, 700);
      });

    return html`
      <div style="width: 420px; max-width: 100%; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
        <vi-tree
          accessible-name="Lazy loading study tree"
          .nodes=${lazyNodes}
          .loadChildren=${loadChildren}
        ></vi-tree>
      </div>
    `;
  },
};

export const Virtualized: Story = {
  render: () => {
    const manyNodes: ViTreeNode[] = Array.from({ length: 200 }, (_, i) => ({
      id: `soc-${i + 1}`,
      label: `System Organ Class ${i + 1}`,
      children: [
        { id: `pt-${i + 1}-1`, label: `Preferred Term ${i + 1}.1` },
        { id: `pt-${i + 1}-2`, label: `Preferred Term ${i + 1}.2` },
      ],
    }));

    return html`
      <div style="width: 420px; max-width: 100%; height: 320px; border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: auto;">
        <vi-tree
          accessible-name="Virtualized tree (600 nodes)"
          virtualized
          default-expand-all
          .nodes=${manyNodes}
        ></vi-tree>
      </div>
    `;
  },
};

export const Draggable: Story = {
  render: () => {
    const cloneNodes = (list: ViTreeNode[]): ViTreeNode[] =>
      list.map((n) => ({
        ...n,
        children: n.children ? cloneNodes(n.children) : undefined,
      }));

    let currentNodes = cloneNodes(MEDDRA_NODES);

    const removeNode = (
      list: ViTreeNode[],
      id: string,
    ): { removed: ViTreeNode | null; nodes: ViTreeNode[] } => {
      let removed: ViTreeNode | null = null;
      const next: ViTreeNode[] = [];
      for (const n of list) {
        if (n.id === id) {
          removed = n;
          continue;
        }
        if (n.children) {
          const res = removeNode(n.children, id);
          if (res.removed) removed = res.removed;
          next.push({ ...n, children: res.nodes });
        } else {
          next.push(n);
        }
      }
      return { removed, nodes: next };
    };

    const insertNode = (
      list: ViTreeNode[],
      targetId: string,
      node: ViTreeNode,
      position: 'before' | 'inside' | 'after',
    ): ViTreeNode[] => {
      const next: ViTreeNode[] = [];
      for (const n of list) {
        if (n.id === targetId) {
          if (position === 'before') {
            next.push(node, n);
          } else if (position === 'after') {
            next.push(n, node);
          } else {
            next.push({ ...n, children: [...(n.children ?? []), node] });
          }
          continue;
        }
        next.push(
          n.children
            ? { ...n, children: insertNode(n.children, targetId, node, position) }
            : n,
        );
      }
      return next;
    };

    return html`
      <div style="width: 420px; max-width: 100%; display: grid; gap: 8px;">
        <div id="tree-drop-output" style="font-size: 13px; color: var(--vi-text-secondary);">
          Drag any node onto another node (top=before, middle=inside, bottom=after).
        </div>
        <div style="border: 1px solid var(--vi-border-02); border-radius: 8px; overflow: hidden;">
          <vi-tree
            id="draggable-tree"
            accessible-name="Draggable MedDRA hierarchy"
            default-expand-all
            draggable-nodes
            .nodes=${currentNodes}
            @vi-tree-drop=${(
              e: CustomEvent<{
                draggedId: string;
                targetId: string;
                position: 'before' | 'inside' | 'after';
              }>,
            ) => {
              const { draggedId, targetId, position } = e.detail;
              const { removed, nodes: without } = removeNode(currentNodes, draggedId);
              if (removed) {
                currentNodes = insertNode(without, targetId, removed, position);
                const tree = document.getElementById('draggable-tree') as
                  | (HTMLElement & { nodes: ViTreeNode[] })
                  | null;
                if (tree) tree.nodes = currentNodes;
              }
              const out = document.getElementById('tree-drop-output');
              if (out) {
                out.textContent = `drop: ${draggedId} → ${position} ${targetId}`;
              }
            }}
          ></vi-tree>
        </div>
      </div>
    `;
  },
};
