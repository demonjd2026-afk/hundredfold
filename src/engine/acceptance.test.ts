import { describe, expect, it } from 'vitest';
import { analyze, type AnalysisResult } from './index.js';

// Acceptance tests. Do not edit these to make the engine pass.

function run(source: string): AnalysisResult {
  const result = analyze(source);
  expect(result.error).toBeUndefined();
  return result;
}

function proven(source: string, factor?: number): void {
  const found = run(source).findings.filter((finding) => finding.verdict === 'proven');
  expect(found).toHaveLength(1);
  if (factor !== undefined) expect(found[0]!.errorFactor).toBeCloseTo(factor, 9);
}

function clean(source: string): void {
  expect(run(source).findings).toEqual([]);
}

function notProven(source: string): void {
  expect(run(source).findings.filter((finding) => finding.verdict === 'proven')).toEqual([]);
}

const pay = (amount: string): string => `razorpay.orders.create({ amount: ${amount}, currency: 'INR' });`;

describe('real API call shapes', () => {
  it('Razorpay client by name', () => proven(`const total = subtotalPaise + shippingPaise;\n${pay('total * 100')}`, 100));
  it('Razorpay client by constructor', () =>
    proven('const instance = new Razorpay({ key_id: id });\ninstance.orders.create({ amount: priceInRupees });', 0.01));
  it('awaited Razorpay call', () => proven(`async function go() { await ${pay('priceInRupees')} }`, 0.01));
  it('ignores orders.create on something that is not Razorpay', () => clean('db.orders.create({ amount: priceInRupees });'));
  it('Stripe USD', () => proven("stripe.paymentIntents.create({ amount: priceDollars, currency: 'usd' });", 0.01));
  it('Stripe USD converted', () => clean("stripe.paymentIntents.create({ amount: priceDollars * 100, currency: 'usd' });"));
  it('Stripe INR', () => proven("stripe.paymentIntents.create({ amount: priceInRupees, currency: 'inr' });", 0.01));
  it('Stripe nested unit_amount', () =>
    proven("stripe.checkout.sessions.create({ line_items: [{ price_data: { currency: 'inr', unit_amount: priceInRupees } }] });", 0.01));
  it('Stripe with a currency we do not support', () =>
    notProven("stripe.paymentIntents.create({ amount: priceInRupees, currency: 'jpy' });"));
  it('Stripe with spread properties', () => clean("stripe.paymentIntents.create({ ...base, amount: totalPaise, currency: 'inr' });"));
  it('JWT expiry in milliseconds', () => proven('jwt.sign({ exp: Date.now() + 3600 * 1000 }, key);', 1000));
  it('JWT expiry in seconds', () => clean('jwt.sign({ exp: Math.floor(Date.now() / 1000) + 3600 }, key);'));
});

describe('names', () => {
  it.each(['totalPaise', 'total_paise', 'TOTAL_PAISE', 'amountInPaise'])('%s is paise', (name) => proven(pay(`${name} * 100`), 100));
  it.each(['timeoutSeconds', 'timeout_seconds', 'TIMEOUT_SECONDS', 'ttlSecs'])('%s is seconds', (name) =>
    proven(`setTimeout(fn, ${name});`, 0.001));
  it.each(['items', 'params', 'forms', 'terms', 'admins', 'recents', 'percents', 'accents'])('%s states no unit', (name) => {
    notProven(pay(name));
    notProven(`setTimeout(fn, ${name});`);
    expect(run(pay(name)).findings[0]?.verdict).toBe('unknown');
  });
});

describe('following values through code', () => {
  it('object members', () => proven(pay('cart.totalPaise * 100'), 100));
  it('optional members', () => proven(pay('cart?.totalPaise * 100'), 100));
  it('destructuring', () => proven(`const { totalPaise } = cart;\n${pay('totalPaise * 100')}`, 100));
  it('a chain of variables', () => proven(`const a = subtotalPaise;\nconst b = a;\nconst c = b * 100;\n${pay('c')}`, 100));
  it('function arguments', () => proven(`function charge(amountPaise) { ${pay('amountPaise')} }\ncharge(priceInRupees);`, 0.01));
  it('function returns', () => proven(`function total() { return subtotalPaise; }\n${pay('total() * 100')}`, 100));
  it('arrow function returns', () => proven(`const total = () => subtotalPaise;\n${pay('total() * 100')}`, 100));
  it('either branch of a conditional', () => proven(pay('vip ? totalPaise : priceInRupees')));
  it('a declaration that contradicts its own name', () => proven('const totalPaise = priceInRupees;', 0.01));
  it('an assignment that contradicts the name', () => proven('let totalPaise = 0;\ntotalPaise = priceInRupees;', 0.01));
  it('a compound assignment', () => proven('let totalPaise = 0;\ntotalPaise += shippingRupees;'));
  it('adding rupees to paise', () => proven('const total = subtotalPaise + shippingRupees;'));
  it('comparing milliseconds with seconds', () => proven('if (elapsedMs > timeoutSeconds) stop();'));
  it('getTime arithmetic', () => proven('const end = start.getTime() + ttlSeconds;'));
});

