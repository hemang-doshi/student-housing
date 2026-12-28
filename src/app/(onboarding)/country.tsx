import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { supabase } from '@/lib/supabase';
import { useOnboardingDraft } from '@/onboarding/draft';
import { goToStep, StepScaffold } from '@/onboarding/StepScaffold';
import { tokens } from '@/theme/tokens';

const COUNTRIES = [
  { id: 'IN', flag: '🇮🇳', name: 'India', note: 'Bengaluru', available: true },
  { id: 'AE', flag: '🇦🇪', name: 'United Arab Emirates', note: 'Coming soon', available: false },
  { id: 'GB', flag: '🇬🇧', name: 'United Kingdom', note: 'Coming soon', available: false },
];

export default function Country() {
  const router = useRouter();
  const lastStep = useOnboardingDraft((s) => s.lastStep);
  const resumed = useRef(false);

  // Resume where the user left off.
  useEffect(() => {
    if (!resumed.current && lastStep !== 'country') {
      resumed.current = true;
      goToStep(router, lastStep);
    }
    resumed.current = true;
  }, [lastStep, router]);

  return (
    <StepScaffold step="country" title="Where are you looking?" subtitle="You can change this later.">
      <View style={{ gap: tokens.spacing.sm }}>
        {COUNTRIES.map((c) => (
          <Pressable key={c.id} disabled={!c.available} accessibilityState={{ selected: c.available, disabled: !c.available }}
            style={[styles.card, c.available && styles.selected, !c.available && { opacity: 0.5 }]}>
            <Text style={styles.flag}>{c.flag}</Text>
            <View>
              <Text style={styles.name}>{c.name}</Text>
              <Text style={styles.note}>{c.note}</Text>
            </View>
          </Pressable>
        ))}
      </View>
      <Pressable onPress={() => supabase.auth.signOut()} accessibilityRole="button" style={{ marginTop: tokens.spacing.xl }}>
        <Text style={{ color: tokens.colors.muted, textAlign: 'center' }}>Not you? Sign out</Text>
      </Pressable>
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: tokens.spacing.md, padding: tokens.spacing.lg,
    borderRadius: tokens.radii.md, borderWidth: 1, borderColor: tokens.colors.border, backgroundColor: tokens.colors.surface },
  selected: { borderColor: tokens.colors.primary, borderWidth: 2 },
  flag: { fontSize: 30 },
  name: { fontSize: tokens.font.body, fontFamily: tokens.fonts.bodyBold, color: tokens.colors.text },
  note: { fontSize: tokens.font.small, color: tokens.colors.muted },
});
