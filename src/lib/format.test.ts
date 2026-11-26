import { formatINR, formatMonth } from './format';

describe('formatINR', () => {
  it('uses ₹ and Indian digit grouping', () => {
    expect(formatINR(12500)).toBe('₹12,500');
    expect(formatINR(150000)).toBe('₹1,50,000');
    expect(formatINR(0)).toBe('₹0');
  });
});

describe('formatMonth', () => {
  it('formats an ISO date as short month + year', () => {
    expect(formatMonth('2026-09-01')).toBe('Sep 2026');
  });
});
