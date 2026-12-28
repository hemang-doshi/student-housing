import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { type Href, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/SessionProvider';
import { Button } from '@/components/ui';
import { matchApi } from '@/lib/api';
import { logEvent } from '@/lib/events';
import { haptics } from '@/lib/haptics';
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
  // Peak-end rule: the match is the app's best moment, so it gets the one big celebration.
  const ready = Boolean(q.data);
  useEffect(() => { if (ready) haptics.success(); }, [ready]);

  return (
    <LinearGradient colors={tokens.gradients.matchGlow} style={{ flex: 1 }}>
    <SafeAreaView style={styles.root}>
      <Stack.Screen options={{ presentation: 'modal' }} />
      {!q.data ? <ActivityIndicator color={tokens.colors.accent} /> : (
        <View style={styles.inner}>
          <Animated.Text entering={ZoomIn.springify().damping(12)} style={styles.kicker}>IT’S A MATCH</Animated.Text>
          <Animated.Text entering={ZoomIn.delay(60).springify().damping(12)} style={styles.title} accessibilityRole="header">
            {`You and ${q.data.person?.firstName ?? 'your match'} could be flatmates.`}
          </Animated.Text>
          {q.data.person ? (
            <Animated.View entering={ZoomIn.delay(120).springify().damping(10)} style={styles.ring}>
              <Image source={{ uri: avatarUrl(q.data.person.photoUrl) }} style={styles.avatar} />
            </Animated.View>
          ) : null}
          <Animated.Text entering={FadeInDown.delay(220)} style={styles.text}>You both liked each other. Say hi and see if the vibe matches the score.</Animated.Text>
          <Animated.View entering={FadeInDown.delay(320)} style={{ alignSelf: 'stretch', gap: 12, marginTop: 24 }}>
            <Button label={`Say hi to ${q.data.person?.firstName ?? 'them'}`} icon="bubble.left.fill"
              onPress={() => q.data!.conversationId && router.replace(`/chat/${q.data!.conversationId}` as Href)} />
            <Button label="Find homes together" variant="secondary"
              onPress={() => router.replace(`/(tabs)/home?mode=homes&areas=${q.data!.sharedAreas.join(',')}` as Href)} />
            <Button label="Keep exploring" variant="ghost" onPress={() => router.back()} />
          </Animated.View>
        </View>
      )}
    </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center' },
  inner: { alignItems: 'center', padding: tokens.spacing.xxl, gap: tokens.spacing.md },
  kicker: { fontFamily: tokens.fonts.bodyBold, fontSize: 13, letterSpacing: 2, color: tokens.colors.accent },
  title: { fontSize: 32, lineHeight: 36, fontFamily: tokens.fonts.display, color: tokens.colors.text, textAlign: 'center', letterSpacing: -0.6 },
  ring: { padding: 6, borderRadius: 82, backgroundColor: tokens.colors.surfaceRaised, borderWidth: 3, borderColor: tokens.colors.gold },
  avatar: { width: 152, height: 152, borderRadius: 76, backgroundColor: tokens.colors.primarySoft },
  text: { fontSize: 17, fontFamily: tokens.fonts.body, color: tokens.colors.muted, textAlign: 'center', lineHeight: 24 },
});
