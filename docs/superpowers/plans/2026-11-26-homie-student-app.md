# Homie Student App (Bengaluru MVP) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a working Expo app for the student side of Homie in Bengaluru. It covers onboarding, explained matching for people and homes, like/pass → match → in-app chat, saved homes, report/block and verification badges, all on hosted Supabase.

**Architecture:** One Expo Router app at the repo root talks to a hosted Supabase project for auth (email OTP), Postgres (RLS on every table), Storage and Realtime. Matching is a pure TypeScript module in `supabase/functions/_shared/matching/`, tested with Deno and called from Edge Functions (`match-people`, `match-homes`). The app only imports its types. Verification sits behind a `VerificationProvider` interface whose only implementation this iteration is a stub.

**Tech Stack:** Expo (latest SDK at scaffold time, Expo Go compatible), TypeScript (strict), Expo Router, NativeWind, TanStack Query, react-hook-form + zod, Zustand (onboarding draft only), react-native-gesture-handler + reanimated, react-native-maps, expo-image-picker, @ptomasroos/react-native-multi-slider, @react-native-community/datetimepicker. Supabase: supabase-js v2, Postgres migrations, Deno Edge Functions, Supabase CLI. Tests: Deno test (matching, functions, RLS script), jest-expo (app units).

**Spec:** `/Users/hemangdoshi/Developer/student-housing/docs/superpowers/specs/2026-11-26-homie-student-app-design.md`

## Global Constraints

- Bengaluru only. Country `IN`, city `bengaluru`, currency `INR`, shown as `₹` with Indian digit grouping (`₹12,500`). Every location-bearing table still has `country`, `city` and `currency` columns.
- Dates are stored as ISO `YYYY-MM-DD`. "Same month" comparisons use the Asia/Kolkata time zone.
- Users must be 18+ at sign-up, checked from the date of birth.
- No phone number or email is ever shown on another user's profile or returned by any query another user can run.
- ID images live only in the private `id-checks` bucket and are deleted once a check finishes. Never store an ID number.
- Copy: "Find your home. Find your flatmates." on the splash screen. People results use "We found N people who look compatible with your lifestyle." Every match card has "Why am I seeing this?".
- Every score carries an `algorithmVersion`: `people-v1` or `homes-v1`.
- Demo rows have `is_demo = true`. When `app_settings.demo_mode = false`, the matching functions exclude them.
- Secrets (service role key, test passwords) live only in `.env.local` and in Supabase function secrets. Both are gitignored and never in client code, except the `EXPO_PUBLIC_DEV_TEST_*` values, which exist only in dev builds.
- Free tiers only. No paid verification, SMS or email providers.
- Out of scope: groups, Build My Flat, landlord and admin apps, Dubai, payments, the real ID checker, ML Kit, and phone OTP.

## Review Focus

1. **Half-finished profiles.** A viewer or candidate with missing lifestyle or preference fields (they quit onboarding, or answers were added later) must score that category as a neutral 50 and leave it out of the reasons. It must never crash or produce `NaN` (covered in Task 3).
2. **Zero-width budget ranges** (min = max, e.g. ₹15,000–₹15,000) must not divide by zero. A point inside the other range scores 100 (Task 3).
3. **Double tap and simultaneous likes.** Two quick likes, or both users liking at once, must create exactly one match and one conversation (Task 2: unique pair constraint plus a trigger test in the RLS script).
4. **Blocking mid-conversation.** After a block, neither person can see the other in People, in Matches or in an open chat. New messages fail and the chat screen leaves itself (Task 2 RLS checks, Task 11).
5. **Studios and per-person rent.** For a whole-apartment listing with `bedrooms = 0` (a studio), the per-person rent equals the rent and never comes from dividing by zero (Task 3).

---

## File Structure

```
student-housing/
  app/                                  Expo Router routes
    _layout.tsx                         providers + auth/onboarding gate
    index.tsx                           splash → redirect
    (auth)/sign-in.tsx                  email OTP + dev test login
    (onboarding)/_layout.tsx            progress bar + step navigation
    (onboarding)/country.tsx … about.tsx, verify.tsx   one file per step (Task 7)
    (tabs)/_layout.tsx                  bottom tabs
    (tabs)/home.tsx                     Homes / People toggle
    (tabs)/matches.tsx, saved.tsx, profile.tsx
    property/[id].tsx                   property page
    person/[id].tsx                     full profile + why you match
    chat/[conversationId].tsx           chat
    match/[matchId].tsx                 "It's a match!" modal
    verify/university.tsx, verify/identity.tsx
  src/
    lib/supabase.ts                     client (AsyncStorage session)
    lib/queryClient.ts
    lib/events.ts                       logEvent()
    lib/format.ts                       formatINR(), formatMonth()
    lib/api.ts                          typed calls to Edge Functions
    auth/SessionProvider.tsx            session + profile status
    onboarding/draft.ts                 Zustand draft store
    onboarding/schemas.ts               zod schemas per step
    onboarding/save.ts                  writes draft to profiles/preferences/lifestyle
    components/…                        PropertyCard, PersonCard, MatchBreakdown, Badge, Chip, Button, ScreenHeader
    theme/tokens.ts                     colours, spacing, radii (placeholder brand)
  supabase/
    config.toml
    migrations/20261126000001_core.sql      tables, enums, indexes
    migrations/20261126000002_rls.sql       policies
    migrations/20261126000003_triggers.sql  new-user profile, mutual-like match, demo like-back
    migrations/20261126000004_storage.sql   buckets + storage policies
    functions/_shared/matching/types.ts, filters.ts, people.ts, homes.ts, explain.ts, index.ts, *_test.ts
    functions/_shared/verification/provider.ts, stub.ts
    functions/_shared/auth.ts           getUserFromRequest()
    functions/match-people/index.ts, handler.ts, handler_test.ts
    functions/match-homes/index.ts, handler.ts, handler_test.ts
    functions/verify-university/index.ts
    functions/verify-identity/index.ts
    functions/delete-account/index.ts
    seed-data/universities.json, areas.json, properties.json, demo-profiles.json
  scripts/seed.ts                       idempotent seed (Deno, service role)
  scripts/rls-check.ts                  RLS + trigger checks against the hosted project
  docs/e2e-checklist.md                 manual two-account run-through
  .env.example, .env.local (gitignored)
```

---

### Task 0: Prerequisites (user + machine)

The user does these steps themselves: they create accounts and accept terms.

