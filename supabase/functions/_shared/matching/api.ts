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
  source: string; sourceAttribution: string | null; address: string | null; operator: string | null; ownerType: string;
  genderPolicy: 'any' | 'women' | 'men'; food: 'none' | 'veg' | 'non_veg' | 'both' | null; mealsPerDay: number | null;
  curfew: string | null; depositMonths: number | null; lockInMonths: number | null; noticeDays: number | null;
  electricity: 'included' | 'separate' | null; maintenance: number | null; brokerage: number | null;
  rentIsEstimate: boolean; detailsUnconfirmed: boolean; availabilityConfirmedAt: string | null;
  units: PublicUnit[];
}

export interface PublicUnit { kind: 'single' | 'double' | 'triple' | 'quad' | 'dorm' | 'room' | 'whole'; ac: boolean; rent: number; deposit: number | null }

export interface MatchPeopleRequest { propertyId?: string; personId?: string; includePassed?: boolean }
export interface MatchPeopleResponse { results: Array<{ person: PublicPerson; match: CompatiblePeopleMatch }>; count: number }

export interface HomeFilters { areaIds?: string[]; maxRent?: number; types?: AccommodationType[] }
export interface MatchHomesRequest extends HomeFilters { propertyId?: string }
export interface MatchHomesResponse { results: Array<{ property: PublicProperty; match: CompatibleHomeMatch; lookingCount: number }> }
