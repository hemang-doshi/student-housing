import { supabase } from '@/lib/supabase';
import { uploadFile } from '@/lib/storage';

import { draftToRows } from './rows';
import type { OnboardingDraft } from './types';

/**
 * Writes profile, preferences and lifestyle. `complete` flips onboarding_completed last,
 * only after all three writes succeeded.
 */
export async function saveOnboarding(userId: string, draft: OnboardingDraft, opts: { complete: boolean }): Promise<OnboardingDraft> {
  let d = draft;
  if (d.photoUri && !d.photoPath) {
    const path = await uploadFile('avatars', `${userId}/avatar-${Date.now()}.jpg`, d.photoUri);
    d = { ...d, photoPath: path };
  }
  const rows = draftToRows(userId, d);
  const p = await supabase.from('profiles').update(rows.profile).eq('id', userId);
  if (p.error) throw p.error;
  const pr = await supabase.from('preferences').upsert(rows.preferences);
  if (pr.error) throw pr.error;
  const l = await supabase.from('lifestyle').upsert(rows.lifestyle);
  if (l.error) throw l.error;
  if (opts.complete) {
    const c = await supabase.from('profiles').update({ onboarding_completed: true }).eq('id', userId);
    if (c.error) throw c.error;
  }
  return d;
}
