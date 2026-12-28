// Source adapter: OpenStreetMap → listing_submissions (raw, unprocessed). Re-runnable; updates payloads in place.
// Usage: deno run -A scripts/ingest/osm.ts
import { BENGALURU_BBOX, coords, overpass } from './overpass.ts';
import { upsertChunks } from './db.ts';

const res = await overpass(`[out:json][timeout:180][bbox:${BENGALURU_BBOX}];
(
  nwr["name"~"PG|Paying Guest|Co-?living|Coliving|Hostel|Stanza|Zolo|Colive|Settl|Isthara|Housr",i];
  nwr["tourism"="hostel"];
  nwr["amenity"="student_accommodation"];
);
out center tags meta;`);

const rows = res.elements
  .filter((e) => e.tags?.name && coords(e).lat !== undefined)
  .map((e) => ({
    source: 'osm', source_ref: `${e.type}/${e.id}`, status: 'new', reason: null, processed_at: null,
    payload: { tags: e.tags, ...coords(e), osm_version: (e as { version?: number }).version ?? null },
    fetched_at: new Date().toISOString(),
  }));
await upsertChunks('listing_submissions', rows, 'source,source_ref');
console.log(`osm: staged ${rows.length} named places`);
