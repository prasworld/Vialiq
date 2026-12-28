import { expect } from '@wdio/globals';
import { render, html } from 'lit';
import './index.js';
import '../menu/index.js';
import type {
  ViKebabMenu,
  KebabMenuItem,
  ViKebabMenuSelectDetail,
} from './vi-kebab-menu.js';

type LitLike = HTMLElement & { updateComplete: Promise<boolean> };

async function waitForTree(el: ViKebabMenu): Promise<void> {
  await el.updateComplete;
  const dropdown = el.shadowRoot?.querySelector('vi-dropdown') as LitLike | null;
  await dropdown?.updateComplete;
  const popover = dropdown?.shadowRoot?.querySelector(
    'vi-popover',
  ) as LitLike | null;
  await popover?.updateComplete;
  const button = el.shadowRoot?.querySelector('vi-button') as LitLike | null;
  await button?.updateComplete;
  const menu = el.shadowRoot?.querySelector('vi-menu') as LitLike | null;
  await menu?.updateComplete;
}

const SAMPLE_ITEMS: KebabMenuItem[] = [
  { id: 'edit', label: 'Edit Tenant' },
  { id: 'audit', label: 'View Audit Trail' },
  { id: 'divider-1', label: '', divider: true },
  { id: 'suspend', label: 'Suspend Tenant', danger: true },
  { id: 'disabled-opt', label: 'Unavailable', disabled: true },
];

