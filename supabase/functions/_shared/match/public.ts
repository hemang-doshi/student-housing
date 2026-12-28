import type { LifestyleAnswers } from '../matching/types.ts';
import { lifestyleChips } from '../matching/chips.ts';
import type { PublicPerson, PublicProperty, PublicUnit } from '../matching/api.ts';
import { ageFrom, one, type PersonRow, type PropertyRow } from './rows.ts';

export function toPublicPerson(r: PersonRow, lifestyle: Partial<LifestyleAnswers>): PublicPerson {
  const p = one(r.preferences);
  return {
    id: r.id,
    firstName: r.first_name ?? '',
    age: ageFrom(r.dob),
    photoUrl: r.photo_url,
    universityName: one(r.universities)?.name ?? '',
    course: r.course,
    bio: r.bio,
    budgetMin: p?.budget_min ?? null,
    budgetMax: p?.budget_max ?? null,
    areas: p?.areas ?? [],
    moveIn: p?.move_in ?? null,
    chips: lifestyleChips(lifestyle),
    badges: { university: r.university_verified, identity: r.identity_verified, phone: r.phone_verified },
  };
}

export function toPublicProperty(r: PropertyRow): PublicProperty {
  return {
    id: r.id, title: r.title, description: r.description, listingKind: r.listing_kind, propertyType: r.property_type,
    areaId: r.area_id, lat: r.approx_lat, lng: r.approx_lng, rent: r.rent, deposit: r.deposit, bedrooms: r.bedrooms,
    bathrooms: r.bathrooms, furnished: r.furnished, amenities: r.amenities, houseRules: r.house_rules,
    availableFrom: r.available_from, minLeaseMonths: r.min_lease_months, photos: r.photos, verified: r.verified,
    source: r.source ?? 'manual', sourceAttribution: r.source_attribution ?? null, address: r.address ?? null,
    operator: r.operator ?? null, ownerType: r.owner_type ?? 'unknown', genderPolicy: r.gender_policy ?? 'any',
    food: r.food ?? null, mealsPerDay: r.meals_per_day ?? null, curfew: r.curfew ? r.curfew.slice(0, 5) : null,
    depositMonths: r.deposit_months === null || r.deposit_months === undefined ? null : Number(r.deposit_months),
    lockInMonths: r.lock_in_months ?? null, noticeDays: r.notice_days ?? null, electricity: r.electricity ?? null,
    maintenance: r.maintenance ?? null, brokerage: r.brokerage ?? null, rentIsEstimate: r.rent_is_estimate ?? false,
    detailsUnconfirmed: r.details_unconfirmed ?? false, availabilityConfirmedAt: r.availability_confirmed_at ?? null,
    units: [...(r.units ?? [])].sort((a, b) => a.rent - b.rent)
      .map((u) => ({ kind: u.kind as PublicUnit['kind'], ac: u.ac, rent: u.rent, deposit: u.deposit })),
  };
}
