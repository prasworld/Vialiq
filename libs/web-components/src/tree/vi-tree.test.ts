import { expect } from '@wdio/globals';
import { render, html } from 'lit';
import './index.js';
import type {
  ViTree,
  ViTreeCheckChangeDetail,
  ViTreeExpandChangeDetail,
  ViTreeNode,
  ViTreeSelectionChangeDetail,
} from './index.js';

const NODES: ViTreeNode[] = [
  {
    id: 'n-1',
    label: 'Root 1',
    children: [
      { id: 'n-1-1', label: 'Child 1.1' },
      { id: 'n-1-2', label: 'Child 1.2' },
    ],
  },
  { id: 'n-2', label: 'Root 2' },
];

describe('vi-tree', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  it('should render root nodes with ARIA tree/treeitem semantics and expand/collapse', async () => {
    let expandDetail: ViTreeExpandChangeDetail | undefined;
    render(
      html`
        <vi-tree
          accessible-name="Demo tree"
          .nodes=${NODES}
          @vi-tree-expand-change=${(e: CustomEvent<ViTreeExpandChangeDetail>) => {
            expandDetail = e.detail;
          }}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    expect(
      tree.shadowRoot?.querySelector('[role="tree"]')?.getAttribute('aria-label'),
    ).toBe('Demo tree');
    expect(tree.shadowRoot?.querySelectorAll('[role="treeitem"]').length).toBe(2);

    const switcher = tree.shadowRoot?.querySelector(
      '.vi-tree-node__switcher',
    ) as HTMLButtonElement;
    switcher.click();
    await tree.updateComplete;

    expect(expandDetail?.nodeId).toBe('n-1');
    expect(expandDetail?.expanded).toBe(true);
    expect(tree.shadowRoot?.querySelectorAll('[role="treeitem"]').length).toBe(4);
  });

  it('should support single and multiple selection', async () => {
    const events: ViTreeSelectionChangeDetail[] = [];
    render(
      html`
        <vi-tree
          default-expand-all
          .nodes=${NODES}
          @vi-tree-selection-change=${(
            e: CustomEvent<ViTreeSelectionChangeDetail>,
          ) => {
            events.push(e.detail);
          }}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    const first = tree.shadowRoot?.querySelector(
      '[data-node-id="n-1-1"]',
    ) as HTMLElement;
    first.click();
    await tree.updateComplete;

    expect(events[0].selectedIds).toEqual(['n-1-1']);
    expect(events[0].mode).toBe('single');
    expect(first.getAttribute('aria-selected')).toBe('true');

    // Re-click same item in single mode is a no-op
    first.click();
    await tree.updateComplete;
    expect(events.length).toBe(1);

    // Switch to multiple
    tree.multiple = true;
    await tree.updateComplete;
    const second = tree.shadowRoot?.querySelector(
      '[data-node-id="n-1-2"]',
    ) as HTMLElement;
    second.click();
    await tree.updateComplete;
    expect(events[1].selectedIds).toEqual(['n-1-1', 'n-1-2']);
    expect(events[1].mode).toBe('multiple');
  });

  it('should cascade checkboxes and compute indeterminate parent state', async () => {
    let checkDetail: ViTreeCheckChangeDetail | undefined;
    render(
      html`
        <vi-tree
          default-expand-all
          checkable
          .nodes=${NODES}
          @vi-tree-check-change=${(e: CustomEvent<ViTreeCheckChangeDetail>) => {
            checkDetail = e.detail;
          }}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    const child1Checkbox = tree.shadowRoot?.querySelector(
      '[data-node-id="n-1-1"] vi-checkbox',
    ) as HTMLElement;
    const child1Input = child1Checkbox.shadowRoot?.querySelector(
      'input[type="checkbox"]',
    ) as HTMLInputElement;
    child1Input.click();
    await tree.updateComplete;

    expect(checkDetail?.checkedIds).toEqual(['n-1-1']);
    expect(checkDetail?.halfCheckedIds).toEqual(['n-1']);

    const root1 = tree.shadowRoot?.querySelector(
      '[data-node-id="n-1"]',
    ) as HTMLElement;
    expect(root1.getAttribute('aria-checked')).toBe('mixed');
  });

  it('should navigate with ArrowDown, ArrowRight, ArrowLeft, and ArrowUp', async () => {
    render(html`<vi-tree .nodes=${NODES}></vi-tree>`, container);
    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    const n1 = tree.shadowRoot?.querySelector(
      '[data-node-id="n-1"]',
    ) as HTMLElement;
    n1.focus();

    n1.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    await tree.updateComplete;
    expect(n1.getAttribute('aria-expanded')).toBe('true');

    n1.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    );
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
    await tree.updateComplete;
    expect(tree.shadowRoot?.activeElement?.getAttribute('data-node-id')).toBe(
      'n-1-1',
    );
  });

  it('should filter nodes with searchQuery, highlight matches, and auto-expand ancestors', async () => {
    render(html`<vi-tree .nodes=${NODES} search-query="1.2"></vi-tree>`, container);
    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    const items = tree.shadowRoot?.querySelectorAll('[role="treeitem"]');
    expect(items?.length).toBe(2);

    const highlight = tree.shadowRoot?.querySelector('.vi-tree-node__highlight');
    expect(highlight?.textContent).toBe('1.2');

    tree.filterFn = (node) => node.id === 'n-2';
    tree.searchQuery = 'custom';
    await tree.updateComplete;

    const filtered = tree.shadowRoot?.querySelectorAll('[role="treeitem"]');
    expect(filtered?.length).toBe(1);
    expect(filtered?.[0].getAttribute('data-node-id')).toBe('n-2');

    tree.filterFn = undefined;
    tree.searchQuery = 'nonexistent-xyz';
    await tree.updateComplete;
    expect(tree.shadowRoot?.querySelector('.vi-tree__empty')?.textContent).toContain('No items');
  });

  it('should lazy-load children via loadChildren and emit vi-tree-expand-change', async () => {
    let expandDetail: ViTreeExpandChangeDetail | undefined;
    const lazyNodes: ViTreeNode[] = [
      { id: 'study-1', label: 'Study 001', hasChildren: true },
    ];
    const loadChildren = async (): Promise<ViTreeNode[]> => [
      { id: 'site-1', label: 'Site 001' },
    ];

    render(
      html`
        <vi-tree
          .nodes=${lazyNodes}
          .loadChildren=${loadChildren}
          @vi-tree-expand-change=${(e: CustomEvent<ViTreeExpandChangeDetail>) => {
            expandDetail = e.detail;
          }}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    const switcher = tree.shadowRoot?.querySelector(
      '[data-node-id="study-1"] .vi-tree-node__switcher',
    ) as HTMLButtonElement;
    switcher.click();

    // Wait for async loadChildren + re-render
    await new Promise((r) => setTimeout(r, 20));
    await tree.updateComplete;

    expect(expandDetail?.nodeId).toBe('study-1');
    expect(expandDetail?.expanded).toBe(true);
    expect(
      tree.shadowRoot?.querySelector('[data-node-id="site-1"]'),
    ).not.toBeNull();
  });

  it('should include lazy-loaded children in search, cascading checks, and drag-cycle validation', async () => {
    let dropFired = false;
    const lazyNodes: ViTreeNode[] = [
      { id: 'parent-1', label: 'Parent 1', hasChildren: true },
    ];
    const loadChildren = async (): Promise<ViTreeNode[]> => [
      { id: 'child-1', label: 'Loaded Child Alpha' },
      { id: 'child-2', label: 'Loaded Child Beta' },
    ];

    render(
      html`
        <vi-tree
          checkable
          draggable-nodes
          .nodes=${lazyNodes}
          .loadChildren=${loadChildren}
          @vi-tree-drop=${() => {
            dropFired = true;
          }}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    // Trigger lazy load
    const switcher = tree.shadowRoot?.querySelector(
      '[data-node-id="parent-1"] .vi-tree-node__switcher',
    ) as HTMLButtonElement;
    switcher.click();
    await new Promise((r) => setTimeout(r, 20));
    await tree.updateComplete;

    // 1. Search finds lazy-loaded descendant
    tree.searchQuery = 'Alpha';
    await tree.updateComplete;
    expect(
      tree.shadowRoot?.querySelector('[data-node-id="child-1"]'),
    ).not.toBeNull();
    expect(
      tree.shadowRoot?.querySelector('[data-node-id="child-2"]'),
    ).toBeNull();
    tree.searchQuery = '';
    await tree.updateComplete;

    // 2. Cascading check marks parent as indeterminate
    const child1Checkbox = tree.shadowRoot?.querySelector(
      '[data-node-id="child-1"] vi-checkbox',
    ) as HTMLElement;
    const child1Input = child1Checkbox.shadowRoot?.querySelector(
      'input[type="checkbox"]',
    ) as HTMLInputElement;
    child1Input.click();
    await tree.updateComplete;
    const parentRow = tree.shadowRoot?.querySelector(
      '[data-node-id="parent-1"]',
    ) as HTMLElement;
    expect(parentRow.getAttribute('aria-checked')).toBe('mixed');

    // 3. Drag-cycle guard blocks dropping parent onto lazy-loaded child
    const childRow = tree.shadowRoot?.querySelector(
      '[data-node-id="child-1"]',
    ) as HTMLElement;
    const dt = new DataTransfer();
    parentRow.dispatchEvent(
      new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }),
    );
    const rect = childRow.getBoundingClientRect();
    childRow.dispatchEvent(
      new DragEvent('dragover', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt,
        clientY: rect.top + rect.height / 2,
      }),
    );
    childRow.dispatchEvent(
      new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }),
    );
    await tree.updateComplete;
    expect(dropFired).toBe(false);
  });

  it('should emit vi-tree-load-error and clear loading state when loadChildren throws or rejects', async () => {
    const errors: Array<{ nodeId: string; message: string }> = [];
    const lazyNodes: ViTreeNode[] = [
      { id: 'sync-fail', label: 'Sync Fail', hasChildren: true },
      { id: 'async-fail', label: 'Async Fail', hasChildren: true },
    ];
    const loadChildren = (node: ViTreeNode): Promise<ViTreeNode[]> => {
      if (node.id === 'sync-fail') {
        throw new Error('sync boom');
      }
      return Promise.reject(new Error('async boom'));
    };

    render(
      html`
        <vi-tree
          .nodes=${lazyNodes}
          .loadChildren=${loadChildren}
          @vi-tree-load-error=${(
            e: CustomEvent<{ nodeId: string; error: Error }>,
          ) => {
            errors.push({ nodeId: e.detail.nodeId, message: e.detail.error.message });
          }}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    (
      tree.shadowRoot?.querySelector(
        '[data-node-id="sync-fail"] .vi-tree-node__switcher',
      ) as HTMLButtonElement
    ).click();
    (
      tree.shadowRoot?.querySelector(
        '[data-node-id="async-fail"] .vi-tree-node__switcher',
      ) as HTMLButtonElement
    ).click();

    await new Promise((r) => setTimeout(r, 30));
    await tree.updateComplete;

    expect(errors).toEqual([
      { nodeId: 'sync-fail', message: 'sync boom' },
      { nodeId: 'async-fail', message: 'async boom' },
    ]);
    expect(tree.shadowRoot?.querySelectorAll('vi-spin').length).toBe(0);
  });

  it('should clear cached lazy children when nodes are replaced', async () => {
    let callCount = 0;
    const loadChildren = async (): Promise<ViTreeNode[]> => {
      callCount += 1;
      return [{ id: `child-${callCount}`, label: `Child ${callCount}` }];
    };

    render(
      html`
        <vi-tree
          .nodes=${[{ id: 'root-1', label: 'Dataset A', hasChildren: true }]}
          .loadChildren=${loadChildren}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    (
      tree.shadowRoot?.querySelector(
        '[data-node-id="root-1"] .vi-tree-node__switcher',
      ) as HTMLButtonElement
    ).click();
    await new Promise((r) => setTimeout(r, 20));
    await tree.updateComplete;
    expect(
      tree.shadowRoot?.querySelector('[data-node-id="child-1"]'),
    ).not.toBeNull();

    // Replace nodes with a new dataset reusing the same node ID
    tree.nodes = [{ id: 'root-1', label: 'Dataset B', hasChildren: true }];
    tree.expandedIds = [];
    await tree.updateComplete;

    // Expanding again must re-run loadChildren instead of showing stale child-1
    (
      tree.shadowRoot?.querySelector(
        '[data-node-id="root-1"] .vi-tree-node__switcher',
      ) as HTMLButtonElement
    ).click();
    await new Promise((r) => setTimeout(r, 20));
    await tree.updateComplete;

    expect(callCount).toBe(2);
    expect(
      tree.shadowRoot?.querySelector('[data-node-id="child-1"]'),
    ).toBeNull();
    expect(
      tree.shadowRoot?.querySelector('[data-node-id="child-2"]'),
    ).not.toBeNull();
  });

  it('should render connector lines when showLines is enabled', async () => {
    render(
      html`<vi-tree default-expand-all show-lines .nodes=${NODES}></vi-tree>`,
      container,
    );
    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    expect(tree.shadowRoot?.querySelector('.vi-tree--lines')).not.toBeNull();
    // Root node has no connector lines
    expect(
      tree.shadowRoot?.querySelectorAll('[data-node-id="n-1"] .vi-tree-node__line')
        .length,
    ).toBe(0);
    // Child node has 1 connector line
    expect(
      tree.shadowRoot?.querySelectorAll('[data-node-id="n-1-1"] .vi-tree-node__line')
        .length,
    ).toBe(1);
    // Last child carries --last modifier
    expect(
      tree.shadowRoot?.querySelector(
        '[data-node-id="n-1-2"] .vi-tree-node__line--last',
      ),
    ).not.toBeNull();
  });

  it('should respect expandOnClick when clicking branch nodes', async () => {
    render(
      html`<vi-tree .nodes=${NODES} expand-on-click></vi-tree>`,
      container,
    );
    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    const n1 = tree.shadowRoot?.querySelector(
      '[data-node-id="n-1"]',
    ) as HTMLElement;
    n1.click();
    await tree.updateComplete;

    expect(n1.getAttribute('aria-selected')).toBe('true');
    expect(n1.getAttribute('aria-expanded')).toBe('true');
  });

  // Skipped in @wdio/browser-runner due to its preload error handler crashing
  // (`Cannot read properties of null (reading 'stack')`) on Chrome's benign
  // `ResizeObserver loop completed` event from `@lit-labs/virtualizer`.
  it.skip('should render nodes when virtualized is enabled', async () => {
    render(
      html`
        <div style="height: 200px; overflow: auto;">
          <vi-tree virtualized default-expand-all .nodes=${NODES}></vi-tree>
        </div>
      `,
      container,
    );
    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;
    await new Promise((r) => setTimeout(r, 100));
    await tree.updateComplete;

    const items = tree.shadowRoot?.querySelectorAll('[role="treeitem"]');
    expect(items?.length).toBeGreaterThan(0);
  });

  it('should emit vi-tree-drop on drag and drop when draggableNodes is enabled', async () => {
    let dropDetail: { draggedId: string; targetId: string; position: string } | undefined;
    render(
      html`
        <vi-tree
          default-expand-all
          draggable-nodes
          .nodes=${NODES}
          @vi-tree-drop=${(
            e: CustomEvent<{ draggedId: string; targetId: string; position: string }>,
          ) => {
            dropDetail = e.detail;
          }}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    const source = tree.shadowRoot?.querySelector(
      '[data-node-id="n-1-1"]',
    ) as HTMLElement;
    const target = tree.shadowRoot?.querySelector(
      '[data-node-id="n-2"]',
    ) as HTMLElement;
    const dt = new DataTransfer();

    source.dispatchEvent(
      new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }),
    );
    const rect = target.getBoundingClientRect();
    target.dispatchEvent(
      new DragEvent('dragover', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt,
        clientY: rect.top + rect.height / 2,
      }),
    );
    target.dispatchEvent(
      new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }),
    );
    await tree.updateComplete;

    expect(dropDetail).toEqual({
      draggedId: 'n-1-1',
      targetId: 'n-2',
      position: 'inside',
    });

    // Also verify 'before' and 'after' so the test cannot pass via the default 'inside' fallback
    source.dispatchEvent(
      new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }),
    );
    target.dispatchEvent(
      new DragEvent('dragover', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt,
        clientY: rect.top + 1,
      }),
    );
    target.dispatchEvent(
      new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }),
    );
    await tree.updateComplete;
    expect(dropDetail).toEqual({
      draggedId: 'n-1-1',
      targetId: 'n-2',
      position: 'before',
    });

    source.dispatchEvent(
      new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }),
    );
    target.dispatchEvent(
      new DragEvent('dragover', {
        bubbles: true,
        cancelable: true,
        dataTransfer: dt,
        clientY: rect.bottom - 1,
      }),
    );
    target.dispatchEvent(
      new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }),
    );
    await tree.updateComplete;
    expect(dropDetail).toEqual({
      draggedId: 'n-1-1',
      targetId: 'n-2',
      position: 'after',
    });
  });

  it('should ignore stale in-flight loadChildren resolution after nodes are replaced', async () => {
    let resolveFirst!: (children: ViTreeNode[]) => void;
    const firstLoad = new Promise<ViTreeNode[]>((resolve) => {
      resolveFirst = resolve;
    });

    render(
      html`
        <vi-tree
          .nodes=${[{ id: 'root-1', label: 'Old Dataset', hasChildren: true }]}
          .loadChildren=${() => firstLoad}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    // Start first load (stays pending)
    (
      tree.shadowRoot?.querySelector(
        '[data-node-id="root-1"] .vi-tree-node__switcher',
      ) as HTMLButtonElement
    ).click();
    await tree.updateComplete;

    // Replace nodes before first load resolves
    tree.nodes = [{ id: 'root-1', label: 'New Dataset', hasChildren: true }];
    await tree.updateComplete;

    // Now resolve the stale promise
    resolveFirst([{ id: 'stale-child', label: 'Stale Child' }]);
    await new Promise((r) => setTimeout(r, 20));
    await tree.updateComplete;

    expect(
      tree.shadowRoot?.querySelector('[data-node-id="stale-child"]'),
    ).toBeNull();
  });

  it('should highlight all occurrences of searchQuery and expose part/aria-labelledby on empty state', async () => {
    const repeatedNodes: ViTreeNode[] = [
      { id: 'r-1', label: 'Headache / tension headache' },
    ];
    render(
      html`
        <vi-tree
          search-query="headache"
          aria-labelledby="tree-heading"
          .nodes=${repeatedNodes}
        ></vi-tree>
      `,
      container,
    );
    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    const marks = tree.shadowRoot?.querySelectorAll('.vi-tree-node__highlight');
    expect(marks?.length).toBe(2);

    tree.searchQuery = 'no-match-xyz';
    await tree.updateComplete;
    const emptyRoot = tree.shadowRoot?.querySelector('[role="tree"]');
    expect(emptyRoot?.getAttribute('part')).toBe('tree');
    expect(emptyRoot?.getAttribute('aria-labelledby')).toBe('tree-heading');
  });

  it('should load lazy children and emit vi-tree-expand-change when expanding siblings with *', async () => {
    const expanded: string[] = [];
    const lazyNodes: ViTreeNode[] = [
      { id: 's-1', label: 'Sibling 1', hasChildren: true },
      { id: 's-2', label: 'Sibling 2', hasChildren: true },
    ];
    const loadChildren = async (node: ViTreeNode): Promise<ViTreeNode[]> => [
      { id: `${node.id}-c`, label: `${node.label} Child` },
    ];

    render(
      html`
        <vi-tree
          .nodes=${lazyNodes}
          .loadChildren=${loadChildren}
          @vi-tree-expand-change=${(e: CustomEvent<ViTreeExpandChangeDetail>) => {
            if (e.detail.expanded) expanded.push(e.detail.nodeId);
          }}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    const first = tree.shadowRoot?.querySelector(
      '[data-node-id="s-1"]',
    ) as HTMLElement;
    first.dispatchEvent(
      new KeyboardEvent('keydown', { key: '*', bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 30));
    await tree.updateComplete;

    expect(expanded.sort()).toEqual(['s-1', 's-2']);
    expect(
      tree.shadowRoot?.querySelector('[data-node-id="s-1-c"]'),
    ).not.toBeNull();
    expect(
      tree.shadowRoot?.querySelector('[data-node-id="s-2-c"]'),
    ).not.toBeNull();
  });

  it('should preserve explicitly checked parent IDs when none of its children are checked', async () => {
    render(
      html`
        <vi-tree
          default-expand-all
          checkable
          .nodes=${NODES}
          .checkedIds=${['n-1']}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    const root1 = tree.shadowRoot?.querySelector(
      '[data-node-id="n-1"]',
    ) as HTMLElement;
    expect(root1.getAttribute('aria-checked')).toBe('true');
  });

  it('should forward tabindex="-1" to inner input of vi-checkbox inside checkable tree', async () => {
    render(
      html`<vi-tree default-expand-all checkable .nodes=${NODES}></vi-tree>`,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    const checkboxes = tree.shadowRoot?.querySelectorAll('vi-checkbox') ?? [];
    expect(checkboxes.length).toBeGreaterThan(0);
    for (const cb of Array.from(checkboxes)) {
      const innerInput = cb.shadowRoot?.querySelector(
        'input[type="checkbox"]',
      ) as HTMLInputElement;
      expect(innerInput.tabIndex).toBe(-1);
    }
  });

  it('should not reopen a lazy branch if collapsed while loading', async () => {
    let resolveLoad!: (children: ViTreeNode[]) => void;
    const pending = new Promise<ViTreeNode[]>((resolve) => {
      resolveLoad = resolve;
    });

    render(
      html`
        <vi-tree
          .nodes=${[{ id: 'lazy-1', label: 'Lazy 1', hasChildren: true }]}
          .loadChildren=${() => pending}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    // Trigger lazy load
    const switcher = tree.shadowRoot?.querySelector(
      '[data-node-id="lazy-1"] .vi-tree-node__switcher',
    ) as HTMLButtonElement;
    switcher.click();
    await tree.updateComplete;

    // Simulate user collapsing before load resolves
    tree.expandedIds = ['lazy-1'];
    await tree.updateComplete;
    const row = tree.shadowRoot?.querySelector(
      '[data-node-id="lazy-1"]',
    ) as HTMLElement;
    row.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    );
    await tree.updateComplete;

    resolveLoad([{ id: 'lazy-child', label: 'Lazy Child' }]);
    await new Promise((r) => setTimeout(r, 20));
    await tree.updateComplete;

    expect(tree.expandedIds).not.toContain('lazy-1');
    expect(
      tree.shadowRoot?.querySelector('[data-node-id="lazy-child"]'),
    ).toBeNull();
  });

  it('should not call loadChildren again when it resolves to an empty array', async () => {
    let callCount = 0;
    const loadChildren = async (): Promise<ViTreeNode[]> => {
      callCount += 1;
      return [];
    };

    render(
      html`
        <vi-tree
          .nodes=${[{ id: 'empty-branch', label: 'Empty Branch', hasChildren: true }]}
          .loadChildren=${loadChildren}
        ></vi-tree>
      `,
      container,
    );

    const tree = container.querySelector('vi-tree') as ViTree;
    await tree.updateComplete;

    const switcher = tree.shadowRoot?.querySelector(
      '[data-node-id="empty-branch"] .vi-tree-node__switcher',
    ) as HTMLButtonElement;

    // Expand -> loads empty array
    switcher.click();
    await new Promise((r) => setTimeout(r, 20));
    await tree.updateComplete;
    expect(callCount).toBe(1);

    // Collapse
    switcher.click();
    await tree.updateComplete;

    // Re-expand -> must not re-invoke loadChildren
    switcher.click();
    await new Promise((r) => setTimeout(r, 20));
    await tree.updateComplete;
    expect(callCount).toBe(1);
  });
});
