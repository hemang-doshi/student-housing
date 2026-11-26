// Wire types for the match functions, shared with the app via `@matching/api`.
import type { AccommodationType, CompatibleHomeMatch, CompatiblePeopleMatch } from './types.ts';

export interface PublicPerson {
  id: string;
  firstName: string;
  age: number;
  photoUrl: string | null;
  universityName: string;
  course: string | null;
  bio: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  areas: string[];
  moveIn: string | null;
  chips: string[];
  badges: { university: boolean; identity: boolean; phone: boolean };
}

export interface PublicProperty {
  id: string; title: string; description: string | null; listingKind: 'whole' | 'room' | 'pg_bed'; propertyType: AccommodationType;
  areaId: string; lat: number | null; lng: number | null; rent: number; deposit: number | null; bedrooms: number; bathrooms: number;
  furnished: boolean; amenities: string[]; houseRules: { smoking: boolean; pets: boolean; guests: boolean };
  availableFrom: string; minLeaseMonths: number | null; photos: string[]; verified: boolean;
}

export interface MatchPeopleRequest { propertyId?: string; personId?: string }
export interface MatchPeopleResponse { results: Array<{ person: PublicPerson; match: CompatiblePeopleMatch }>; count: number }

export interface HomeFilters { areaIds?: string[]; maxRent?: number; types?: AccommodationType[] }
export interface MatchHomesRequest extends HomeFilters { propertyId?: string }
export interface MatchHomesResponse { results: Array<{ property: PublicProperty; match: CompatibleHomeMatch; lookingCount: number }> }
