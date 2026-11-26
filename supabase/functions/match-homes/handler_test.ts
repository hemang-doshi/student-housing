import { assertEquals } from 'jsr:@std/assert@1';
import { personRow, propertyRow } from '../_shared/match/fixtures.ts';
import { rankHomesForViewer } from './handler.ts';

const viewer = personRow({ id: 'me' });
const ctx = { neighbors: { koramangala: ['btm'] }, blocked: new Set<string>(), demoMode: true };

Deno.test('ranks compatible homes, drops incompatible ones', () => {
  const homes = [
    propertyRow({ id: 'near', area_id: 'btm' }),
    propertyRow({ id: 'best', area_id: 'koramangala' }),
    propertyRow({ id: 'far', area_id: 'whitefield' }),
    propertyRow({ id: 'pricey', rent: 3 * 40000 }),
  ];
  const r = rankHomesForViewer(viewer, homes, [], ctx);
  assertEquals(r.results.map((x) => x.property.id), ['best', 'near']);
  assertEquals(r.results[0].match.perPersonRent, 15000);
});

Deno.test('filters: area, max rent per person, type', () => {
  const homes = [propertyRow({ id: 'a', area_id: 'koramangala' }), propertyRow({ id: 'b', area_id: 'btm', property_type: '2bhk', bedrooms: 2, rent: 30000 })];
  assertEquals(rankHomesForViewer(viewer, homes, [], { ...ctx, filters: { areaIds: ['btm'] } }).results.map((x) => x.property.id), ['b']);
  assertEquals(rankHomesForViewer(viewer, homes, [], { ...ctx, filters: { maxRent: 14000 } }).results.length, 0);
  assertEquals(rankHomesForViewer(viewer, homes, [], { ...ctx, filters: { types: ['3bhk'] } }).results.map((x) => x.property.id), ['a']);
});

Deno.test('lookingCount counts only compatible, visible people', () => {
  const home = propertyRow({ id: 'h' });
  const people = [
    viewer,
    personRow({ id: 'ok1' }),
    personRow({ id: 'ok2' }),
    personRow({ id: 'smoker', life: { smoking: 'smoker' } }), // house rules 0 but still compatible
    personRow({ id: 'elsewhere', prefs: { areas: ['whitefield'] } }),
    personRow({ id: 'blocked' }),
    personRow({ id: 'draft', onboarding_completed: false }),
  ];
  const v = { ...viewer, lifestyle: { ...viewer.lifestyle!, deal_breakers: { smoking: true } } };
  const r = rankHomesForViewer(v, [home], people, { ...ctx, blocked: new Set(['blocked']) });
  assertEquals(r.results[0].lookingCount, 2);
});

Deno.test('demo homes hidden when demo mode is off', () => {
  const homes = [propertyRow({ id: 'demo', is_demo: true }), propertyRow({ id: 'real' })];
  assertEquals(rankHomesForViewer(viewer, homes, [], { ...ctx, demoMode: false }).results.map((x) => x.property.id), ['real']);
});
