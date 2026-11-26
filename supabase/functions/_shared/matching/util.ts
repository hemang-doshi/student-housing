export const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));

/** Whole days from a to b (b − a), ISO YYYY-MM-DD dates. */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export const sameMonth = (a: string, b: string) => a.slice(0, 7) === b.slice(0, 7);

/** 100 − |i−j| / (steps−1) × 100 over an ordered list of values. */
export function ordinal<T>(order: readonly T[], a: T, b: T): number {
  const d = Math.abs(order.indexOf(a) - order.indexOf(b));
  return 100 - (d / (order.length - 1)) * 100;
}

/** Symmetric lookup in a pair table keyed "x|y"; same values score 100. */
export function pairTable<T extends string>(table: Record<string, number>, a: T, b: T): number {
  if (a === b) return 100;
  return table[`${a}|${b}`] ?? table[`${b}|${a}`] ?? 50;
}

export const has = <T>(v: T | undefined | null): v is T => v !== undefined && v !== null;
