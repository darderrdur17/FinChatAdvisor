import {
  capitalize,
  formatCompact,
  formatCurrency,
  formatDuration,
  formatMonth,
  formatPercent,
  timeAgo,
} from './format';

describe('formatCurrency', () => {
  it('omits cents for whole amounts and keeps them otherwise', () => {
    expect(formatCurrency(5000)).toBe('$5,000');
    expect(formatCurrency(1234.5)).toBe('$1,234.50');
    expect(formatCurrency(0)).toBe('$0');
  });

  it('handles negatives and signed output', () => {
    expect(formatCurrency(-20)).toBe('-$20');
    expect(formatCurrency(20, { sign: true })).toBe('+$20');
    expect(formatCurrency(-20, { sign: true })).toBe('-$20');
  });

  it('treats non-numeric input as zero', () => {
    expect(formatCurrency(undefined)).toBe('$0');
    expect(formatCurrency('abc')).toBe('$0');
  });
});

describe('formatPercent', () => {
  it('rounds and optionally signs', () => {
    expect(formatPercent(12.4)).toBe('12%');
    expect(formatPercent(3.14159, { decimals: 2 })).toBe('3.14%');
    expect(formatPercent(5, { sign: true })).toBe('+5%');
    expect(formatPercent(-5, { sign: true })).toBe('-5%');
  });
});

describe('date and duration helpers', () => {
  it('formats month keys', () => {
    expect(formatMonth('2026-12')).toBe('Dec');
    expect(formatMonth('2026-01')).toBe('Jan');
    expect(formatMonth('garbage')).toBe('garbage');
  });

  it('formats relative time', () => {
    const now = new Date('2026-12-26T12:00:00Z').getTime();
    expect(timeAgo(now - 30 * 1000, now)).toBe('just now');
    expect(timeAgo(now - 5 * 60 * 1000, now)).toBe('5m ago');
    expect(timeAgo(now - 3 * 60 * 60 * 1000, now)).toBe('3h ago');
    expect(timeAgo(now - 2 * 24 * 60 * 60 * 1000, now)).toBe('2d ago');
  });

  it('formats countdowns as m:ss', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(180)).toBe('3:00');
    expect(formatDuration(-5)).toBe('0:00');
  });

  it('compacts large numbers', () => {
    expect(formatCompact(999)).toBe('999');
    expect(formatCompact(1500)).toBe('1.5K');
    expect(formatCompact(2_300_000)).toBe('2.3M');
    expect(formatCompact(1_200_000_000)).toBe('1.2B');
  });

  it('capitalises words', () => {
    expect(capitalize('housing')).toBe('Housing');
    expect(capitalize('')).toBe('');
    expect(capitalize(null)).toBe('');
  });
});
