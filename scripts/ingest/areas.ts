// Builds supabase/seed-data/areas.json: the original 14 localities plus every OSM suburb that has student housing.
// Usage: deno run -A scripts/ingest/areas.ts
import { BENGALURU_BBOX, coords, overpass } from './overpass.ts';
import { classifyOsm, distanceKm, nearestArea } from './normalize.ts';

const FILE = new URL('../../supabase/seed-data/areas.json', import.meta.url);
type Area = { id: string; name: string; lat: number; lng: number; neighbors: string[]; tier?: string; photo_url?: string | null; photo_credit?: unknown };
const existing: Area[] = JSON.parse(await Deno.readTextFile(FILE));

const PRETTY: Record<string, string> = {
  Bellanduru: 'Bellandur', Yeswanthpur: 'Yeshwanthpur', Sahakaranagara: 'Sahakar Nagar', Malleswaram: 'Malleshwaram',
  'C V Raman Nagar': 'CV Raman Nagar', Halasuru: 'Ulsoor (Halasuru)', 'Pattanduru Agrahara': 'Pattandur Agrahara (ITPL)',
  'Hunasamaranahalli': 'Hunasamaranahalli (Airport Rd)', 'Jnana Bharathi': 'Jnana Bharathi (Nagarbhavi)',
};
const PRIME = new Set(['koramangala', 'indiranagar', 'hsr', 'bellandur', 'ulsoor_halasuru', 'richmond_town', 'shanti_nagar', 'vasanth_nagar']);
const BUDGET = new Set(['kengeri', 'rr_nagar', 'yelahanka', 'hosur_road']);
const slug = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, '').trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

const [suburbs, listings] = await Promise.all([
  overpass(`[out:json][timeout:120][bbox:${BENGALURU_BBOX}];node["place"="suburb"]["name"];out;`),
  overpass(`[out:json][timeout:180][bbox:${BENGALURU_BBOX}];(nwr["name"~"PG|Paying Guest|Co-?living|Coliving|Hostel|Stanza|Zolo|Colive|Settl|Isthara|Housr",i];nwr["tourism"="hostel"];);out center tags;`),
]);
const pts = listings.elements.filter((e) => classifyOsm(e.tags ?? {}).keep).map(coords).filter((p): p is { lat: number; lng: number } => p.lat !== undefined && p.lng !== undefined);
const subs = suburbs.elements.map((e) => ({ id: slug(PRETTY[e.tags!.name] ?? e.tags!.name), name: PRETTY[e.tags!.name] ?? e.tags!.name, lat: e.lat!, lng: e.lon! }));
const counts = new Map<string, number>();
for (const p of pts) { const s = nearestArea(p.lat, p.lng, subs); counts.set(s.id, (counts.get(s.id) ?? 0) + 1); }

const areas: Area[] = existing.map((a) => ({ ...a }));
for (const s of subs) {
  if ((counts.get(s.id) ?? 0) < 2) continue;
  if (areas.some((a) => a.id === s.id || distanceKm(a.lat, a.lng, s.lat, s.lng) < 2.2)) continue;
  areas.push({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, neighbors: [] });
}
// Well-known student localities that OSM tags as quarters rather than suburbs.
const MANUAL: Area[] = [
  { id: 'basavanagudi', name: 'Basavanagudi', lat: 12.9406, lng: 77.5738, neighbors: [] },
  { id: 'jp_nagar', name: 'JP Nagar', lat: 12.9063, lng: 77.5857, neighbors: [] },
  { id: 'shivajinagar', name: 'Shivajinagar / MG Road', lat: 12.9857, lng: 77.6057, neighbors: [] },
];
for (const m of MANUAL) if (!areas.some((a) => a.id === m.id || distanceKm(a.lat, a.lng, m.lat, m.lng) < 2.2)) areas.push(m);
const CENTRE = { lat: 12.9756, lng: 77.6066 }; // MG Road
for (const a of areas) {
  const near = areas.filter((b) => b.id !== a.id).map((b) => ({ id: b.id, km: distanceKm(a.lat, a.lng, b.lat, b.lng) })).sort((x, y) => x.km - y.km);
  a.neighbors = [...new Set([...a.neighbors.filter((n) => areas.some((b) => b.id === n)), ...near.filter((n) => n.km <= 5).map((n) => n.id), ...near.slice(0, 2).map((n) => n.id)])];
  a.tier = PRIME.has(a.id) ? 'prime' : BUDGET.has(a.id) || distanceKm(a.lat, a.lng, CENTRE.lat, CENTRE.lng) > 13 ? 'budget' : 'mid';
}
await Deno.writeTextFile(FILE, JSON.stringify(areas, null, 1) + '\n');
console.log(`areas: ${existing.length} → ${areas.length}`, areas.slice(existing.length).map((a) => a.name).join(', '));
