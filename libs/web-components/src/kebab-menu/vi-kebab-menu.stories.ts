import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import './vi-kebab-menu.js';
import type { KebabMenuItem } from './vi-kebab-menu.js';

const DEFAULT_ITEMS: KebabMenuItem[] = [
  { id: 'edit', label: 'Edit Tenant', icon: 'pencil' },
  { id: 'products', label: 'Manage Products', icon: 'box' },
  { id: 'audit', label: 'View Audit Trail', icon: 'time-past' },
  { id: 'div', label: '', divider: true },
  { id: 'suspend', label: 'Suspend Tenant', icon: 'lock', danger: true },
];

const meta: Meta = {
  title: 'Components/Kebab Menu',
  component: 'vi-kebab-menu',
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
    },
    placement: {
      control: 'select',
      options: ['bottom-end', 'bottom-start', 'top-end', 'top-start'],
    },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  args: {
    size: 'sm',
    placement: 'bottom-end',
    disabled: false,
  },
  render: (args) => html`
    <div style="display: flex; justify-content: flex-end; padding: 24px 80px;">
      <vi-kebab-menu
        .size=${args.size}
        .placement=${args.placement}
        ?disabled=${args.disabled}
        .items=${DEFAULT_ITEMS}
      ></vi-kebab-menu>
    </div>
  `,
};

export const Slotted: Story = {
  render: () => html`
    <div style="display: flex; justify-content: flex-end; padding: 24px 80px;">
      <vi-kebab-menu aria-label="Row actions">
        <vi-menu-item value="edit">Edit</vi-menu-item>
        <vi-menu-item value="queries">Queries</vi-menu-item>
        <vi-divider></vi-divider>
        <vi-menu-item value="delete" danger>Delete</vi-menu-item>
      </vi-kebab-menu>
    </div>
  `,
};

export const Disabled: Story = {
  render: () => html`
    <div style="padding: 24px;">
      <vi-kebab-menu .items=${DEFAULT_ITEMS} disabled></vi-kebab-menu>
    </div>
  `,
};
