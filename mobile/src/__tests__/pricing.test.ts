import { round2, isOnSale, effectivePrice, discountPercent, cartSubtotal, computeTotals } from '../utils/pricing';

const now = new Date('2026-01-10T00:00:00Z');

describe('sale rules', () => {
  it('uses the sale price only while the sale is running', () => {
    expect(effectivePrice({ price: 100, salePrice: 80 }, now)).toBe(80);
    expect(effectivePrice({ price: 100, salePrice: 80, saleEndsAt: '2026-01-11' }, now)).toBe(80);
    expect(effectivePrice({ price: 100, salePrice: 80, saleEndsAt: '2026-01-09' }, now)).toBe(100);
  });

  it('ignores a sale price that is missing, zero or not lower', () => {
    expect(isOnSale({ price: 100 }, now)).toBe(false);
    expect(isOnSale({ price: 100, salePrice: null }, now)).toBe(false);
    expect(isOnSale({ price: 100, salePrice: 0 }, now)).toBe(false);
    expect(isOnSale({ price: 100, salePrice: 120 }, now)).toBe(false);
    expect(effectivePrice(undefined, now)).toBe(0);
  });

  it('computes the discount badge', () => {
    expect(discountPercent({ price: 180, salePrice: 155 }, now)).toBe(14);
    expect(discountPercent({ price: 180, salePrice: 155, saleEndsAt: '2026-01-01' }, now)).toBe(0);
  });
});

describe('totals match the server (backend/src/utils/money.js)', () => {
  it('rounds to cents', () => {
    expect(round2(112.58999999999999)).toBe(112.59);
    expect(round2(1.005)).toBe(1.01);
  });

  it('adds shipping below the free-shipping threshold', () => {
    expect(computeTotals(95)).toEqual({ subtotal: 95, discount: 0, shipping: 9.99, tax: 7.6, total: 112.59 });
  });

  it('taxes the discounted subtotal and ships free from 100', () => {
    expect(computeTotals(200, 20)).toEqual({ subtotal: 200, discount: 20, shipping: 0, tax: 14.4, total: 194.4 });
  });

  it('never lets a discount exceed the subtotal', () => {
    expect(computeTotals(50, 500).total).toBe(9.99);
  });

  it('sums the cart, skipping saved-for-later items', () => {
    const items = [
      { product: { price: 100, salePrice: 80 }, quantity: 2 },
      { product: { price: 59.99 }, quantity: 1 },
      { product: { price: 500 }, quantity: 1, savedForLater: true },
      { quantity: 3 },
    ];
    expect(cartSubtotal(items)).toBe(219.99);
    expect(cartSubtotal()).toBe(0);
  });
});
