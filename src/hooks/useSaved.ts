import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/auth/SessionProvider';
import { logEvent } from '@/lib/events';
import { supabase } from '@/lib/supabase';

export function useSaved() {
  const { session } = useSession();
  const qc = useQueryClient();
  const userId = session?.user.id;
  const key = ['saved', userId];

  const q = useQuery({
    queryKey: key,
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.from('saved_properties').select('property_id').eq('user_id', userId!);
      if (error) throw error;
      return new Set((data ?? []).map((r) => r.property_id as string));
    },
  });

  const m = useMutation({
    mutationFn: async (propertyId: string) => {
      const was = q.data?.has(propertyId);
      const r = was
        ? await supabase.from('saved_properties').delete().eq('user_id', userId!).eq('property_id', propertyId)
        : await supabase.from('saved_properties').insert({ user_id: userId!, property_id: propertyId });
      if (r.error) throw r.error;
      logEvent(was ? 'unsave' : 'save', propertyId);
    },
    onMutate: async (propertyId) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<Set<string>>(key);
      const next = new Set(prev);
      if (next.has(propertyId)) next.delete(propertyId); else next.add(propertyId);
      qc.setQueryData(key, next);
      return { prev };
    },
    onError: (_e, _id, ctx) => ctx?.prev && qc.setQueryData(key, ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: ['saved'] }),
  });

  return { saved: q.data ?? new Set<string>(), toggle: (id: string) => m.mutateAsync(id) };
}
