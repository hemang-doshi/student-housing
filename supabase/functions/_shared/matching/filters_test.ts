import { assertEquals } from 'jsr:@std/assert@1';
import { hardFilterPair } from './index.ts';
import { arjun, profile, sarah, withDealBreaker } from './_fixtures.ts';

Deno.test('budget ranges that do not overlap', () => {
  assertEquals(hardFilterPair(profile({ budget: [8000, 10000] }), profile({ budget: [12000, 15000] })), 'budget');
  assertEquals(hardFilterPair(profile({ budget: [10000, 12000] }), profile({ budget: [12000, 15000] })), null);
});

Deno.test('move-in more than 61 days apart', () => {
  assertEquals(hardFilterPair(profile({ moveIn: '2026-06-01' }), profile({ moveIn: '2026-09-01' })), 'moveIn');
  assertEquals(hardFilterPair(profile({ moveIn: '2026-06-01' }), profile({ moveIn: '2026-08-01' })), null); // 61 days
  assertEquals(hardFilterPair(profile({ moveIn: '2026-06-01' }), profile({ moveIn: '2026-08-02' })), 'moveIn');
});

Deno.test('no shared area only when both chose areas', () => {
  assertEquals(hardFilterPair(profile({ areas: ['a'] }), profile({ areas: ['b'] })), 'location');
  assertEquals(hardFilterPair(profile({ areas: [] }), profile({ areas: ['b'] })), null);
});

Deno.test('flatmate gender preference, either direction', () => {
  assertEquals(hardFilterPair(profile({ flatmateGender: 'same' }), profile({ gender: 'male' })), 'gender');
  assertEquals(hardFilterPair(profile({ gender: 'male' }), profile({ flatmateGender: 'same' })), 'gender');
  assertEquals(hardFilterPair(profile({ flatmateGender: 'same' }), profile({ flatmateGender: 'same' })), null);
});

Deno.test('deal-breakers', () => {
  assertEquals(hardFilterPair(withDealBreaker(sarah, 'smoking'), { ...arjun, lifestyle: { ...arjun.lifestyle, smoking: 'occasional' } }), 'smoking');
  assertEquals(hardFilterPair({ ...arjun, lifestyle: { ...arjun.lifestyle, smoking: 'smoker' } }, withDealBreaker(sarah, 'smoking')), 'smoking');
  assertEquals(hardFilterPair(withDealBreaker(profile({ pets: 'no' }), 'pets'), profile({ pets: 'love' })), 'pets');
  assertEquals(hardFilterPair(withDealBreaker(profile({ pets: 'no' }), 'pets'), profile({ pets: 'okay' })), null);
  assertEquals(hardFilterPair(withDealBreaker(profile({ food: 'veg' }), 'food'), profile({ food: 'non_veg' })), 'food');
  assertEquals(hardFilterPair(withDealBreaker(profile({ food: 'vegan' }), 'food'), profile({ food: 'non_veg' })), 'food');
  assertEquals(hardFilterPair(withDealBreaker(profile({ food: 'veg' }), 'food'), profile({ food: 'vegan' })), null);
  assertEquals(hardFilterPair(sarah, arjun), null);
});

Deno.test('missing answers never trigger a filter', () => {
  assertEquals(hardFilterPair(withDealBreaker(sarah, 'smoking'), { ...arjun, lifestyle: {} }), null);
  assertEquals(hardFilterPair(sarah, { ...arjun, prefs: {} }), null);
});
