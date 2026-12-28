# Listing ingestion pipeline

Real homes come into Homie through a staging pipeline. Nothing is hand-seeded.

```
sources ──► listing_submissions (raw, staged) ──► process.ts ──► properties + units (live)
  osm.ts      every record, with status + reason      classify · dedupe · locality · estimates
  csv.ts
```

| Script (run from `scripts/ingest`) | What it does |
|---|---|
| `deno task areas` | Rebuilds `supabase/seed-data/areas.json`. It takes the original 14 localities, adds every OSM suburb that has student housing, and derives tiers and neighbours. |
| `deno task photos` | Takes the hand-picked Wikimedia Commons neighbourhood photos (`area-photo-picks.json`), converts them to WebP, uploads them to the `area-photos` bucket, and writes the URL and credit into `areas.json`. |
| `deno task osm` | Fetches PGs, co-livings and hostels inside the Bengaluru bounding box from OpenStreetMap (Overpass, with mirror fallback) and puts them in `listing_submissions`. |
| `deno run -A csv.ts file.csv` | Stages listings you collected yourself, with real rents (column list in `csv.ts`). |
| `deno task process` | Turns staged records into live `properties` and `units`. It is idempotent. `--replace-demo` expires the old fake listings. |
| `deno task test` | Unit tests for the normalisation rules (`normalize_test.ts`). |

## Rules (`normalize.ts`)

- **What's kept:**
  - Places whose name looks like a PG ("PG", "Paying Guest").
  - Co-livings, including the Zolo, Stanza Living, Colive and Settl brands.
  - Private hostels with "Ladies", "Working women's" or "Gents" in the name.
- **What's dropped:** campus and institutional hostels (acronym prefixes, "Block", "Office", "University", …), traveller hostels and guest houses. The reason is stored on each submission.
- **Gender policy** comes from the name ("Ladies", "Girls" → women only; "Gents", "Boys" → men only). Matching hard-filters on it, so a man never sees women-only PGs.
- **Dedupe:** the same normalised name within 150 m is one listing. Our own CSV data wins over OSM.
- **Locality:** the nearest area centroid, up to 8 km away.

## Honesty

OSM tells us a place is real: its name, location and sometimes its address. It doesn't tell us rent or house rules. Until the owner confirms:

- **Rent** is estimated from the locality tier band, deterministically per place. It's flagged `rent_is_estimate` and shown in the app as "Est." / "Estimated".
- **Food, curfew, deposit and similar details** are typical values, flagged `details_unconfirmed`. The detail page shows a notice and the "visit before paying" warning.
- **Photos:** we never put stock room photos on a named real place. Cards show a real photo of the *neighbourhood*, labelled as one, or brand art.
- **Attribution:** "© OpenStreetMap contributors (ODbL)" and the photo credit appear on every detail page.

## Next sources

- **Real photos and ratings** of the actual places: a Google Places or Ola Maps enrichment adapter. It needs an API key in `.env.local`.
- **Owner web form:** writes to `listing_submissions` with `source = 'owner_form'`.
- **Freshness:** a `pg_cron` job that pings owners and expires unconfirmed listings.

## End-to-end check

`deno run -A scripts/e2e.ts` runs the whole flow against the hosted project:

1. Sign-up, then registration (writes as the user, through RLS; the database blocks under-18s).
2. Matching for homes and people, including the gender rule.
3. A like that gets an auto like-back, creating a match and a conversation.
4. Realtime chat with test account 2.
5. A privacy check that a third account can't read the chat.
6. Cleanup.

`--keep` leaves "Riya" matched with test account 2, with messages waiting, so you can check on a phone.