- [ ] **Step 1 (user):** Create a free Supabase account and a project named `homie-dev` in region `ap-south-1` (Mumbai). Note the project ref, the URL, the anon key and the service role key.
- [ ] **Step 2 (user):** In Supabase Auth settings, turn on the Email provider with "Email OTP" (6-digit code). Add the user's own email to the project team so the built-in mailer reaches it.
- [ ] **Step 3:** Install tools: `brew install supabase/tap/supabase deno`. Verify with `supabase --version && deno --version`, which should print both versions.
- [ ] **Step 4 (user):** Run `supabase login` in a terminal (browser auth).
- [ ] **Step 5:** Confirm the iOS Simulator runtime is installed. `xcrun simctl list devices available` should list at least one iPhone.
- [ ] **Step 6:** Run `git init` in `/Users/hemangdoshi/Developer/student-housing`. Add `.gitignore` (Expo defaults plus `.env.local` and `supabase/.temp`). Commit the spec and the plan: `git commit -m "docs: Homie student MVP spec and plan"`.

### Task 1: Expo scaffold, providers, theme, splash

**Files:**
- Create: Expo project at the repo root (`npx create-expo-app@latest . --template default`, then strip the demo screens), `app/_layout.tsx`, `app/index.tsx`, `src/lib/supabase.ts`, `src/lib/queryClient.ts`, `src/lib/format.ts`, `src/theme/tokens.ts`, NativeWind config files, `.env.example`
- Test: `src/lib/format.test.ts`

**Interfaces:**
- Produces: `supabase` (a typed `SupabaseClient` using AsyncStorage and `detectSessionInUrl: false`); `queryClient`; `formatINR(amount: number): string`; `formatMonth(isoDate: string): string` (e.g. `"Sep 2026"`); `tokens` (`colors.primary`, `colors.bg`, `colors.text`, `colors.muted`, `colors.success`, `colors.warning`, `colors.danger`, `spacing`, `radii`).
- Env: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

- [ ] **Step 1:** Scaffold the project and install the stack listed under Tech Stack with `npx expo install` (so versions match the SDK). Set up NativeWind following its current Expo guide (fetch it through Context7). Add jest-expo.
- [ ] **Step 2: Write the failing test** `src/lib/format.test.ts`:

```ts
expect(formatINR(12500)).toBe('₹12,500');
expect(formatINR(150000)).toBe('₹1,50,000');
expect(formatINR(0)).toBe('₹0');
expect(formatMonth('2026-09-01')).toBe('Sep 2026');
```

