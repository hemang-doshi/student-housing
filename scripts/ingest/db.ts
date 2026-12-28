import { createClient } from 'npm:@supabase/supabase-js@2';
import { env } from '../_env.ts';

export const db = createClient(env('EXPO_PUBLIC_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
export const must = <T extends { error: unknown }>(r: T, what: string): T => {
  if (r.error) throw new Error(`${what}: ${JSON.stringify(r.error)}`);
  return r;
};
/** Upserts in chunks (PostgREST payload limits). */
export async function upsertChunks(table: string, rows: Record<string, unknown>[], onConflict: string, size = 200) {
  for (let i = 0; i < rows.length; i += size) must(await db.from(table).upsert(rows.slice(i, i + size), { onConflict }), table);
}
