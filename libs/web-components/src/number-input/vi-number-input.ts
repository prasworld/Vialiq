import {
  css,
  html,
  nothing,
  unsafeCSS,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { FocusableMixin } from '../base/focusable-mixin.js';
import { ValidityMixin, type ControlStatus } from '../base/validity-mixin.js';
import { ViElement } from '../base/vi-element.js';
import type {
  ViNumberInputStepDetail,
  ViNumberInputValueDetail,
} from './types.js';
import numberInputStyles from './vi-number-input.scss?inline';

let nextNumberInputId = 0;

/**
 * vi-number-input
 *
 * Form-associated numeric input control with stepper buttons, inline unit
 * display, precision rounding, range validation, and full WAI-ARIA spinbutton
 * semantics.
 *
 * @element vi-number-input
 *
 * @slot prefix - Content before the numeric input
 * @slot suffix - Content after the numeric input (before the unit)
 * @slot helper - Persistent helper text
 *
 * @fires vi-number-input-input - Fired on every keystroke with `{ value }`
 * @fires vi-number-input-change - Fired when the value is committed with `{ value }`
 * @fires vi-number-input-step - Fired when a stepper button or step key is used with `{ direction, value }`
 *
 * @csspart field - Outer field wrapper
 * @csspart prefix - Prefix slot wrapper
 * @csspart input - Native `<input type="number">`
 * @csspart unit - Unit label span (`aria-hidden`)
 * @csspart suffix - Suffix slot wrapper
 * @csspart stepper-up - Increment button
 * @csspart stepper-down - Decrement button
 * @csspart helper - Helper text wrapper
 * @csspart validation - Validation message wrapper
 */
@customElement('vi-number-input')
export class ViNumberInput extends ValidityMixin(FocusableMixin(ViElement)) {
  static override styles = css`
    ${unsafeCSS(numberInputStyles)}
  `;

  private readonly _instanceId = ++nextNumberInputId;
  private _initialValue: number | null = null;
  private _didCaptureInitial = false;

  @property({ type: Number, reflect: true }) accessor value: number | null = null;
  @property({ type: String }) accessor name = '';
  @property({ type: Number }) accessor min: number | undefined = undefined;
  @property({ type: Number }) accessor max: number | undefined = undefined;
  @property({ type: Number }) accessor step = 1;
  @property({ type: Number, attribute: 'decimal-step' })
  accessor decimalStep: number | undefined = undefined;
  @property({ type: Number }) accessor precision = 0;
  @property({ type: String }) accessor unit = '';
  @property({ type: String }) accessor placeholder = '';
  @property({ type: Boolean, reflect: true }) accessor disabled = false;
  @property({ type: Boolean, reflect: true }) accessor required = false;
  @property({ type: Boolean, reflect: true }) accessor readonly = false;
  @property({ type: Boolean, attribute: 'show-steppers' })
  accessor showSteppers = true;
  @property({ reflect: true }) accessor status: ControlStatus = 'default';
  @property({ type: String, attribute: 'validity-message' })
  accessor validityMessage = '';
  @property({ type: String, attribute: 'accessible-name' })
  accessor accessibleName = '';

  @state() private accessor _fieldsetDisabled = false;
  @state() private accessor _hasPrefix = false;
  @state() private accessor _hasSuffix = false;
  @state() private accessor _hasHelper = false;

  private get _isDisabled(): boolean {
    return this.disabled || this._fieldsetDisabled;
  }

  protected override get _focusableElement(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector('input') ?? null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this._didCaptureInitial) {
      this._didCaptureInitial = true;
      this._initialValue = this.value;
    }
  }

  override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('value')) {
      this._internals.setFormValue(
        this.value !== null && Number.isFinite(this.value)
          ? String(this.value)
          : null,
      );
    }
    if (changed.has('disabled') || changed.has('_fieldsetDisabled')) {
      this._setHostFocusable(!this._isDisabled);
    }
  }

  formResetCallback(): void {
    this.value = this._initialValue;
    this.status = 'default';
    this.validityMessage = '';
  }

  formDisabledCallback(disabled: boolean): void {
    this._fieldsetDisabled = disabled;
  }

  protected _testValidity(): Partial<ValidityStateFlags> {
    const v = this.value;
    if (this.required && v === null) {
      if (!this.validityMessage) {
        this.validityMessage = 'This field is required.';
      }
      return { valueMissing: true };
    }
    if (v !== null && !Number.isFinite(v)) {
      if (!this.validityMessage) {
        this.validityMessage = 'Please enter a valid number.';
      }
      return { badInput: true };
    }
    if (v !== null && this.min !== undefined && v < this.min) {
      if (!this.validityMessage) {
        this.validityMessage = `Value must be at least ${this.min}.`;
      }
      return { rangeUnderflow: true };
    }
    if (v !== null && this.max !== undefined && v > this.max) {
      if (!this.validityMessage) {
        this.validityMessage = `Value must be no more than ${this.max}.`;
      }
      return { rangeOverflow: true };
    }
    return {};
  }

  private _roundToPrecision(num: number): number {
    const p = Math.max(0, Math.floor(this.precision || 0));
    const factor = 10 ** p;
    return Math.round(num * factor) / factor;
  }

  private _clamp(num: number): number {
    let result = num;
    if (this.min !== undefined && result < this.min) result = this.min;
    if (this.max !== undefined && result > this.max) result = this.max;
    return result;
  }

  private _parseRaw(raw: string): number | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private _formatDisplay(val: number | null): string {
    if (val === null || !Number.isFinite(val)) return '';
    return this.precision > 0
      ? val.toFixed(Math.max(0, Math.floor(this.precision)))
      : String(val);
  }

  private _commitStep(next: number, direction: 'up' | 'down'): void {
    const input = this._focusableElement;
    const shouldRestore =
      this.decimalStep !== undefined &&
      input !== null &&
      input.selectionStart !== null;
    const prevPos = shouldRestore ? input!.selectionStart! : 0;
    const prevDot = shouldRestore ? input!.value.indexOf('.') : -1;
    const wasInFraction =
      shouldRestore && prevDot !== -1 && prevPos > prevDot;
    const offsetFromDot = wasInFraction ? prevPos - prevDot : 0;

    const clamped = this._roundToPrecision(this._clamp(next));
    this.value = clamped;

    if (shouldRestore) {
      this.updateComplete.then(() => {
        const el = this._focusableElement;
        if (!el || el.type !== 'text') return;
        const newDot = el.value.indexOf('.');
        let nextPos: number;
        if (wasInFraction && newDot !== -1) {
          nextPos = Math.min(el.value.length, newDot + offsetFromDot);
        } else {
          const maxIntPos = newDot === -1 ? el.value.length : newDot;
          nextPos = Math.min(maxIntPos, prevPos);
        }
        el.setSelectionRange(nextPos, nextPos);
      });
    }

    this.dispatchEvent(
      new CustomEvent<ViNumberInputStepDetail>('vi-number-input-step', {
        detail: { direction, value: clamped },
        bubbles: true,
        composed: true,
      }),
    );
    this.dispatchEvent(
      new CustomEvent<ViNumberInputValueDetail>('vi-number-input-change', {
        detail: { value: clamped },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _getActiveStep(): number {
    if (this.decimalStep === undefined) return this.step || 1;
    const input = this._focusableElement;
    if (input && input.selectionStart !== null) {
      const dotIndex = input.value.indexOf('.');
      if (dotIndex !== -1 && input.selectionStart > dotIndex) {
        return this.decimalStep;
      }
    }
    return this.step || 1;
  }

  /** Increment the current value by `n * activeStep` (default `n = 1`). */
  stepUp(n = 1): void {
    if (this._isDisabled || this.readonly) return;
    const base = this.value ?? (this.min !== undefined ? this.min : 0);
    this._commitStep(base + n * this._getActiveStep(), 'up');
  }

  /** Decrement the current value by `n * activeStep` (default `n = 1`). */
  stepDown(n = 1): void {
    if (this._isDisabled || this.readonly) return;
    const base = this.value ?? (this.max !== undefined ? this.max : 0);
    this._commitStep(base - n * this._getActiveStep(), 'down');
  }

  private _onInput = (e: Event): void => {
    const input = e.target as HTMLInputElement;
    const parsed = this._parseRaw(input.value);
    this.value = parsed;
    this.dispatchEvent(
      new CustomEvent<ViNumberInputValueDetail>('vi-number-input-input', {
        detail: { value: parsed },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private _onChange = (e: Event): void => {
    const input = e.target as HTMLInputElement;
    const parsed = this._parseRaw(input.value);
    this.value = parsed !== null ? this._roundToPrecision(parsed) : null;
    this.dispatchEvent(
      new CustomEvent<ViNumberInputValueDetail>('vi-number-input-change', {
        detail: { value: this.value },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private _onKeyDown = (e: KeyboardEvent): void => {
    if (this._isDisabled || this.readonly) return;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.stepUp(1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.stepDown(1);
    } else if (e.key === 'PageUp') {
      e.preventDefault();
      this.stepUp(10);
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      this.stepDown(10);
    } else if (e.key === 'Home' && this.min !== undefined) {
      e.preventDefault();
      this._commitStep(this.min, 'down');
    } else if (e.key === 'End' && this.max !== undefined) {
      e.preventDefault();
      this._commitStep(this.max, 'up');
    }
  };

  private _renderChevron(dir: 'up' | 'down'): TemplateResult {
    const path = dir === 'up' ? 'M3 7.5L6 4.5L9 7.5' : 'M3 4.5L6 7.5L9 4.5';
    return html`
      <svg
        width="10"
        height="10"
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d=${path}></path>
      </svg>
    `;
  }

  override render(): TemplateResult {
    const isDisabled = this._isDisabled;
    const isInvalid = this.status === 'invalid';
    const isValid = this.status === 'valid';
    const helperId = `vi-num-helper-${this._instanceId}`;
    const validationId = `vi-num-validation-${this._instanceId}`;

    const describedByIds: string[] = [];
    if (this._hasHelper) describedByIds.push(helperId);
    if (this.validityMessage) describedByIds.push(validationId);

    const baseLabel =
      this.accessibleName || this.getAttribute('aria-label') || '';
    const computedLabel =
      baseLabel && this.unit
        ? `${baseLabel} (${this.unit})`
        : baseLabel || (this.unit ? `Value in ${this.unit}` : '');

    return html`
      <div class="vi-number-input" part="field">
        <div
          class=${classMap({
            'vi-number-input__control': true,
            'vi-number-input__control--invalid': isInvalid,
            'vi-number-input__control--valid': isValid,
            'vi-number-input__control--disabled': isDisabled,
            'vi-number-input__control--readonly': this.readonly,
          })}
        >
          <span
            class="vi-number-input__prefix"
            part="prefix"
            ?hidden=${!this._hasPrefix}
          >
            <slot
              name="prefix"
              @slotchange=${(e: Event) => {
                const slot = e.target as HTMLSlotElement;
                this._hasPrefix = slot.assignedNodes({ flatten: true }).length > 0;
              }}
            ></slot>
          </span>

          <input
            type=${this.decimalStep !== undefined ? 'text' : 'number'}
            inputmode=${this.decimalStep !== undefined ? 'decimal' : nothing}
            role=${this.decimalStep !== undefined ? 'spinbutton' : nothing}
            class="vi-number-input__input"
            part="input"
            .value=${this._formatDisplay(this.value)}
            name=${this.name || nothing}
            min=${this.min !== undefined ? String(this.min) : nothing}
            max=${this.max !== undefined ? String(this.max) : nothing}
            step=${String(this.step)}
            placeholder=${this.placeholder || nothing}
            ?disabled=${isDisabled}
            ?readonly=${this.readonly}
            ?required=${this.required}
            aria-label=${computedLabel || nothing}
            aria-valuemin=${this.min !== undefined ? String(this.min) : nothing}
            aria-valuemax=${this.max !== undefined ? String(this.max) : nothing}
            aria-valuenow=${this.value !== null ? String(this.value) : nothing}
            aria-required=${this.required ? 'true' : nothing}
            aria-invalid=${isInvalid ? 'true' : nothing}
            aria-describedby=${describedByIds.length
              ? describedByIds.join(' ')
              : nothing}
            @input=${this._onInput}
            @change=${this._onChange}
            @keydown=${this._onKeyDown}
          />

          ${this.unit
            ? html`
                <span class="vi-number-input__unit" part="unit" aria-hidden="true">
                  ${this.unit}
                </span>
              `
            : nothing}

          <span
            class="vi-number-input__suffix"
            part="suffix"
            ?hidden=${!this._hasSuffix}
          >
            <slot
              name="suffix"
              @slotchange=${(e: Event) => {
                const slot = e.target as HTMLSlotElement;
                this._hasSuffix = slot.assignedNodes({ flatten: true }).length > 0;
              }}
            ></slot>
          </span>

          ${this.showSteppers
            ? html`
                <div class="vi-number-input__steppers">
                  <button
                    type="button"
                    class="vi-number-input__stepper"
                    part="stepper-up"
                    tabindex="-1"
                    aria-label="Increase value"
                    ?disabled=${isDisabled ||
                    this.readonly ||
                    (this.max !== undefined &&
                      this.value !== null &&
                      this.value >= this.max)}
                    @click=${() => this.stepUp(1)}
                  >
                    ${this._renderChevron('up')}
                  </button>
                  <button
                    type="button"
                    class="vi-number-input__stepper"
                    part="stepper-down"
                    tabindex="-1"
                    aria-label="Decrease value"
                    ?disabled=${isDisabled ||
                    this.readonly ||
                    (this.min !== undefined &&
                      this.value !== null &&
                      this.value <= this.min)}
                    @click=${() => this.stepDown(1)}
                  >
                    ${this._renderChevron('down')}
                  </button>
                </div>
              `
            : nothing}
        </div>

        <div
          id=${helperId}
          class="vi-number-input__helper"
          part="helper"
          ?hidden=${!this._hasHelper}
        >
          <slot
            name="helper"
            @slotchange=${(e: Event) => {
              const slot = e.target as HTMLSlotElement;
              this._hasHelper = slot.assignedNodes({ flatten: true }).length > 0;
            }}
          ></slot>
        </div>

        ${this.validityMessage
          ? html`
              <span
                id=${validationId}
                class=${classMap({
                  'vi-number-input__validation': true,
                  'vi-number-input__validation--valid': isValid,
                })}
                part="validation"
                role=${isInvalid ? 'alert' : nothing}
              >
                ${this.validityMessage}
              </span>
            `
          : nothing}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'vi-number-input': ViNumberInput;
  }
}
