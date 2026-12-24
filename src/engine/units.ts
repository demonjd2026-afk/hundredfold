export interface Rational {
  numerator: bigint;
  denominator: bigint;
}

export interface Unit {
  name: string;
  dimension: string;
  size: Rational;
}

function gcd(left: bigint, right: bigint): bigint {
  let a = left < 0n ? -left : left;
  let b = right < 0n ? -right : right;
  while (b !== 0n) [a, b] = [b, a % b];
  return a || 1n;
}

export function rational(numerator: bigint, denominator = 1n): Rational {
  if (denominator === 0n) throw new Error('A rational denominator cannot be zero.');
  const sign = denominator < 0n ? -1n : 1n;
  const divisor = gcd(numerator, denominator);
  return { numerator: (numerator / divisor) * sign, denominator: (denominator < 0n ? -denominator : denominator) / divisor };
}

export function multiply(left: Rational, right: Rational): Rational {
  return rational(left.numerator * right.numerator, left.denominator * right.denominator);
}

export function divide(left: Rational, right: Rational): Rational {
  return rational(left.numerator * right.denominator, left.denominator * right.numerator);
}

export function equal(left: Rational, right: Rational): boolean {
  return left.numerator === right.numerator && left.denominator === right.denominator;
}

export function toNumber(value: Rational): number {
  return Number(value.numerator) / Number(value.denominator);
}

export function parseDecimal(text: string): Rational | undefined {
  const source = text.replaceAll('_', '').toLowerCase();
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/.test(source)) return undefined;
  const [coefficient = source, exponentText] = source.split('e');
  const exponent = exponentText === undefined ? 0 : Number(exponentText);
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 10000) return undefined;
  const sign = coefficient.startsWith('-') ? -1n : 1n;
  const unsigned = coefficient.replace(/^[+-]/, '');
  const [whole = '0', fraction = ''] = unsigned.split('.');
  const digits = `${whole || '0'}${fraction}`;
  const scale = fraction.length - exponent;
  const value = BigInt(digits || '0') * sign;
  return scale >= 0 ? rational(value, 10n ** BigInt(scale)) : rational(value * 10n ** BigInt(-scale));
}

export const units: Readonly<Record<string, Unit>> = {
  paise: { name: 'paise', dimension: 'INR', size: rational(1n) },
  rupee: { name: 'rupee', dimension: 'INR', size: rational(100n) },
  cent: { name: 'cent', dimension: 'USD', size: rational(1n) },
  dollar: { name: 'dollar', dimension: 'USD', size: rational(100n) },
  millisecond: { name: 'millisecond', dimension: 'time', size: rational(1n) },
  second: { name: 'second', dimension: 'time', size: rational(1000n) },
  minute: { name: 'minute', dimension: 'time', size: rational(60000n) },
};

export const canonicalUnitByDimension: Readonly<Record<string, Unit>> = {
  INR: units.paise!,
  USD: units.cent!,
  time: units.millisecond!,
};

export function unitAtSize(dimension: string, size: Rational): Unit | undefined {
  return Object.values(units).find((unit) => unit.dimension === dimension && equal(unit.size, size));
}
