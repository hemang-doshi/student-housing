// Overpass API client with mirror fallback and backoff (public servers are often at capacity).
const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];
export const BENGALURU_BBOX = '12.80,77.40,13.15,77.80';

export async function overpass<T = { elements: OsmElement[] }>(query: string, attempts = 5): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    for (const url of MIRRORS) {
      try {
        const r = await fetch(url, {
          method: 'POST', body: new URLSearchParams({ data: query }),
          headers: { 'User-Agent': 'homie-ingest/0.1', Accept: 'application/json' },
          signal: AbortSignal.timeout(200_000),
        });
        const text = await r.text();
        if (r.ok && text.trimStart().startsWith('{')) return JSON.parse(text) as T;
        last = `${url} → ${r.status}`;
      } catch (e) { last = e; }
    }
    await new Promise((res) => setTimeout(res, (i + 1) * 10_000));
  }
  throw new Error(`Overpass failed: ${last}`);
}

export interface OsmElement {
  type: 'node' | 'way' | 'relation'; id: number; lat?: number; lon?: number;
  center?: { lat: number; lon: number }; tags?: Record<string, string>;
}
export const coords = (e: OsmElement) => ({ lat: e.lat ?? e.center?.lat, lng: e.lon ?? e.center?.lon });
