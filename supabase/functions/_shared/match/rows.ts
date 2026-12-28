import type { AccommodationType, Gender, LifestyleAnswers, MatchProfile, MatchProperty, Preferences } from '../matching/types.ts';

/** profiles row joined with preferences, lifestyle and university name (service-role read). */
export interface PersonRow {
  id: string;
  first_name: string | null;
  dob: string | null;
  gender: Gender | null;
  photo_url: string | null;
  university_id: string | null;
  course: string | null;
  bio: string | null;
  onboarding_completed: boolean;
  is_demo: boolean;
  university_verified: boolean;
  identity_verified: boolean;
  phone_verified: boolean;
  /** never selected by the functions; present in fixtures to prove it doesn't leak */
  email?: string;
  phone?: string;
  universities?: { name: string } | null;
  preferences: {
    budget_min: number | null; budget_max: number | null; areas: string[] | null; move_in: string | null;
    duration_months: number | null; accommodation_types: string[] | null; flatmate_gender: string | null;
  } | null;
  lifestyle: {
    cleanliness: number | null; sleep: string | null; noise: string | null; social: string | null; guests: string | null;
    smoking: string | null; food: string | null; pets: string | null; study: string | null; personality: string | null;
    deal_breakers: Record<string, boolean> | null;
  } | null;
}

export interface PropertyRow {
  id: string; title: string; description: string | null; listing_kind: 'whole' | 'room' | 'pg_bed'; property_type: AccommodationType;
  area_id: string; approx_lat: number | null; approx_lng: number | null; rent: number; deposit: number | null; bedrooms: number;
  bathrooms: number; furnished: boolean; amenities: string[]; house_rules: { smoking: boolean; pets: boolean; guests: boolean };
  available_from: string; min_lease_months: number | null; photos: string[]; verified: boolean; is_demo: boolean;
  // listings v2 (optional so older fixtures stay valid)
  source?: string; source_attribution?: string | null; address?: string | null; operator?: string | null; owner_type?: string;
  gender_policy?: 'any' | 'women' | 'men'; food?: 'none' | 'veg' | 'non_veg' | 'both' | null; meals_per_day?: number | null;
  curfew?: string | null; deposit_months?: number | null; lock_in_months?: number | null; notice_days?: number | null;
  electricity?: 'included' | 'separate' | null; maintenance?: number | null; brokerage?: number | null;
  rent_is_estimate?: boolean; details_unconfirmed?: boolean; photo_credits?: unknown[]; availability_confirmed_at?: string | null;
  units?: Array<{ kind: string; ac: boolean; rent: number; deposit: number | null; beds_available: number | null }>;
}

/** PostgREST may embed a one-to-one relation as an object or a one-element array. */
export function one<T>(v: T | T[] | null | undefined): T | null {
  return Array.isArray(v) ? v[0] ?? null : v ?? null;
}

const def = <T>(v: T | null | undefined): T | undefined => (v === null ? undefined : v);

export function toMatchProfile(r: PersonRow): MatchProfile {
  const p = one(r.preferences), l = one(r.lifestyle);
  const prefs: Partial<Preferences> = {};
  if (p) {
    if (p.budget_min !== null) prefs.budgetMin = p.budget_min;
    if (p.budget_max !== null) prefs.budgetMax = p.budget_max;
    if (p.areas) prefs.areas = p.areas;
    if (p.move_in) prefs.moveIn = p.move_in;
    prefs.durationMonths = (p.duration_months ?? null) as Preferences['durationMonths'];
    if (p.accommodation_types) prefs.accommodationTypes = p.accommodation_types as AccommodationType[];
    prefs.flatmateGender = p.flatmate_gender === 'same' ? 'same' : 'any';
  }
  const lifestyle: Partial<LifestyleAnswers> = {};
  if (l) {
    Object.assign(lifestyle, Object.fromEntries(Object.entries({
      cleanliness: def(l.cleanliness), sleep: def(l.sleep), noise: def(l.noise), social: def(l.social), guests: def(l.guests),
      smoking: def(l.smoking), food: def(l.food), pets: def(l.pets), study: def(l.study), personality: def(l.personality),
    }).filter(([, v]) => v !== undefined)));
    lifestyle.dealBreakers = l.deal_breakers ?? {};
  }
  return { id: r.id, gender: r.gender ?? 'prefer_not', prefs, lifestyle };
}

export function toMatchProperty(r: PropertyRow): MatchProperty {
  return { id: r.id, listingKind: r.listing_kind, propertyType: r.property_type, areaId: r.area_id, rent: r.rent,
    bedrooms: r.bedrooms, availableFrom: r.available_from, houseRules: r.house_rules, genderPolicy: r.gender_policy };
}

export function ageFrom(dob: string | null, today = new Date()): number {
  if (!dob) return 0;
  const [y, m, d] = dob.split('-').map(Number);
  let age = today.getUTCFullYear() - y;
  if (today.getUTCMonth() + 1 < m || (today.getUTCMonth() + 1 === m && today.getUTCDate() < d)) age--;
  return age;
}

/** Columns the functions read. No email, phone or auth fields. */
export const PERSON_SELECT =
  'id, first_name, dob, gender, photo_url, university_id, course, bio, onboarding_completed, is_demo, university_verified, identity_verified, phone_verified, universities(name), preferences(*), lifestyle(*)';
