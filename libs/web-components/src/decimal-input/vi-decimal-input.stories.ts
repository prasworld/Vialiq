import type { Meta, StoryObj } from '@storybook/web-components';
import { html } from 'lit';
import './index.js';

const meta: Meta = {
  title: 'Components/Decimal Input',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Arbitrary-precision, string-backed decimal input (`<vi-decimal-input>`) powered by native `BigInt` (0 KB math overhead). Supports 14 integer + 18 fractional digits with zero precision loss.',
      },
    },
  },
};

export default meta;
type Story = StoryObj;

export const HighPrecision: Story = {
  render: () => html`
    <div style="width: 440px; max-width: 100%;">
      <vi-decimal-input
        accessible-name="High-value transaction amount"
        name="amount"
        max-integer-digits="14"
        precision="18"
        step="1"
        decimal-step="0.000000000000000001"
        unit="USD"
        value="12345678901234.123456789012345678"
      >
        <span slot="helper">
          14 integer + 18 decimal digits with exact BigInt arithmetic.
        </span>
      </vi-decimal-input>
    </div>
  `,
};

export const Disabled: Story = {
  render: () => html`
    <div style="width: 360px; max-width: 100%;">
      <vi-decimal-input
        accessible-name="Settlement amount"
        name="settlement"
        precision="6"
        unit="ETH"
        value="100.123456"
        disabled
      ></vi-decimal-input>
    </div>
  `,
};