describe('vi-kebab-menu', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  it('should render an icon-only ghost trigger with menu ARIA semantics on the native button', async () => {
    render(
      html`
        <vi-kebab-menu
          aria-label="Tenant actions"
          .items=${SAMPLE_ITEMS}
        ></vi-kebab-menu>
      `,
      container,
    );

    const el = container.querySelector('vi-kebab-menu') as ViKebabMenu;
    await waitForTree(el);

    const button = el.shadowRoot?.querySelector('vi-button');
    expect(button).toBeTruthy();
    expect(button?.hasAttribute('icon-only')).toBe(true);
    expect(button?.getAttribute('aria-haspopup')).toBe('menu');
    expect(button?.getAttribute('aria-expanded')).toBe('false');

    const icon = button?.querySelector('svg.kebab-trigger-icon');
    expect(icon?.getAttribute('slot')).toBe('icon');
    const iconRect = icon?.getBoundingClientRect();
    expect(iconRect?.width).toBeGreaterThan(0);
    expect(iconRect?.height).toBeGreaterThan(0);

    const nativeButton = button?.shadowRoot?.querySelector('button');
    expect(nativeButton?.getAttribute('aria-label')).toBe('Tenant actions');
    expect(nativeButton?.getAttribute('aria-haspopup')).toBe('menu');
    expect(nativeButton?.getAttribute('aria-expanded')).toBe('false');

    const dropdown = el.shadowRoot?.querySelector('vi-dropdown');
    const popover = dropdown?.shadowRoot?.querySelector('vi-popover');
    expect(popover?.getAttribute('strategy')).toBe('fixed');

    const panel = popover?.shadowRoot?.querySelector('.popover-panel');
    expect(panel?.hasAttribute('role')).toBe(false);
    expect(panel?.hasAttribute('inert')).toBe(true);

    const menu = el.shadowRoot?.querySelector('vi-menu');
    const ul = menu?.shadowRoot?.querySelector('ul');
    expect(ul?.getAttribute('aria-label')).toBe('Tenant actions');
  });

  it('should render data-driven items and emit vi-kebab-menu-select on click', async () => {
    let selectedDetail: ViKebabMenuSelectDetail | undefined;

    render(
      html`
        <vi-kebab-menu
          .items=${SAMPLE_ITEMS}
          ?open=${true}
          @vi-kebab-menu-select=${(e: CustomEvent<ViKebabMenuSelectDetail>) => {
            selectedDetail = e.detail;
          }}
        ></vi-kebab-menu>
      `,
      container,
    );

    const el = container.querySelector('vi-kebab-menu') as ViKebabMenu;
    await waitForTree(el);

    const menuItems = el.shadowRoot?.querySelectorAll('vi-menu-item');
    expect(menuItems?.length).toBe(4);

    const divider = el.shadowRoot?.querySelector('vi-divider');
    expect(divider).toBeTruthy();
    expect(divider?.getAttribute('aria-hidden')).toBe('true');

    const firstItem = menuItems?.[0] as HTMLElement;
    const li = firstItem.shadowRoot?.querySelector('li');
    li?.click();
    await el.updateComplete;

    expect(selectedDetail?.id).toBe('edit');
    expect(selectedDetail?.item).toEqual(SAMPLE_ITEMS[0]);
    expect(el.open).toBe(false);
  });

  it('should emit vi-kebab-menu-open-change with { open: false } when an item is selected', async () => {
    const openChanges: boolean[] = [];
    render(
      html`
        <vi-kebab-menu
          aria-label="Tenant actions"
          .items=${SAMPLE_ITEMS}
          ?open=${true}
          @vi-kebab-menu-open-change=${(e: CustomEvent<{ open: boolean }>) => {
            openChanges.push(e.detail.open);
          }}
        ></vi-kebab-menu>
      `,
      container,
    );

    const el = container.querySelector('vi-kebab-menu') as ViKebabMenu;
    await waitForTree(el);

    const firstItem = el.shadowRoot?.querySelector('vi-menu-item') as HTMLElement;
    const li = firstItem.shadowRoot?.querySelector('li');
    li?.click();
    await el.updateComplete;

    expect(el.open).toBe(false);
    expect(openChanges).toContain(false);
  });

  it('should open with ArrowDown, navigate with arrows inside Shadow DOM, and close with Escape', async () => {
    render(
      html`
        <vi-kebab-menu
          aria-label="Tenant actions"
          .items=${SAMPLE_ITEMS}
        ></vi-kebab-menu>
      `,
      container,
    );

    const el = container.querySelector('vi-kebab-menu') as ViKebabMenu;
    await waitForTree(el);

    const button = el.shadowRoot?.querySelector('vi-button') as HTMLElement;
    button.focus();
    button.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        bubbles: true,
        composed: true,
      }),
    );

    await waitForTree(el);
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));

    expect(el.open).toBe(true);
    const items = el.shadowRoot?.querySelectorAll('vi-menu-item');
    expect(el.shadowRoot?.activeElement).toBe(items?.[0]);

    (items?.[0] as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        bubbles: true,
        composed: true,
      }),
    );
    await el.updateComplete;
    expect(el.shadowRoot?.activeElement).toBe(items?.[1]);

    (items?.[1] as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        composed: true,
      }),
    );
    await waitForTree(el);
    expect(el.open).toBe(false);
    expect(el.shadowRoot?.activeElement).toBe(button);
  });

  it('should close when focus moves outside via Tab/focusin', async () => {
    render(
      html`
        <div>
          <vi-kebab-menu
            aria-label="Tenant actions"
            .items=${SAMPLE_ITEMS}
            ?open=${true}
          ></vi-kebab-menu>
          <button id="outside">Outside</button>
        </div>
      `,
      container,
    );

    const el = container.querySelector('vi-kebab-menu') as ViKebabMenu;
    const outside = container.querySelector('#outside') as HTMLButtonElement;
    await waitForTree(el);
    expect(el.open).toBe(true);

    outside.focus();
    await waitForTree(el);
    expect(el.open).toBe(false);
  });

  it('should not emit vi-kebab-menu-select for disabled items', async () => {
    let fired = false;

    render(
      html`
        <vi-kebab-menu
          .items=${SAMPLE_ITEMS}
          ?open=${true}
          @vi-kebab-menu-select=${() => {
            fired = true;
          }}
        ></vi-kebab-menu>
      `,
      container,
    );

    const el = container.querySelector('vi-kebab-menu') as ViKebabMenu;
    await waitForTree(el);

    const menuItems = el.shadowRoot?.querySelectorAll('vi-menu-item');
    const disabledItem = menuItems?.[3] as HTMLElement;
    const li = disabledItem.shadowRoot?.querySelector('li');
    li?.click();
    await el.updateComplete;

    expect(fired).toBe(false);
  });

  it('should support slotted vi-menu-item children', async () => {
    let selectedDetail: ViKebabMenuSelectDetail | undefined;

    render(
      html`
        <vi-kebab-menu
          ?open=${true}
          @vi-kebab-menu-select=${(e: CustomEvent<ViKebabMenuSelectDetail>) => {
            selectedDetail = e.detail;
          }}
        >
          <vi-menu-item value="rename">Rename</vi-menu-item>
        </vi-kebab-menu>
      `,
      container,
    );

    const el = container.querySelector('vi-kebab-menu') as ViKebabMenu;
    await waitForTree(el);

    const slottedItem = el.querySelector('vi-menu-item');
    const li = slottedItem?.shadowRoot?.querySelector('li');
    li?.click();
    await el.updateComplete;

    expect(selectedDetail?.id).toBe('rename');
  });
});
