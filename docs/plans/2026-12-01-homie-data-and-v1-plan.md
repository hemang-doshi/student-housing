# Homie: data and v1 plan (2026-12-01)

This plan turns the student MVP shell into something that holds up with real students in Bengaluru.

It draws on:
- three research passes: listing supply and law, demo assets and rent levels, and competitor products;
- an audit of the current seed data.

Every finding below is marked:
- **[V]**: verified against a linked source;
- **[I]**: inference;
- **[S]**: secondary or marketing source, indicative only.

The source links are in the research notes at the end.

## 1. Where we actually are

**The shell is sound.** Auth, onboarding, matching, likes and matches, chat, RLS, Edge Functions and the UX layer all work.

**The data is not.** The seed-data audit found:
- **Photos:** all 32 listings use random `picsum` images, including the vulture.
- **Descriptions:** one template sentence each, e.g. "Close to buses and the metro feeder."
- **Bios:** the 40 demo students share only 9.
- **Missing listing fields:** sharing type, food, gender policy, curfew, lock-in, notice period, electricity billing, maintenance charge, licence and owner type. In Bengaluru these decide whether a student books.
- **Deposits** are 1–6× rent. Real Bengaluru norms are **6–10× for flats and 1–2× for PGs [S]**.
- **Pool exhaustion:** test account 2 only has 10 compatible people. That is why People ran dry and "Check again" looked broken (fixed below).

**Data model gap.** A listing is one row with one rent. A PG is really many beds at different prices: single, double and triple sharing, AC and non-AC. The model needs `properties` → `units` (room or bed types), not one rent per property.

## 2. The core decision: where real supply comes from

**Recommendation: build supply first-party; do not scrape.**
- **No public APIs.** None of NoBroker, Housing.com, MagicBricks, 99acres or the co-living operators offers a public data API [V].
- **Scraping is legally risky.** Indian courts have entertained claims over copied listing databases: *Just Dial v. Local Search Solutions*, *Quikr v. Cars24* [V].
- **Scraped data drags in other problems.** It brings other people's photos (copyright) and owners' personal data, which falls under the DPDP Act. It is also stale on arrival, and stale or fake listings are the #1 complaint in this category [V].
- **What early proptechs actually do [I]:**
  - field associates walk one micro-market;
  - owners list through WhatsApp plus a web form;
  - B2B inventory deals with co-living operators;
  - student ambassadors bring in flatmate rooms.

**The regulatory tailwind is our wedge.** Since September 2026 the Karnataka High Court has let the Greater Bengaluru Authority seal unlicensed PGs [V]. In the audit behind that ruling, about 3,600 of about 5,500 PGs were unlicensed. So "Licence verified" (trade licence plus fire NOC collected at intake) is a real trust signal parents care about, and it is cheap for us to check.

**A counterargument I'd weigh.** Supply-first is slow and ops-heavy. The alternative is demand-first: get students in through flatmate matching, which needs no listings, then pull supply in. My view is to do both in **one micro-market**, not across the city. Flatmate matching only gets interesting with density. Listings only convert where the students already are.

**Suggested first micro-market:** Koramangala / BTM / HSR / SG Palya. It is close to Christ and Jain, and it has the densest PG supply [S]. **This is your call** (see §8).

## 3. Phase 0: believable demo data (1 week, start now)

The goal is that the app looks real in demos without lying to anyone.

