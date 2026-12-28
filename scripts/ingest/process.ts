// Processor: listing_submissions → properties + units. Idempotent: re-running updates listings in place.
//   - classifies and rejects non-student places (with a reason kept on the submission)
//   - assigns the nearest locality, dedupes same-name places within 150 m
//   - real numbers from CSV are used as-is; OSM listings get labelled estimates
// Usage: deno run -A scripts/ingest/process.ts [--replace-demo]   (--replace-demo hides the old fake listings)
import { db, must, upsertChunks } from './db.ts';
import {
  classifyOsm, displayTitle, distanceKm, estimateUnits, genderPolicyFrom, type Kind, nearestArea, normName,
  operatorFrom, type Tier, unitRand,
} from './normalize.ts';

type Area = { id: string; name: string; lat: number; lng: number; neighbors: string[]; tier: Tier; photo_url?: string | null; photo_credit?: unknown };
const areas: Area[] = JSON.parse(await Deno.readTextFile(new URL('../../supabase/seed-data/areas.json', import.meta.url)));
const MAX_AREA_KM = 8;

// 1. Localities first (listings reference them).
await upsertChunks('areas', areas.map((a) => ({
  id: a.id, name: a.name, city: 'bengaluru', country: 'IN', lat: a.lat, lng: a.lng, neighbors: a.neighbors,
  photo_url: a.photo_url ?? null, photo_credit: a.photo_credit ?? null,
})), 'id');

if (Deno.args.includes('--replace-demo')) {
  // Expire rather than delete: chat messages may reference them, and expired rows are hidden by RLS and matching.
  must(await db.from('properties').update({ status: 'expired' }).eq('is_demo', true), 'expire demo properties');
  console.log('expired demo properties');
}

// 2. Everything staged (re-processing is cheap and keeps rules in one place).
const subs: { id: string; source: 'osm' | 'csv'; source_ref: string; payload: Record<string, unknown> }[] = [];
for (let from = 0; ; from += 1000) {
  const r = must(await db.from('listing_submissions').select('id, source, source_ref, payload').in('source', ['osm', 'csv']).range(from, from + 999), 'read submissions');
  subs.push(...(r.data as typeof subs));
  if ((r.data ?? []).length < 1000) break;
}

type Candidate = { sub: typeof subs[number]; name: string; lat: number; lng: number; kind: Kind; richness: number };
const decisions = new Map<string, { status: string; reason?: string }>();
const candidates: Candidate[] = [];
for (const s of subs) {
  if (s.source === 'osm') {
    const tags = (s.payload.tags ?? {}) as Record<string, string>;
    const c = classifyOsm(tags);
    if (!c.keep) { decisions.set(s.id, { status: 'rejected', reason: c.reason }); continue; }
    candidates.push({ sub: s, name: tags.name, lat: s.payload.lat as number, lng: s.payload.lng as number, kind: c.kind!, richness: Object.keys(tags).length });
  } else {
    const p = s.payload as Record<string, string>;
    const kind = (['pg', 'coliving', 'hostel'].includes(p.kind) ? p.kind : 'pg') as Kind;
    candidates.push({ sub: s, name: p.name, lat: Number(p.lat), lng: Number(p.lng), kind, richness: 1000 }); // own data wins dedupe
  }
}

// 3. Dedupe: same normalised name within 150 m → keep the richest record.
candidates.sort((a, b) => b.richness - a.richness);
const kept: Candidate[] = [];
for (const c of candidates) {
  const dup = kept.find((k) => normName(k.name) === normName(c.name) && distanceKm(k.lat, k.lng, c.lat, c.lng) < 0.15);
  if (dup) decisions.set(c.sub.id, { status: 'duplicate', reason: `duplicate of ${dup.sub.source_ref}` });
  else kept.push(c);
}

