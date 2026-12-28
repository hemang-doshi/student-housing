// End-to-end check against the hosted project, driving the backend exactly as the app does.
//   registration → matching (homes + people) → like → match → realtime chat with test account 2.
// Usage: deno run -A scripts/e2e.ts [--keep]
//   --keep leaves the new student ("Riya") matched with test account 2 and a message waiting, for checking on a phone.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { env } from './_env.ts';

const url = env('EXPO_PUBLIC_SUPABASE_URL');
const anon = env('EXPO_PUBLIC_SUPABASE_ANON_KEY');
const service = createClient(url, env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
const keep = Deno.args.includes('--keep');
const must = <T extends { error: unknown }>(r: T, what: string): T => { if (r.error) throw new Error(`${what}: ${JSON.stringify(r.error)}`); return r; };
const step = (s: string) => console.log(`✓ ${s}`);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function signIn(email: string, password: string) {
  const c = createClient(url, anon, { auth: { persistSession: false } });
  const s = must(await c.auth.signInWithPassword({ email, password }), `sign in ${email}`);
  return { id: s.data.user!.id, c };
}
async function call<T>(c: SupabaseClient, fn: string, body: unknown): Promise<T> {
  const r = await c.functions.invoke(fn, { body });
  if (r.error) throw new Error(`${fn}: ${r.error.message}`);
  return r.data as T;
}

// ---------- 1. registration ----------
const email = keep ? 'e2e-riya@homie.test' : `e2e-${crypto.randomUUID().slice(0, 8)}@homie.test`;
const password = crypto.randomUUID() + 'Aa1!';
const existing = (await service.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email);
if (existing) await service.auth.admin.deleteUser(existing.id); // start clean every run
const created = must(await service.auth.admin.createUser({ email, password, email_confirm: true }), 'create user').data.user!;
const me = await signIn(email, password);
assertEquals(me.id, created.id);
const profile0 = must(await me.c.from('profiles').select('id, onboarding_completed').eq('id', me.id).single(), 'profile row');
assertEquals(profile0.data.onboarding_completed, false);
step('sign-up creates a profile row (trigger), not yet onboarded');

// Under-18s can't finish onboarding (database rule, not just UI).
const kid = await me.c.from('profiles').update({ first_name: 'Kid', dob: '2012-01-01', onboarding_completed: true }).eq('id', me.id);
assert(kid.error, 'under-18 completion must be rejected');
step('under-18 completion is rejected by the database');

// Same writes, same order as src/onboarding/save.ts.
const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), (ch) => ch.charCodeAt(0));
const avatarPath = `${me.id}/avatar-${Date.now()}.png`;
must(await me.c.storage.from('avatars').upload(avatarPath, png, { contentType: 'image/png', upsert: false }), 'avatar upload');
must(await me.c.from('profiles').update({ first_name: 'Riya', dob: '2004-03-09', gender: 'female', photo_url: avatarPath, university_id: 'christ',
  course: 'BA Journalism', study_year: 2, graduation_year: 2028, bio: 'E2E test student. From Kochi, loves filter coffee.' }).eq('id', me.id), 'profile');
must(await me.c.from('preferences').upsert({ user_id: me.id, looking_for: ['room', 'flatmates'], areas: ['koramangala', 'btm', 'hsr'], near_university: true,
  budget_min: 8000, budget_max: 16000, currency: 'INR', move_in: '2027-01-01', duration_months: 12, accommodation_types: ['pg'], flatmate_gender: 'any' }), 'preferences');
must(await me.c.from('lifestyle').upsert({ user_id: me.id, cleanliness: 4, sleep: 'night', noise: 'moderate', social: 'balanced', guests: 'sometimes',
  smoking: 'non', food: 'no_pref', pets: 'okay', study: 'normal', personality: 'balance', deal_breakers: {} }), 'lifestyle');
must(await me.c.from('profiles').update({ onboarding_completed: true }).eq('id', me.id), 'complete');
step('registration: avatar upload + profile + preferences + lifestyle + completion (as the user, through RLS)');

// ---------- 2. matching ----------
type Homes = { results: { property: { id: string; genderPolicy: string; rentIsEstimate: boolean; units: unknown[] } }[] };
const homes = await call<Homes>(me.c, 'match-homes', {});
assert(homes.results.length > 0, 'real homes for a Koramangala/BTM/HSR student');
assert(homes.results.every((h) => h.property.genderPolicy !== 'men'), 'a woman never sees men-only PGs');
assert(homes.results.every((h) => h.property.units.length > 0), 'every home has room options');
step(`matching: ${homes.results.length} real homes, none men-only, all with room options`);

