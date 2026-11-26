import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/auth/SessionProvider';
import { supabase } from '@/lib/supabase';

export function useMyProfile() {
  const { session } = useSession();
  const me = session?.user.id;
  return useQuery({
    queryKey: ['me', me],
    enabled: Boolean(me),
    queryFn: async () => {
      const [p, pr, l] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', me!).single(),
        supabase.from('preferences').select('*').eq('user_id', me!).maybeSingle(),
        supabase.from('lifestyle').select('*').eq('user_id', me!).maybeSingle(),
      ]);
      if (p.error) throw p.error;
      return { profile: p.data, prefs: pr.data, lifestyle: l.data };
    },
  });
}
