import DateTimePicker from '@react-native-community/datetimepicker';
import type { Gender } from '@matching/types';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';

import { Button, Chip, ChipRow, Field } from '@/components/ui';
import { useOnboardingDraft } from '@/onboarding/draft';
import { basicsSchema } from '@/onboarding/schemas';
import { Question, StepScaffold } from '@/onboarding/StepScaffold';
import { tokens } from '@/theme/tokens';

const GENDERS: { id: Gender; label: string }[] = [
  { id: 'female', label: 'Woman' }, { id: 'male', label: 'Man' }, { id: 'non_binary', label: 'Non-binary' }, { id: 'prefer_not', label: 'Prefer not to say' },
];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function Basics() {
  const { draft, set } = useOnboardingDraft();
  const [showDate, setShowDate] = useState(Platform.OS === 'ios');
  const parsed = basicsSchema.safeParse({ firstName: draft.firstName, dob: draft.dob, gender: draft.gender });
  const dobError = draft.dob && !parsed.success ? parsed.error.issues.find((i) => i.path[0] === 'dob')?.message : undefined;

  async function pickPhoto() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!r.canceled) set({ photoUri: r.assets[0].uri, photoPath: undefined });
  }

  const dobValue = draft.dob ? new Date(`${draft.dob}T12:00:00`) : new Date(2005, 0, 1);

  return (
    <StepScaffold step="basics" title="A little about you" subtitle="Just the basics for now." canContinue={parsed.success}>
      <Pressable onPress={pickPhoto} style={styles.photo} accessibilityRole="button" accessibilityLabel="Add profile photo">
        {draft.photoUri ? <Image source={{ uri: draft.photoUri }} style={styles.photoImg} /> : <Text style={styles.photoText}>+ Photo</Text>}
      </Pressable>
      <Field label="First name" value={draft.firstName} onChangeText={(firstName) => set({ firstName })} autoCapitalize="words" />
      <Question label="Date of birth">
        {Platform.OS === 'android' && !showDate ? <Button label={draft.dob || 'Pick date'} variant="secondary" onPress={() => setShowDate(true)} /> : null}
        {showDate ? (
          <DateTimePicker value={dobValue} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} maximumDate={new Date()}
            onChange={(_e, d) => { if (Platform.OS === 'android') setShowDate(false); if (d) set({ dob: iso(d) }); }} />
        ) : null}
        {dobError ? <Text style={{ color: tokens.colors.danger }}>{dobError}</Text> : null}
      </Question>
      <Question label="Gender">
        <ChipRow>{GENDERS.map((g) => <Chip key={g.id} label={g.label} selected={draft.gender === g.id} onPress={() => set({ gender: g.id })} />)}</ChipRow>
      </Question>
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  photo: { alignSelf: 'center', width: 112, height: 112, borderRadius: 56, backgroundColor: tokens.colors.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photoImg: { width: 112, height: 112 },
  photoText: { color: tokens.colors.muted, fontFamily: tokens.fonts.bodySemibold },
});
