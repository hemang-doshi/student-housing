import type { PersonRow, PropertyRow } from './rows.ts';

let n = 0;
export function personRow(o: Partial<PersonRow> & { prefs?: Partial<NonNullable<PersonRow['preferences']>>; life?: Partial<NonNullable<PersonRow['lifestyle']>> } = {}): PersonRow {
  const { prefs, life, ...rest } = o;
  const id = rest.id ?? `p${String(++n).padStart(3, '0')}`;
  return {
    id, first_name: 'Test', dob: '2004-01-01', gender: 'female', photo_url: null, university_id: 'christ', course: 'BCom', bio: null,
    onboarding_completed: true, is_demo: false, university_verified: false, identity_verified: false, phone_verified: false,
    email: 'secret@example.com', phone: '+910000000000',
    universities: { name: 'Christ University' },
    preferences: { budget_min: 15000, budget_max: 20000, areas: ['koramangala'], move_in: '2026-07-01', duration_months: 12,
      accommodation_types: ['private_room'], flatmate_gender: 'any', ...prefs },
    lifestyle: { cleanliness: 4, sleep: 'night', noise: 'moderate', social: 'balanced', guests: 'sometimes', smoking: 'non',
      food: 'no_pref', pets: 'okay', study: 'normal', personality: 'balance', deal_breakers: {}, ...life },
    ...rest,
  };
}

export function propertyRow(o: Partial<PropertyRow> = {}): PropertyRow {
  return {
    id: o.id ?? `prop-${++n}`, title: '3BHK in Koramangala', description: null, listing_kind: 'whole', property_type: '3bhk',
    area_id: 'koramangala', approx_lat: 12.93, approx_lng: 77.62, rent: 45000, deposit: 90000, bedrooms: 3, bathrooms: 2,
    furnished: true, amenities: ['wifi'], house_rules: { smoking: false, pets: true, guests: true }, available_from: '2026-07-01',
    min_lease_months: 11, photos: [], verified: true, is_demo: false, ...o,
  };
}
