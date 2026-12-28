import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { routeFor } from '@/auth/route';
import { useSession } from '@/auth/SessionProvider';
import { tokens } from '@/theme/tokens';

export default function Splash() {
  const { session, profile, loading, profileError, refreshProfile } = useSession();
  const [minTimeDone, setMinTimeDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinTimeDone(true), 1200);
    return () => clearTimeout(t);
  }, []);

  // Signed in: wait until we actually know whether onboarding is done.
  const ready = !loading && (!session || profile !== null);
  if (minTimeDone && ready) {
    return <Redirect href={routeFor({ session: Boolean(session), onboardingCompleted: profile?.onboardingCompleted ?? null })} />;
  }

  return (
    <View style={styles.root}>
      <Text style={styles.logo}>Homie</Text>
      <Text style={styles.tagline}>Find your home. Find your flatmates.</Text>
      {minTimeDone && session && profileError ? (
        <Pressable onPress={() => refreshProfile()} style={styles.retry} accessibilityRole="button">
          <Text style={styles.retryText}>Couldn’t load your profile. Tap to retry.</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: tokens.colors.primary },
  logo: { fontSize: 48, fontFamily: tokens.fonts.display, color: tokens.colors.primaryText, letterSpacing: -1 },
  retry: { marginTop: tokens.spacing.xl, paddingHorizontal: 16, paddingVertical: 10, borderRadius: tokens.radii.pill, backgroundColor: '#ffffff22' },
  retryText: { color: tokens.colors.primaryText, fontFamily: tokens.fonts.bodySemibold },
  tagline: { marginTop: tokens.spacing.sm, fontSize: tokens.font.body, color: tokens.colors.primaryText, opacity: 0.9 },
});
