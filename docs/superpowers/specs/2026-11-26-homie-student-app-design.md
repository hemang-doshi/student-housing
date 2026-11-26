# Homie — Student App MVP (Bengaluru) — Design

Date: 2026-11-26 · Owner: Hemang Doshi · Source idea: `/Users/hemangdoshi/Developer/student-housing/Student Housing.docx`

## 1. Intent and the why

Homie helps university students moving to a new city find **compatible people first, then a home together**. It should never feel like a property portal. The first question is "what kind of home and people are right for you?", not "which property do you want?".

This first iteration exists to **make the product real and tappable**: a working Expo app, student side only, for Bengaluru, on a real backend. Two test phones should be able to sign up, see each other with an explained match score, match, and chat. Getting users (marketing), regulation and licensing, and paid verification come later and are out of scope here.

## 2. Goals, non-goals, anti-goals

**Goals (this iteration)**
- A student can go from install to a finished profile in under 3 minutes.
- The Homes and People tabs both show ranked results with a match % and a "why you match" breakdown.
- A mutual like creates a match → an in-app chat (text, images, shared property cards).
- Save properties, report users, block users.
- Verification badges: University, Identity, Phone (phone may be a stub, see §6.4).
- Every like, pass, view, save, message and match is recorded as an event, so the matching engine can learn later.

**Non-goals (explicitly later)**
- Group matching, group chat, property voting, Build My Flat (V2).
- Landlord app and admin dashboard (listings are seeded; admin work is done in the Supabase dashboard).
- Dubai/UAE and UK launch (UAE shows as "coming soon" on the country screen).
- Payments, applications, viewings scheduling, video calls, AI chatbot, social feed, ML matching.
- Paid ID verification (Onfido, Persona, HyperVerge): swapped in later behind one interface.

**Anti-goals (failure even if it "works")**
- A long, form-heavy onboarding. Ask only what powers matching; everything else can wait.
- A bare score with no reason ("91%" alone). Every score is explained.
- Showing a hard-incompatible person (e.g. a smoker to someone who said "never") as a % match.
- Leaking contact details. No phone or email is shown to other users; chat stays in the app.
- Storing ID document images or ID numbers longer than the check needs.

## 3. Constraints

- **Platform:** Expo (React Native), TypeScript, iOS and Android. Developed on an Apple Silicon Mac, tested on the iOS Simulator and an Android emulator/device.
- **Backend:** Supabase (Auth, Postgres, Realtime, Storage, Edge Functions). Row Level Security on every table.
- **Market:** Bengaluru only. Currency ₹ (INR), monthly rent. Data model is country-aware from day one (`country`, `city`, `currency` columns) so Dubai can be added without rework.
- **Cost:** free tiers and open-source only for this iteration.
- **Privacy:** India's DPDP Act applies. Collect the minimum; ID images go to a private bucket and are deleted after the check; never store an Aadhaar number. Users must be 18+ for this iteration (blocks the under-18 parental-consent problem).

## 4. Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| **A. Expo + Supabase** | Real auth, database, realtime chat and storage with little backend code. About a day more setup than mock data. | **Picked.** Real two-user matching and chat; the event data starts accumulating from day one. |
| B. Expo + mock data on the phone | Fastest to tap through (~half the time). Matching and chat are faked; most of the data layer is rewritten later. | Rejected: the product's value is two real people matching. |
| C. Expo + own Node server + Postgres | Full control, but auth, realtime and storage are hand-built. Weeks of work with nothing visible to show for it. | Rejected for now; Supabase can be left later if needed. |

## 5. The student journey (screens)

Join → Verify → Tell us about yourself → Find compatible people → Find a home → Chat.

**Onboarding** (one question per screen, progress bar, skippable where noted):
1. Splash — "Find your home. Find your flatmates."
2. Sign in — email one-time code.
3. Country — India selectable; UAE and UK shown "coming soon". City = Bengaluru.
4. Looking for (multi-select) — A room · A whole apartment · Flatmates. ("A group to rent with" hidden until V2.)
5. Basics — first name, date of birth (18+ check, shows age), gender, profile photo.
6. University — searchable list of Bengaluru universities/colleges; course, year, expected graduation.
7. Location — preferred areas (multi-select, e.g. Koramangala, HSR Layout, Indiranagar, BTM Layout, Hosur Road, Kengeri, Banashankari), optional "near my university".
8. Budget — min–max slider in ₹/month.
9. Move-in — month or exact date; duration 3 / 6 / 9 / 12 months / Flexible.
10. Accommodation type (multi-select) — Private room · Shared room · Studio · 1 BHK · 2 BHK · 3 BHK · 4+ BHK · PG / co-living.
11. "Tell us how you live" — cleanliness (1–5), sleep, noise, social, guests, smoking, food, pets, study. Each answer can be marked **"deal-breaker"** where relevant (smoking, pets, food, gender preference for flatmates).
12. Personality — one "sounds most like you" pick (quiet space / hang out with flatmates / balance).
13. About me — optional short bio.
14. Verify — university email code; ID + selfie (both skippable, with a nudge that verified profiles get more matches).