- [ ] **Step 3:** Run `npx jest src/lib/format.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 4:** Implement `formatINR` with `Intl.NumberFormat('en-IN')` and a `₹` prefix, no decimals. Implement `formatMonth` with `en-GB` short month and year, in the `Asia/Kolkata` time zone.
- [ ] **Step 5:** Run `npx jest`. Expected: PASS.
- [ ] **Step 6:** `app/index.tsx` shows the logo text "Homie" and "Find your home. Find your flatmates." for 1.2 s. For now it then redirects to `/(auth)/sign-in`. `app/_layout.tsx` wraps the app in `QueryClientProvider`, `GestureHandlerRootView` and `SafeAreaProvider`.
- [ ] **Step 7:** Verify with `npx tsc --noEmit` (no errors), then `npx expo start --ios`. The splash shows in the simulator, then the sign-in placeholder.
- [ ] **Step 8:** Commit: `feat: scaffold Expo app with providers, theme and splash`.

### Task 2: Database schema, RLS, triggers, storage

**Files:**
- Create: `supabase/config.toml` (via `supabase init`), the four migrations listed in File Structure, `scripts/rls-check.ts`, `scripts/_env.ts` (loads `.env.local`)
- Test: `scripts/rls-check.ts`

**Interfaces:**
- Produces these tables (all with `created_at timestamptz default now()`):
  - `profiles` (`id uuid pk references auth.users on delete cascade`, `first_name`, `dob date`, `gender gender_t`, `photo_url`, `university_id`, `course`, `study_year int`, `graduation_year int`, `bio`, `country`, `city`, `onboarding_completed bool default false`, `university_verified bool`, `identity_verified bool`, `phone_verified bool`, `is_demo bool default false`, `auto_like_back bool default false`)
  - `preferences` (`user_id pk`, `looking_for text[]`, `areas text[]`, `near_university bool`, `budget_min int`, `budget_max int`, `currency`, `move_in date`, `duration_months int null`, `accommodation_types text[]`, `flatmate_gender text check in ('any','same')`)
  - `lifestyle` (`user_id pk`, one column per answer in `LifestyleAnswers` (Task 3) with matching check constraints, `deal_breakers jsonb default '{}'`)
  - `universities` (`id text pk`, `name`, `city`, `email_domains text[]`)
  - `areas` (`id text pk`, `name`, `city`, `neighbors text[]`)
  - `properties` (`id uuid`, `title`, `listing_kind text check in ('whole','room','pg_bed')`, `property_type text`, `area_id`, `approx_location point`, `rent int`, `deposit int`, `bedrooms int`, `bathrooms int`, `furnished bool`, `amenities text[]`, `house_rules jsonb`, `available_from date`, `min_lease_months int`, `photos text[]`, `verified bool`, `country`, `city`, `currency`, `is_demo bool`)
  - `swipes` (`swiper_id`, `target_id`, `direction text check in ('like','pass')`, `unique(swiper_id, target_id)`)
  - `matches` (`id`, `user_a`, `user_b`, `check (user_a < user_b)`, `unique(user_a, user_b)`)
  - `conversations` (`id`, `match_id unique`)
  - `messages` (`id`, `conversation_id`, `sender_id`, `kind text check in ('text','image','property')`, `body`, `image_path`, `property_id`)
  - `saved_properties` (`user_id`, `property_id`, pk on both)
  - `blocks` (`blocker_id`, `blocked_id`, pk on both)
  - `reports` (`reporter_id`, `reported_id`, `reason text check in ('fake_profile','harassment','scam','inappropriate_photos','other')`, `details`, `status default 'open'`)
  - `verifications` (`user_id`, `kind text check in ('university','identity','phone')`, `status text check in ('pending','passed','failed','manual_review')`, `provider`, `provider_ref`)
  - `verification_codes` (`user_id`, `email`, `code_hash`, `expires_at`, `attempts int`)
  - `events` (`id bigserial`, `user_id`, `type text`, `target_id text`, `metadata jsonb`)
  - `app_settings` (single row: `demo_mode bool default true`)
- SQL helper `public.is_blocked(a uuid, b uuid) returns bool` (true if either side blocked the other).
- Trigger `on_auth_user_created`: inserts a `profiles` row with `country 'IN'`, `city 'bengaluru'`.
- Trigger on `swipes` insert: when it's a like and a reciprocal like exists, insert `matches(least, greatest)` with `on conflict do nothing`, then a `conversations` row.
- Trigger on `swipes` insert: when the target has `is_demo and auto_like_back` and `app_settings.demo_mode`, insert the reciprocal like (instant, not delayed; the app delays the match modal by about 1.5 s instead).
- Buckets: `avatars` (read for authenticated users, write only to `<uid>/…`), `property-photos` (public read), `chat-images` (read/write only for members of the conversation in path `<conversationId>/…`), `id-checks` (insert by the owner at `<uid>/…`, no select for users).

RLS rules to encode:
- Profiles are readable by any authenticated user unless blocked, through a `public_profiles` view that leaves out `dob` (it exposes `age` instead). Users can write only their own row.
- `preferences` and `lifestyle`: the owner has full access. Other users read them only through Edge Functions (service role).
- `swipes`: insert with `swiper_id = auth.uid()` and no block. Select only your own.
- `matches`, `conversations`, `messages`: members only, and only while neither has blocked the other. A message insert needs `sender_id = auth.uid()`.
- `saved_properties`, `reports` (insert only), `blocks` (insert and select own), `events` (insert own only).
- `properties`, `universities`, `areas`: read for authenticated users.
- `verifications` and `verification_codes`: owner select only. Writes come only from the service role.

- [ ] **Step 1:** `supabase init`, then `supabase link --project-ref <ref>`.
- [ ] **Step 2: Write the failing check script** `scripts/rls-check.ts`. It creates two throwaway users A and B through the admin API (random passwords), signs each in with the anon key, and asserts:

```ts
assert(await canRead(A, 'preferences', B.id) === false);      // other user's prefs hidden
assert((await A.from('public_profiles').select('*').eq('id', B.id).single()).data?.dob === undefined);
await like(A, B); await like(B, A); await like(A, B).catch(() => {});  // double-tap
assertEquals(await countMatches(service, A, B), 1);
assertEquals(await countConversations(service, A, B), 1);
assert(await sendMessage(A, conv, 'hi') .ok);
await block(B, A);
assert((await sendMessage(A, conv, 'still there?')).ok === false);
assertEquals((await A.from('public_profiles').select('id').eq('id', B.id)).data?.length, 0);
assertEquals((await A.from('matches').select('id')).data?.length, 0);
assert((await A.from('swipes').insert({ swiper_id: B.id, target_id: A.id, direction: 'like' })).error);  // spoofing
```

It deletes both users at the end, even on failure.
- [ ] **Step 3:** Run `deno run -A scripts/rls-check.ts`. Expected: FAIL (tables don't exist).
- [ ] **Step 4:** Write the four migrations. Push them with `supabase db push`.
- [ ] **Step 5:** Run `deno run -A scripts/rls-check.ts`. Expected: `all RLS checks passed`.
- [ ] **Step 6:** Generate types with `supabase gen types typescript --linked > src/lib/database.types.ts` and type the client in `src/lib/supabase.ts`.
- [ ] **Step 7:** Commit: `feat: database schema, RLS, match triggers and storage buckets`.

### Task 3: Matching module (people + homes)

**Files:**
- Create: `supabase/functions/_shared/matching/types.ts`, `filters.ts`, `people.ts`, `homes.ts`, `explain.ts`, `index.ts`
- Test: `people_test.ts`, `filters_test.ts`, `homes_test.ts`, `explain_test.ts` in the same folder

**Interfaces (types.ts, imported by the app with `import type` via the path alias `@matching/*`):**

```ts
export type Sleep = 'early'|'normal'|'night';
export type Noise = 'quiet'|'moderate'|'social';
export type Social = 'private'|'balanced'|'very_social';
export type Guests = 'never'|'sometimes'|'often';
export type Smoking = 'non'|'occasional'|'smoker';
export type Food = 'veg'|'non_veg'|'vegan'|'no_pref';
export type Pets = 'love'|'okay'|'no';
export type Study = 'quiet'|'normal'|'dont_mind';
export type Personality = 'quiet_space'|'hang_out'|'balance';
export type AccommodationType = 'private_room'|'shared_room'|'studio'|'1bhk'|'2bhk'|'3bhk'|'4bhk_plus'|'pg';
export type Gender = 'male'|'female'|'non_binary'|'prefer_not';
export interface LifestyleAnswers { cleanliness: 1|2|3|4|5; sleep: Sleep; noise: Noise; social: Social; guests: Guests;
  smoking: Smoking; food: Food; pets: Pets; study: Study; personality: Personality;
  dealBreakers: { smoking?: boolean; pets?: boolean; food?: boolean } }
export interface Preferences { budgetMin: number; budgetMax: number; areas: string[]; moveIn: string;
  durationMonths: 3|6|9|12|null; accommodationTypes: AccommodationType[]; flatmateGender: 'any'|'same' }
export interface MatchProfile { id: string; gender: Gender; prefs: Preferences; lifestyle: Partial<LifestyleAnswers> }
export type PeopleCategory = 'budget'|'location'|'moveIn'|'lease'|'cleanliness'|'sleep'|'noise'|'social'|'guests'|'smoking'|'pets'|'food'|'personality';
export type HardFilterReason = 'budget'|'moveIn'|'location'|'gender'|'smoking'|'pets'|'food';
export interface CategoryScore<C extends string = string> { category: C; score: number; weight: number; known: boolean }
export type PeopleMatch =
  | { compatible: true; overall: number; categories: CategoryScore<PeopleCategory>[]; reasons: string[]; warnings: string[]; summary: string; algorithmVersion: 'people-v1' }
  | { compatible: false; blockedBy: HardFilterReason };
export interface MatchProperty { id: string; listingKind: 'whole'|'room'|'pg_bed'; propertyType: AccommodationType; areaId: string;
  rent: number; bedrooms: number; availableFrom: string; houseRules: { smoking: boolean; pets: boolean; guests: boolean } }
export type HomeCategory = 'budget'|'location'|'moveIn'|'roomType'|'houseRules';
export type HomeMatch =
  | { compatible: true; overall: number; perPersonRent: number; categories: CategoryScore<HomeCategory>[]; reasons: string[]; warnings: string[]; algorithmVersion: 'homes-v1' }
  | { compatible: false; blockedBy: 'budget'|'location'|'moveIn' };
```

Functions:
- `hardFilterPair(a: MatchProfile, b: MatchProfile): HardFilterReason | null`
- `scorePair(a: MatchProfile, b: MatchProfile): PeopleMatch`
- `rankPeople(viewer: MatchProfile, candidates: MatchProfile[], opts?: { minScore?: number; limit?: number }): Array<{ id: string; match: Extract<PeopleMatch,{compatible:true}> }>` (defaults: `minScore` 50, `limit` 50, sorted by overall descending, ties broken by id)
- `perPersonRent(p: MatchProperty): number`
- `scoreProperty(viewer: MatchProfile, p: MatchProperty, neighbors: Record<string, string[]>): HomeMatch`
- `explainPeople(categories, a, b): { reasons: string[]; warnings: string[]; summary: string }` and `explainHome(...)`

**Rules the tests pin (from the spec, plus the builder's tables):**
- People weights: budget 15, location 15, moveIn 10, lease 5, cleanliness 10, sleep 10, noise 8, social 8, guests 5, smoking 7, pets 3, food 2, personality 2 (total 100). Study is collected but has weight 0 in `people-v1`.
- Overall = Σ(score × weight) / Σ(weight), rounded to an integer. Unknown categories (`known: false`) score 50 and still count.
- Hard filters (checked in both directions):
  - budget ranges don't overlap
  - move-in dates more than 61 days apart
  - no shared area when both chose areas
  - `flatmateGender: 'same'` and the genders differ
  - `dealBreakers.smoking` and the other person isn't `non`
  - `dealBreakers.pets`, the holder is `no` and the other is `love`
  - `dealBreakers.food`, the holder is `veg`/`vegan` and the other is `non_veg`
- Ordinal (cleanliness on a 1–5 scale; noise, social and guests on a 3-step scale): `100 − |i−j| / (steps−1) × 100`.
- Sleep: same → 100, normal vs either → 65, early vs night → 30.
- Smoking: same → 100, non–occasional 40, non–smoker 0, occasional–smoker 70.
- Pets: same → 100, love–okay 80, okay–no 60, love–no 20.
- Food: same or either `no_pref` → 100, veg–vegan 80, veg–non_veg 40, vegan–non_veg 30.
- Personality: same → 100, balance vs either → 70, quiet_space vs hang_out → 30.
- Budget: overlap width ÷ the narrower range's width × 100. If the narrower width is 0: 100 when the point lies inside the other range.
- Location: shared areas ÷ the smaller number of chosen areas × 100. If either chose none, unknown (50).
- Move-in: `100 × (1 − days/61)`, clamped to 0–100. The same month (Asia/Kolkata) → 100.
- Lease: same, or either `null` (Flexible) → 100. Otherwise `100 − |a−b|/9 × 100`.
- Homes weights: budget 35, location 25, moveIn 20, roomType 15, houseRules 5.
- `perPersonRent`: `whole` → `rent / max(bedrooms, 1)` rounded; `room` and `pg_bed` → `rent`.
- Home budget: per-person rent within [min, max] or below min → 100. Above max → `max(0, 100 − over/max × 200)`. Hard filter when more than 20% over max.
- Home location: area chosen → 100, a neighbour of a chosen area → 60, otherwise hard filter (unless the viewer chose no areas → 50).
- Home move-in: available on or before move-in + 15 days → 100, linear down to 0 at +60 days, later → hard filter.
- Room type: in `accommodationTypes` → 100, else 0 (a warning, not a filter).
- House rules: viewer `smoker`/`occasional` with no smoking allowed → 0; viewer `love` pets with no pets allowed → 50; else 100.
- Reasons: a category scoring ≥ 80 gives a ✓ line, best first, at most 5. Warnings: < 50 gives a ⚠ line. Unknown categories give neither.
- Summary template: "You both prefer a {cleanliness word}, {social word} home and have similar budgets." The "similar budgets" clause appears only when budget ≥ 80. When both are low it falls back to "You share some lifestyle preferences."

- [ ] **Step 1: Write the failing tests.** Use these, plus one test per rule above:

```ts
// people_test.ts
const sarah = profile({ budget:[15000,20000], areas:['koramangala','hsr'], moveIn:'2026-07-01', cleanliness:5, sleep:'night', social:'very_social', smoking:'non', pets:'love' });
const arjun = profile({ budget:[16000,20000], areas:['koramangala'], moveIn:'2026-07-10', cleanliness:4, sleep:'night', social:'very_social', smoking:'non', pets:'okay' });
const m = scorePair(sarah, arjun);
assert(m.compatible); assert(m.overall >= 85 && m.overall <= 95);
assertEquals(m.categories.find(c => c.category==='cleanliness')!.score, 75);
assertEquals(m.categories.reduce((s,c)=>s+c.weight,0), 100);
assertEquals(scorePair(sarah, arjun).overall, scorePair(arjun, sarah).overall);   // symmetric
assert(m.reasons.some(r => r.includes('night owls')));
// filters_test.ts
assertEquals(hardFilterPair(withDealBreaker(sarah,'smoking'), {...arjun, lifestyle:{...arjun.lifestyle, smoking:'occasional'}}), 'smoking');
assertEquals(hardFilterPair(profile({budget:[8000,10000]}), profile({budget:[12000,15000]})), 'budget');
assertEquals(hardFilterPair(profile({moveIn:'2026-06-01'}), profile({moveIn:'2026-09-01'})), 'moveIn');
// Review Focus 1 + 2
const blank = { ...arjun, lifestyle: {} };
const b = scorePair(sarah, blank); assert(b.compatible); assert(Number.isFinite(b.overall));
assert(!b.reasons.some(r => r.toLowerCase().includes('clean')));
assertEquals(scorePair(profile({budget:[15000,15000]}), profile({budget:[12000,18000]})).categories.find(c=>c.category==='budget')!.score, 100);
// homes_test.ts — Review Focus 5
assertEquals(perPersonRent({ ...flat, listingKind:'whole', bedrooms:0, rent:22000 }), 22000);
assertEquals(perPersonRent({ ...flat, listingKind:'whole', bedrooms:3, rent:45000 }), 15000);
assertEquals(scoreProperty(sarah, { ...flat, rent: 3*25000, bedrooms:3 }, nb).compatible, false); // 25% over max
assertEquals((scoreProperty(sarah, flatIn('btm'), { koramangala:['btm'] }) as any).categories.find((c:any)=>c.category==='location').score, 60);
```

- [ ] **Step 2:** Run `deno test supabase/functions/_shared/matching/`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement `types.ts`, `filters.ts`, `people.ts`, `homes.ts`, `explain.ts`. `index.ts` re-exports them. Use only relative `.ts` imports and no dependencies, so Deno, Edge Functions and app type imports all work.
- [ ] **Step 4:** Run `deno test supabase/functions/_shared/matching/`. Expected: all PASS.
- [ ] **Step 5:** Add the path alias `@matching/*` → `supabase/functions/_shared/matching/*` in `tsconfig.json`. Run `npx tsc --noEmit` and expect PASS.
- [ ] **Step 6:** Commit: `feat: rules + weighted matching for people and homes (people-v1, homes-v1)`.

### Task 4: Seed data

**Files:**
- Create: `supabase/seed-data/universities.json`, `areas.json`, `properties.json`, `demo-profiles.json`, `scripts/seed.ts`

**Interfaces:**
- Consumes: the Task 2 tables. The `LifestyleAnswers` and `Preferences` shapes come from Task 3 (the JSON uses the same field names).
- Produces:
  - Fixed UUIDs, so re-running is idempotent (upsert).
  - Two test users, `test1@homie.test` and `test2@homie.test`, with the password from `.env.local` `TEST_USER_PASSWORD`. Both are left un-onboarded so the onboarding flow can be tested.
  - `app_settings.demo_mode = true`.

Content:
- **Universities:** Christ University, Jain University, PES University, RV College of Engineering, IISc Bengaluru, BMS College of Engineering, St. Joseph's University, Mount Carmel College, M S Ramaiah Institute of Technology, Azim Premji University. Each has a `city` and `email_domains`. Domains are researched from each university's official site; if one can't be confirmed, use an empty array and the student-ID fallback.
- **Areas, with neighbours:** Koramangala, HSR Layout, BTM Layout, Indiranagar, Jayanagar, Banashankari, Hosur Road / Electronic City, Kengeri, Rajarajeshwari Nagar, Hebbal, Yelahanka, Whitefield, Marathahalli, Malleshwaram.
- **About 30 properties:** spread across the areas and across all `listing_kind` values. Rents follow realistic Bengaluru ranges: PG bed ₹8k–18k, room ₹12k–25k, 1BHK ₹18k–35k, 2BHK ₹28k–55k, 3BHK ₹40k–80k. Photos are Unsplash image URLs (licence-compatible). Some have `verified = true`.
- **40 demo profiles:** fictional names, ages 18–26, a spread of universities and lifestyles. Avatars are DiceBear illustrated avatars, not photos of real people. 15 have `auto_like_back = true`.

- [ ] **Step 1:** Write the JSON files. Write `scripts/seed.ts`: it uses the service role, creates the auth users for the demo profiles (random passwords, never printed), and upserts everything.
- [ ] **Step 2:** Run `deno run -A scripts/seed.ts` twice. Expected: the second run reports `0 inserted` and the same totals (universities 10, areas 14, properties ≥ 30, demo profiles 40).
- [ ] **Step 3:** Run `deno run -A scripts/rls-check.ts`. Expected: it still passes.
- [ ] **Step 4:** Commit: `feat: Bengaluru seed data (universities, areas, listings, demo students)`.

### Task 5: Match Edge Functions

**Files:**
- Create: `supabase/functions/_shared/auth.ts`, `match-people/index.ts`, `match-people/handler.ts`, `match-homes/index.ts`, `match-homes/handler.ts`, `src/lib/api.ts`
- Test: `match-people/handler_test.ts`, `match-homes/handler_test.ts`

**Interfaces:**
- `getUserFromRequest(req: Request): Promise<{ userId: string } | Response>` returns a 401 Response when the JWT is missing or invalid.
- `match-people`:
  - Request: `POST { propertyId?: string }`.
  - Response: `{ results: Array<{ person: PublicPerson; match: PeopleMatch & {compatible:true} }>, count: number }`.
  - `PublicPerson` = `{ id, firstName, age, photoUrl, universityName, course, budgetMin, budgetMax, areas, moveIn, chips: string[], badges: { university: boolean; identity: boolean; phone: boolean } }`.
  - It excludes self, people already swiped, either-way blocks, users with `onboarding_completed = false`, and `is_demo` when demo mode is off.
  - With `propertyId`, it keeps only candidates whose preferences fit that property (score on the property ≥ 60).
- `match-homes`:
  - Request: `POST { areaIds?: string[]; maxRent?: number; types?: AccommodationType[] }`.
  - Response: `{ results: Array<{ property: PublicProperty; match: HomeMatch & {compatible:true}; lookingCount: number }> }`.
  - `lookingCount` = the number of compatible people whose preferences fit that property.
- The pure core is `rankPeopleForViewer(viewer, rows, ctx)` and `rankHomesForViewer(viewer, properties, people, ctx)` in `handler.ts`, so it can be tested without a network.
- App side: `api.matchPeople(opts)` and `api.matchHomes(opts)` in `src/lib/api.ts` call `supabase.functions.invoke`. They're typed with the response types above.

- [ ] **Step 1: Write the failing handler tests.** Using fixture rows, check that:
  - self, swiped, blocked and un-onboarded rows are excluded
  - demo rows are excluded when `demoMode: false`
  - results are sorted descending
  - `PublicPerson` has no `email`, `phone` or `dob` keys (`assertEquals(Object.keys(p).includes('dob'), false)`)
  - `lookingCount` counts only compatible people

- [ ] **Step 2:** Run `deno test supabase/functions/match-people supabase/functions/match-homes`. Expected: FAIL.
- [ ] **Step 3:** Implement the handlers and `index.ts` wrappers. The wrappers use a service-role client inside the function to read preferences and lifestyle. They insert an `events` row of type `match_results_served` with result ids and the algorithm version.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Deploy with `supabase functions deploy match-people --use-api` (and the same for `match-homes`). Smoke-test with `deno run -A scripts/rls-check.ts --smoke-functions`, which signs in as a test user with seeded preferences and expects `count > 0`.
- [ ] **Step 6:** Commit: `feat: match-people and match-homes edge functions`.

### Task 6: Auth and routing gate

**Files:**
- Create: `src/auth/SessionProvider.tsx`, `app/(auth)/sign-in.tsx`
- Modify: `app/_layout.tsx`, `app/index.tsx`
- Test: `src/auth/route.test.ts`

**Interfaces:**
- `useSession(): { session: Session | null; profile: { onboardingCompleted: boolean } | null; loading: boolean; refreshProfile(): Promise<void> }`
- `routeFor(state: { session: boolean; onboardingCompleted: boolean | null }): '/(auth)/sign-in' | '/(onboarding)/country' | '/(tabs)/home'` is a pure function used by `app/index.tsx` and the layout guard.
- Sign-in has two steps: email → `signInWithOtp({ email, options: { shouldCreateUser: true } })`, then a 6-digit code → `verifyOtp({ type: 'email' })`. In `__DEV__` only, a "Use test account 1 / 2" row signs in with `signInWithPassword` using `EXPO_PUBLIC_DEV_TEST_EMAIL_1/2` and `EXPO_PUBLIC_DEV_TEST_PASSWORD`.

- [ ] **Step 1: Write the failing test:**

```ts
expect(routeFor({ session:false, onboardingCompleted:null })).toBe('/(auth)/sign-in');
expect(routeFor({ session:true, onboardingCompleted:false })).toBe('/(onboarding)/country');
expect(routeFor({ session:true, onboardingCompleted:true })).toBe('/(tabs)/home');
```

- [ ] **Step 2:** Run `npx jest src/auth`. Expected: FAIL.
- [ ] **Step 3:** Implement `routeFor`, `SessionProvider` (listens to `onAuthStateChange`, loads `profiles.onboarding_completed`) and the sign-in screen. Show a clear error for a wrong or expired code, and a "Resend code" button after 30 s.
- [ ] **Step 4:** Run `npx jest`. Expected: PASS.
- [ ] **Step 5:** In the simulator, "Use test account 1" lands on the onboarding country screen. Sign out (temporary button), then the email OTP to the owner's email lands in the same place.
- [ ] **Step 6:** Commit: `feat: email OTP sign-in, dev test login and route gate`.

### Task 7: Onboarding flow

**Files:**
- Create: `src/onboarding/draft.ts`, `src/onboarding/schemas.ts`, `src/onboarding/save.ts`, `app/(onboarding)/_layout.tsx`, and one route per step: `country.tsx`, `looking-for.tsx`, `basics.tsx`, `university.tsx`, `location.tsx`, `budget.tsx`, `move-in.tsx`, `accommodation.tsx`, `lifestyle.tsx`, `personality.tsx`, `about.tsx`, `verify.tsx`
- Test: `src/onboarding/schemas.test.ts`, `src/onboarding/save.test.ts`

**Interfaces:**
- Consumes: the `Preferences` and `LifestyleAnswers` types (`@matching/types`), `supabase`.
- Produces: `useOnboardingDraft` (Zustand, persisted to AsyncStorage so quitting halfway resumes) and `ONBOARDING_STEPS: readonly string[]` (the route order above, used for the progress bar).
  - `saveOnboarding(userId: string, draft: OnboardingDraft): Promise<void>` upserts `profiles`, `preferences` and `lifestyle`, then sets `onboarding_completed = true` last.
  - `draftToRows(userId, draft)` is pure and returns the three row objects.

- [ ] **Step 1: Write the failing tests:**

```ts
// schemas.test.ts
expect(basicsSchema.safeParse({ firstName:'Asha', dob: isoYearsAgo(17), gender:'female' }).success).toBe(false);
expect(basicsSchema.safeParse({ firstName:'Asha', dob: isoYearsAgo(18), gender:'female' }).success).toBe(true);
expect(budgetSchema.safeParse({ min: 20000, max: 15000 }).success).toBe(false);
expect(budgetSchema.safeParse({ min: 15000, max: 15000 }).success).toBe(true);
expect(lookingForSchema.safeParse({ lookingFor: [] }).success).toBe(false);
expect(locationSchema.safeParse({ areas: [] , nearUniversity: false }).success).toBe(false);
// save.test.ts
const rows = draftToRows('u1', fullDraft);
expect(rows.preferences.currency).toBe('INR');
expect(rows.lifestyle.deal_breakers).toEqual({ smoking: true });
expect(rows.profile).not.toHaveProperty('onboarding_completed');   // set only after all three succeed
```

- [ ] **Step 2:** Run `npx jest src/onboarding`. Expected: FAIL.
- [ ] **Step 3:** Implement the schemas, the draft store, `draftToRows` and `saveOnboarding`.
- [ ] **Step 4:** Run `npx jest`. Expected: PASS.
- [ ] **Step 5:** Build the screens, one question per screen, as in spec §5 steps 3–14.
  - **Country:** India is selectable; UAE and UK show "Coming soon" and are disabled.
  - **Looking for:** "A group to rent with" is not shown.
  - **Basics:** the photo upload goes to `avatars/<uid>/avatar.jpg`.
  - **University:** search over `universities`.
  - **Location:** area chips from `areas`.
  - **Budget:** a multi-slider from ₹5,000 to ₹1,00,000 in ₹500 steps.
  - **Move-in:** month chips for the next 12 months, or an exact date, plus duration chips.
  - **Lifestyle:** a "Deal-breaker" toggle under smoking, pets and food, and a flatmate gender choice (Anyone / Same gender).
  - **About me:** skippable.
  - **Verify:** links to Task 8's screens, with "Skip for now".
  - Calling `saveOnboarding` then `refreshProfile` routes to the tabs.
- [ ] **Step 6:** In the simulator, test account 1 completes onboarding in under 3 minutes and lands on Home. Kill the app at the budget step and reopen: it resumes at budget with the earlier answers kept.
- [ ] **Step 7:** Commit: `feat: student onboarding flow`.

### Task 8: Verification (university code + identity stub)

**Files:**
- Create: `supabase/functions/_shared/verification/provider.ts`, `stub.ts`, `supabase/functions/verify-university/index.ts`, `supabase/functions/verify-identity/index.ts`, `app/verify/university.tsx`, `app/verify/identity.tsx`, `src/components/Badge.tsx`
- Test: `supabase/functions/_shared/verification/stub_test.ts`

**Interfaces:**

```ts
export interface VerificationProvider {
  verifyUniversity(input: { userId: string; email: string; allowedDomains: string[] }): Promise<{ status: 'code_sent'; devCode?: string } | { status: 'failed'; reason: 'domain_not_allowed' }>;
  verifyIdentity(input: { userId: string; idImagePath: string; selfiePath: string }): Promise<{ status: 'passed'|'failed'|'manual_review'; providerRef: string }>;
  verifyPhone(input: { userId: string; phone: string }): Promise<{ status: 'unavailable' }>;
}
```

- `verify-university`:
  - `POST { action: 'send', email }` checks the domain against the user's university `email_domains`. It stores the sha-256 of a 6-digit code (valid 10 minutes, at most 5 attempts) in `verification_codes`.
  - There is no email provider yet. When the function secret `DEV_RETURN_CODES=true` is set, the response includes `devCode` and the app shows it in a yellow "Dev mode" banner. Otherwise the function returns `email_unavailable`. (Real sending comes with Resend.)
  - `POST { action: 'confirm', code }` sets `profiles.university_verified = true` and writes a `verifications` row.
- `verify-identity`: `POST { idImagePath, selfiePath }` → `StubProvider` → `passed` after 2 s. It sets `identity_verified`, writes `verifications` with `provider: 'stub'`, and deletes both objects from `id-checks`.
- App:
  - `identity.tsx`: pick an ID type (Student ID / PAN / Driving licence / Aadhaar), with a note that Aadhaar must have its number masked. Take a photo of the ID, then a selfie (`expo-image-picker`; the simulator falls back to the photo library). Upload, call the function, show the result.
  - Phone: a disabled row showing "Coming soon".
  - `Badge` renders ✓ University verified, ✓ Identity verified and ✓ Phone verified.

- [ ] **Step 1: Write the failing tests:**
  - the stub returns `domain_not_allowed` for `a@gmail.com` with `['christuniversity.in']`
  - `code_sent` with a 6-digit `devCode` when dev mode is on
  - `verifyIdentity` returns `passed` with a `providerRef` starting `stub_`
  - `verifyPhone` returns `unavailable`
- [ ] **Step 2:** Run `deno test supabase/functions/_shared/verification`. Expected: FAIL.
- [ ] **Step 3:** Implement the provider, the stub, both functions and the screens. Set the secret with `supabase secrets set DEV_RETURN_CODES=true` and deploy both functions with `--use-api`.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** In the simulator, verify test account 1 with a Christ University address and the dev code, then run the identity flow. Both badges show on the profile. In the Supabase dashboard, the `id-checks` bucket is empty afterwards.
- [ ] **Step 6:** Commit: `feat: university code verification and stubbed identity check`.

### Task 9: Home: Homes mode and the property page

**Files:**
- Create: `app/(tabs)/_layout.tsx`, `app/(tabs)/home.tsx`, `src/components/PropertyCard.tsx`, `src/components/MatchBreakdown.tsx`, `src/components/HomesList.tsx`, `app/property/[id].tsx`, `src/lib/events.ts`, `src/hooks/useSaved.ts`
- Test: `src/lib/events.test.ts`, `src/components/MatchBreakdown.test.tsx`

**Interfaces:**
- `logEvent(type: EventType, targetId?: string, metadata?: Record<string, unknown>): void` is fire-and-forget and never throws. `EventType` = `'view_property'|'view_profile'|'like'|'pass'|'save'|'unsave'|'message_sent'|'match_shown'|'share_property'`.
- `<MatchBreakdown categories reasons warnings summary />` is shared by homes and people. It shows a bar per known category, the ✓ and ⚠ lines and the summary.
- `useSaved()` returns `{ saved: Set<string>; toggle(propertyId): Promise<void> }` with an optimistic update.
- The `home.tsx` header says "What are you looking for?" with a 🏠 Homes / ❤️ People segmented toggle. People mode renders a placeholder until Task 10.

- [ ] **Step 1: Write the failing tests:**
  - `logEvent` resolves without throwing when the insert errors (mock supabase)
  - `MatchBreakdown` renders "Budget — 96%" for a budget score of 96 and shows no row for `known: false`
- [ ] **Step 2:** Run `npx jest`. Expected: FAIL.
- [ ] **Step 3:** Implement the code.
  - **The card** (spec §12): photo, title, area, ₹/month, ₹/person, beds, baths and furnished, the match %, and the ✓ reasons.
  - **Filters:** area, max rent and type chips, passed to `api.matchHomes`.
  - **The property page** (spec §13–14):
    - a photo carousel, prices, details and amenities, house rules, availability
    - a map with the approximate location (`react-native-maps`)
    - Save, and "Share to chat" (opens a match picker, wired up in Task 11)
    - the "Need flatmates? N compatible people are looking for this kind of home → View compatible people" block, which routes to People mode with `propertyId`
  - Log `view_property` on open.
- [ ] **Step 4:** Run `npx jest`. Expected: PASS.
- [ ] **Step 5:** In the simulator, Homes shows ranked seeded listings for test account 1, and changing the budget filter changes the results. A studio shows ₹/person equal to the rent. Saving one makes it appear in the `saved_properties` table.
- [ ] **Step 6:** Commit: `feat: homes discovery and property page`.

### Task 10: People mode, profiles, like/pass and the match modal

**Files:**
- Create: `src/components/PersonCard.tsx`, `src/components/SwipeDeck.tsx`, `src/components/PeopleDeck.tsx`, `app/person/[id].tsx`, `app/match/[matchId].tsx`, `src/hooks/useMatchListener.ts`
- Test: `src/components/SwipeDeck.test.tsx`

**Interfaces:**
- `<SwipeDeck items onLike(id) onPass(id) renderCard />` handles gestures (a swipe past 120 px, or the buttons) and advances exactly once per card, even on a double tap.
- `swipe(targetId: string, direction: 'like'|'pass'): Promise<void>` inserts into `swipes` (a unique conflict is treated as success) and logs the event.
- `useMatchListener()` subscribes to Realtime `matches` inserts for the current user. It navigates to `/match/[matchId]` about 1.5 s after the like that triggered it, so a demo like-back feels natural.

- [ ] **Step 1: Write the failing test:** firing `onLike` twice quickly on the first card calls the handler once and shows card 2.
- [ ] **Step 2:** Run `npx jest src/components/SwipeDeck.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement the deck, the card and the screens.
  - **Header:** "We found N people who look compatible with your lifestyle."
  - **The card** (spec §15): name, age, university, budget range, area, match %, the top 4 lifestyle chips, and Pass / Like buttons.
  - **"Why am I seeing this?"** opens `person/[id]` with the full profile, badges, `MatchBreakdown` and the summary.
  - **The match modal** (spec §17): "🎉 It's a Match! You and {name} are interested in living together." with "Start chatting" and "Find homes together" (the second goes to Homes, pre-filtered to shared areas).
  - **Empty state:** "No more people right now. Try widening your areas or budget."
- [ ] **Step 4:** Run `npx jest`. Expected: PASS.
- [ ] **Step 5:** In the simulator, liking a demo profile with `auto_like_back` shows the match modal. Passing removes the card, and it doesn't come back on refresh.
- [ ] **Step 6:** Commit: `feat: people discovery, explained profiles and matches`.

### Task 11: Chat, report and block

**Files:**
- Create: `app/(tabs)/matches.tsx`, `app/chat/[conversationId].tsx`, `src/components/MessageBubble.tsx`, `src/components/PropertyShareCard.tsx`, `src/components/ReportSheet.tsx`, `src/hooks/useMessages.ts`, `src/hooks/useBlock.ts`
- Test: `src/hooks/useMessages.test.ts`

**Interfaces:**
- `useMessages(conversationId)` returns `{ messages; send(input: { kind:'text'; body } | { kind:'image'; localUri } | { kind:'property'; propertyId }): Promise<void>; isClosed: boolean }`. It fetches, then subscribes to Realtime inserts filtered by `conversation_id`. It de-duplicates by id so an optimistic message isn't shown twice. A failed insert with an RLS error sets `isClosed`.
- `useBlock()` returns `{ block(userId): Promise<void> }`. It inserts into `blocks`, invalidates the matches and people queries, and navigates back to Matches.
- `ReportSheet` offers the spec's reasons plus an optional details field and inserts into `reports`. It then offers "Also block this person".

- [ ] **Step 1: Write the failing tests:**
  - a message arriving over Realtime with the same id as an optimistic one leaves a single message
  - a send that fails with RLS error code `42501` sets `isClosed: true`
- [ ] **Step 2:** Run `npx jest src/hooks`. Expected: FAIL.
- [ ] **Step 3:** Implement the hooks and screens.
  - **Matches list:** each conversation shows the avatar, name, last message and time.
  - **Chat:** the first time a chat opens, a safety tip banner reads "Keep chats in Homie. Never pay a deposit before a viewing."
  - **Sending:** a text input, an image button (upload to `chat-images/<conversationId>/…`), and property cards that open the property page.
  - **Chat header menu:** View profile, Report, Block.
  - When `isClosed`, show "This conversation is no longer available" and go back.
  - Wire up "Share to chat" from Task 9.
- [ ] **Step 4:** Run `npx jest`. Expected: PASS.
- [ ] **Step 5:** Run a two-account check. Start a second simulator (`xcrun simctl boot` a second iPhone, then `npx expo start` and press `i` and pick it).
  - Test 1 and test 2 like each other.
  - Messages appear on the other device within 2 s.
  - Test 2 blocks test 1. Test 1's open chat closes, and test 2 is gone from test 1's People and Matches.
- [ ] **Step 6:** Commit: `feat: in-app chat with images, property sharing, report and block`.

### Task 12: Saved, Profile, account deletion

**Files:**
- Create: `app/(tabs)/saved.tsx`, `app/(tabs)/profile.tsx`, `app/profile/edit.tsx`, `supabase/functions/delete-account/index.ts`
- Test: `scripts/rls-check.ts` (add a deletion case)

**Interfaces:**
- `delete-account`: `POST {}` with the user JWT. It deletes the user's storage objects under `avatars/<uid>`, then runs `auth.admin.deleteUser(uid)`, which cascades through the foreign keys. It returns `{ deleted: true }`.
- **Profile tab:** the spec §10 layout (photo, name, age, university, course, area, budget, move-in, lifestyle chips, About me, badges). Then:
  - "Edit profile & preferences" (reuses the Task 7 step components in edit mode, saving through `saveOnboarding`)
  - "Verify" rows for any missing badges
  - Sign out
  - "Delete account" (confirm dialog, then the function, then the sign-in screen)

- [ ] **Step 1:** Add a check to `rls-check.ts`: after `delete-account` for a temporary user, their `profiles`, `swipes`, `matches` and `messages` rows are gone and the other user's match list no longer includes them.
- [ ] **Step 2:** Run `deno run -A scripts/rls-check.ts`. Expected: FAIL at the deletion check.
- [ ] **Step 3:** Implement the function (deploy with `--use-api`) and the screens.
- [ ] **Step 4:** Run `deno run -A scripts/rls-check.ts`. Expected: PASS. Then `npx jest && npx tsc --noEmit`, also passing.
- [ ] **Step 5:** In the simulator, editing the budget on Profile changes the Homes results. Saved lists the saved homes and unsave works.
- [ ] **Step 6:** Commit: `feat: saved homes, profile editing and account deletion`.

### Task 13: End-to-end checklist and README

**Files:**
- Create: `docs/e2e-checklist.md`, `README.md`

- [ ] **Step 1:** Write `README.md`:
  - prerequisites (Task 0)
  - the `.env.local` keys (names only)
  - `supabase db push`, `deno run -A scripts/seed.ts`, `npx expo start --ios`
  - the test commands
  - how to flip `app_settings.demo_mode`
- [ ] **Step 2:** Write `docs/e2e-checklist.md`, one checkbox per spec §2 goal and per Review Focus line:
  - onboarding under 3 minutes
  - explained scores in both modes
  - match → chat on two simulators
  - save, report and block
  - badges
  - events rows appear for like, pass, view, save, message and match
- [ ] **Step 3:** Run the whole checklist on the simulator. Every box is ticked, or a failure is filed as a follow-up with its exact steps.
- [ ] **Step 4:** Run `deno test supabase/functions && npx jest && npx tsc --noEmit && deno run -A scripts/rls-check.ts`. Expected: all pass.
- [ ] **Step 5:** Commit: `docs: README and end-to-end checklist`.

### Task 14 (optional, nice to have): Push notifications for matches and messages

Do this task only if the Expo Go version in use supports remote push on the iOS Simulator. Otherwise record it as deferred to the dev-client iteration (together with ML Kit and the real verification checker) and stop.

- [ ] **Step 1:** Check the current Expo notifications docs through Context7 for Expo Go / simulator support. Write the outcome in `docs/e2e-checklist.md`.
- [ ] **Step 2 (if supported):** Store Expo push tokens in a new `push_tokens` table (migration plus an owner-only RLS policy). Add a database webhook on `matches` and `messages` inserts to a `notify` Edge Function that sends through the Expo push API. Test by matching a demo profile while the app is in the background.
- [ ] **Step 3:** Commit: `feat: push notifications for matches and messages` or `docs: defer push notifications`.
