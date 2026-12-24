import { describe, expect, it } from 'vitest';
import { analyze, readUnits } from './index.js';

describe('analyze', () => {
  it('proves a Razorpay amount converted from paise twice is 100 times too large', () => {
    const source = 'const total = subtotalPaise + shippingPaise;\nrazorpay.orders.create({ amount: total * 100 });';
    const result = analyze(source);

    expect(result.error).toBeUndefined();
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]).toMatchObject({
      verdict: 'proven',
      expectedUnit: 'paise',
      actualUnit: 'paise',
      errorFactor: 100,
    });
    expect(result.findings[0]?.path.length).toBeGreaterThan(0);
    expect(result.findings[0]?.path.every((location) =>
      Number.isInteger(location.line) && Number.isInteger(location.column) && location.code.length > 0,
    )).toBe(true);
  });

  it('proves a rupee amount sent to Razorpay is 100 times too small', () => {
    const result = analyze('razorpay.orders.create({ amount: priceInRupees });');

    expect(result.findings[0]).toMatchObject({
      verdict: 'proven', expectedUnit: 'paise', actualUnit: 'rupee', errorFactor: 0.01,
    });
  });

  it('accepts a rupee-to-paise conversion for Razorpay', () => {
    const result = analyze('razorpay.orders.create({ amount: priceInRupees * 100 });');

    expect(result.findings).toEqual([]);
  });

  it('proves ttlSeconds passed as setTimeout delay is 1000 times too small', () => {
    const result = analyze('setTimeout(fn, ttlSeconds);');

    expect(result.findings[0]).toMatchObject({
      verdict: 'proven', expectedUnit: 'millisecond', actualUnit: 'second', errorFactor: 0.001,
    });
  });

  it('proves Date.now plus ttlSeconds has a unit mismatch', () => {
    const result = analyze('const expiresAt = Date.now() + ttlSeconds;');

    expect(result.findings[0]).toMatchObject({
      verdict: 'proven', expectedUnit: 'millisecond', actualUnit: 'second', errorFactor: 0.001,
    });
  });

  it('accepts seconds converted to milliseconds for Date.now', () => {
    const result = analyze('const expiresAt = Date.now() + ttlSeconds * 1000;');

    expect(result.findings).toEqual([]);
  });

  it('accepts a literal millisecond duration added to Date.now', () => {
    const result = analyze('const expiresAt = Date.now() + 24 * 60 * 60 * 1000;');

    expect(result.findings).toEqual([]);
  });

  it.each([
    ['GST percentage', 'totalPaise * 18 / 100'],
    ['variable percentage', 'totalPaise * rate / 100'],
    ['discount percentage', 'totalPaise * (100 - discount) / 100'],
  ])('keeps paise through a %s calculation', (_label, expression) => {
    const result = analyze(`razorpay.orders.create({ amount: ${expression} });`);

    expect(result.findings).toEqual([]);
  });

  it('keeps the unit through Math.round', () => {
    const result = analyze('razorpay.orders.create({ amount: Math.round(priceInRupees * 100) });');

    expect(result.findings).toEqual([]);
  });

  it('keeps paise when multiplying by a plain count', () => {
    const result = analyze('razorpay.orders.create({ amount: pricePaise * quantity });');

    expect(result.findings).toEqual([]);
  });

  it('reports an unclear amount name as unknown, never proven', () => {
    const result = analyze('razorpay.orders.create({ amount: cartAmt });');

    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]).toMatchObject({ verdict: 'unknown', expectedUnit: 'paise' });
    expect(result.findings[0]?.verdict).not.toBe('proven');
  });

  it('proves adding INR and USD amounts is a currency mismatch', () => {
    const result = analyze('const combined = totalPaise + priceCents; razorpay.orders.create({ amount: combined });');

    expect(result.findings[0]).toMatchObject({
      verdict: 'proven', expectedUnit: 'paise', actualUnit: 'cent', errorFactor: null,
    });
  });

  it('returns a clear error for invalid syntax without throwing', () => {
    expect(() => analyze('const = ;')).not.toThrow();
    const result = analyze('const = ;');

    expect(result.error).toMatch(/syntax/i);
    expect(result.findings).toEqual([]);
  });

  it('rejects input larger than 100 KB', () => {
    const result = analyze(`//${'x'.repeat(100 * 1024)}`);

    expect(result.error).toMatch(/100\s*KB|100 kilobytes/i);
    expect(result.findings).toEqual([]);
  });
});

describe('readUnits', () => {
  it('lists each stated unit with what states it', () => {
    const units = readUnits('const total = subtotalPaise;\nrazorpay.orders.create({ amount: total });');
    expect(units.map(({ label, unit, statedBy, location }) => [location.line, label, unit, statedBy])).toEqual([
      [1, 'subtotalPaise', 'paise', 'name'],
      [2, 'The Razorpay amount', 'paise', 'api'],
    ]);
  });

  it('returns nothing for code it cannot parse', () => {
    expect(readUnits('const a = ;')).toEqual([]);
  });
});
