import { useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/auth/SessionProvider';
import { supabase } from '@/lib/supabase';

/** Blocking hides both people from each other everywhere, at once (enforced by RLS). */
export function useBlock() {
  const { session } = useSession();
  const qc = useQueryClient();
  return {
    async block(userId: string) {
      const me = session?.user.id;
      if (!me) throw new Error('Not signed in');
      const { error } = await supabase.from('blocks').insert({ blocker_id: me, blocked_id: userId });
      if (error && error.code !== '23505') throw error;
      for (const key of ['matches', 'people', 'person', 'conversation', 'messages', 'homes']) qc.invalidateQueries({ queryKey: [key] });
    },
  };
}
