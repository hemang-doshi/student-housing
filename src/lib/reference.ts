import areasJson from '../../supabase/seed-data/areas.json';
import universitiesJson from '../../supabase/seed-data/universities.json';

export type Area = { id: string; name: string; lat: number; lng: number; neighbors: string[] };
export type University = { id: string; name: string; emailDomains: string[]; nearAreas: string[] };

/** Bengaluru reference data, bundled so onboarding works before any network call. Same ids as the database. */
export const AREAS: Area[] = areasJson;
export const UNIVERSITIES: University[] = universitiesJson;
export const areaName = (id: string) => AREAS.find((a) => a.id === id)?.name ?? id;
export const universityName = (id?: string | null) => UNIVERSITIES.find((u) => u.id === id)?.name ?? '';
export const AREA_NEIGHBORS: Record<string, string[]> = Object.fromEntries(AREAS.map((a) => [a.id, a.neighbors]));
