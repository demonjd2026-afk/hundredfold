import { describe, expect, it } from 'vitest';
import { analyze } from '../engine/index.js';
import { suggestFix } from './index.js';

const pay = (amount: string) => `razorpay.orders.create({ amount: ${amount} });`;

function fixFor(source: string) {
  const finding = analyze(source).findings.find(({ verdict }) => verdict === 'proven');
  expect(finding, 'the example must contain a proven mistake').toBeDefined();
  return suggestFix(source, finding!);
}

describe('suggested fixes', () => {
  it.each([
    ['removes a second conversion', pay('totalPaise * 100'), 'Remove * 100', pay('totalPaise')],
    ['removes it when the number comes first', pay('100 * totalPaise'), 'Remove * 100', pay('totalPaise')],
    ['keeps the brackets a value needs', pay('(aPaise + bPaise) * 100'), 'Remove * 100', undefined],
    ['adds a missing conversion', pay('priceInRupees'), 'Multiply by 100', pay('Math.round(priceInRupees * 100)')],
    ['converts seconds for a timer', 'setTimeout(retry, delaySeconds);', 'Multiply by 1000', 'setTimeout(retry, delaySeconds * 1000);'],
  ])('%s', (_, source, title, expected) => {
    const fix = fixFor(source);
    expect(fix?.title).toBe(title);
    if (expected) expect(fix!.fixed).toBe(expected);
  });

  it('only returns edits that leave nothing proven wrong', () => {
    for (const source of [pay('totalPaise * 100'), pay('priceInRupees'), `const totalPaise = priceInRupees;\n${pay('totalPaise')}`]) {
      const fix = fixFor(source);
      expect(fix, source).toBeDefined();
      expect(analyze(fix!.fixed).findings.filter(({ verdict }) => verdict === 'proven')).toEqual([]);
    }
  });

  it('offers nothing when two different currencies are mixed', () => {
    const source = pay('totalCents');
    expect(fixFor(source)).toBeUndefined();
  });

  it('offers nothing for a finding that is not proven', () => {
    const [finding] = analyze(pay('value')).findings;
    expect(finding!.verdict).toBe('unknown');
    expect(suggestFix(pay('value'), finding!)).toBeUndefined();
  });
});
