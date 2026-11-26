import { assert, assertEquals } from 'jsr:@std/assert@1';
import { scorePair } from './index.ts';
import { arjun, profile, sarah } from './_fixtures.ts';

Deno.test('reasons: ✓ lines for scores ≥ 80, best first, at most 5', () => {
  const m = scorePair(sarah, arjun);
  assert(m.compatible);
  assert(m.reasons.length <= 5);
  assert(m.reasons.includes('Both night owls'));
  assert(m.reasons.includes('Similar budgets'));
  assertEquals(m.warnings, []);
});

Deno.test('warnings: ⚠ lines for scores under 50, worded from the viewer side', () => {
  const m = scorePair(profile({ guests: 'never' }), profile({ guests: 'often' }));
  assert(m.compatible);
  assert(m.warnings.includes('You prefer fewer guests'));
});

Deno.test('summary sentence', () => {
  const m = scorePair(sarah, arjun);
  assert(m.compatible);
  assertEquals(m.summary, 'You both prefer a clean, social home and have similar budgets.');
  const low = scorePair(profile({ cleanliness: 5, social: 'private', budget: [10000, 20000] }), profile({ cleanliness: 1, social: 'very_social', budget: [19000, 30000] }));
  assert(low.compatible);
  assertEquals(low.summary, 'You share some lifestyle preferences.');
});
