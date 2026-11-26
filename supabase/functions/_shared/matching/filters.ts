import type { HardFilterReason, MatchProfile } from './types.ts';
import { daysBetween, has } from './util.ts';

export const MAX_MOVE_IN_GAP_DAYS = 61;

function oneWay(a: MatchProfile, b: MatchProfile): HardFilterReason | null {
  if (a.prefs.flatmateGender === 'same' && a.gender !== b.gender) return 'gender';
  const db = a.lifestyle.dealBreakers ?? {};
  const o = b.lifestyle;
  if (db.smoking && has(o.smoking) && o.smoking !== 'non') return 'smoking';
  if (db.pets && a.lifestyle.pets === 'no' && o.pets === 'love') return 'pets';
  if (db.food && (a.lifestyle.food === 'veg' || a.lifestyle.food === 'vegan') && o.food === 'non_veg') return 'food';
  return null;
}

/** Impossible pairs, checked in both directions. Missing answers never filter. */
export function hardFilterPair(a: MatchProfile, b: MatchProfile): HardFilterReason | null {
  const pa = a.prefs, pb = b.prefs;
  if (has(pa.budgetMin) && has(pa.budgetMax) && has(pb.budgetMin) && has(pb.budgetMax)) {
    if (pa.budgetMax < pb.budgetMin || pb.budgetMax < pa.budgetMin) return 'budget';
  }
  if (has(pa.moveIn) && has(pb.moveIn) && Math.abs(daysBetween(pa.moveIn, pb.moveIn)) > MAX_MOVE_IN_GAP_DAYS) return 'moveIn';
  if (pa.areas?.length && pb.areas?.length && !pa.areas.some((x) => pb.areas!.includes(x))) return 'location';
  return oneWay(a, b) ?? oneWay(b, a);
}
