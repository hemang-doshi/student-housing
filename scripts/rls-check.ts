// Checks RLS policies and match triggers against the hosted project.
// Usage: deno run -A scripts/rls-check.ts [--smoke-functions]
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { env } from './_env.ts';

const url = env('EXPO_PUBLIC_SUPABASE_URL');
const anon = env('EXPO_PUBLIC_SUPABASE_ANON_KEY');
const service = createClient(url, env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

type U = { id: string; c: SupabaseClient };
const created: string[] = [];

async function tempUser(tag: string): Promise<U> {
  const email = `rls-${tag}-${crypto.randomUUID().slice(0, 8)}@homie.test`;
  const password = crypto.randomUUID() + 'Aa1!';
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  created.push(data.user.id);
  const c = createClient(url, anon, { auth: { persistSession: false } });
  const s = await c.auth.signInWithPassword({ email, password });
  if (s.error) throw s.error;
  return { id: data.user.id, c };
}

const must = <T extends { error: unknown }>(r: T) => { if (r.error) throw r.error; return r; };
const like = (u: U, t: U) => u.c.from('swipes').insert({ swiper_id: u.id, target_id: t.id, direction: 'like' });
const pairFilter = (a: U, b: U) => {
  const [x, y] = a.id < b.id ? [a.id, b.id] : [b.id, a.id];
  return service.from('matches').select('id').eq('user_a', x).eq('user_b', y);
};

async function main() {
  const A = await tempUser('a');
  const B = await tempUser('b');

  // profile row created by trigger; owner can edit allowed columns, not verification flags
  assertEquals((await A.c.from('profiles').update({ first_name: 'Asha', dob: '2004-01-01', onboarding_completed: true }).eq('id', A.id)).error, null);
  await B.c.from('profiles').update({ first_name: 'Bala', dob: '2003-05-05', onboarding_completed: true }).eq('id', B.id);
  assert((await A.c.from('profiles').update({ identity_verified: true }).eq('id', A.id)).error, 'cannot self-verify');
  assert((await A.c.from('profiles').update({ dob: '2015-01-01' }).eq('id', A.id)).error, '18+ enforced');

  // other users' private rows are hidden
  await B.c.from('preferences').insert({ user_id: B.id, budget_min: 10000, budget_max: 20000 });
  assertEquals((await A.c.from('preferences').select('*').eq('user_id', B.id)).data?.length, 0);
  assertEquals((await A.c.from('profiles').select('*').eq('id', B.id)).data?.length, 0);
  const pub = await A.c.from('public_profiles').select('*').eq('id', B.id).single();
  assertEquals(pub.data?.first_name, 'Bala');
  assertEquals('dob' in (pub.data ?? {}), false);
  assertEquals(typeof pub.data?.age, 'number');

  // spoofed swipe rejected
  assert((await A.c.from('swipes').insert({ swiper_id: B.id, target_id: A.id, direction: 'like' })).error, 'spoof');

  // mutual like + double tap → exactly one match and conversation
  assertEquals((await like(A, B)).error, null);
  assertEquals((await like(B, A)).error, null);
  await like(A, B); // duplicate: PK conflict, ignored
  const m = await pairFilter(A, B);
  assertEquals(m.data?.length, 1);
  const conv = await service.from('conversations').select('id').eq('match_id', m.data![0].id);
  assertEquals(conv.data?.length, 1);
  const convId = conv.data![0].id;

  // members chat; sender cannot be spoofed
  assertEquals((await A.c.from('messages').insert({ conversation_id: convId, sender_id: A.id, kind: 'text', body: 'hi' })).error, null);
  assertEquals((await B.c.from('messages').select('body').eq('conversation_id', convId)).data?.length, 1);
  assert((await A.c.from('messages').insert({ conversation_id: convId, sender_id: B.id, kind: 'text', body: 'x' })).error, 'sender spoof');

  // block → hidden everywhere, chat closed
  assertEquals((await B.c.from('blocks').insert({ blocker_id: B.id, blocked_id: A.id })).error, null);
  assert((await A.c.from('messages').insert({ conversation_id: convId, sender_id: A.id, kind: 'text', body: 'still there?' })).error, 'blocked send');
  assertEquals((await A.c.from('messages').select('id').eq('conversation_id', convId)).data?.length, 0);
  assertEquals((await A.c.from('public_profiles').select('id').eq('id', B.id)).data?.length, 0);
  assertEquals((await B.c.from('public_profiles').select('id').eq('id', A.id)).data?.length, 0);
  assertEquals((await A.c.from('matches').select('id')).data?.length, 0);
  assertEquals((await A.c.from('conversations').select('id')).data?.length, 0);

  // events: own only
  assertEquals((await A.c.from('events').insert({ user_id: A.id, type: 'view_profile' })).error, null);
  assert((await A.c.from('events').insert({ user_id: B.id, type: 'view_profile' })).error, 'event spoof');

  // review fixes ------------------------------------------------------------
  // verification code hashes are not readable by their owner
  must(await service.from('verification_codes').insert({ user_id: A.id, email: 'a@x.in', code_hash: 'h', expires_at: new Date(Date.now() + 6e5).toISOString() }));
  const codes = await A.c.from('verification_codes').select('*');
  assert(codes.error || codes.data?.length === 0, 'code hash hidden');
  // onboarding can't complete without a date of birth (18+ gate)
  const D = await tempUser('d');
  assert((await D.c.from('profiles').update({ first_name: 'D', onboarding_completed: true }).eq('id', D.id)).error, 'dob required');
  // block-relationship helper is not callable as an RPC
  assert((await A.c.rpc('is_blocked', { a: A.id, b: B.id })).error, 'is_blocked not exposed');
  // simultaneous likes still produce exactly one match
  const E = await tempUser('e'), G = await tempUser('g');
  for (const u of [E, G]) await u.c.from('profiles').update({ first_name: 'X', dob: '2001-01-01', onboarding_completed: true }).eq('id', u.id);
  await Promise.all([like(E, G), like(G, E)]);
  assertEquals((await pairFilter(E, G)).data?.length, 1, 'concurrent likes match');
  // uploads work without upsert; id-checks are write+delete only for the owner
  const png = new Uint8Array([137, 80, 78, 71]);
  assertEquals((await A.c.storage.from('avatars').upload(`${A.id}/t.png`, png, { contentType: 'image/png', upsert: false })).error, null);
  assertEquals((await A.c.storage.from('id-checks').upload(`${A.id}/t-id.jpg`, png, { contentType: 'image/jpeg', upsert: false })).error, null);
  assert((await A.c.storage.from('id-checks').download(`${A.id}/t-id.jpg`)).error, 'id-checks unreadable');
  assertEquals((await A.c.storage.from('id-checks').remove([`${A.id}/t-id.jpg`])).error, null);
  await service.storage.from('avatars').remove([`${A.id}/t.png`]);

  // delete-account: a third user matches A, then deletes themself; everything of theirs is gone
  const C = await tempUser('c');
  await C.c.from('profiles').update({ first_name: 'Chandra', dob: '2002-02-02', onboarding_completed: true }).eq('id', C.id);
  await like(A, C); await like(C, A);
  assertEquals((await A.c.from('matches').select('id')).data?.length, 1);
  const del = await C.c.functions.invoke('delete-account', { body: {} });
  assertEquals(del.error, null);
  assertEquals(del.data?.deleted, true);
  created.splice(created.indexOf(C.id), 1);
  for (const [t, col] of [['profiles', 'id'], ['swipes', 'swiper_id'], ['swipes', 'target_id'], ['preferences', 'user_id']] as const) {
    assertEquals((await service.from(t).select(col).eq(col, C.id)).data?.length, 0, `${t}.${col} cleared`);
  }
  assertEquals((await A.c.from('matches').select('id')).data?.length, 0);

  if (Deno.args.includes('--smoke-functions')) await smokeFunctions();
  console.log('all RLS checks passed');
}

async function smokeFunctions() {
  const email = env('EXPO_PUBLIC_DEV_TEST_EMAIL_2');
  const c = createClient(url, anon, { auth: { persistSession: false } });
  const s = await c.auth.signInWithPassword({ email, password: env('TEST_USER_PASSWORD') });
  if (s.error) throw s.error;
  const people = await c.functions.invoke('match-people', { body: {} });
  assertEquals(people.error, null);
  assert(people.data.count > 0, 'match-people returns results');
  const homes = await c.functions.invoke('match-homes', { body: {} });
  assertEquals(homes.error, null);
  assert(homes.data.results.length > 0, 'match-homes returns results');
  console.log(`functions smoke ok: ${people.data.count} people, ${homes.data.results.length} homes`);
}

try {
  await main();
} finally {
  for (const id of created) await service.auth.admin.deleteUser(id);
}
