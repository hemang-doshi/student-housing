import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { PERSON_SELECT, type PersonRow, type PropertyRow } from './rows.ts';

export async function loadContext(db: SupabaseClient, userId: string) {
  const [viewer, people, swipes, blocks, areas, settings] = await Promise.all([
    db.from('profiles').select(PERSON_SELECT).eq('id', userId).single(),
    db.from('profiles').select(PERSON_SELECT).eq('city', 'bengaluru').eq('onboarding_completed', true).neq('id', userId),
    db.from('swipes').select('target_id, direction').eq('swiper_id', userId),
    db.from('blocks').select('blocker_id, blocked_id').or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`),
    db.from('areas').select('id, neighbors'),
    db.from('app_settings').select('demo_mode').single(),
  ]);
  for (const r of [viewer, people, swipes, blocks, areas, settings]) if (r.error) throw r.error;
  return {
    viewer: viewer.data as unknown as PersonRow,
    people: (people.data ?? []) as unknown as PersonRow[],
    swiped: new Set((swipes.data ?? []).map((s) => s.target_id as string)),
    passed: new Set((swipes.data ?? []).filter((s) => s.direction === 'pass').map((s) => s.target_id as string)),
    blocked: new Set((blocks.data ?? []).map((b) => (b.blocker_id === userId ? b.blocked_id : b.blocker_id) as string)),
    neighbors: Object.fromEntries((areas.data ?? []).map((a) => [a.id, a.neighbors])) as Record<string, string[]>,
    demoMode: Boolean(settings.data?.demo_mode),
  };
}

export async function loadProperties(db: SupabaseClient, ids?: string[]): Promise<PropertyRow[]> {
  let q = db.from('properties').select('*, units(kind, ac, rent, deposit, beds_available)').eq('city', 'bengaluru').eq('status', 'live');
  if (ids) q = q.in('id', ids);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as PropertyRow[];
}
