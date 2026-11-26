import { lifestyleChips as chips } from '@matching/chips';
import type { LifestyleAnswers } from '@matching/types';

/** Accepts a lifestyle DB row (same field names) or answers. */
export function lifestyleChips(l: Partial<Record<keyof LifestyleAnswers, unknown>>): string[] {
  return chips(l as Partial<LifestyleAnswers>);
}
