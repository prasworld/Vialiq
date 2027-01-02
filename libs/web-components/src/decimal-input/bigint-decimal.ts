/**
 * Pure, zero-dependency fixed-point decimal helpers powered by native BigInt.
 * Never converts values through IEEE-754 `Number`, preserving full precision
 * for arbitrarily large numbers (e.g. 14 integer + 18 fractional digits).
 */

const DECIMAL_RE = /^([+-]?)(\d*)(?:\.(\d*))?$/;

export function parseDecimal(raw: string, scale: number): bigint | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '-' || trimmed === '+' || trimmed === '.') {
    return null;
  }
  const match = DECIMAL_RE.exec(trimmed);
  if (!match) return null;

  const [, sign, intPart = '', fracPart = ''] = match;
  if (!intPart && !fracPart) return null;

  const s = Math.max(0, Math.floor(scale));
  const paddedFrac = fracPart.slice(0, s).padEnd(s, '0');
  const digits = `${intPart || '0'}${paddedFrac}`;
  const value = BigInt(digits);
  return sign === '-' && value !== 0n ? -value : value;
}

export function formatDecimal(scaled: bigint, scale: number): string {
  const s = Math.max(0, Math.floor(scale));
  const negative = scaled < 0n;
  const abs = negative ? -scaled : scaled;
  const str = abs.toString().padStart(s + 1, '0');
  const formatted =
    s > 0 ? `${str.slice(0, -s)}.${str.slice(-s)}` : str;
  return negative ? `-${formatted}` : formatted;
}

export function clampDecimal(
  val: bigint,
  min?: bigint | null,
  max?: bigint | null,
): bigint {
  let result = val;
  if (min !== undefined && min !== null && result < min) result = min;
  if (max !== undefined && max !== null && result > max) result = max;
  return result;
}

export function countIntegerDigits(raw: string): number {
  const trimmed = raw.trim().replace(/^[+-]/, '');
  const dotIndex = trimmed.indexOf('.');
  const intPart = dotIndex === -1 ? trimmed : trimmed.slice(0, dotIndex);
  return intPart.length;
}
