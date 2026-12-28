// Downloads the hand-picked Wikimedia Commons neighbourhood photos (area-photo-picks.json), converts them to WebP,
// uploads them to the public `area-photos` bucket, and writes photo_url + credit into supabase/seed-data/areas.json.
// Usage: deno run -A scripts/ingest/area-photos.ts   (then re-run process.ts to push areas to the database)
import sharp from 'npm:sharp@0.34';
import { db, must } from './db.ts';

const picks: Record<string, { url: string; page: string; license: string; artist: string; title: string }> =
  JSON.parse(await Deno.readTextFile(new URL('./area-photo-picks.json', import.meta.url)));
const FILE = new URL('../../supabase/seed-data/areas.json', import.meta.url);
const areas = JSON.parse(await Deno.readTextFile(FILE));

for (const [id, p] of Object.entries(picks)) {
  const raw = new Uint8Array(await (await fetch(p.url, { headers: { 'User-Agent': 'homie-ingest/0.1' } })).arrayBuffer());
  const webp = await sharp(raw).resize(1000, 640, { fit: 'cover' }).webp({ quality: 78 }).toBuffer();
  must(await db.storage.from('area-photos').upload(`${id}.webp`, webp, { contentType: 'image/webp', upsert: true }), `upload ${id}`);
  const url = db.storage.from('area-photos').getPublicUrl(`${id}.webp`).data.publicUrl;
  const a = areas.find((x: { id: string }) => x.id === id);
  a.photo_url = url;
  a.photo_credit = { source: 'Wikimedia Commons', author: p.artist || 'Unknown', license: p.license, page: p.page };
  await new Promise((r) => setTimeout(r, 400));
}
await Deno.writeTextFile(FILE, JSON.stringify(areas, null, 1) + '\n');
console.log(`area photos: ${Object.keys(picks).length} uploaded`);
