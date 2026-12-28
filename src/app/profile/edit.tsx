import MultiSlider from '@ptomasroos/react-native-multi-slider';
import type { AccommodationType } from '@matching/types';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, useWindowDimensions, View } from 'react-native';

import { useSession } from '@/auth/SessionProvider';
import { Button, Chip, ChipRow, ErrorText, Field, Screen, Title } from '@/components/ui';
import { useMyProfile } from '@/hooks/useMyProfile';
import { formatINR, formatMonth } from '@/lib/format';
import { AREAS } from '@/lib/reference';
import { supabase } from '@/lib/supabase';
import { ACCOMMODATION_LABELS, BUDGET_MAX, BUDGET_MIN, BUDGET_STEP } from '@/onboarding/constants';
import { Question } from '@/onboarding/StepScaffold';
import { tokens } from '@/theme/tokens';


const pad = (n: number) => String(n).padStart(2, '0');
const months = Array.from({ length: 12 }, (_, i) => {
  const d = new Date(new Date().getFullYear(), new Date().getMonth() + i, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
});
const DURATIONS: { v: number | null; label: string }[] = [{ v: 3, label: '3 mo' }, { v: 6, label: '6 mo' }, { v: 9, label: '9 mo' }, { v: 12, label: '12 mo' }, { v: null, label: 'Flexible' }];

export default function EditProfile() {
  const router = useRouter();
  const qc = useQueryClient();
  const { session } = useSession();
  const { width } = useWindowDimensions();
  const q = useMyProfile();
  const [f, setF] = useState<{ firstName: string; bio: string; areas: string[]; min: number; max: number; moveIn: string | null;
    duration: number | null; types: AccommodationType[]; flatmateGender: 'any' | 'same' } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Seed the form once from the loaded profile (state adjusted during render, not in an effect).
  if (q.data && !f) {
    const { profile: p, prefs } = q.data;
    setF({ firstName: p.first_name ?? '', bio: p.bio ?? '', areas: prefs?.areas ?? [], min: prefs?.budget_min ?? 10000, max: prefs?.budget_max ?? 20000,
      moveIn: prefs?.move_in ?? null, duration: prefs?.duration_months ?? null, types: prefs?.accommodation_types ?? [],
      flatmateGender: prefs?.flatmate_gender === 'same' ? 'same' : 'any' });
  }

  if (!f || !session) return <Screen><ActivityIndicator color={tokens.colors.primary} /></Screen>;
  const set = (patch: Partial<typeof f>) => setF({ ...f, ...patch });
  const flip = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);
  const valid = f.firstName.trim().length > 0 && f.areas.length > 0 && f.types.length > 0 && f.min <= f.max;

  async function save() {
    setBusy(true); setError(null);
    const id = session!.user.id;
    const a = await supabase.from('profiles').update({ first_name: f!.firstName.trim(), bio: f!.bio.trim() || null }).eq('id', id);
    const b = await supabase.from('preferences').upsert({ user_id: id, areas: f!.areas, budget_min: f!.min, budget_max: f!.max, currency: 'INR',
      move_in: f!.moveIn, duration_months: f!.duration, accommodation_types: f!.types, flatmate_gender: f!.flatmateGender });
    setBusy(false);
    if (a.error || b.error) return setError((a.error ?? b.error)!.message);
    for (const k of ['me', 'homes', 'home', 'people', 'person']) qc.invalidateQueries({ queryKey: [k] });
    router.back();
  }

  return (
    <Screen scroll>
      <Title>Edit profile</Title>
      <Field label="First name" value={f.firstName} onChangeText={(firstName) => set({ firstName })} />
      <Field label="About me" value={f.bio} onChangeText={(bio) => set({ bio: bio.slice(0, 500) })} multiline style={{ height: 90, textAlignVertical: 'top', paddingTop: 10 }} />
      <Question label={`Budget: ${formatINR(f.min)} – ${formatINR(f.max)}`}>
        <View style={{ alignItems: 'center' }}>
          <MultiSlider values={[f.min, f.max]} min={BUDGET_MIN} max={BUDGET_MAX} step={BUDGET_STEP} sliderLength={width - 72} allowOverlap
            selectedStyle={{ backgroundColor: tokens.colors.primary }} markerStyle={{ backgroundColor: tokens.colors.primary, height: 26, width: 26 }}
            onValuesChange={([min, max]) => set({ min, max })} />
        </View>
      </Question>
      <Question label="Areas"><ChipRow>{AREAS.map((a) => <Chip key={a.id} label={a.name} selected={f.areas.includes(a.id)} onPress={() => set({ areas: flip(f.areas, a.id) })} />)}</ChipRow></Question>
      <Question label="Move-in"><ChipRow>{months.map((m) => <Chip key={m} label={formatMonth(m)} selected={f.moveIn?.slice(0, 7) === m.slice(0, 7)} onPress={() => set({ moveIn: m })} />)}</ChipRow></Question>
      <Question label="How long"><ChipRow>{DURATIONS.map((d) => <Chip key={d.label} label={d.label} selected={f.duration === d.v} onPress={() => set({ duration: d.v })} />)}</ChipRow></Question>
      <Question label="Kind of place">
        <ChipRow>{(Object.keys(ACCOMMODATION_LABELS) as AccommodationType[]).map((t) => <Chip key={t} label={ACCOMMODATION_LABELS[t]} selected={f.types.includes(t)} onPress={() => set({ types: flip(f.types, t) })} />)}</ChipRow>
      </Question>
      <Question label="Flatmates">
        <ChipRow>
          <Chip label="Anyone" selected={f.flatmateGender === 'any'} onPress={() => set({ flatmateGender: 'any' })} />
          <Chip label="Same gender only" selected={f.flatmateGender === 'same'} onPress={() => set({ flatmateGender: 'same' })} />
        </ChipRow>
      </Question>
      <Text style={{ color: tokens.colors.muted }}>Editing your lifestyle answers is coming soon.</Text>
      <ErrorText>{error}</ErrorText>
      <Button label="Save" onPress={save} loading={busy} disabled={!valid} />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
