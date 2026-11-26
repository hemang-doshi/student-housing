import { type Href, useRouter } from 'expo-router';
import { useEffect } from 'react';

import { useSession } from '@/auth/SessionProvider';
import { queryClient } from '@/lib/queryClient';
import { supabase } from '@/lib/supabase';

/** Delay before showing "It's a match" — makes an instant demo like-back feel natural. */
export const MATCH_MODAL_DELAY_MS = 1500;

/** Listens for new matches involving the current user and opens the match modal. */
export function useMatchListener() {
  const router = useRouter();
  const { session } = useSession();
  const uid = session?.user.id;

  useEffect(() => {
    if (!uid) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const onInsert = (payload: { new: { id: string; user_a: string; user_b: string } }) => {
      const m = payload.new;
      if (m.user_a !== uid && m.user_b !== uid) return;
      queryClient.invalidateQueries({ queryKey: ['matches'] });
      timers.push(setTimeout(() => router.push(`/match/${m.id}` as Href), MATCH_MODAL_DELAY_MS));
    };
    const ch = supabase
      .channel(`matches-${uid}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'matches', filter: `user_a=eq.${uid}` }, onInsert)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'matches', filter: `user_b=eq.${uid}` }, onInsert)
      .subscribe();
    return () => {
      timers.forEach(clearTimeout);
      supabase.removeChannel(ch);
    };
  }, [uid, router]);
}
