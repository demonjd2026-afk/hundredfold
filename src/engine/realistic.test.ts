import { describe, expect, it } from 'vitest';
import { analyze } from './index.js';

const provenIn = (source: string) => analyze(source).findings.filter((finding) => finding.verdict === 'proven');

const cart = `const subtotal = cart.items.reduce((sum, item) => sum + item.pricePaise * item.qty, 0);
const gst = Math.round(subtotal * 18 / 100);
const total = subtotal + gst;
`;

describe('longer code', () => {
  it('finds a double conversion at the end of a cart calculation', () => {
    const [finding, ...rest] = provenIn(`${cart}await razorpay.orders.create({ amount: total * 100 });`);
    expect(rest).toEqual([]);
    expect(finding!.errorFactor).toBe(100);
    expect(finding!.path[0]!.code).toBe('item.pricePaise');
    expect(finding!.path.at(-1)!.line).toBe(4);
  });

  it('accepts the same cart when it is correct', () => {
    expect(analyze(`${cart}await razorpay.orders.create({ amount: total });`).findings).toEqual([]);
  });

  it('follows a running total', () => {
    const source = `let total = 0;
for (const item of items) { total += item.priceInRupees * item.quantity; }
await razorpay.orders.create({ amount: total });`;
    expect(provenIn(source)).toHaveLength(1);
  });

  it('lets one helper serve two units', () => {
    const helper = 'const roundUp = (x) => Math.ceil(x);\n';
    expect(analyze(`${helper}razorpay.orders.create({ amount: roundUp(totalPaise) });\nsetTimeout(fn, roundUp(delayMs));`).findings).toEqual([]);
    expect(provenIn(`${helper}razorpay.orders.create({ amount: roundUp(priceInRupees) });\nsetTimeout(fn, roundUp(delayMs));`)).toHaveLength(1);
  });

  it('checks a conversion helper at each call', () => {
    const helper = 'function toPaise(rupees) { return Math.round(rupees * 100); }\n';
    expect(analyze(`${helper}razorpay.orders.create({ amount: toPaise(priceInRupees) });`).findings).toEqual([]);
    expect(provenIn(`${helper}razorpay.orders.create({ amount: toPaise(totalPaise) });`)).toHaveLength(1);
  });

  it('sees through TypeScript casts', () => {
    expect(provenIn('const amt: number = (order.totalRupees as number)!;\nrazorpay.orders.create({ amount: amt });')).toHaveLength(1);
  });

  it('catches elapsed time stored under the wrong unit', () => {
    expect(provenIn('const start = Date.now();\nwork();\nconst elapsedSeconds = Date.now() - start;')).toHaveLength(1);
  });

  it('catches one value used at two scales', () => {
    const [finding] = provenIn('razorpay.orders.create({ amount: vip ? totalPaise : totalPaise * 100 });');
    expect(finding!.errorFactor).toBe(100);
  });

  it('gets the direction right when a named total is converted twice', () => {
    const found = provenIn('let totalPaise = cart.sumPaise;\ntotalPaise = totalPaise * 100;\nrazorpay.orders.create({ amount: totalPaise });');
    expect(found).toHaveLength(1);
    expect(found[0]!.errorFactor).toBe(100);
    expect(found[0]!.path.at(-1)!.line).toBe(2);
  });

  it('reports one mistake once, where it happens', () => {
    const pay = 'razorpay.orders.create({ amount: totalPaise });';
    const found = provenIn(`const totalPaise = priceInRupees;\n${pay}\n${pay}`);
    expect(found).toHaveLength(1);
    expect(found[0]!.path.at(-1)!.line).toBe(1);
  });

  it.each([
    ['a value converted only when needed', 'const paise = inRupees ? amount * 100 : amount;\nrazorpay.orders.create({ amount: paise });'],
    ['a named conversion constant', 'const PAISE_PER_RUPEE = 100;\nrazorpay.orders.create({ amount: priceInRupees * PAISE_PER_RUPEE });'],
    ['a session length', 'const SESSION_MINUTES = 30;\nconst expiresAt = new Date(Date.now() + SESSION_MINUTES * 60 * 1000);'],
    ['a price on screen', 'const el = <p>₹{(totalPaise / 100).toFixed(2)}</p>;'],
    ['a line total in rupees', 'const lineRupees = item.pricePaise * item.quantity / 100;'],
    ['a split bill', 'const each = Math.floor(totalPaise / people);\nconst rest = totalPaise - each * people;'],
    ['a percentage coupon', "const off = c.type === 'percent' ? totalPaise * c.value / 100 : c.valuePaise;\nrazorpay.orders.create({ amount: totalPaise - off });"],
    ['sixty items', 'razorpay.orders.create({ amount: pricePaise * 60 });'],
    ['minimums and ordinals', 'const [first, second] = pair;\nconst priceMin = 5;\nif (elapsedMs > priceMin) go(second);'],
    ['text that only looks like code', "const s = 'totalPaise * 100'; // totalPaise * 100"],
  ])('stays quiet for %s', (_name, source) => {
    const result = analyze(source);
    expect(result.error).toBeUndefined();
    expect(result.findings).toEqual([]);
  });

  it('handles a file near the size limit quickly', () => {
    const lines = Array.from({ length: 1900 }, (_, i) => `const v${i + 1}Paise = v${i}Paise + x${i}Paise * qty;`);
    const started = performance.now();
    const result = analyze(lines.join('\n'));
    expect(result).toEqual({ findings: [] });
    expect(performance.now() - started).toBeLessThan(2000);
  });
});
