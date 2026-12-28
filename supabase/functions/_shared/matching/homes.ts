import { explainHome } from './explain.ts';
import type { CategoryScore, HomeCategory, HomeMatch, MatchProfile, MatchProperty } from './types.ts';
import { clamp, daysBetween, has } from './util.ts';

export const HOME_WEIGHTS: Record<HomeCategory, number> = { budget: 35, location: 25, moveIn: 20, roomType: 15, houseRules: 5 };
const MAX_OVER_BUDGET = 0.2;
const MOVE_IN_GRACE_DAYS = 15;
const MOVE_IN_MAX_LATE_DAYS = 60;

export function perPersonRent(p: MatchProperty): number {
  return p.listingKind === 'whole' ? Math.round(p.rent / Math.max(p.bedrooms, 1)) : p.rent;
}

export function scoreProperty(viewer: MatchProfile, p: MatchProperty, neighbors: Record<string, string[]>): HomeMatch {
  const pr = viewer.prefs, life = viewer.lifestyle;
  const rent = perPersonRent(p);
  const scores: Partial<Record<HomeCategory, number | null>> = {};

  // gender-restricted PGs: only block a clear mismatch (non-binary / undisclosed viewers still see them)
  if ((p.genderPolicy === 'women' && viewer.gender === 'male') || (p.genderPolicy === 'men' && viewer.gender === 'female')) {
    return { compatible: false, blockedBy: 'gender' };
  }

  // budget
  if (has(pr.budgetMax)) {
    const over = (rent - pr.budgetMax) / pr.budgetMax;
    if (over > MAX_OVER_BUDGET) return { compatible: false, blockedBy: 'budget' };
    scores.budget = over <= 0 ? 100 : clamp(100 - over * 200);
  } else scores.budget = null;

  // location
  if (pr.areas?.length) {
    if (pr.areas.includes(p.areaId)) scores.location = 100;
    else if (pr.areas.some((a) => neighbors[a]?.includes(p.areaId))) scores.location = 60;
    else return { compatible: false, blockedBy: 'location' };
  } else scores.location = null;

  // move-in
  if (has(pr.moveIn)) {
    const late = daysBetween(pr.moveIn, p.availableFrom);
    if (late > MOVE_IN_MAX_LATE_DAYS) return { compatible: false, blockedBy: 'moveIn' };
    scores.moveIn = late <= MOVE_IN_GRACE_DAYS ? 100
      : clamp(100 * (1 - (late - MOVE_IN_GRACE_DAYS) / (MOVE_IN_MAX_LATE_DAYS - MOVE_IN_GRACE_DAYS)));
  } else scores.moveIn = null;

  // room type: a whole flat with 2+ bedrooms gives each flatmate a private room
  if (pr.accommodationTypes?.length) {
    const t = pr.accommodationTypes;
    const fits = t.includes(p.propertyType) || (t.includes('private_room') && p.listingKind === 'whole' && p.bedrooms >= 2);
    scores.roomType = fits ? 100 : 0;
  } else scores.roomType = null;

  // house rules
  if (has(life.smoking) || has(life.pets)) {
    if ((life.smoking === 'smoker' || life.smoking === 'occasional') && !p.houseRules.smoking) scores.houseRules = 0;
    else if (life.pets === 'love' && !p.houseRules.pets) scores.houseRules = 50;
    else scores.houseRules = 100;
  } else scores.houseRules = null;

  const categories: CategoryScore<HomeCategory>[] = (Object.keys(HOME_WEIGHTS) as HomeCategory[]).map((category) => {
    const s = scores[category];
    return { category, weight: HOME_WEIGHTS[category], known: has(s), score: has(s) ? Math.round(s) : 50 };
  });
  const overall = Math.round(categories.reduce((s, c) => s + c.score * c.weight, 0) / 100);
  return { compatible: true, overall, perPersonRent: rent, categories, ...explainHome(categories), algorithmVersion: 'homes-v1' };
}
