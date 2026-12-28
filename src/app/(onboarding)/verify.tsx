import { type Href, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';


import { useSession } from '@/auth/SessionProvider';
import { Body } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { useOnboardingDraft } from '@/onboarding/draft';
import { saveOnboarding } from '@/onboarding/save';
import { StepScaffold } from '@/onboarding/StepScaffold';
import { tokens } from '@/theme/tokens';

export default function Verify() {
  const router = useRouter();
  const { session, refreshProfile } = useSession();
  const { draft, set, reset } = useOnboardingDraft();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  // Save answers so verification can read the chosen university.
  useEffect(() => {
    if (!session || saved) return;
    saveOnboarding(session.user.id, draft, { complete: false })
      .then((d) => { set({ photoPath: d.photoPath }); setSaved(true); })
      .catch((e) => setError(e.message ?? 'Could not save your answers.'));
  }, [session, saved, draft, set]);

  async function finish() {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      await saveOnboarding(session.user.id, useOnboardingDraft.getState().draft, { complete: true });
      haptics.success(); // end on a high note (peak-end rule)
      reset();
      await refreshProfile();
    } catch (e) {
      haptics.error();
      setError((e as Error).message ?? 'Could not finish. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const rows: { title: string; text: string; href?: Href }[] = [
    { title: '🎓 University verified', text: 'Confirm with your university email', href: '/verify/university' as Href },
    { title: '🪪 Identity verified', text: 'Photo of an ID + a selfie', href: '/verify/identity' as Href },
    { title: '📱 Phone verified', text: 'Coming soon' },
  ];

  return (
    <StepScaffold step="verify" title="Get verified" subtitle="Verified profiles get more matches and feel safer to chat with."
      nextLabel="Finish" onNext={finish} busy={busy} error={error} canContinue={saved}>
      {rows.map((r) => (
        <Pressable key={r.title} disabled={!r.href || !saved} onPress={() => r.href && router.push(r.href)}
          style={[styles.row, !r.href && { opacity: 0.5 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{r.title}</Text>
            <Text style={styles.text}>{r.text}</Text>
          </View>
          {r.href ? <Text style={styles.chev}>›</Text> : null}
        </Pressable>
      ))}
      <Body muted>You can also do this later from your profile.</Body>
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', padding: tokens.spacing.lg, borderRadius: tokens.radii.md,
    borderWidth: 1, borderColor: tokens.colors.border, backgroundColor: tokens.colors.surface },
  title: { fontSize: tokens.font.body, fontFamily: tokens.fonts.bodyBold, color: tokens.colors.text },
  text: { fontSize: tokens.font.small, color: tokens.colors.muted, marginTop: 2 },
  chev: { fontSize: 24, color: tokens.colors.muted },
});