| Area | Do this | Why |
|---|---|---|
| Schema | Add `units` (sharing type, rent per bed, AC, count available). On properties add `food` (none/veg/non-veg, meals per day), `gender_policy`, `curfew`, `deposit_months`, `lock_in_months`, `notice_days`, `electricity` (included or sub-metered), `maintenance`, `brokerage`, `owner_type` (owner/manager/operator/broker), `licence_no`, `availability_confirmed_at`, `source`, `is_demo` | These are the fields students decide on. Deposit and lock-in surprises are a top complaint [V]. |
| Rents | A rent-band JSON for each locality and type (from the research table: Koramangala 1BHK ₹20–28k, BTM PG shared ₹9–13k, Electronic City 1BHK ₹9–14k, …). The seed draws from these bands. | Realistic numbers that vary by locality. Blog estimates are fine for demos; don't show them as market data [S]. |
| Photos | Hand-pick about 150 Indian interiors and exteriors from **Pexels or Pixabay** (PG rooms, bunk beds, modular kitchens, balconies). Self-host them in a `demo-photos` bucket. Add a `photo_credits` table. Show a "Sample photo" badge. | Pexels needs no attribution, and Pixabay's API terms require self-hosting [V]. Unsplash's API forces hotlinking, so skip it for seeding [V]. Hand-curation is what prevents vultures. |
| AI photos | Not as the default. Use them only to fill gaps, and always label them. | Artefacts, and a growing norm of disclosing AI or altered listing images [S]. |
| People | **DiceBear Notionists / Open Peeps (CC0)** generated locally with Indian skin-tone palettes. No photoreal fake faces. Add a "Demo profile" badge. | In a dating-like app, photoreal fakes train users to trust fake faces, which is exactly what ID verification fights [I]. Free generated-face sites are non-commercial only [V]. |
| Volume | Grow to 150–200 demo students across 6–8 universities, with regional Indian names (South-weighted, about 30% from other states) and a real variety of bios, courses and habits. | Fixes deck exhaustion and the "same person 4 times" feel. |
| Listings | 80–120 listings, mostly PGs and shared flats (the student reality), each with 3–6 photos, a real description, rules and units. | |

**Honesty rail.** The `is_demo` flag is already in place. Keep the demo banner, and make it impossible for demo and real listings to share a feed once real supply exists. The Roomster lesson: the FTC sued over "verified" claims that weren't true [V]. **Never show "Verified" unless we verified.**

## 4. Phase 1: the ingestion pipeline (weeks 1–3)

```
Field associate / owner form / operator CSV
        ↓
listing_submissions   (raw JSONB, source, submitted_by, consent record, photos in a private bucket)
        ↓  normalise + geocode + dedupe
listing_candidates    (typed fields, match flags)
        ↓  human review (ops role only, RLS)
properties + units    (status: draft → pending_verification → live → paused → expired)
```

- **Intake channels, in order:**
  1. An ops admin, starting with Supabase Studio plus saved views, and a small web admin later.
  2. A public owner web form linked from a WhatsApp Business number. Owners won't install an app.
  3. CSV import for co-living operators.
- **Geocoding:** Ola Maps gives 100k free calls a month, then ₹0.099 per call [V], with Google as the fallback. **A field associate confirms the map pin.** Indian addresses are messy, so pin accuracy matters more than which geocoder we use. Enable PostGIS.
- **Dedupe:** hash of the owner's phone (E.164), plus `ST_DWithin` 50 m, plus `pg_trgm` name similarity, plus a perceptual hash of the photos. Flag for a human to merge, never auto-merge.
- **Photo pipeline (Edge Function):** strip EXIF/GPS, resize to WebP, perceptual hash, a moderation check (faces, documents, NSFW), then human approval before the photo moves to the public bucket. Only accept photos we took, or ones the owner grants rights to on the form.
- **Freshness:** a `pg_cron` job pings owners every 14 days over WhatsApp. Unconfirmed listings expire. The app shows "Availability confirmed 3 days ago" (the Bayut TruCheck pattern [V]). This deals with fake and stale listings in one mechanism.
- **Owner contact:** never public. Contact goes through in-app chat or masked numbers.

## 5. Phase 2: supply ops (weeks 2–6, in parallel)

- 1–2 field associates and 5–10 paid student ambassadors in the chosen micro-market.
- **Target: 100–200 verified listings**, mostly PGs. Collect licence and fire NOC, take photos ourselves, confirm the pin.
- Approach one co-living operator (Colive or Settl were active recently [V]) for a CSV inventory plus a lead-share pilot.
- Seed the reference data:
  - colleges: AISHE/NIRF names, hand-geocode the top 50;
  - GBA ward KML from OpenCity [V];
  - Namma Metro and BMTC GTFS (community feeds [V]) for commute times.

## 6. Product: what v1 needs next (ranked)

