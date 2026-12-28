import type { PublicProperty, PublicUnit } from '@matching/api';

import { formatINR } from './format';

/** Display helpers for listings. Pure, so the wording is tested once and reused by cards and the detail page. */

export function priceLabel(p: Pick<PublicProperty, 'rent' | 'rentIsEstimate' | 'listingKind' | 'units'>) {
  const perBed = p.listingKind === 'pg_bed';
  return { amount: formatINR(p.rent), unit: perBed ? '/bed' : '/month', prefix: perBed && p.units.length > 1 ? 'from' : null, estimate: p.rentIsEstimate };
}

const UNIT: Record<PublicUnit['kind'], string> = {
  single: 'Single room', double: 'Twin sharing', triple: 'Triple sharing', quad: 'Four sharing', dorm: 'Dorm bed', room: 'Private room', whole: 'Whole place',
};
export const unitLabel = (u: Pick<PublicUnit, 'kind' | 'ac'>) => `${UNIT[u.kind]}${u.ac ? ' · AC' : ''}`;

export const genderLabel = (g: PublicProperty['genderPolicy']) => (g === 'women' ? 'Women only' : g === 'men' ? 'Men only' : null);

export function foodLabel(food: PublicProperty['food'], meals: number | null) {
  if (!food) return null;
  if (food === 'none') return 'No food';
  const kind = food === 'veg' ? 'Veg meals' : food === 'non_veg' ? 'Non-veg meals' : 'Veg & non-veg';
  return meals ? `${kind} · ${meals}/day` : kind;
}

export function kindOfListing(p: Pick<PublicProperty, 'operator' | 'title' | 'listingKind'>) {
  if (p.listingKind !== 'pg_bed') return 'Flat';
  if (p.operator || /co-?living/i.test(p.title)) return 'Co-living';
  if (/hostel/i.test(p.title)) return 'Hostel';
  return 'PG';
}
