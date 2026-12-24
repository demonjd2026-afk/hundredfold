import type { Anchor, Contradiction } from './solver.js';
import type { Finding, SourceLocation } from './types.js';
import { toNumber } from './units.js';

const PLURAL: Readonly<Record<string, string>> = { paise: 'paise' };
const plural = (unit: string): string => PLURAL[unit] ?? `${unit}s`;

function dedupe(path: SourceLocation[]): SourceLocation[] {
  const seen = new Set<string>();
  return path.filter(({ line, column, code }) => {
    const id = `${line}:${column}:${code}`;
    return !seen.has(id) && Boolean(seen.add(id));
  });
}

function describe({ expected, actual }: Contradiction, factor: number | null): string {
  if (factor === null) {
    const money = [expected, actual].every(({ unit }) => unit.dimension !== 'time');
    return `${expected.label} is in ${plural(expected.unit.name)}, but ${actual.label} is in ${plural(actual.unit.name)}. `
      + `These are ${money ? 'different currencies' : 'different kinds of quantity'}.`;
  }
  const size = factor > 1 ? factor : 1 / factor;
  const amount = Number(size.toPrecision(6)).toLocaleString('en-US');
  return `${expected.label} expects ${plural(expected.unit.name)}, but this value is ${amount} times too ${factor > 1 ? 'large' : 'small'}.`;
}

export function provenFinding(conflict: Contradiction): Finding {
  const { expected, actual, steps } = conflict;
  const factor = conflict.factor === null ? null : toNumber(conflict.factor);
  return {
    verdict: 'proven',
    expectedUnit: expected.unit.name,
    actualUnit: actual.unit.name,
    errorFactor: factor,
    path: dedupe([actual.location, ...steps, expected.location]),
    message: describe(conflict, factor),
  };
}

export function unknownFinding(sink: Pick<Anchor, 'label' | 'location'>, expectedUnit: string | null): Finding {
  return {
    verdict: 'unknown',
    expectedUnit: expectedUnit ?? 'unknown',
    actualUnit: null,
    errorFactor: null,
    path: [sink.location],
    message: expectedUnit
      ? `${sink.label} expects ${plural(expectedUnit)}, but nothing in this file shows which unit this value is in.`
      : `${sink.label} depends on a currency this file does not state, or one that is not supported yet.`,
  };
}
