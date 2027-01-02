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
import {
  clampDecimal,
  countIntegerDigits,
  formatDecimal,
  parseDecimal,
} from './bigint-decimal.js';
import type {
  ViDecimalInputStepDetail,
  ViDecimalInputValueDetail,
} from './types.js';
import decimalInputStyles from './vi-decimal-input.scss?inline';

let nextDecimalInputId = 0;

/**
 * vi-decimal-input
 *
 * Form-associated, string-backed arbitrary-precision decimal input powered by
 * native `BigInt`. Preserves full precision for high-value numbers such as
 * 14 integer + 18 fractional digits (32 total significant digits) with zero
 * bundle overhead for math.
 *
 * @element vi-decimal-input
 *
 * @slot prefix - Content before the decimal input
 * @slot suffix - Content after the decimal input (before the unit)
 * @slot helper - Persistent helper text
 *
 * @fires vi-decimal-input-input - Fired on every keystroke with `{ value }`
 * @fires vi-decimal-input-change - Fired when the value is committed with `{ value }`
 * @fires vi-decimal-input-step - Fired when a stepper button or step key is used with `{ direction, value }`
 */
@customElement('vi-decimal-input')
export class ViDecimalInput extends ValidityMixin(FocusableMixin(ViElement)) {
  static override styles = css`
    ${unsafeCSS(decimalInputStyles)}
  `;

  private readonly _instanceId = ++nextDecimalInputId;
  private _initialValue: string | null = null;
  private _didCaptureInitial = false;

  @property({ type: String, reflect: true }) accessor value: string | null = null;
  @property({ type: String }) accessor name = '';
  @property({ type: String }) accessor min: string | undefined = undefined;
  @property({ type: String }) accessor max: string | undefined = undefined;
  @property({ type: String }) accessor step = '1';
  @property({ type: String, attribute: 'decimal-step' })
  accessor decimalStep: string | undefined = undefined;
  @property({ type: Number, attribute: 'max-integer-digits' })
  accessor maxIntegerDigits: number | undefined = undefined;
  @property({ type: Number }) accessor precision = 2;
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

  private get _scale(): number {
    return Math.max(0, Math.floor(this.precision || 0));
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
      this._internals.setFormValue(this.value !== null ? this.value : null);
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
    const raw = this.value;
    if (this.required && (raw === null || raw.trim() === '')) {
      if (!this.validityMessage) {
        this.validityMessage = 'This field is required.';
      }
      return { valueMissing: true };
    }
    if (raw === null || raw.trim() === '') return {};

    const parsed = parseDecimal(raw, this._scale);
    if (parsed === null) {
      if (!this.validityMessage) {
        this.validityMessage = 'Please enter a valid decimal number.';
      }
      return { badInput: true };
    }
    if (
      this.maxIntegerDigits !== undefined &&
      countIntegerDigits(raw) > this.maxIntegerDigits
    ) {
      if (!this.validityMessage) {
        this.validityMessage = `Maximum ${this.maxIntegerDigits} integer digits allowed.`;
      }
      return { rangeOverflow: true };
    }
    if (this.min !== undefined) {
      const minScaled = parseDecimal(this.min, this._scale);
      if (minScaled !== null && parsed < minScaled) {
        if (!this.validityMessage) {
          this.validityMessage = `Value must be at least ${this.min}.`;
        }
        return { rangeUnderflow: true };
      }
    }
    if (this.max !== undefined) {
      const maxScaled = parseDecimal(this.max, this._scale);
      if (maxScaled !== null && parsed > maxScaled) {
        if (!this.validityMessage) {
          this.validityMessage = `Value must be no more than ${this.max}.`;
        }
        return { rangeOverflow: true };
      }
    }
    return {};
  }

  private _getActiveStep(): bigint {
    const scale = this._scale;
    const input = this._focusableElement;
    if (
      this.decimalStep !== undefined &&
      input &&
      input.selectionStart !== null
    ) {
      const dotIndex = input.value.indexOf('.');
      if (dotIndex !== -1 && input.selectionStart > dotIndex) {
        return parseDecimal(this.decimalStep, scale) ?? 1n;
      }
    }
    return parseDecimal(this.step || '1', scale) ?? 1n;
  }

