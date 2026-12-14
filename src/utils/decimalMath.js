/**
 * Precision-safe decimal arithmetic & validation utilities for ScholasticBase Result Entry.
 * Avoids IEEE-754 binary floating-point drift (e.g., 0.1 + 0.2 = 0.30000000000000004).
 */

const DECIMAL_INPUT_REGEX = /^\d*(\.\d*)?$/;

function toScaledBigInt(value) {
  if (value === '' || value === null || value === undefined) {
    return { coeff: 0n, scale: 0 };
  }
  let str = String(value).trim();
  if (!str || str === '.') {
    return { coeff: 0n, scale: 0 };
  }
  const num = Number(str);
  if (!Number.isFinite(num)) {
    return { coeff: 0n, scale: 0 };
  }
  // Normalize scientific notation if present
  if (/[eE]/.test(str)) {
    str = num.toFixed(12).replace(/\.?0+$/, '');
  }
  const negative = str.startsWith('-');
  if (negative) str = str.slice(1);
  const parts = str.split('.');
  const intPart = parts[0] || '0';
  const fracPart = parts[1] || '';
  const scale = fracPart.length;
  const digits = `${intPart}${fracPart}`.replace(/^0+(?=\d)/, '') || '0';
  const coeff = BigInt(digits) * (negative ? -1n : 1n);
  return { coeff, scale };
}

function scaledToNumber(coeff, scale) {
  if (scale <= 0) return Number(coeff);
  const negative = coeff < 0n;
  const absStr = (negative ? -coeff : coeff).toString().padStart(scale + 1, '0');
  const intPart = absStr.slice(0, absStr.length - scale) || '0';
  const fracPart = absStr.slice(absStr.length - scale).replace(/0+$/, '');
  const formatted = `${negative ? '-' : ''}${intPart}${fracPart ? `.${fracPart}` : ''}`;
  return Number(formatted);
}

/**
 * Exact decimal addition of two or more values.
 */
export function addDecimals(...values) {
  const parsed = values.map(toScaledBigInt);
  const maxScale = parsed.reduce((max, item) => (item.scale > max ? item.scale : max), 0);
  let totalCoeff = 0n;
  for (const item of parsed) {
    const factor = 10n ** BigInt(maxScale - item.scale);
    totalCoeff += item.coeff * factor;
  }
  return scaledToNumber(totalCoeff, maxScale);
}

/**
 * Exact decimal sum of an array of numbers/strings.
 */
export function sumDecimals(values = []) {
  if (!Array.isArray(values) || values.length === 0) return 0;
  return addDecimals(...values);
}

/**
 * Safe division rounded to `precision` decimal places (default 4) without float drift.
 */
export function divideDecimals(numerator, denominator, precision = 4) {
  const num = Number(numerator);
  const den = Number(denominator);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return 0;
  const factor = Math.pow(10, Math.max(0, precision));
  return Math.round(((num / den) + Number.EPSILON) * factor) / factor;
}

/**
 * Formats a number or numeric string cleanly without trailing floating-point artifacts.
 */
export function formatDecimal(value) {
  if (value === '' || value === null || value === undefined) return '';
  const num = Number(value);
  if (!Number.isFinite(num)) return '';
  const { coeff, scale } = toScaledBigInt(num);
  return String(scaledToNumber(coeff, scale));
}

/**
 * Validates whether a raw input string is an acceptable decimal mark (including intermediate "12." or ".5")
 * within [0, max].
 */
export function isValidDecimalMarkInput(rawValue, max) {
  if (rawValue === '') return true;
  const str = String(rawValue);
  if (!DECIMAL_INPUT_REGEX.test(str)) return false;
  if (str === '.') return true;
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0) return false;
  if (Number.isFinite(Number(max)) && num > Number(max)) return false;
  return true;
}

/**
 * Parses a mark value to a clean finite Number (preserving decimal places), or returns fallback if invalid.
 */
export function toCleanDecimalNumber(value, fallback = 0) {
  if (value === '' || value === null || value === undefined || value === '.') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const { coeff, scale } = toScaledBigInt(String(value).trim());
  return scaledToNumber(coeff, scale);
}
