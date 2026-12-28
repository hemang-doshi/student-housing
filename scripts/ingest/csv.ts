// Source adapter: a CSV of listings you collected yourself (real rents) → listing_submissions.
// Columns: name,lat,lng,kind(pg|coliving|hostel),gender(any|women|men),address,single_rent,double_rent,triple_rent,
//          food(none|veg|non_veg|both),deposit_months,curfew(HH:MM),notes
// Usage: deno run -A scripts/ingest/csv.ts path/to/listings.csv
import { parse } from 'jsr:@std/csv@1';
import { upsertChunks } from './db.ts';
import { normName } from './normalize.ts';

const file = Deno.args[0];
if (!file) throw new Error('Usage: deno run -A scripts/ingest/csv.ts listings.csv');
const records = parse(await Deno.readTextFile(file), { skipFirstRow: true }) as Record<string, string>[];
const rows = records.filter((r) => r.name && r.lat && r.lng).map((r) => ({
  source: 'csv', source_ref: `${normName(r.name)}@${Number(r.lat).toFixed(4)},${Number(r.lng).toFixed(4)}`,
  status: 'new', reason: null, processed_at: null, payload: r, fetched_at: new Date().toISOString(),
}));
await upsertChunks('listing_submissions', rows, 'source,source_ref');
console.log(`csv: staged ${rows.length} rows from ${file}`);
