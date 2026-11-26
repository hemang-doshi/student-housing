import type { LifestyleAnswers } from '../matching/types.ts';
import type { PublicPerson, PublicProperty } from '../matching/api.ts';
import { ageFrom, one, type PersonRow, type PropertyRow } from './rows.ts';

export function lifestyleChips(l: Partial<LifestyleAnswers>): string[] {
  const chips: string[] = [];
  if (l.cleanliness) chips.push(l.cleanliness >= 4 ? '🧹 Very clean' : l.cleanliness === 3 ? '🧹 Tidy' : '🧹 Relaxed');
  if (l.sleep === 'night') chips.push('🌙 Night owl');
  if (l.sleep === 'early') chips.push('🌅 Early sleeper');
  if (l.social === 'very_social') chips.push('🎉 Social');
  if (l.social === 'private') chips.push('🤫 Private');
  if (l.social === 'balanced') chips.push('⚖️ Balanced');
  if (l.smoking === 'non') chips.push('🚭 Non-smoker');
  if (l.smoking === 'smoker' || l.smoking === 'occasional') chips.push('🚬 Smokes');
  if (l.pets === 'love') chips.push('🐶 Loves pets');
  if (l.food === 'veg') chips.push('🥗 Vegetarian');
  if (l.food === 'vegan') chips.push('🌱 Vegan');
  return chips;
}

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
  };
}
