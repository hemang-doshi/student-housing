// Idempotent seed for the hosted dev project (service role). Usage: deno run -A scripts/seed.ts [--reset-test-passwords]
import { createClient } from 'npm:@supabase/supabase-js@2';
import { env } from './_env.ts';

const db = createClient(env('EXPO_PUBLIC_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
const read = async (f: string) => JSON.parse(await Deno.readTextFile(new URL(`../supabase/seed-data/${f}`, import.meta.url)));
const must = <T extends { error: unknown }>(r: T, what: string) => { if (r.error) throw new Error(`${what}: ${JSON.stringify(r.error)}`); return r; };

let inserted = 0;

async function upsertCounting(table: string, rows: Record<string, unknown>[], key: string) {
  const before = await db.from(table).select(key, { count: 'exact', head: true });
  must(await db.from(table).upsert(rows, { onConflict: key }), table);
  const after = await db.from(table).select(key, { count: 'exact', head: true });
  inserted += (after.count ?? 0) - (before.count ?? 0);
  return after.count ?? 0;
}

/** Finds a user by email or creates one. Returns the auth user id. */
async function ensureUser(email: string, password?: string): Promise<string> {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email === email);
    if (hit) {
      // Changing a password revokes every session of that user (phones get "unauthorized" from functions),
      // so existing accounts keep theirs unless explicitly asked.
      if (password && Deno.args.includes('--reset-test-passwords')) await db.auth.admin.updateUserById(hit.id, { password });
      return hit.id;
    }
    if (data.users.length < 1000) break;
  }
  const { data, error } = await db.auth.admin.createUser({
    email, email_confirm: true, password: password ?? crypto.randomUUID() + 'Aa1!', // demo passwords are random and never printed
  });
  if (error) throw error;
  inserted++;
  return data.user.id;
}

const universities = (await read('universities.json')).map((u: { id: string; name: string; emailDomains: string[]; nearAreas: string[] }) =>
  ({ id: u.id, name: u.name, city: 'bengaluru', country: 'IN', email_domains: u.emailDomains, near_areas: u.nearAreas }));
const areas = (await read('areas.json')).map((a: { id: string; name: string; lat: number; lng: number; neighbors: string[]; photo_url?: string; photo_credit?: unknown }) =>
  ({ id: a.id, name: a.name, city: 'bengaluru', country: 'IN', lat: a.lat, lng: a.lng, neighbors: a.neighbors, photo_url: a.photo_url ?? null, photo_credit: a.photo_credit ?? null }));

const totals: Record<string, number> = {};
totals.universities = await upsertCounting('universities', universities, 'id');
totals.areas = await upsertCounting('areas', areas, 'id');
// Homes are real and come from the ingestion pipeline (scripts/ingest), not from this seed.

const demo = await read('demo-profiles.json');
for (const d of demo) {
  const id = await ensureUser(d.email);
  must(await db.from('profiles').update({ ...d.profile, is_demo: true, auto_like_back: d.auto_like_back, onboarding_completed: true }).eq('id', id), `profile ${d.email}`);
  must(await db.from('preferences').upsert({ user_id: id, currency: 'INR', ...d.preferences }), `prefs ${d.email}`);
  must(await db.from('lifestyle').upsert({ user_id: id, ...d.lifestyle }), `lifestyle ${d.email}`);
}
totals.demoProfiles = demo.length;

// Test logins: account 1 starts fresh (tests onboarding); account 2 is onboarded (smoke tests, two-device chat).
const pw = env('TEST_USER_PASSWORD');
const t1 = await ensureUser(env('EXPO_PUBLIC_DEV_TEST_EMAIL_1'), pw);
const t2 = await ensureUser(env('EXPO_PUBLIC_DEV_TEST_EMAIL_2'), pw);
void t1;
must(await db.from('profiles').update({ first_name: 'Tara', dob: '2004-08-14', gender: 'female', university_id: 'christ', course: 'BCom',
  study_year: 2, graduation_year: 2028, bio: 'Test account 2', onboarding_completed: true }).eq('id', t2), 'test2 profile');
must(await db.from('preferences').upsert({ user_id: t2, looking_for: ['room', 'flatmates'], areas: ['koramangala', 'btm', 'hsr'],
  budget_min: 10000, budget_max: 22000, currency: 'INR', move_in: '2027-01-01', duration_months: 12,
  accommodation_types: ['private_room', 'pg', '2bhk', '3bhk'], flatmate_gender: 'any' }), 'test2 prefs');
must(await db.from('lifestyle').upsert({ user_id: t2, cleanliness: 4, sleep: 'night', noise: 'moderate', social: 'balanced',
  guests: 'sometimes', smoking: 'non', food: 'no_pref', pets: 'okay', study: 'normal', personality: 'balance', deal_breakers: {} }), 'test2 lifestyle');
must(await db.from('app_settings').update({ demo_mode: true }).eq('id', true), 'settings');

console.log(`${inserted} inserted · totals: ${Object.entries(totals).map(([k, v]) => `${k} ${v}`).join(', ')}`);
