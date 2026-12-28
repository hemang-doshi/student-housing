import { assert, assertEquals } from 'jsr:@std/assert@1';
import { classifyOsm, displayTitle, estimateUnits, genderPolicyFrom, nearestArea, normName, operatorFrom } from './normalize.ts';

Deno.test('keeps PGs, co-livings and private hostels; drops campus, institutional and traveller places', () => {
  assertEquals(classifyOsm({ name: 'Sri Sai Balaji PG For Girls' }).kind, 'pg');
  assertEquals(classifyOsm({ name: 'Zolo Park View', operator: 'Zolo' }).kind, 'coliving');
  assertEquals(classifyOsm({ name: 'Akshaya Ladies Hostel' }).kind, 'hostel');
  assertEquals(classifyOsm({ name: 'PES Boys Hostel' }).keep, false); // university hostel
  assertEquals(classifyOsm({ name: 'Girls Hostel 1 Entrance Gate' }).keep, false);
  assertEquals(classifyOsm({ name: 'Hostel Office' }).keep, false);
  assertEquals(classifyOsm({ name: 'Department Of Sainik Welfare and Resettlement' }).keep, false); // "settl" inside a word
  assertEquals(classifyOsm({ name: 'Lotus Guest House', tourism: 'guest_house' }).keep, false);
  assertEquals(classifyOsm({ name: 'Nilgiri Men\'s Hostel', amenity: 'university' }).keep, false);
  // campus hostels: acronym prefix or generic names
  for (const n of ['NMIT Boys Hostel', 'TISB Boys Hostel', 'Girls Hostel', 'Boys Hostel II', 'Junior Boys Hostel', 'BUC Ladies Hostel']) {
    assertEquals(classifyOsm({ name: n }).keep, false, n);
  }
  assertEquals(classifyOsm({ name: 'Janodhaya Working women\'s hostel' }).kind, 'hostel');
  assertEquals(classifyOsm({ name: 'Triveni Ladies\' Hostel' }).kind, 'hostel');
});

Deno.test('display title: real names kept, generic names get the locality', () => {
  assertEquals(displayTitle('Sri Sai Balaji PG For Girls', 'Koramangala'), 'Sri Sai Balaji PG For Girls');
  assertEquals(displayTitle('Ladies PG', 'BTM Layout'), 'Ladies PG, BTM Layout');
  assertEquals(displayTitle('PG', 'HSR Layout'), 'PG, HSR Layout');
  assertEquals(displayTitle('Stanza', 'Indiranagar'), 'Stanza Living, Indiranagar');
});

Deno.test('gender policy from the name', () => {
  assertEquals(genderPolicyFrom('Sri Sai Ganesh PG Accommodation for Ladies'), 'women');
  assertEquals(genderPolicyFrom('Janodhaya Working women\'s hostel'), 'women');
  assertEquals(genderPolicyFrom('Sri Sai Mens PG Hostel'), 'men');
  assertEquals(genderPolicyFrom('Sambhram Boys Hostel'), 'men');
  assertEquals(genderPolicyFrom('Zolo Enigma'), 'any');
});

Deno.test('operator brands are detected as whole words', () => {
  assertEquals(operatorFrom('Stanza Living Dudley House'), 'Stanza Living');
  assertEquals(operatorFrom('Colive Drava'), 'Colive');
  assertEquals(operatorFrom('Aditya Colive'), 'Colive');
  assertEquals(operatorFrom('Resettlement Office'), null);
});

Deno.test('nearest area', () => {
  const areas = [{ id: 'a', lat: 12.93, lng: 77.62 }, { id: 'b', lat: 13.0, lng: 77.57 }];
  assertEquals(nearestArea(12.931, 77.621, areas).id, 'a');
  assert(nearestArea(12.931, 77.621, areas).km < 1);
});

Deno.test('unit estimates are deterministic, inside the tier band and priced single > double > triple', () => {
  const a = estimateUnits({ seed: 'node/1', tier: 'prime', kind: 'pg', operator: null, gender: 'any' });
  const b = estimateUnits({ seed: 'node/1', tier: 'prime', kind: 'pg', operator: null, gender: 'any' });
  assertEquals(a, b);
  const byKind = Object.fromEntries(a.map((u) => [u.kind, u.rent]));
  assert(byKind.single > byKind.double && byKind.double > byKind.triple);
  for (const u of a) assertEquals(u.rent % 500, 0);
  const branded = estimateUnits({ seed: 'node/1', tier: 'prime', kind: 'coliving', operator: 'Zolo', gender: 'any' });
  assert(Math.min(...branded.map((u) => u.rent)) >= 11000);
});

Deno.test('normName strips noise for dedupe', () => {
  assertEquals(normName('Sri Sai PG  (Ladies)'), normName('sri sai p.g. ladies'));
});
