import { assert, assertEquals } from 'jsr:@std/assert@1';
import { rankPeople, scorePair } from './index.ts';
import { arjun, profile, sarah } from './_fixtures.ts';

const cat = (m: ReturnType<typeof scorePair>, c: string) => {
  assert(m.compatible);
  return m.categories.find((x) => x.category === c)!;
};

Deno.test('sarah × arjun: weighted overall from the spec weights', () => {
  const m = scorePair(sarah, arjun);
  assert(m.compatible);
  // all 100 except cleanliness 75 (w10) and pets 80 (w3) → (10000 − 250 − 60) / 100 = 96.9
  assertEquals(m.overall, 97);
  assertEquals(cat(m, 'cleanliness').score, 75);
  assertEquals(cat(m, 'pets').score, 80);
  assertEquals(m.categories.reduce((s, c) => s + c.weight, 0), 100);
  assertEquals(m.algorithmVersion, 'people-v1');
});

Deno.test('score is symmetric', () => {
  const a = scorePair(sarah, arjun), b = scorePair(arjun, sarah);
  assert(a.compatible && b.compatible);
  assertEquals(a.overall, b.overall);
});

Deno.test('weights per category', () => {
  const m = scorePair(sarah, arjun);
  assert(m.compatible);
  const w = Object.fromEntries(m.categories.map((c) => [c.category, c.weight]));
  assertEquals(w, { budget: 15, location: 15, moveIn: 10, lease: 5, cleanliness: 10, sleep: 10, noise: 8, social: 8,
    guests: 5, smoking: 7, pets: 3, food: 2, personality: 2 });
});

Deno.test('sleep, smoking, pets, food, personality tables', () => {
  assertEquals(cat(scorePair(profile({ sleep: 'early' }), profile({ sleep: 'night' })), 'sleep').score, 30);
  assertEquals(cat(scorePair(profile({ sleep: 'normal' }), profile({ sleep: 'night' })), 'sleep').score, 65);
  assertEquals(cat(scorePair(profile({ smoking: 'non' }), profile({ smoking: 'occasional' })), 'smoking').score, 40);
  assertEquals(cat(scorePair(profile({ smoking: 'non' }), profile({ smoking: 'smoker' })), 'smoking').score, 0);
  assertEquals(cat(scorePair(profile({ smoking: 'occasional' }), profile({ smoking: 'smoker' })), 'smoking').score, 70);
  assertEquals(cat(scorePair(profile({ pets: 'okay' }), profile({ pets: 'no' })), 'pets').score, 60);
  assertEquals(cat(scorePair(profile({ pets: 'love' }), profile({ pets: 'no' })), 'pets').score, 20);
  assertEquals(cat(scorePair(profile({ food: 'veg' }), profile({ food: 'vegan' })), 'food').score, 80);
  assertEquals(cat(scorePair(profile({ food: 'veg' }), profile({ food: 'non_veg' })), 'food').score, 40);
  assertEquals(cat(scorePair(profile({ food: 'vegan' }), profile({ food: 'non_veg' })), 'food').score, 30);
  assertEquals(cat(scorePair(profile({ food: 'no_pref' }), profile({ food: 'non_veg' })), 'food').score, 100);
  assertEquals(cat(scorePair(profile({ personality: 'quiet_space' }), profile({ personality: 'hang_out' })), 'personality').score, 30);
  assertEquals(cat(scorePair(profile({ personality: 'balance' }), profile({ personality: 'hang_out' })), 'personality').score, 70);
});

Deno.test('ordinal scales', () => {
  assertEquals(cat(scorePair(profile({ cleanliness: 5 }), profile({ cleanliness: 1 })), 'cleanliness').score, 0);
  assertEquals(cat(scorePair(profile({ noise: 'quiet' }), profile({ noise: 'moderate' })), 'noise').score, 50);
  assertEquals(cat(scorePair(profile({ guests: 'never' }), profile({ guests: 'often' })), 'guests').score, 0);
});

Deno.test('budget, location, move-in, lease', () => {
  assertEquals(cat(scorePair(profile({ budget: [10000, 20000] }), profile({ budget: [15000, 25000] })), 'budget').score, 50);
  assertEquals(cat(scorePair(profile({ areas: ['a', 'b'] }), profile({ areas: ['b', 'c', 'd'] })), 'location').score, 50);
  assertEquals(cat(scorePair(profile({ moveIn: '2026-07-01' }), profile({ moveIn: '2026-07-31' })), 'moveIn').score, 100); // same month
  assertEquals(cat(scorePair(profile({ moveIn: '2026-06-20' }), profile({ moveIn: '2026-07-20' })), 'moveIn').score, 51); // 30 days
  assertEquals(cat(scorePair(profile({ duration: 3 }), profile({ duration: 12 })), 'lease').score, 0);
  assertEquals(cat(scorePair(profile({ duration: null }), profile({ duration: 3 })), 'lease').score, 100);
});

Deno.test('Review Focus 1: missing lifestyle and preferences score a neutral 50, never NaN, no reasons', () => {
  const blank = { ...arjun, lifestyle: {} };
  const m = scorePair(sarah, blank);
  assert(m.compatible);
  assert(Number.isFinite(m.overall));
  const c = cat(m, 'cleanliness');
  assertEquals([c.score, c.known], [50, false]);
  assert(!m.reasons.some((r) => r.toLowerCase().includes('clean')));
  assert(!m.warnings.some((r) => r.toLowerCase().includes('clean')));

  const noPrefs = { ...arjun, prefs: {} };
  const p = scorePair(sarah, noPrefs);
  assert(p.compatible);
  assert(Number.isFinite(p.overall));
  assertEquals(cat(p, 'budget').known, false);
});

Deno.test('Review Focus 2: zero-width budget range inside the other range scores 100', () => {
  assertEquals(cat(scorePair(profile({ budget: [15000, 15000] }), profile({ budget: [12000, 18000] })), 'budget').score, 100);
  assertEquals(cat(scorePair(profile({ budget: [15000, 15000] }), profile({ budget: [15000, 15000] })), 'budget').score, 100);
});

Deno.test('rankPeople: filters, min score, order, limit', () => {
  const smoker = profile({ id: 'zz-smoker', smoking: 'smoker', dealBreakers: {} });
  const viewer = { ...sarah, lifestyle: { ...sarah.lifestyle, dealBreakers: { smoking: true } } };
  const far = profile({ id: 'far', moveIn: '2027-01-01' });
  const ranked = rankPeople(viewer, [far, smoker, arjun, profile({ id: 'b' }), profile({ id: 'a' })]);
  assertEquals(ranked.map((r) => r.id).includes('zz-smoker'), false);
  assertEquals(ranked.map((r) => r.id).includes('far'), false);
  assertEquals(ranked[0].id, 'arjun');
  const ids = ranked.map((r) => r.id);
  assertEquals(ids.indexOf('a') < ids.indexOf('b'), true); // tie → by id
  assertEquals(rankPeople(viewer, [arjun, profile({ id: 'a' })], { limit: 1 }).length, 1);
  assertEquals(rankPeople(viewer, [arjun], { minScore: 99 }).length, 0);
});
