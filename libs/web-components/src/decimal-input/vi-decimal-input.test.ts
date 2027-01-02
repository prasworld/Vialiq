import { expect } from '@wdio/globals';
import { html, render } from 'lit';
import axe from 'axe-core';
import './index.js';
import type { ViDecimalInput } from './index.js';

describe('vi-decimal-input', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it('should preserve 14 integer + 18 decimal digits with zero precision loss on step', async () => {
    render(
      html`
        <vi-decimal-input
          accessible-name="Amount"
          precision="18"
          step="1"
          decimal-step="0.000000000000000001"
          value="12345678901234.123456789012345678"
        ></vi-decimal-input>
      `,
      container,
    );
    const el = container.querySelector('vi-decimal-input') as ViDecimalInput;
    await el.updateComplete;
    const input = el.shadowRoot?.querySelector('input') as HTMLInputElement;

    // Integer part cursor -> +1
    input.setSelectionRange(2, 2);
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
    );
    await el.updateComplete;
    await el.updateComplete;
    expect(el.value).toBe('12345678901235.123456789012345678');
    expect(input.selectionStart).toBe(2);

    // Fractional part cursor -> +0.000000000000000001
    input.setSelectionRange(20, 20);
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
    );
    await el.updateComplete;
    await el.updateComplete;
    expect(el.value).toBe('12345678901235.123456789012345679');
    expect(input.selectionStart).toBe(20);
  });

  it('should validate required, min, max, and maxIntegerDigits using BigInt', async () => {
    render(
      html`
        <vi-decimal-input
          accessible-name="Ledger"
          min="10.000000000000000000"
          max="99.999999999999999999"
          max-integer-digits="2"
          precision="18"
          required
        ></vi-decimal-input>
      `,
      container,
    );
    const el = container.querySelector('vi-decimal-input') as ViDecimalInput;
    await el.updateComplete;

    expect(el.checkValidity()).toBe(false);

    el.value = '9.999999999999999999';
    await el.updateComplete;
    expect(el.checkValidity()).toBe(false);

    el.value = '100.000000000000000000';
    await el.updateComplete;
    expect(el.checkValidity()).toBe(false);

    el.value = '50.123456789012345678';
    await el.updateComplete;
    expect(el.checkValidity()).toBe(true);
  });

  it('should participate in FormData, reset, and fieldset disabled via ElementInternals', async () => {
    render(
      html`
        <form id="f">
          <fieldset id="fs">
            <vi-decimal-input
              accessible-name="Amount"
              name="amount"
              precision="4"
              value="100.0001"
            ></vi-decimal-input>
          </fieldset>
        </form>
      `,
      container,
    );
    const form = container.querySelector('#f') as HTMLFormElement;
    const fs = container.querySelector('#fs') as HTMLFieldSetElement;
    const el = container.querySelector('vi-decimal-input') as ViDecimalInput;
    await el.updateComplete;

    expect(new FormData(form).get('amount')).toBe('100.0001');

    fs.disabled = true;
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('input')?.disabled).toBe(true);

    fs.disabled = false;
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('input')?.disabled).toBe(false);

    el.value = '250.5000';
    await el.updateComplete;
    form.reset();
    await el.updateComplete;
    expect(el.value).toBe('100.0001');
  });

  it('should pass axe accessibility audit', async () => {
    render(
      html`
        <vi-decimal-input
          accessible-name="Transaction amount"
          unit="USD"
          precision="2"
          value="1000.50"
        >
          <span slot="helper">Exact decimal value</span>
        </vi-decimal-input>
      `,
      container,
    );
    const el = container.querySelector('vi-decimal-input') as ViDecimalInput;
    await el.updateComplete;

    const results = await axe.run(el, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(results.violations).toEqual([]);
  });
});
