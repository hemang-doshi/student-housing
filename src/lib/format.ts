const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

export function formatINR(amount: number): string {
  return `₹${inr.format(Math.round(amount))}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** "2026-09-01" → "Sep 2026". ISO dates carry no time, so no time-zone shift can apply. */
export function formatMonth(isoDate: string): string {
  const [y, m] = isoDate.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}
