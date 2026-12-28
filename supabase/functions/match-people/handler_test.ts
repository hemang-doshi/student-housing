import { assert, assertEquals } from 'jsr:@std/assert@1';
import { personRow, propertyRow } from '../_shared/match/fixtures.ts';
import { rankPeopleForViewer } from './handler.ts';

const viewer = personRow({ id: 'me' });
const base = { swiped: new Set<string>(), blocked: new Set<string>(), demoMode: true, neighbors: {} };

Deno.test('excludes self, swiped, blocked, un-onboarded', () => {
  const rows = [viewer, personRow({ id: 'swiped' }), personRow({ id: 'blocked' }), personRow({ id: 'new', onboarding_completed: false }), personRow({ id: 'ok' })];
  const r = rankPeopleForViewer(viewer, rows, { ...base, swiped: new Set(['swiped']), blocked: new Set(['blocked']) });
  assertEquals(r.results.map((x) => x.person.id), ['ok']);
  assertEquals(r.count, 1);
});

Deno.test('demo rows hidden when demo mode is off', () => {
  const rows = [personRow({ id: 'demo', is_demo: true }), personRow({ id: 'real' })];
  assertEquals(rankPeopleForViewer(viewer, rows, { ...base, demoMode: false }).results.map((x) => x.person.id), ['real']);
  assertEquals(rankPeopleForViewer(viewer, rows, base).count, 2);
});

Deno.test('sorted by overall, descending', () => {
  const rows = [
    personRow({ id: 'meh', life: { cleanliness: 1, sleep: 'early', social: 'very_social' } }),
    personRow({ id: 'great' }),
  ];
  const r = rankPeopleForViewer(viewer, rows, base);
  assertEquals(r.results.map((x) => x.person.id), ['great', 'meh']);
  assert(r.results[0].match.overall >= r.results[1].match.overall);
});

Deno.test('public person never leaks contact details or dob', () => {
  const p = rankPeopleForViewer(viewer, [personRow({ id: 'x' })], base).results[0].person;
  for (const k of ['dob', 'email', 'phone']) assertEquals(Object.keys(p).includes(k), false);
  assertEquals(p.age > 18, true);
  assertEquals(p.universityName, 'Christ University');
  assert(p.chips.includes('🌙 Night owl'));
});

Deno.test('propertyId keeps only people whose preferences fit that home', () => {
  const home = propertyRow({ area_id: 'koramangala', rent: 45000, bedrooms: 3 });
  const rows = [personRow({ id: 'fits' }), personRow({ id: 'too-cheap', prefs: { budget_min: 5000, budget_max: 8000 } })];
  const r = rankPeopleForViewer({ ...viewer, preferences: { ...viewer.preferences!, budget_min: 5000, budget_max: 20000 } }, rows, { ...base, property: home });
  assertEquals(r.results.map((x) => x.person.id), ['fits']);
});

Deno.test('includePassed brings back people you passed, never people you liked', () => {
  const rows = [personRow({ id: 'liked' }), personRow({ id: 'passed' }), personRow({ id: 'fresh' })];
  const ctx = { ...base, swiped: new Set(['liked', 'passed']), passed: new Set(['passed']) };
  assertEquals(rankPeopleForViewer(viewer, rows, ctx).results.map((x) => x.person.id), ['fresh']);
  assertEquals(rankPeopleForViewer(viewer, rows, { ...ctx, includePassed: true }).results.map((x) => x.person.id).sort(), ['fresh', 'passed']);
});
