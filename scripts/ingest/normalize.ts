/**
 * Pure normalisation for listing ingestion: decide what to keep, classify it, and fill in estimates.
 * No I/O here so every rule is unit-tested (normalize_test.ts).
 */

export type Kind = 'pg' | 'coliving' | 'hostel';
export type Tier = 'prime' | 'mid' | 'budget';
export type Gender = 'any' | 'women' | 'men';
export type OsmTags = Record<string, string>;

const OPERATORS: [RegExp, string][] = [
  [/\bstanza\b/i, 'Stanza Living'], [/\bzolo\b/i, 'Zolo'], [/\bcolive\b/i, 'Colive'], [/\bsettl\b/i, 'Settl'],
  [/\bisthara\b/i, 'Isthara'], [/\bhousr\b/i, 'Housr'], [/\byour-?space\b/i, 'Your-Space'], [/\bcoho\b/i, 'CoHo'],
];

/** Campus, institutional and non-residential places that happen to have "hostel" in the name. */
const INSTITUTIONAL = /\b(university|college|institute|iisc|iim|nlsiu|campus|school|hospital|medical|nursing|engineering|polytechnic|pes|rvce|bms|msrit|christ|jain|dayananda|acharya|amrita|block|office|gate|entrance|mess|canteen|department|govt|government|bbmp|police|railway|military|army|air force|trust|sangha|samaja|mutt|math|ashram|ymca|ywca|mvit|kcds|unit \d+)\b/i;

export function operatorFrom(name: string): string | null {
  for (const [re, label] of OPERATORS) if (re.test(name)) return label;
  return null;
}

export function genderPolicyFrom(name: string): Gender {
  if (/\b(ladies|ladies'|girls|women|women's|womens|female)\b/i.test(name)) return 'women';
  if (/\b(gents|boys|men|men's|mens|male)\b/i.test(name)) return 'men';
  return 'any';
}

export function classifyOsm(tags: OsmTags): { keep: boolean; kind?: Kind; reason?: string } {
  const name = (tags.name ?? '').trim();
  if (!name) return { keep: false, reason: 'no_name' };
  if (tags.amenity === 'university' || tags.amenity === 'college' || tags.amenity === 'school') return { keep: false, reason: 'institutional' };
  const operator = operatorFrom(name) ?? operatorFrom(tags.operator ?? '');
  if (operator || /\bco-?living\b/i.test(name)) return { keep: true, kind: 'coliving' };
  if (INSTITUTIONAL.test(name)) return { keep: false, reason: 'institutional' };
  if (/\b(p\.?\s?g\.?|paying\s+guests?)\b/i.test(name)) return { keep: true, kind: 'pg' };
  if (/\bhostel\b/i.test(name)) {
    // Private hostels advertise "Ladies" / "Working women's" / "Gents"; campus ones are acronym-prefixed or generic.
    const campusy = /^[A-Z]{2,6}\b/.test(name) || /^(junior |senior )?(boys|girls|ladies|gents|men'?s|women'?s) hostel\b/i.test(name);
    if (!campusy && /\b(ladies'?|gents|working women'?s|women'?s|men'?s)\b/i.test(name)) return { keep: true, kind: 'hostel' };
    return { keep: false, reason: campusy ? 'institutional' : 'traveller_hostel' };
  }
  if (tags.tourism === 'hostel') return { keep: false, reason: 'traveller_hostel' };
  return { keep: false, reason: 'not_student_housing' };
}

export function normName(name: string): string {
  return name.toLowerCase().replace(/p\.\s*g\.?/g, 'pg').replace(/[^a-z0-9]+/g, ' ').trim();
}

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const dx = (aLng - bLng) * 111.32 * Math.cos(((aLat + bLat) / 2) * Math.PI / 180);
  const dy = (aLat - bLat) * 110.57;
  return Math.hypot(dx, dy);
}

export function nearestArea<A extends { id: string; lat: number; lng: number }>(lat: number, lng: number, areas: A[]): A & { km: number } {
  let best = areas[0], km = Infinity;
  for (const a of areas) {
    const d = distanceKm(lat, lng, a.lat, a.lng);
    if (d < km) { best = a; km = d; }
  }
  return { ...best, km };
}

/** Deterministic 0..1 from a string, so re-running the import gives the same estimates. */
export function unitRand(seed: string, salt = ''): number {
  let h = 2166136261;
  for (const ch of seed + '|' + salt) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}

/** ₹ per bed per month, by locality tier. Indicative 2026 ranges from listing-site guides (see docs/plans). */
export const BANDS: Record<Tier, Record<'single' | 'double' | 'triple', [number, number]>> = {
  prime: { single: [16000, 24000], double: [11000, 15500], triple: [8500, 12000] },
  mid: { single: [12000, 18000], double: [8500, 12500], triple: [7000, 10000] },
  budget: { single: [9000, 14000], double: [7000, 10000], triple: [5500, 8000] },
};

const round500 = (n: number) => Math.round(n / 500) * 500;

export interface UnitEstimate { kind: 'single' | 'double' | 'triple'; ac: boolean; rent: number }

export function estimateUnits(o: { seed: string; tier: Tier; kind: Kind; operator: string | null; gender: Gender }): UnitEstimate[] {
  const premium = o.operator ? 1.25 : o.kind === 'coliving' ? 1.15 : 1;
  const kinds: UnitEstimate['kind'][] = o.operator || o.kind === 'coliving' ? ['single', 'double'] : o.kind === 'hostel' ? ['double', 'triple'] : ['single', 'double', 'triple'];
  const pos = unitRand(o.seed, 'band'); // the same relative position in every band keeps single > double > triple
  return kinds.map((k) => {
    const [lo, hi] = BANDS[o.tier][k];
    return { kind: k, ac: Boolean(o.operator) && k === 'single', rent: round500((lo + (hi - lo) * pos) * premium) };
  });
}

const GENERIC = /^((ladies|gents|boys|girls|mens|womens|men's|women's)\s+)?(pg|p\.g\.?|paying guest|hostel|co-?living)(\s+(for\s+)?(ladies|gents|boys|girls|men|women))?$/i;

/** Real names are kept as-is; generic ones ("Ladies PG") get the locality so the feed isn't full of identical titles. */
export function displayTitle(name: string, areaName: string): string {
  const n = name.trim().replace(/\s+/g, ' ');
  if (/^stanza$/i.test(n)) return `Stanza Living, ${areaName}`;
  if (/^zolo$/i.test(n)) return `Zolo, ${areaName}`;
  if (GENERIC.test(n)) return `${n}, ${areaName}`;
  return n;
}
