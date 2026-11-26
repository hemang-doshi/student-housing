import { explainPeople } from './explain.ts';
import { hardFilterPair, MAX_MOVE_IN_GAP_DAYS } from './filters.ts';
import type { CategoryScore, CompatiblePeopleMatch, LifestyleAnswers, MatchProfile, PeopleCategory, PeopleMatch } from './types.ts';
import { clamp, daysBetween, has, ordinal, pairTable, sameMonth } from './util.ts';

export const PEOPLE_WEIGHTS: Record<PeopleCategory, number> = {
  budget: 15, location: 15, moveIn: 10, lease: 5, cleanliness: 10, sleep: 10, noise: 8, social: 8,
  guests: 5, smoking: 7, pets: 3, food: 2, personality: 2,
};

const SLEEP = { 'early|night': 30, 'normal|early': 65, 'normal|night': 65 };
const SMOKING = { 'non|occasional': 40, 'non|smoker': 0, 'occasional|smoker': 70 };
const PETS = { 'love|okay': 80, 'okay|no': 60, 'love|no': 20 };
const FOOD = { 'veg|vegan': 80, 'veg|non_veg': 40, 'vegan|non_veg': 30 };
const PERSONALITY = { 'balance|quiet_space': 70, 'balance|hang_out': 70, 'quiet_space|hang_out': 30 };

type L = Partial<LifestyleAnswers>;

function lifestyleScore(c: PeopleCategory, a: L, b: L): number | null {
  switch (c) {
    case 'cleanliness': return has(a.cleanliness) && has(b.cleanliness) ? ordinal([1, 2, 3, 4, 5], a.cleanliness, b.cleanliness) : null;
    case 'noise': return has(a.noise) && has(b.noise) ? ordinal(['quiet', 'moderate', 'social'], a.noise, b.noise) : null;
    case 'social': return has(a.social) && has(b.social) ? ordinal(['private', 'balanced', 'very_social'], a.social, b.social) : null;
    case 'guests': return has(a.guests) && has(b.guests) ? ordinal(['never', 'sometimes', 'often'], a.guests, b.guests) : null;
    case 'sleep': return has(a.sleep) && has(b.sleep) ? pairTable(SLEEP, a.sleep, b.sleep) : null;
    case 'smoking': return has(a.smoking) && has(b.smoking) ? pairTable(SMOKING, a.smoking, b.smoking) : null;
    case 'pets': return has(a.pets) && has(b.pets) ? pairTable(PETS, a.pets, b.pets) : null;
    case 'food':
      if (!has(a.food) || !has(b.food)) return null;
      return a.food === 'no_pref' || b.food === 'no_pref' ? 100 : pairTable(FOOD, a.food, b.food);
    case 'personality': return has(a.personality) && has(b.personality) ? pairTable(PERSONALITY, a.personality, b.personality) : null;
    default: return null;
  }
}

function prefScore(c: PeopleCategory, a: MatchProfile['prefs'], b: MatchProfile['prefs']): number | null {
  switch (c) {
    case 'budget': {
      if (![a.budgetMin, a.budgetMax, b.budgetMin, b.budgetMax].every(has)) return null;
      const overlap = Math.min(a.budgetMax!, b.budgetMax!) - Math.max(a.budgetMin!, b.budgetMin!);
      if (overlap < 0) return 0;
      const narrow = Math.min(a.budgetMax! - a.budgetMin!, b.budgetMax! - b.budgetMin!);
      return narrow === 0 ? 100 : clamp((overlap / narrow) * 100);
    }
    case 'location': {
      if (!a.areas?.length || !b.areas?.length) return null;
      const shared = a.areas.filter((x) => b.areas!.includes(x)).length;
      return (shared / Math.min(a.areas.length, b.areas.length)) * 100;
    }
    case 'moveIn': {
      if (!has(a.moveIn) || !has(b.moveIn)) return null;
      if (sameMonth(a.moveIn, b.moveIn)) return 100;
      return clamp(100 * (1 - Math.abs(daysBetween(a.moveIn, b.moveIn)) / MAX_MOVE_IN_GAP_DAYS));
    }
    case 'lease': {
      if (a.durationMonths === undefined || b.durationMonths === undefined) return null;
      if (a.durationMonths === null || b.durationMonths === null || a.durationMonths === b.durationMonths) return 100;
      return clamp(100 - (Math.abs(a.durationMonths - b.durationMonths) / 9) * 100);
    }
    default: return null;
  }
}

const PREF_CATS = new Set<PeopleCategory>(['budget', 'location', 'moveIn', 'lease']);

export function categoryScores(a: MatchProfile, b: MatchProfile): CategoryScore<PeopleCategory>[] {
  return (Object.keys(PEOPLE_WEIGHTS) as PeopleCategory[]).map((category) => {
    const s = PREF_CATS.has(category) ? prefScore(category, a.prefs, b.prefs) : lifestyleScore(category, a.lifestyle, b.lifestyle);
    return { category, weight: PEOPLE_WEIGHTS[category], known: s !== null, score: s === null ? 50 : Math.round(s) };
  });
}

export function scorePair(a: MatchProfile, b: MatchProfile): PeopleMatch {
  const blockedBy = hardFilterPair(a, b);
  if (blockedBy) return { compatible: false, blockedBy };
  const categories = categoryScores(a, b);
  const total = categories.reduce((s, c) => s + c.weight, 0);
  const overall = Math.round(categories.reduce((s, c) => s + c.score * c.weight, 0) / total);
  return { compatible: true, overall, categories, ...explainPeople(categories, a, b), algorithmVersion: 'people-v1' };
}

export function rankPeople(
  viewer: MatchProfile,
  candidates: MatchProfile[],
  opts: { minScore?: number; limit?: number } = {},
): Array<{ id: string; match: CompatiblePeopleMatch }> {
  const { minScore = 50, limit = 50 } = opts;
  return candidates
    .filter((c) => c.id !== viewer.id)
    .map((c) => ({ id: c.id, match: scorePair(viewer, c) }))
    .filter((r): r is { id: string; match: CompatiblePeopleMatch } => r.match.compatible && r.match.overall >= minScore)
    .sort((x, y) => y.match.overall - x.match.overall || x.id.localeCompare(y.id))
    .slice(0, limit);
}
