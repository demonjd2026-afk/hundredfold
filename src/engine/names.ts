const UNIT_WORDS: Readonly<Record<string, string>> = {
  paise: 'paise', paisa: 'paise',
  rupee: 'rupee', rupees: 'rupee', inr: 'rupee',
  cent: 'cent', cents: 'cent',
  dollar: 'dollar', dollars: 'dollar', usd: 'dollar',
  ms: 'millisecond', msec: 'millisecond', msecs: 'millisecond', millis: 'millisecond',
  millisecond: 'millisecond', milliseconds: 'millisecond',
  sec: 'second', secs: 'second', second: 'second', seconds: 'second',
  // "min" is left out on purpose: priceMin is a minimum, not minutes.
  mins: 'minute', minute: 'minute', minutes: 'minute',
};

/** Words that are ordinary names when they stand alone ("first, second"). */
const NEEDS_CONTEXT = new Set(['second', 'sec', 'minute', 'cent']);
const FLAG_PREFIXES = new Set(['is', 'has', 'show', 'should', 'with', 'include', 'use']);
const NOT_A_VALUE = new Set([...FLAG_PREFIXES, 'format', 'print', 'render', 'display', 'log', 'set', 'update', 'validate', 'check', 'assert', 'add']);

const COUNT = /qty|quantity|count|units?$|length|items?$|people|guests|seats|nights|copies|days|hours/i;
const PERCENT = /rate|percent|pct|discount|gst|tax|vat|margin|commission|share|ratio/i;

function words(name: string): string[] {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());
}

/** The unit a variable or property name states, such as totalPaise or TIMEOUT_MS. */
export function unitFromName(name: string): string | undefined {
  const parts = words(name);
  const last = parts.at(-1);
  if (!last || parts.includes('per') || FLAG_PREFIXES.has(parts[0]!)) return undefined;
  if (parts.length === 1 && NEEDS_CONTEXT.has(last)) return undefined;
  return Object.hasOwn(UNIT_WORDS, last) ? UNIT_WORDS[last] : undefined;
}

/** The unit a function returns according to its name, such as rupeesToPaise. */
export function unitFromFunctionName(name: string): string | undefined {
  return NOT_A_VALUE.has(words(name)[0] ?? '') ? undefined : unitFromName(name);
}

export const looksLikeCount = (name: string): boolean => COUNT.test(name);
export const looksLikePercent = (name: string): boolean => PERCENT.test(name);
