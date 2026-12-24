import type { Format } from '@number-flow/react';

export type Quantity = 'INR' | 'USD' | 'time';

export function quantityOf(unit: string): Quantity {
  if (unit === 'paise' || unit === 'rupee') return 'INR';
  if (unit === 'cent' || unit === 'dollar') return 'USD';
  return 'time';
}

export interface AmountParts { value: number; format: Format; locales: string; suffix?: string }

/** Amounts are in rupees, dollars or minutes. */
export function amountParts(amount: number, quantity: Quantity): AmountParts {
  if (quantity === 'time') return minutesParts(amount);
  const digits = amount > 0 && amount < 0.01 ? 4 : 2;
  return {
    value: amount,
    locales: quantity === 'INR' ? 'en-IN' : 'en-US',
    format: { style: 'currency', currency: quantity, minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: digits },
  };
}

const STEPS: [string, number][] = [['days', 1440], ['hours', 60], ['min', 1], ['sec', 1 / 60], ['ms', 1 / 60000]];

function minutesParts(minutes: number): AmountParts {
  const [name, size] = STEPS.find(([, limit]) => minutes >= limit * 0.9999) ?? STEPS.at(-1)!;
  return { value: Number((minutes / size).toPrecision(3)), locales: 'en-US', format: { maximumFractionDigits: 2 }, suffix: ` ${name}` };
}

export const plural = (unit: string): string => (unit === 'paise' ? unit : `${unit}s`);

export function timesText(factor: number): string {
  const size = Number((factor > 1 ? factor : 1 / factor).toPrecision(6)).toLocaleString('en-US');
  return `${size} times too ${factor > 1 ? 'large' : 'small'}`;
}