**Main app** (bottom tabs):
- **Home** — toggle at top: 🏠 Homes / ❤️ People.
  - *Homes:* property cards (photo, title, area, ₹/month, ₹/person, beds/baths/furnished, match %, and the ✓ reasons: budget, location, move-in, room type). Simple filters: area, budget, type.
  - *Property page:* photo carousel, price, details, amenities, house rules, availability, map pin, Save, Share to chat, and **"Need flatmates? N compatible people are looking for this kind of home → View"**.
  - *People:* swipe-style cards (name, age, university, budget range, area, match %, top lifestyle chips). Pass / Like. Tap → full profile with "Why you match" (category bars + one-sentence summary + ⚠ differences).
- **Matches** — "It's a match!" screen on mutual like; list of matches and conversations.
- **Chat** — text, images, share a property card; report and block from the chat header.
- **Saved** — saved properties.
- **Profile** — view/edit own profile and preferences, badges, settings, sign out, delete account.

## 6. How it works

### 6.1 Architecture

```
Expo app (Expo Router, TypeScript)
  ├─ Supabase JS client ── Auth (email OTP), Postgres (RLS), Storage, Realtime
  └─ calls Edge Functions:
       • match-people      → ranked candidate list + explanations
       • match-homes       → ranked properties + explanations
       • verify-identity   → forwards ID + selfie to the verification provider
shared/matching (pure TypeScript, unit-tested) — used by the Edge Functions
VerificationProvider → StubProvider now; open-source OCR + face-match service in the next iteration
```

### 6.2 Data model (Postgres, all tables with RLS)

- `profiles` — user id, first name, dob, gender, photo, university, course, year, graduation, bio, country, city, verification flags, created/updated.
- `preferences` — looking-for set, areas, budget min/max, currency, move-in date/month, duration, accommodation types, flatmate gender preference.
- `lifestyle` — the "how you live" answers + deal-breaker flags + personality pick.
- `universities`, `areas` — reference data per city (seeded).
- `properties` — title, type, area, address (approximate shown, exact hidden), rent, deposit, beds, baths, furnished, amenities, house rules, available from, min lease, photos, verified flag, country/city/currency.
- `swipes` — from, to, like/pass, timestamp. Mutual like → `matches` row (database trigger).
- `matches`, `conversations`, `messages` (text / image / property share), `saved_properties`.
- `blocks`, `reports` (reason, details, status — handled in the Supabase dashboard).
- `verifications` — type, status, provider, provider reference, timestamps. No document images, no ID numbers.
- `events` — user id, type (view_profile, view_property, like, pass, save, message_sent, match, …), target, metadata, timestamp. Append-only; this is the future training data.
- `match_scores` (optional cache) — pair, score, category breakdown, algorithm version.

Blocked users never appear to each other in People, matches or chat.

### 6.3 Matching (V1: rules + weighted scoring)

1. **Hard filters** remove impossible pairs before scoring: blocked, already swiped, budget ranges don't overlap, move-in more than 2 months apart, no shared area, flatmate gender preference not met, a deal-breaker conflict (e.g. "never with smokers" vs smoker).
2. **Category scores (0–100)** per factor, with the weights from the source doc: budget 15, location 15, move-in 10, lease duration 5, cleanliness 10, sleep 10, noise 8, social 8, guests 5, smoking 7, pets 3, food 2 (total 98; personality takes the remaining 2).
   - Ordinal answers (cleanliness 1–5, noise, social, guests): score = 100 − (distance / max distance × 100), with a small table for non-linear cases (night owl vs early sleeper ≈ 30).
   - Budget: range overlap ÷ smaller range. Location: shared areas ÷ fewer areas chosen. Move-in: 100 at the same month, falling to 0 at 2 months.
