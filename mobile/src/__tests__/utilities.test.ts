import { currency, capitalize, formatTimeAgo } from '../utils/utilities';

describe('utilities', () => {
  it('formats money and survives bad input', () => {
    expect(currency(12)).toBe('$12.00');
    expect(currency(9.999)).toBe('$10.00');
    expect(currency(undefined)).toBe('$0.00');
    expect(currency('abc')).toBe('$0.00');
  });

  it('capitalizes', () => {
    expect(capitalize('shipped')).toBe('Shipped');
    expect(capitalize('')).toBe('');
    expect(capitalize(undefined)).toBe('');
  });

  it('formats relative time', () => {
    const ago = (ms) => new Date(Date.now() - ms).toISOString();
    expect(formatTimeAgo(ago(10 * 1000))).toBe('just now');
    expect(formatTimeAgo(ago(5 * 60 * 1000))).toBe('5m ago');
    expect(formatTimeAgo(ago(3 * 60 * 60 * 1000))).toBe('3h ago');
    expect(formatTimeAgo(ago(2 * 24 * 60 * 60 * 1000))).toBe('2d ago');
  });
});
