# Homie — student app (Bengaluru MVP)

Expo app for students: onboarding → explained matching for people and homes → like/pass → match → in-app chat. Backend is hosted Supabase.

- Design: `docs/superpowers/specs/2026-11-26-homie-student-app-design.md`
- Plan: `docs/superpowers/plans/2026-11-26-homie-student-app.md`

## Prerequisites

- Node 20+, Deno 2 (`brew install deno`)
- Xcode with an iOS Simulator runtime (Xcode → Settings → Components → iOS)
- A Supabase project (region `ap-south-1`), Email OTP enabled, and `{{ .Token }}` added to the Magic Link email template
- Supabase CLI comes from the project's devDependencies (`npx supabase …`)

## Configure

Copy `.env.example` to `.env.local` and fill it in. Key names only. Never commit values:

| Key | Used by |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` | app, scripts |
| `EXPO_PUBLIC_DEV_TEST_EMAIL_1/2`, `EXPO_PUBLIC_DEV_TEST_PASSWORD` | dev-only test logins on the sign-in screen |
| `SUPABASE_SERVICE_ROLE_KEY`, `TEST_USER_PASSWORD` | scripts only (never bundled) |

## Set up the backend

```bash
npx supabase login
npx supabase link --project-ref <ref>
npx supabase db push
npx supabase secrets set DEV_RETURN_CODES=true
for f in match-people match-homes verify-university verify-identity delete-account; do npx supabase functions deploy $f --use-api; done
deno run -A scripts/seed.ts
```

## Run

```bash
npx expo start --ios
```

On the sign-in screen (dev builds only), "Use test account 1" goes through onboarding, and "Use test account 2" is already onboarded.

## Test

```bash
deno test supabase/functions          # matching engine, handlers, verification stub
npx jest                              # app units
npx tsc --noEmit                      # types
deno run -A scripts/rls-check.ts --smoke-functions   # RLS, triggers, deletion, live functions (hosted project)
```

## Demo mode

`app_settings.demo_mode` (default `true`) shows the 40 seeded demo students and 32 demo listings. 15 demo students like you back. Turn it off before real users arrive:

```sql
update app_settings set demo_mode = false;
```

## Known gaps (this iteration)

- University codes appear in a dev banner. No email is sent until a domain + Resend SMTP is set up.
- Identity check is a stub that auto-approves. The open-source OCR + face-match service comes next.
- Phone verification, push notifications and lifestyle editing are "coming soon".
- University email domains in `supabase/seed-data/universities.json` need confirming against each university's site.
- Listing photos are placeholders (picsum.photos).
