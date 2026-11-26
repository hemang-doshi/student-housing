import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { type Href, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/SessionProvider';
import { Button } from '@/components/ui';
import { matchApi } from '@/lib/api';
import { logEvent } from '@/lib/events';
import { avatarUrl } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { tokens } from '@/theme/tokens';

export default function MatchModal() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const router = useRouter();
  const { session } = useSession();
  const me = session?.user.id;

  const q = useQuery({
    queryKey: ['match', matchId],
    enabled: Boolean(me),
    queryFn: async () => {
      const m = await supabase.from('matches').select('id, user_a, user_b, conversations(id)').eq('id', matchId).single();
      if (m.error) throw m.error;
      const otherId = m.data.user_a === me ? m.data.user_b : m.data.user_a;
      const [other, myPrefs] = await Promise.all([
        matchApi.people({ personId: otherId }),
        supabase.from('preferences').select('areas').eq('user_id', me!).maybeSingle(),
      ]);
      const conv = Array.isArray(m.data.conversations) ? m.data.conversations[0] : m.data.conversations;
      const person = other.results[0]?.person;
      const shared = (person?.areas ?? []).filter((a) => (myPrefs.data?.areas ?? []).includes(a));
      return { person, conversationId: (conv as { id: string } | null)?.id, sharedAreas: shared };
    },
  });
  useEffect(() => { logEvent('match_shown', matchId); }, [matchId]);

  return (
    <SafeAreaView style={styles.root}>
      <Stack.Screen options={{ presentation: 'modal' }} />
      {!q.data ? <ActivityIndicator color="#fff" /> : (
        <View style={styles.inner}>
          <Text style={styles.title}>🎉 It’s a Match!</Text>
          {q.data.person ? <Image source={{ uri: avatarUrl(q.data.person.photoUrl) }} style={styles.avatar} /> : null}
          <Text style={styles.text}>You and {q.data.person?.firstName ?? 'your match'} are interested in living together.</Text>
          <View style={{ alignSelf: 'stretch', gap: 12, marginTop: 24 }}>
            <Button label="Start chatting" variant="secondary"
              onPress={() => q.data!.conversationId && router.replace(`/chat/${q.data!.conversationId}` as Href)} />
            <Button label="Find homes together" variant="ghost"
              onPress={() => router.replace(`/(tabs)/home?mode=homes&areas=${q.data!.sharedAreas.join(',')}` as Href)} />
            <Button label="Keep browsing" variant="ghost" onPress={() => router.back()} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tokens.colors.primary, justifyContent: 'center' },
  inner: { alignItems: 'center', padding: tokens.spacing.xxl, gap: tokens.spacing.md },
  title: { fontSize: 34, fontWeight: '800', color: '#fff' },
  avatar: { width: 140, height: 140, borderRadius: 70, backgroundColor: '#ffffff33' },
  text: { fontSize: 18, color: '#fff', textAlign: 'center', lineHeight: 26 },
});
