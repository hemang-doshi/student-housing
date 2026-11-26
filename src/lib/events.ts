import { supabase } from './supabase';

export type EventType =
  | 'view_property' | 'view_profile' | 'like' | 'pass' | 'save' | 'unsave' | 'message_sent' | 'match_shown' | 'share_property';

/** Fire-and-forget behavioural event (future training data). Never throws. */
export async function logEvent(type: EventType, targetId?: string, metadata: Record<string, unknown> = {}): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) return;
    await supabase.from('events').insert({ user_id: userId, type, target_id: targetId ?? null, metadata });
  } catch {
    // analytics must never break the app
  }
}
