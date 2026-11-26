import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { routeFor } from '@/auth/route';
import { useSession } from '@/auth/SessionProvider';
import { tokens } from '@/theme/tokens';

export default function Splash() {
  const { session, profile, loading } = useSession();
  const [minTimeDone, setMinTimeDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinTimeDone(true), 1200);
    return () => clearTimeout(t);
  }, []);

  if (minTimeDone && !loading) {
    return <Redirect href={routeFor({ session: Boolean(session), onboardingCompleted: profile?.onboardingCompleted ?? null })} />;
  }

  return (
    <View style={styles.root}>
      <Text style={styles.logo}>Homie</Text>
      <Text style={styles.tagline}>Find your home. Find your flatmates.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: tokens.colors.primary },
  logo: { fontSize: 48, fontWeight: '800', color: tokens.colors.primaryText, letterSpacing: -1 },
  tagline: { marginTop: tokens.spacing.sm, fontSize: tokens.font.body, color: tokens.colors.primaryText, opacity: 0.9 },
});
