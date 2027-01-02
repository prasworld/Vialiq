import type { Meta, StoryObj } from '@storybook/web-components';
import { html } from 'lit';
import './index.js';

const meta: Meta = {
  title: 'Components/Number Input',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Form-associated numeric stepper input (`<vi-number-input>`) with unit display, precision control, range validation, keyboard shortcuts, and full WAI-ARIA spinbutton semantics.',
      },
    },
  },
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => html`
    <div style="width: 320px; max-width: 100%;">
      <vi-number-input
        accessible-name="Body weight"
        name="bodyWeight"
        min="0"
        max="500"
        step="0.1"
        precision="1"
        unit="kg"
        .value=${72.5}
      >
        <span slot="helper">Enter subject weight in kilograms (0–500).</span>
      </vi-number-input>
    </div>
  `,
};

export const BloodPressure: Story = {
  render: () => html`
    <div style="width: 320px; max-width: 100%;">
      <vi-number-input
        accessible-name="Systolic blood pressure"
        name="systolicBP"
        min="60"
        max="260"
        step="2"
        unit="mmHg"
        placeholder="120"
      ></vi-number-input>
    </div>
  `,
};

export const InvalidState: Story = {
  render: () => html`
    <div style="width: 320px; max-width: 100%;">
      <vi-number-input
        accessible-name="Haemoglobin"
        name="haemoglobin"
        min="0"
        max="25"
        step="0.1"
        precision="1"
        unit="g/dL"
        .value=${30}
        status="invalid"
        validity-message="Value must be no more than 25."
      ></vi-number-input>
    </div>
  `,
};

export const WithoutSteppers: Story = {
  render: () => html`
    <div style="width: 320px; max-width: 100%;">
      <vi-number-input
        accessible-name="Pain score"
        name="score"
        min="0"
        max="10"
        step="1"
        .showSteppers=${false}
        placeholder="0–10"
      ></vi-number-input>
    </div>
  `,
};

export const Disabled: Story = {
  render: () => html`
    <div style="width: 320px; max-width: 100%;">
      <vi-number-input
        accessible-name="Body weight"
        name="bodyWeight"
        unit="kg"
        .value=${68}
        disabled
      ></vi-number-input>
    </div>
  `,
};

export const ReadOnly: Story = {
  render: () => html`
    <div style="width: 320px; max-width: 100%;">
      <vi-number-input
        accessible-name="Body weight"
        name="bodyWeight"
        unit="kg"
        .value=${68}
        readonly
      ></vi-number-input>
    </div>
  `,
};

export const DecimalStep: Story = {
  render: () => html`
    <div style="width: 320px; max-width: 100%;">
      <vi-number-input
        accessible-name="Dosage"
        name="dosage"
        min="0"
        max="100"
        step="1"
        decimal-step="0.01"
        precision="2"
        unit="mg"
        .value=${12.34}
      >
        <span slot="helper">
          Place cursor on the integer part to step by 1, or on the fraction to step by 0.01.
        </span>
      </vi-number-input>
    </div>
  `,
};