// 4. Build listings.
const today = new Date().toISOString().slice(0, 10);
const props: Record<string, unknown>[] = [];
const unitsByRef = new Map<string, { kind: string; ac: boolean; rent: number }[]>();
for (const c of kept) {
  const area = nearestArea(c.lat, c.lng, areas);
  if (area.km > MAX_AREA_KM) { decisions.set(c.sub.id, { status: 'rejected', reason: 'outside_coverage' }); continue; }
  const ref = c.sub.source_ref;
  const isCsv = c.sub.source === 'csv';
  const p = c.sub.payload as Record<string, string>;
  const tags = (c.sub.payload.tags ?? {}) as Record<string, string>;
  const operator = operatorFrom(c.name) ?? operatorFrom(tags.operator ?? '');
  const gender = isCsv && ['any', 'women', 'men'].includes(p.gender) ? p.gender as 'any' | 'women' | 'men' : genderPolicyFrom(c.name);
  const r = (salt: string) => unitRand(ref, salt);

  const units = isCsv
    ? (['single', 'double', 'triple'] as const).flatMap((k) => (Number(p[`${k}_rent`]) > 0 ? [{ kind: k, ac: false, rent: Number(p[`${k}_rent`]) }] : []))
    : estimateUnits({ seed: ref, tier: area.tier, kind: c.kind, operator, gender });
  if (!units.length) { decisions.set(c.sub.id, { status: 'rejected', reason: 'no_rent' }); continue; }
  const minRent = Math.min(...units.map((u) => u.rent));

  const food = isCsv && p.food ? p.food : operator || c.kind === 'coliving' ? 'both' : c.kind === 'hostel' || r('food') < 0.35 ? 'veg' : 'both';
  const depositMonths = isCsv && Number(p.deposit_months) > 0 ? Number(p.deposit_months) : operator ? 1 : r('dep') < 0.5 ? 1 : 2;
  const curfew = isCsv ? (p.curfew || null) : gender === 'women' && !operator ? (r('cur') < 0.5 ? '22:00' : '22:30') : null;
  const amenities = ['wifi', 'power_backup', 'housekeeping', 'security',
    ...(food !== 'none' ? ['meals'] : []), ...(r('wm') < 0.6 || operator ? ['washing_machine'] : []),
    ...(operator ? ['ac', 'gym'] : []), ...(r('geyser') < 0.7 ? ['geyser'] : []), ...(r('fridge') < 0.4 ? ['fridge'] : [])];
  const address = isCsv ? p.address || null
    : [tags['addr:housenumber'], tags['addr:street'], tags['addr:suburb'] ?? tags['addr:place'], tags['addr:postcode']].filter(Boolean).join(', ') || null;
  const kindLabel = c.kind === 'coliving' ? 'Co-living' : c.kind === 'hostel' ? 'Hostel' : 'PG';
  const forWho = gender === 'women' ? ' for women' : gender === 'men' ? ' for men' : '';

  props.push({
    source: c.sub.source, source_ref: ref, status: 'live', is_demo: false, verified: false,
    title: displayTitle(c.name, area.name),
    description: isCsv
      ? (p.notes || `${kindLabel}${forWho} in ${area.name}.`)
      : `${kindLabel}${forWho} in ${area.name}${operator ? `, run by ${operator}` : ''}. This place is real (from OpenStreetMap); rent and house details are Homie's estimates until the owner confirms them.`,
    listing_kind: 'pg_bed', property_type: 'pg', area_id: area.id, approx_lat: c.lat, approx_lng: c.lng,
    rent: minRent, deposit: minRent * depositMonths, deposit_months: depositMonths,
    bedrooms: 1, bathrooms: 1, furnished: true, amenities,
    house_rules: { smoking: false, pets: false, guests: gender === 'any' },
    available_from: today, min_lease_months: 3, lock_in_months: 3, notice_days: 30,
    address, operator, owner_type: operator ? 'operator' : 'unknown', gender_policy: gender,
    food, meals_per_day: food === 'none' ? 0 : operator || c.kind === 'coliving' ? 2 : 3, curfew,
    electricity: operator ? 'separate' : 'included', maintenance: null, brokerage: 0,
    rent_is_estimate: !isCsv, details_unconfirmed: !isCsv,
    source_attribution: isCsv ? 'Collected by Homie' : '© OpenStreetMap contributors (ODbL)',
    photos: [], photo_credits: [], availability_confirmed_at: isCsv ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  });
  unitsByRef.set(`${c.sub.source}|${ref}`, units);
}

// 5. Write listings, then replace each listing's units.
await upsertChunks('properties', props, 'source,source_ref');
const ids = new Map<string, string>();
for (let i = 0; i < props.length; i += 300) {
  const chunk = props.slice(i, i + 300);
  for (const src of ['osm', 'csv']) {
    const refs = chunk.filter((p) => p.source === src).map((p) => p.source_ref as string);
    if (!refs.length) continue;
    const r = must(await db.from('properties').select('id, source, source_ref').eq('source', src).in('source_ref', refs), 'read ids');
    for (const row of r.data ?? []) ids.set(`${row.source}|${row.source_ref}`, row.id);
  }
}
const propIds = [...ids.values()];
for (let i = 0; i < propIds.length; i += 300) must(await db.from('units').delete().in('property_id', propIds.slice(i, i + 300)), 'clear units');
const unitRows = [...unitsByRef].flatMap(([key, us]) => us.map((u) => ({ property_id: ids.get(key), ...u, deposit: null })));
await upsertChunks('units', unitRows, 'property_id,kind,ac');

// 6. Record what happened to every submission.
const now = new Date().toISOString();
for (const s of subs) {
  const d = decisions.get(s.id) ?? { status: 'imported' };
  const property_id = d.status === 'imported' ? ids.get(`${s.source}|${s.source_ref}`) ?? null : null;
  decisions.set(s.id, { ...d });
  (s as unknown as { row: Record<string, unknown> }).row = { id: s.id, source: s.source, source_ref: s.source_ref, payload: s.payload, status: d.status, reason: d.reason ?? null, property_id, processed_at: now };
}
await upsertChunks('listing_submissions', subs.map((s) => (s as unknown as { row: Record<string, unknown> }).row), 'id');

const tally = [...decisions.values()].reduce<Record<string, number>>((t, d) => ((t[d.status] = (t[d.status] ?? 0) + 1), t), {});
console.log(`processed ${subs.length} submissions →`, { imported: props.length, ...tally }, `units: ${unitRows.length}`);