describe('scopes', () => {
  it('a parameter hides an outer function variable', () =>
    notProven(`function a() { const amt = priceInRupees; return amt; }\nfunction b(amt) { ${pay('amt')} }`));
  it('the same name in two functions', () =>
    notProven('function a() { const t = priceInRupees; return t; }\nfunction b(t) { setTimeout(fn, t); }'));
  it('a reused variable is not proven either way', () =>
    notProven(`let t = priceInRupees;\nt = t * 100;\n${pay('t')}`));
});

describe('correct code stays quiet', () => {
  it.each([
    ['GST as a decimal', pay('Math.round(totalPaise * 0.18)')],
    ['price including GST', pay('Math.round(totalPaise * 1.18)')],
    ['GST added', pay('totalPaise + Math.round(totalPaise * 18 / 100)')],
    ['discount subtracted', pay('totalPaise - totalPaise * 10 / 100')],
    ['discount factor', pay('totalPaise * (1 - discount / 100)')],
    ['three of an item', pay('pricePaise * 3')],
    ['three of an item, reversed', pay('3 * pricePaise')],
    ['half price, converted', pay('priceInRupees * 0.5 * 100')],
    ['converted, reversed', pay('100 * priceInRupees')],
    ['there and back', pay('(totalPaise / 100) * 100')],
    ['correct declaration', 'const totalPaise = priceInRupees * 100;'],
    ['literal amount', pay('49900')],
    ['literal delay', 'setTimeout(fn, 5000);'],
    ['minutes to milliseconds', 'setTimeout(fn, sessionMinutes * 60 * 1000);'],
    ['minutes to milliseconds in one step', 'setTimeout(fn, sessionMinutes * 60000);'],
    ['seconds since epoch', 'const nowSeconds = Math.floor(Date.now() / 1000);'],
    ['a ratio', 'const percent = Math.round((partPaise / totalPaise) * 100);'],
    ['display text', "const label = '₹' + totalPaise / 100;"],
    ['a zero check', 'if (totalPaise > 0) go();'],
  ])('%s', (_name, source) => clean(source));

  it('time multiplied by a rate is not proven wrong', () => notProven('const cost = elapsedMs * ratePaise;'));
});

describe('the finding itself', () => {
  const source = `const total = subtotalPaise + shippingPaise;\n${pay('total * 100')}`;

  it('explains the error in words', () => {
    expect(run(source).findings[0]!.message).toMatch(/100 times too large/i);
    expect(run(pay('priceInRupees')).findings[0]!.message).toMatch(/100 times too small/i);
  });

  it('walks from the source to the sink', () => {
    const path = run(source).findings[0]!.path;
    expect(path[0]!.line).toBe(1);
    expect(path.at(-1)!.line).toBe(2);
    expect(path.some((step) => step.code.includes('total * 100'))).toBe(true);
    expect(path.length).toBeLessThanOrEqual(5);
  });

  it('leaves unrelated code out of the path', () => {
    const noisy = `const waitMs = retrySeconds * 1000;\n${source}`;
    expect(run(noisy).findings[0]!.path.every((step) => step.line !== 1)).toBe(true);
  });

  it('reports two separate bugs separately', () => {
    const found = run(`${pay('priceInRupees')}\nsetTimeout(fn, ttlSeconds);`).findings;
    expect(found).toHaveLength(2);
  });

  it('survives very deep nesting', () => {
    const deep = `const x = ${'('.repeat(3000)}1${')'.repeat(3000)};`;
    expect(() => analyze(deep)).not.toThrow();
  });
});
