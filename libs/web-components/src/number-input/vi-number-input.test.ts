import { expect } from '@wdio/globals';
import { html, render } from 'lit';
import axe from 'axe-core';
import './index.js';
import type {
  ViNumberInput,
  ViNumberInputStepDetail,
  ViNumberInputValueDetail,
} from './index.js';

describe('vi-number-input', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it('should render defaults with spinbutton ARIA attributes and unit label', async () => {
    render(
      html`
        <vi-number-input
          accessible-name="Body weight"
          min="0"
          max="500"
          step="0.1"
          precision="1"
          unit="kg"
          .value=${72.5}
        ></vi-number-input>
      `,
      container,
    );
    const el = container.querySelector('vi-number-input') as ViNumberInput;
    await el.updateComplete;

    const input = el.shadowRoot?.querySelector('input') as HTMLInputElement;
    expect(input.getAttribute('aria-label')).toBe('Body weight (kg)');
    expect(input.getAttribute('aria-valuemin')).toBe('0');
    expect(input.getAttribute('aria-valuemax')).toBe('500');
    expect(input.getAttribute('aria-valuenow')).toBe('72.5');

    const unit = el.shadowRoot?.querySelector('[part="unit"]') as HTMLElement;
    expect(unit.getAttribute('aria-hidden')).toBe('true');
    expect(unit.textContent?.trim()).toBe('kg');
  });

  it('should increment and decrement via steppers with precision rounding and events', async () => {
    const steps: ViNumberInputStepDetail[] = [];
    const changes: ViNumberInputValueDetail[] = [];

    render(
      html`
        <vi-number-input
          accessible-name="Dosage"
          step="0.1"
          precision="1"
          .value=${0.2}
          @vi-number-input-step=${(e: CustomEvent<ViNumberInputStepDetail>) => {
            steps.push(e.detail);
          }}
          @vi-number-input-change=${(
            e: CustomEvent<ViNumberInputValueDetail>,
          ) => {
            changes.push(e.detail);
          }}
        ></vi-number-input>
      `,
      container,
    );
    const el = container.querySelector('vi-number-input') as ViNumberInput;
    await el.updateComplete;

    const up = el.shadowRoot?.querySelector(
      '[part="stepper-up"]',
    ) as HTMLButtonElement;
    const down = el.shadowRoot?.querySelector(
      '[part="stepper-down"]',
    ) as HTMLButtonElement;

    up.click();
    await el.updateComplete;
    expect(el.value).toBe(0.3);

    down.click();
    await el.updateComplete;
    expect(el.value).toBe(0.2);

    expect(steps).toEqual([
      { direction: 'up', value: 0.3 },
      { direction: 'down', value: 0.2 },
    ]);
    expect(changes).toEqual([{ value: 0.3 }, { value: 0.2 }]);
  });

  it('should support ArrowUp, ArrowDown, PageUp, PageDown, Home, and End keys', async () => {
    render(
      html`
        <vi-number-input
          accessible-name="Score"
          min="0"
          max="100"
          step="2"
          .value=${10}
        ></vi-number-input>
      `,
      container,
    );
    const el = container.querySelector('vi-number-input') as ViNumberInput;
    await el.updateComplete;
    const input = el.shadowRoot?.querySelector('input') as HTMLInputElement;

    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
    );
    expect(el.value).toBe(12);

    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    );
    expect(el.value).toBe(10);

    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }),
    );
    expect(el.value).toBe(30);

    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }),
    );
    expect(el.value).toBe(10);

    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'End', bubbles: true }),
    );
    expect(el.value).toBe(100);

    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Home', bubbles: true }),
    );
    expect(el.value).toBe(0);
  });

  it('should inherit disabled state from parent fieldset and recover cleanly', async () => {
    render(
      html`
        <fieldset id="fs" disabled>
          <vi-number-input accessible-name="Weight" .value=${50}></vi-number-input>
        </fieldset>
      `,
      container,
    );
    const fs = container.querySelector('#fs') as HTMLFieldSetElement;
    const el = container.querySelector('vi-number-input') as ViNumberInput;
    await el.updateComplete;

    const input = el.shadowRoot?.querySelector('input') as HTMLInputElement;
    expect(input.disabled).toBe(true);

    fs.disabled = false;
    await el.updateComplete;
    expect(input.disabled).toBe(false);
  });

  it('should participate in FormData submission and reset via ElementInternals', async () => {
    render(
      html`
        <form id="f">
          <vi-number-input
            accessible-name="Weight"
            name="weight"
            .value=${65}
          ></vi-number-input>
        </form>
      `,
      container,
    );
    const form = container.querySelector('#f') as HTMLFormElement;
    const el = container.querySelector('vi-number-input') as ViNumberInput;
    await el.updateComplete;

    expect(new FormData(form).get('weight')).toBe('65');

    el.value = 80;
    await el.updateComplete;
    expect(new FormData(form).get('weight')).toBe('80');

    form.reset();
    await el.updateComplete;
    expect(el.value).toBe(65);
  });

  it('should validate required, min, and max constraints', async () => {
    render(
      html`
        <vi-number-input
          accessible-name="Haemoglobin"
          min="5"
          max="20"
          required
        ></vi-number-input>
      `,
      container,
    );
    const el = container.querySelector('vi-number-input') as ViNumberInput;
    await el.updateComplete;

    expect(el.checkValidity()).toBe(false);

    el.value = 3;
    await el.updateComplete;
    expect(el.checkValidity()).toBe(false);

    el.value = 25;
    await el.updateComplete;
    expect(el.checkValidity()).toBe(false);

    el.value = 14;
    await el.updateComplete;
    expect(el.checkValidity()).toBe(true);
  });

  it('should pass axe accessibility audit', async () => {
    render(
      html`
        <vi-number-input
          accessible-name="Body weight"
          min="0"
          max="500"
          unit="kg"
          .value=${70}
        >
          <span slot="helper">Weight in kilograms</span>
        </vi-number-input>
      `,
      container,
    );
    const el = container.querySelector('vi-number-input') as ViNumberInput;
    await el.updateComplete;

    const results = await axe.run(el);
    expect(results.violations.length).toBe(0);
  });

  it('should use step on integer part and decimalStep on fractional part based on cursor position', async () => {
    render(
      html`
        <vi-number-input
          accessible-name="Dosage"
          step="1"
          decimal-step="0.01"
          precision="2"
          .value=${12.34}
        ></vi-number-input>
      `,
      container,
    );
    const el = container.querySelector('vi-number-input') as ViNumberInput;
    await el.updateComplete;
    const input = el.shadowRoot?.querySelector('input') as HTMLInputElement;

    // Cursor on integer part ("1|2.34")
    input.setSelectionRange(1, 1);
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
    );
    await el.updateComplete;
    await el.updateComplete;
    expect(el.value).toBe(13.34);
    expect(input.selectionStart).toBe(1);

    // Cursor on fractional part ("13.3|4")
    input.setSelectionRange(4, 4);
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
    );
    await el.updateComplete;
    await el.updateComplete;
    expect(el.value).toBe(13.35);
    expect(input.selectionStart).toBe(4);
  });
});