const man = await (async () => {
  const e = `e2e-m-${crypto.randomUUID().slice(0, 6)}@homie.test`;
  const u = must(await service.auth.admin.createUser({ email: e, password, email_confirm: true }), 'create man').data.user!;
  const s = await signIn(e, password);
  await s.c.from('profiles').update({ first_name: 'Arjun', dob: '2003-01-01', gender: 'male', university_id: 'christ' }).eq('id', u.id);
  await s.c.from('preferences').upsert({ user_id: u.id, areas: ['koramangala', 'btm', 'hsr'], budget_max: 20000, currency: 'INR', accommodation_types: ['pg'] });
  await s.c.from('lifestyle').upsert({ user_id: u.id });
  await s.c.from('profiles').update({ onboarding_completed: true }).eq('id', u.id);
  return s;
})();
const manHomes = await call<Homes>(man.c, 'match-homes', {});
assert(manHomes.results.every((h) => h.property.genderPolicy !== 'women'), 'a man never sees women-only PGs');
await service.auth.admin.deleteUser(man.id);
step(`gender rule: a man gets ${manHomes.results.length} homes, none women-only`);

type People = { results: { person: { id: string; firstName: string } }[]; count: number };
const people = await call<People>(me.c, 'match-people', {});
assert(people.count > 0, 'compatible demo students');
step(`matching: ${people.count} compatible people`);

// ---------- 3. like → auto like-back → match ----------
const { data: likers } = await service.from('profiles').select('id').eq('is_demo', true).eq('auto_like_back', true);
const target = people.results.find((r) => likers!.some((l) => l.id === r.person.id));
assert(target, 'a compatible demo student who likes back');
must(await me.c.from('swipes').insert({ swiper_id: me.id, target_id: target.person.id, direction: 'like' }), 'like');
await sleep(500);
const myMatches = must(await me.c.from('matches').select('id, conversations(id)'), 'read matches').data!;
assertEquals(myMatches.length, 1, 'like-back creates exactly one match');
step(`like → ${target.person.firstName} liked back → match + conversation created`);

// ---------- 4. realtime chat with test account 2 ----------
const t2 = await signIn(env('EXPO_PUBLIC_DEV_TEST_EMAIL_2'), env('TEST_USER_PASSWORD'));
await service.from('swipes').delete().eq('swiper_id', t2.id).eq('target_id', me.id);
must(await t2.c.from('swipes').insert({ swiper_id: t2.id, target_id: me.id, direction: 'like' }), 't2 likes');
must(await me.c.from('swipes').insert({ swiper_id: me.id, target_id: t2.id, direction: 'like' }), 'me likes t2');
await sleep(500);
const [a, b] = me.id < t2.id ? [me.id, t2.id] : [t2.id, me.id];
const match = must(await t2.c.from('matches').select('id, conversations(id)').eq('user_a', a).eq('user_b', b).single(), 'mutual match').data!;
const convId = (Array.isArray(match.conversations) ? match.conversations[0] : match.conversations as { id: string }).id;
step('mutual like with test account 2 → match + conversation');

const received: string[] = [];
// 'SUBSCRIBED' fires before the Postgres change stream is attached; the system event "Subscribed to PostgreSQL" is the real ready signal.
let pgReady = false;
const ch = t2.c.channel(`e2e-${convId}`).on('postgres_changes',
  { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${convId}` },
  (p) => received.push((p.new as { body: string }).body))
  .on('system', {}, (p: { extension?: string; status?: string }) => { if (p.extension === 'postgres_changes' && p.status === 'ok') pgReady = true; });
ch.subscribe((s) => { if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') throw new Error(`realtime ${s}`); });
for (let i = 0; i < 60 && !pgReady; i++) await sleep(250);
assert(pgReady, 'realtime change stream attached');
const hello = 'Hey Tara! Saw we both like Koramangala — still looking for a PG?';
must(await me.c.from('messages').insert({ conversation_id: convId, sender_id: me.id, kind: 'text', body: hello }), 'send');
for (let i = 0; i < 40 && !received.includes(hello); i++) await sleep(250);
assert(received.includes(hello), 'test account 2 receives the message over realtime');
step('chat: message delivered to the other person in real time');
await t2.c.removeChannel(ch);

must(await t2.c.from('messages').insert({ conversation_id: convId, sender_id: t2.id, kind: 'text', body: 'Hi Riya! Yes, looking near Christ. Want to check a few together?' }), 'reply');
const thread = must(await me.c.from('messages').select('body, sender_id').eq('conversation_id', convId).order('created_at'), 'read thread').data!;
assertEquals(thread.length, 2);
step('chat: reply received; both sides read the same thread');

const outsider = await signIn(env('EXPO_PUBLIC_DEV_TEST_EMAIL_1'), env('TEST_USER_PASSWORD'));
assertEquals((await outsider.c.from('messages').select('id').eq('conversation_id', convId)).data?.length ?? 0, 0);
step('privacy: a third account cannot read the conversation');

if (keep) {
  must(await me.c.from('messages').insert({ conversation_id: convId, sender_id: me.id, kind: 'text', body: 'Reply from your phone and I’ll see it here 👋' }), 'phone ping');
  console.log(`\nKept "Riya" (${email}) matched with test account 2, with messages waiting. Re-run without --keep to clean up.`);
} else {
  await service.auth.admin.deleteUser(me.id);
  step('cleanup: test student deleted (cascade removes their likes, match and chat)');
}
console.log('\nE2E passed.');
Deno.exit(0);