3. **Overall** = weighted average, rounded.
4. **Explanation:** the top 3–5 matching factors as ✓ lines, and any category under 50 as a ⚠ line; one generated summary sentence from templates ("You both prefer a clean, social home and have similar budgets.").
5. **Property match:** budget fit (per-person rent vs budget), area, move-in vs availability, room type, house rules vs lifestyle (pets, smoking). Same explanation format.
6. **Versioned:** each score records an `algorithm_version`, so weights can change later and be compared.

Copy follows "We found 8 people who look compatible with your lifestyle." Every card has "Why am I seeing this?".

### 6.4 Verification (free for now, swappable later)

One server-side interface, `VerificationProvider`, with `verifyUniversity`, `verifyIdentity`, `verifyPhone`. This iteration's implementations:
- **University:** a one-time code sent to an email address on the university's domain (domains in the `universities` table). Fallback for students without a university email: upload a student ID card, read it by OCR, then mark it for manual approval in the dashboard.
- **Identity (this iteration: full screens, stubbed check):** the user photographs an ID (student ID, PAN or driving licence; Aadhaar only with the number masked) and takes a live selfie. The images go to a private Storage bucket → the `verify-identity` Edge Function → `StubProvider`, which auto-approves after a short delay and deletes the images. *Follow-up iteration:* an **open-source verification service** (Python, Docker, reached from hosted Supabase through a free tunnel). OCR reads the name and date of birth and checks them against the profile, and an open-source face-match library compares the selfie to the ID photo. The result is pass, fail or manual review.
- **Phone:** stubbed (marked "coming soon") unless a free SMS route is found; Supabase test numbers are used in development.
- Later: HyperVerge, Onfido or Persona plug into the same interface. No app changes.

The badges are University verified, Identity verified and Phone verified. Property verified is a seeded flag.

### 6.5 Safety

- Chat is in-app only. Contact details never appear on a profile.
- Report reasons include fake profile, harassment, scam/payment request, inappropriate photos and other.
- Block hides both people from each other everywhere, at once.
- A first-message safety tip: "Never pay a deposit before a viewing."

### 6.6 Seed data

Because there's no landlord side yet:
- About 30 realistic Bengaluru listings across the areas, with stock photos (licensed for use, e.g. Unsplash).
- About 40 fictional student profiles covering a spread of lifestyles, so the People tab isn't empty. They're clearly marked as demo data in the database, and production must be able to filter them out.
- The universities/colleges list with email domains: Christ University, Jain University, PES University, RV College of Engineering, IISc, BMS College of Engineering, St. Joseph's University, Mount Carmel College, M S Ramaiah, NIMHANS/NLSIU (optional), Azim Premji University.

## 7. Decisions made in this conversation

- Bengaluru first; Dubai is the next market.
- Student side only.
- Expo + Supabase.
- Open-source verification now, paid APIs later.
- Group matching is out of scope.
- Licensing and marketing are handled separately; a licensing research doc comes after the first iteration.

## 8. Builder's calls (stated, open to override)

- **Navigation:** Expo Router.
- **Server state:** TanStack Query.
- **Forms:** react-hook-form + zod.
- **Styling:** NativeWind (Tailwind classes) with a small theme of tokens.
- **Sign-in:** email OTP rather than phone, because it's free; this can be changed.
- **Tests:** Jest unit tests for the matching module (the most important code); RLS policy tests via SQL; a manual end-to-end script for the two-phone flow.
- **On-device:** no ML Kit this iteration (the identity check is stubbed), so the app runs in Expo Go during development. A custom dev client comes with the real checker.
- **Hosting:** hosted Supabase (free cloud project), so any test phone can reach it. No Docker is needed this iteration. Database migrations and Edge Functions are kept in the repo and deployed with the Supabase CLI.
- **Email (no domain yet):** sign-in uses Supabase's built-in email, which only reaches the project's team, plus seeded test logins. University email codes go through the same path for now. Before outside testers join: buy a domain and add Resend's free tier as custom SMTP.
- **Demo profiles:** seeded demo profiles never start a like. In development builds only, a configurable subset auto-likes back after a short delay, so the match → chat flow can be shown on one device. Demo rows carry `is_demo = true` and are excluded when a production flag is set.
- **Test devices:** the Mac has Xcode but no iOS Simulator runtimes and no Android emulator installed. One of them is installed before the first run (see the plan).
- **Brand:** working name "Homie"; placeholder brand (colours, logo) until the brand work in the source doc's §36B is done.
- **Push notifications:** match and message push is nice to have. It goes in the plan as the last item.
