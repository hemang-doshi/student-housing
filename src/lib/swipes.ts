import { logEvent } from './events';
import { supabase } from './supabase';

/** Records a like/pass. A repeat (unique conflict) counts as success. */
export async function swipe(targetId: string, direction: 'like' | 'pass', score?: number): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const me = data.session?.user.id;
  if (!me) throw new Error('Not signed in');
  const { error } = await supabase.from('swipes').insert({ swiper_id: me, target_id: targetId, direction });
  if (error && error.code !== '23505') throw error;
  logEvent(direction, targetId, score === undefined ? {} : { score });
}