1. **Listing depth in the UI:** units and prices, food, rules, deposit, lock-in, notice period, electricity, and an owner-type label. Then use these fields in filters and in the match reasons.
2. **Commute to campus:** a map plus peak-hour travel time to the student's university, and a "≤30 min" filter. Start with Ola Maps distance; move to GTFS-based transit times later.
3. **Freshness and verification badges:** "Licence verified", "Photos by Homie", "Confirmed X days ago". Only shown when true.
4. **Scam guardrails in chat:** detect messages pushing UPI or token payments, a move to WhatsApp or Telegram, or "pay before visit". Show a warning and a one-tap report, with a scam category in the report sheet. Bengaluru rental scams follow exactly this pattern [V].
5. **Real ID verification:** DigiLocker through Cashfree, Digio or Decentro [V], plus a selfie match, behind the existing verification interface. Never store Aadhaar numbers.
6. **Push notifications and saved searches:** new matches, messages, and new listings that fit your filters. Needs a **development build**, because Expo Go has no push. This also fixes the "Expo Go on a Pixel 2 over flaky Wi-Fi" pain.
7. **Visit scheduling**, followed by reviews from verified stays (food, cleanliness, how the deposit was handled). Managed-PG deposit disputes are a top complaint [V].
8. **Safety for women students:** verified-gender and women-only filters, share-my-visit with a trusted contact, and a read-only link for parents (who often pay, and are targeted by scams [V]).
9. **Group search:** matched flatmates get a shared shortlist and a joint "we're interested". This is the bridge between our two halves, and most competitors keep them apart [I].
10. **Paused for v2:** token and deposit escrow released 48 hours after move-in (the HousingAnywhere/Badi model [V]). It is the strongest trust lever, but it needs a payment-aggregator partner and RBI compliance. Lock in the "only pay on Homie" message now.

**Business model to aim for [I]:** free for students. PG operators and owners pay for leads, featured placement and verification; booking commission comes later. Universities are a distribution channel, not revenue. Paywalling students is the model that draws the most complaints [V].

## 7. Legal and compliance checklist

- **DPDP Rules 2025:** core obligations (notice, security, retention, breach handling) apply from about **13 May 2027** [V].
  - Build consent records, purpose limitation, deletion and an age gate now.
  - Verifiable parental consent for under-18s affects first-year students.
- **PG listings:** collect the trade licence number and fire NOC. Don't list unlicensed PGs as verified [V].
- **RERA:** Karnataka agent registration targets sale transactions. A pure rental marketplace is probably outside it [I]. **Ask a lawyer**, especially if we take brokerage.
- **Deposits:** no 2-month cap in Karnataka despite blog claims; the 2025 amendment only decriminalised offences [V]. Show deposits plainly, because that is where disputes start.
- **Dubai (later):** sharing needs the landlord's written permission [V]. Whether Trakheesi ad permits apply is unverified.

## 8. Decisions needed from Mange

1. **First micro-market and 3–5 campuses.** I suggest Koramangala/BTM/HSR with Christ and Jain.
2. **Who does field ops:** you, hires, or ambassadors. Budget for 1–2 associates?
3. **Scope:** PGs and shared rooms first (my suggestion), or all listing types?
4. **Paid services to sign up for:** Ola Maps (free tier is enough at first), an ID-verification aggregator (per-check cost), and a WhatsApp Business API provider.
5. **Admin tool:** Supabase Studio for the first weeks, or build a small web admin now?

## 9. Proposed sequencing

| Week | Engineering | Ops / business |
|---|---|---|
| 1 | Phase 0: schema v2 (units + India fields), rent bands, curated photos, DiceBear avatars, 150+ demo students, listing-depth UI | Pick the micro-market; draft the owner intake form and consent text |
| 2–3 | Phase 1: staging tables, owner web form, photo pipeline, Ola Maps geocoding with pin confirm, dedupe | Hire or brief associates and ambassadors; contact one operator |
| 3–5 | Dev build (push), freshness job + badges, chat scam guardrails, commute to campus | Walk the micro-market: 100–200 listings |
| 5–8 | DigiLocker ID check, visit scheduling, women-safety features | Lawyer review (DPDP, RERA, terms); university housing-office conversations |

## Research notes

The three reports are summarised above, with source links kept inline in the session record. Key sources:
- **PG regulation:** Karnataka HC *Princess Ladies PG* order (Sep 2026); DPDP Rules PIB notification (Nov 2025).
- **Geocoding:** Ola Maps pricing.
- **Photo licences:** Pexels, Pixabay and Unsplash licence and API terms; DiceBear licences.
- **Rent bands:** NestRiqo 2026 rent guide and Zolostays student PGs.
- **Competitors:** FTC v Roomster; HousingAnywhere secure payments; Bayut TruCheck.
