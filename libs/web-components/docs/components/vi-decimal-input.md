# `vi-decimal-input` — Arbitrary-Precision Decimal Input

**Package:** `@vialiq/web-components/decimal-input`  
**Element:** `<vi-decimal-input>`  
**Status:** 🔲 Planned  
**Flux UI base:** `libs/flux-ui/components/_number-input.scss` (reuses shared numeric input styles)

---

## Purpose

A form-associated, **string-backed** decimal input powered by native **`BigInt`** (0 KB bundle overhead) for values that exceed JavaScript `number` (`float64`) precision (~15–17 significant digits) — e.g. **14 integer + 18 fractional digits (32 total digits)** with zero precision loss.

**Use cases:**
- High-value financial / ledger transactions
- Ultra-precise scientific or assay measurements
- Fixed-point quantities where `0.1 + 0.2` or trailing-zero rounding bugs are unacceptable

*(For standard clinical numbers like weight, BP, HR, or typical lab values, continue using `<vi-number-input>`.)*

---

## Public API

### Properties / Attributes

| Property | Attribute | Type | Default | Reflects | Description |
|----------|-----------|------|---------|----------|-------------|
| `value` | `value` | `string \| null` | `null` | ✅ | Exact decimal string (e.g. `"12345678901234.123456789012345678"`) |
| `name` | `name` | `string` | `''` | — | Form field name (`ElementInternals`) |
| `min` | `min` | `string \| undefined` | `undefined` | — | Minimum allowed decimal string |
| `max` | `max` | `string \| undefined` | `undefined` | — | Maximum allowed decimal string |
| `step` | `step` | `string` | `'1'` | — | Integer-part step string |
| `decimalStep` | `decimal-step` | `string \| undefined` | `undefined` | — | Optional fractional-part step string (cursor-aware) |
| `maxIntegerDigits` | `max-integer-digits` | `number \| undefined` | `undefined` | — | Optional max digits before `.` (e.g. `14`) |
| `precision` | `precision` | `number` | `2` | — | Scale / fractional digits (e.g. `18`) |
| `unit` | `unit` | `string` | `''` | — | Inline unit/currency label (`aria-hidden`) |
| `placeholder` | `placeholder` | `string` | `''` | — | Placeholder text |
| `disabled` | `disabled` | `boolean` | `false` | ✅ | Disables control (also inherits `<fieldset disabled>`) |
| `required` | `required` | `boolean` | `false` | ✅ | Marks field as required |
| `readonly` | `readonly` | `boolean` | `false` | ✅ | Read-only mode |
| `showSteppers` | `show-steppers` | `boolean` | `true` | — | Shows increment/decrement stepper buttons |
| `status` | `status` | `ControlStatus` | `'default'` | ✅ | `'default' \| 'valid' \| 'invalid'` |
| `validityMessage` | `validity-message` | `string` | `''` | — | Validation message text |
| `accessibleName` | `accessible-name` | `string` | `''` | — | Label forwarded to inner input (unit appended) |

---

### Events

| Event | Type | Bubbles | Composed | Fires when |
|-------|------|---------|----------|-----------|
| `vi-decimal-input-input` | `CustomEvent<{ value: string \| null }>` | ✅ | ✅ | Every keystroke |
| `vi-decimal-input-change` | `CustomEvent<{ value: string \| null }>` | ✅ | ✅ | Committed value or step |
| `vi-decimal-input-step` | `CustomEvent<{ direction: 'up' \| 'down'; value: string \| null }>` | ✅ | ✅ | Stepper button or step key |

---

### Core `BigInt` Utility (`src/decimal-input/bigint-decimal.ts`)

Pure, zero-dependency helpers operating on scaled `BigInt`:
- `parseDecimal(raw: string, scale: number): bigint | null` — parses exact sign, integer, and fractional digits without touching `Number()`.
- `formatDecimal(scaled: bigint, scale: number): string` — formats back to exact decimal string with preserved scale.
- `clampDecimal(val: bigint, min?: bigint, max?: bigint): bigint`
- `compareDecimal(a: bigint, b: bigint): -1 | 0 | 1`

---

### Accessibility & Keyboard

- Renders `<input type="text" inputmode="decimal" role="spinbutton">` (reliable `selectionStart` across all browsers).
- Exposes `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext` (exact string), `aria-required`, `aria-invalid`, `aria-describedby`.
- Preserves cursor position on both integer and fractional parts after stepping.
- Keys: `ArrowUp`/`ArrowDown` (±1 step), `PageUp`/`PageDown` (±10 steps), `Home`/`End` (`min`/`max`).
- Stepper buttons: `tabindex="-1"`, `aria-label="Increase value"` / `"Decrease value"`.

---

## Implementation Plan

1. **Pure `BigInt` math module:** `libs/web-components/src/decimal-input/bigint-decimal.ts`
2. **Types & Component:** `types.ts`, `vi-decimal-input.ts` (extending `ValidityMixin(FocusableMixin(ViElement))` with `_fieldsetDisabled`), `vi-decimal-input.scss` (reusing `@vialiq/flux-ui/components/number-input`), `index.ts`.
3. **Exports:** Wire `./decimal-input` and `./decimal-input/vi-decimal-input` in `src/index.ts`, `vite.config.ts`, and `package.json`.
4. **Stories & WDIO Tests:**
   - `vi-decimal-input.stories.ts`: High-precision 14+18 digit example, cursor-aware `decimal-step`, invalid/disabled/readonly.
   - `vi-decimal-input.test.ts`: Exact 32-digit round-trip (zero precision loss), `min`/`max` validation, `maxIntegerDigits`, cursor-aware stepping + cursor preservation, `FormData` + `form.reset()`, `<fieldset disabled>`, axe a11y audit.
5. **Docs:** Add `<vi-decimal-input>` section to `libs/web-components/README.md`.
