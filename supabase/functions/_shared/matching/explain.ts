import type { CategoryScore, HomeCategory, MatchProfile, PeopleCategory } from './types.ts';

const REASON_MIN = 80;
const WARNING_MAX = 50;
const MAX_REASONS = 5;
const SUMMARY_MIN = 70;

function peopleReason(c: PeopleCategory, a: MatchProfile, b: MatchProfile): string {
  const la = a.lifestyle, lb = b.lifestyle;
  switch (c) {
    case 'budget': return 'Similar budgets';
    case 'location': return 'Same preferred area';
    case 'moveIn': return 'Similar move-in dates';
    case 'lease': return 'Similar lease length';
    case 'cleanliness': return 'Similar cleanliness standards';
    case 'sleep':
      if (la.sleep === 'night' && lb.sleep === 'night') return 'Both night owls';
      if (la.sleep === 'early' && lb.sleep === 'early') return 'Both early sleepers';
      return 'Similar sleep schedules';
    case 'noise': return 'Similar noise preferences';
    case 'social': return 'Similar social style';
    case 'guests': return 'Similar views on guests';
    case 'smoking': return la.smoking === 'non' && lb.smoking === 'non' ? 'Both non-smokers' : 'Compatible on smoking';
    case 'pets': return 'Compatible on pets';
    case 'food': return 'Compatible food habits';
    case 'personality': return 'Similar personality';
  }
}

const ORDER: Record<string, readonly string[]> = {
  cleanliness: ['1', '2', '3', '4', '5'],
  noise: ['quiet', 'moderate', 'social'],
  social: ['private', 'balanced', 'very_social'],
  guests: ['never', 'sometimes', 'often'],
};
/** −1 when the viewer's answer is lower on the scale, 1 when higher, 0 otherwise. */
function side(c: string, a: MatchProfile, b: MatchProfile): number {
  const la = a.lifestyle as Record<string, unknown>, lb = b.lifestyle as Record<string, unknown>;
  const o = ORDER[c];
  return Math.sign(o.indexOf(String(la[c])) - o.indexOf(String(lb[c])));
}

function peopleWarning(c: PeopleCategory, a: MatchProfile, b: MatchProfile): string {
  switch (c) {
    case 'budget': return 'Your budgets only partly overlap';
    case 'location': return 'Few preferred areas in common';
    case 'moveIn': return 'Move-in dates are far apart';
    case 'lease': return 'Different lease lengths';
    case 'cleanliness': return side(c, a, b) > 0 ? 'You like a tidier home than they do' : 'They like a tidier home than you do';
    case 'sleep': return 'Different sleep schedules';
    case 'noise': return side(c, a, b) < 0 ? 'You prefer a quieter home' : 'You prefer a livelier home';
    case 'social': return side(c, a, b) < 0 ? 'You are more private than they are' : 'You are more social than they are';
    case 'guests': return side(c, a, b) < 0 ? 'You prefer fewer guests' : 'You prefer more guests';
    case 'smoking': return 'Different smoking habits';
    case 'pets': return 'Different views on pets';
    case 'food': return 'Different food habits';
    case 'personality': return 'Different ideas of home life';
  }
}

function ranked<C extends string>(cats: CategoryScore<C>[]) {
  return [...cats].filter((c) => c.known).sort((x, y) => y.score - x.score || y.weight - x.weight);
}

export function explainPeople(cats: CategoryScore<PeopleCategory>[], a: MatchProfile, b: MatchProfile) {
  const known = ranked(cats);
  const reasons = known.filter((c) => c.score >= REASON_MIN).slice(0, MAX_REASONS).map((c) => peopleReason(c.category, a, b));
  const warnings = known.filter((c) => c.score < WARNING_MAX).reverse().map((c) => peopleWarning(c.category, a, b));
  return { reasons, warnings, summary: summary(cats, a) };
}

function summary(cats: CategoryScore<PeopleCategory>[], a: MatchProfile): string {
  const s = (c: PeopleCategory) => cats.find((x) => x.category === c)!;
  const good = (c: PeopleCategory, min = REASON_MIN) => s(c).known && s(c).score >= min;
  const budget = good('budget');
  // Lifestyle wording is looser than a ✓ line: 5/5 vs 4/5 cleanliness still reads as "both clean".
  if (good('cleanliness', SUMMARY_MIN) && good('social', SUMMARY_MIN)) {
    const clean = (a.lifestyle.cleanliness ?? 3) >= 4 ? 'clean' : a.lifestyle.cleanliness === 3 ? 'reasonably tidy' : 'relaxed';
    const social = a.lifestyle.social === 'very_social' ? 'social' : a.lifestyle.social === 'private' ? 'quiet' : 'balanced';
    return `You both prefer a ${clean}, ${social} home${budget ? ' and have similar budgets' : ''}.`;
  }
  if (budget) return 'You have similar budgets and some lifestyle preferences in common.';
  return 'You share some lifestyle preferences.';
}

const HOME_REASON: Record<HomeCategory, string> = {
  budget: 'Within your budget',
  location: 'In your preferred area',
  moveIn: 'Available by your move-in date',
  roomType: 'Matches your room requirement',
  houseRules: 'House rules fit your lifestyle',
};
const HOME_WARNING: Record<HomeCategory, string> = {
  budget: 'Above your budget',
  location: 'Outside your preferred areas',
  moveIn: 'Available after your move-in date',
  roomType: 'Not the room type you picked',
  houseRules: 'House rules may not suit you',
};

export function explainHome(cats: CategoryScore<HomeCategory>[]) {
  const known = ranked(cats);
  return {
    reasons: known.filter((c) => c.score >= REASON_MIN).slice(0, MAX_REASONS).map((c) => HOME_REASON[c.category]),
    warnings: known.filter((c) => c.score < WARNING_MAX).reverse().map((c) => HOME_WARNING[c.category]),
  };
}
