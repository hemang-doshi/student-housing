import { assert, assertEquals } from 'jsr:@std/assert@1';
import { perPersonRent, scoreProperty } from './index.ts';
import { flat, flatIn, profile, sarah } from './_fixtures.ts';
import type { HomeMatch } from './types.ts';

const nb = { koramangala: ['btm'] };
const cat = (m: HomeMatch, c: string) => {
  assert(m.compatible);
  return m.categories.find((x) => x.category === c)!;
};

Deno.test('Review Focus 5: per-person rent, studios never divide by zero', () => {
  assertEquals(perPersonRent({ ...flat, listingKind: 'whole', bedrooms: 0, rent: 22000 }), 22000);
  assertEquals(perPersonRent({ ...flat, listingKind: 'whole', bedrooms: 3, rent: 45000 }), 15000);
  assertEquals(perPersonRent({ ...flat, listingKind: 'room', bedrooms: 3, rent: 18000 }), 18000);
  assertEquals(perPersonRent({ ...flat, listingKind: 'pg_bed', bedrooms: 1, rent: 9000 }), 9000);
});

Deno.test('budget fit and the 20% hard filter', () => {
  assertEquals(scoreProperty(sarah, { ...flat, rent: 3 * 25000 }, nb).compatible, false); // 25% over max
  assertEquals(cat(scoreProperty(sarah, { ...flat, rent: 3 * 22000 }, nb), 'budget').score, 80); // 10% over
  assertEquals(cat(scoreProperty(sarah, { ...flat, rent: 3 * 12000 }, nb), 'budget').score, 100); // under min
});

Deno.test('location: chosen 100, neighbour 60, elsewhere filtered, no areas unknown', () => {
  assertEquals(cat(scoreProperty(sarah, flat, nb), 'location').score, 100);
  assertEquals(cat(scoreProperty(sarah, flatIn('btm'), nb), 'location').score, 60);
  const far = scoreProperty(sarah, flatIn('whitefield'), nb);
  assertEquals(far.compatible ? null : far.blockedBy, 'location');
  const anyArea = profile({ areas: [] });
  assertEquals(cat(scoreProperty(anyArea, flatIn('whitefield'), nb), 'location').known, false);
});

Deno.test('move-in window', () => {
  assertEquals(cat(scoreProperty(sarah, { ...flat, availableFrom: '2026-07-16' }, nb), 'moveIn').score, 100);
  assertEquals(cat(scoreProperty(sarah, { ...flat, availableFrom: '2026-07-20' }, nb), 'moveIn').score, 91);
  const late = scoreProperty(sarah, { ...flat, availableFrom: '2026-09-10' }, nb);
  assertEquals(late.compatible ? null : late.blockedBy, 'moveIn');
});

Deno.test('room type and house rules', () => {
  // private room wanted, a whole 3BHK shared with flatmates fits
  assertEquals(cat(scoreProperty(sarah, flat, nb), 'roomType').score, 100);
  assertEquals(cat(scoreProperty(sarah, { ...flat, propertyType: 'studio', bedrooms: 0, rent: 18000 }, nb), 'roomType').score, 0);
  const smoker = profile({ areas: ['koramangala'], smoking: 'smoker' });
  assertEquals(cat(scoreProperty(smoker, flat, nb), 'houseRules').score, 0);
  assertEquals(cat(scoreProperty(sarah, { ...flat, houseRules: { smoking: false, pets: false, guests: true } }, nb), 'houseRules').score, 50);
});

Deno.test('weights, overall and version', () => {
  const m = scoreProperty(sarah, flat, nb);
  assert(m.compatible);
  assertEquals(m.perPersonRent, 15000);
  assertEquals(m.overall, 100);
  assertEquals(m.algorithmVersion, 'homes-v1');
  assertEquals(Object.fromEntries(m.categories.map((c) => [c.category, c.weight])),
    { budget: 35, location: 25, moveIn: 20, roomType: 15, houseRules: 5 });
  assert(m.reasons.includes('Within your budget'));
});

Deno.test('women-only and men-only listings are hard-filtered by the viewer\'s gender', () => {
  const pg = { ...flat, listingKind: 'pg_bed' as const, propertyType: 'pg' as const, bedrooms: 1, rent: 12000 };
  const woman = { ...sarah, gender: 'female' as const }, man = { ...sarah, gender: 'male' as const };
  assertEquals(scoreProperty(man, { ...pg, genderPolicy: 'women' }, nb), { compatible: false, blockedBy: 'gender' });
  assertEquals(scoreProperty(woman, { ...pg, genderPolicy: 'women' }, nb).compatible, true);
  assertEquals(scoreProperty(woman, { ...pg, genderPolicy: 'men' }, nb), { compatible: false, blockedBy: 'gender' });
  assertEquals(scoreProperty(man, { ...pg, genderPolicy: 'any' }, nb).compatible, true);
  assertEquals(scoreProperty(man, pg, nb).compatible, true); // no policy recorded = open to all
});