  private _commitStep(next: bigint, direction: 'up' | 'down'): void {
    const input = this._focusableElement;
    const shouldRestore = input !== null && input.selectionStart !== null;
    const prevPos = shouldRestore ? input!.selectionStart! : 0;
    const prevDot = shouldRestore ? input!.value.indexOf('.') : -1;
    const wasInFraction = shouldRestore && prevDot !== -1 && prevPos > prevDot;
    const offsetFromDot = wasInFraction ? prevPos - prevDot : 0;

    const scale = this._scale;
    const minScaled =
      this.min !== undefined ? parseDecimal(this.min, scale) : null;
    const maxScaled =
      this.max !== undefined ? parseDecimal(this.max, scale) : null;
    const clamped = clampDecimal(next, minScaled, maxScaled);
    const formatted = formatDecimal(clamped, scale);
    this.value = formatted;

    if (shouldRestore) {
      this.updateComplete.then(() => {
        const el = this._focusableElement;
        if (!el) return;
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
      new CustomEvent<ViDecimalInputStepDetail>('vi-decimal-input-step', {
        detail: { direction, value: formatted },
        bubbles: true,
        composed: true,
      }),
    );
    this.dispatchEvent(
      new CustomEvent<ViDecimalInputValueDetail>('vi-decimal-input-change', {
        detail: { value: formatted },
        bubbles: true,
        composed: true,
      }),
    );
  }

  stepUp(n = 1): void {
    if (this._isDisabled || this.readonly) return;
    const scale = this._scale;
    const base =
      (this.value !== null ? parseDecimal(this.value, scale) : null) ??
      (this.min !== undefined ? parseDecimal(this.min, scale) : null) ??
      0n;
    this._commitStep(base + BigInt(n) * this._getActiveStep(), 'up');
  }

  stepDown(n = 1): void {
    if (this._isDisabled || this.readonly) return;
    const scale = this._scale;
    const base =
      (this.value !== null ? parseDecimal(this.value, scale) : null) ??
      (this.max !== undefined ? parseDecimal(this.max, scale) : null) ??
      0n;
    this._commitStep(base - BigInt(n) * this._getActiveStep(), 'down');
  }

  private _onInput = (e: Event): void => {
    const input = e.target as HTMLInputElement;
    const raw = input.value;
    this.value = raw.trim() === '' ? null : raw;
    this.dispatchEvent(
      new CustomEvent<ViDecimalInputValueDetail>('vi-decimal-input-input', {
        detail: { value: this.value },
        bubbles: true,
        composed: true,
      }),
    );
  };

  private _onChange = (e: Event): void => {
    const input = e.target as HTMLInputElement;
    const raw = input.value.trim();
    if (!raw) {
      this.value = null;
    } else {
      const parsed = parseDecimal(raw, this._scale);
      this.value = parsed !== null ? formatDecimal(parsed, this._scale) : raw;
    }
    this.dispatchEvent(
      new CustomEvent<ViDecimalInputValueDetail>('vi-decimal-input-change', {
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
      const minScaled = parseDecimal(this.min, this._scale);
      if (minScaled !== null) this._commitStep(minScaled, 'down');
    } else if (e.key === 'End' && this.max !== undefined) {
      e.preventDefault();
      const maxScaled = parseDecimal(this.max, this._scale);
      if (maxScaled !== null) this._commitStep(maxScaled, 'up');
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
    const helperId = `vi-dec-helper-${this._instanceId}`;
    const validationId = `vi-dec-validation-${this._instanceId}`;

    const describedByIds: string[] = [];
    if (this._hasHelper) describedByIds.push(helperId);
    if (this.validityMessage) describedByIds.push(validationId);

    const baseLabel =
      this.accessibleName || this.getAttribute('aria-label') || '';
    const computedLabel =
      baseLabel && this.unit
        ? `${baseLabel} (${this.unit})`
        : baseLabel || (this.unit ? `Value in ${this.unit}` : '');

    const scale = this._scale;
    const curScaled =
      this.value !== null ? parseDecimal(this.value, scale) : null;
    const minScaled =
      this.min !== undefined ? parseDecimal(this.min, scale) : null;
    const maxScaled =
      this.max !== undefined ? parseDecimal(this.max, scale) : null;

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
                this._hasPrefix =
                  slot.assignedNodes({ flatten: true }).length > 0;
              }}
            ></slot>
          </span>

          <input
            type="text"
            inputmode="decimal"
            role="spinbutton"
            class="vi-number-input__input"
            part="input"
            .value=${this.value ?? ''}
            name=${this.name || nothing}
            placeholder=${this.placeholder || nothing}
            ?disabled=${isDisabled}
            ?readonly=${this.readonly}
            ?required=${this.required}
            aria-label=${computedLabel || nothing}
            aria-valuemin=${this.min ?? nothing}
            aria-valuemax=${this.max ?? nothing}
            aria-valuenow=${this.value ?? nothing}
            aria-valuetext=${this.value ?? nothing}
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
                this._hasSuffix =
                  slot.assignedNodes({ flatten: true }).length > 0;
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
                    (maxScaled !== null &&
                      curScaled !== null &&
                      curScaled >= maxScaled)}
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
                    (minScaled !== null &&
                      curScaled !== null &&
                      curScaled <= minScaled)}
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
    'vi-decimal-input': ViDecimalInput;
  }
}
