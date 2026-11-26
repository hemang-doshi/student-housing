import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';

import { BadgeList } from '@/components/Badge';
import { Body, Button, ErrorText, Screen } from '@/components/ui';
import { useMyProfile } from '@/hooks/useMyProfile';
import { lifestyleChips } from '@/lib/chips';
import { api } from '@/lib/api';
import { formatINR, formatMonth } from '@/lib/format';
import { areaName, universityName } from '@/lib/reference';
import { avatarUrl } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { tokens } from '@/theme/tokens';

const age = (dob?: string | null) => {
  if (!dob) return '';
  const [y, m, d] = dob.split('-').map(Number);
  const t = new Date();
  return String(t.getFullYear() - y - (t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d) ? 1 : 0));
};

export default function Profile() {
  const router = useRouter();
  const qc = useQueryClient();
  const q = useMyProfile();
  const [error, setError] = useState<string | null>(null);

  if (q.isLoading || !q.data) return <Screen><ActivityIndicator color={tokens.colors.primary} /></Screen>;
  const { profile: p, prefs, lifestyle } = q.data;
  const badges = { university: p.university_verified, identity: p.identity_verified, phone: p.phone_verified };

  function confirmDelete() {
    Alert.alert('Delete your account?', 'Your profile, matches and messages are deleted permanently. This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await api.call('delete-account', {});
          qc.clear();
          await supabase.auth.signOut();
        } catch (e) { setError((e as Error).message); }
      } },
    ]);
  }

  return (
    <Screen scroll>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Image source={{ uri: avatarUrl(p.photo_url) }} style={styles.avatar} />
        <Text style={styles.name}>{p.first_name}, {age(p.dob)}</Text>
        <Text style={styles.muted}>{universityName(p.university_id)}{p.course ? ` · ${p.course}` : ''}</Text>
        <BadgeList badges={badges} />
      </View>
      {prefs ? (
        <View style={styles.card}>
          <Body>📍 {(prefs.areas ?? []).map(areaName).join(', ')}</Body>
          <Body>💰 {formatINR(prefs.budget_min ?? 0)}–{formatINR(prefs.budget_max ?? 0)}/month</Body>
          {prefs.move_in ? <Body>📅 {formatMonth(prefs.move_in)}</Body> : null}
        </View>
      ) : null}
      {lifestyle ? <Body>{lifestyleChips(lifestyle).join('  ')}</Body> : null}
      {p.bio ? <View style={styles.card}><Text style={styles.h}>About me</Text><Body>“{p.bio}”</Body></View> : null}

      <Button label="Edit profile & preferences" variant="secondary" onPress={() => router.push('/profile/edit' as Href)} />
      {!p.university_verified ? <Button label="🎓 Verify university" variant="secondary" onPress={() => router.push('/verify/university' as Href)} /> : null}
      {!p.identity_verified ? <Button label="🪪 Verify identity" variant="secondary" onPress={() => router.push('/verify/identity' as Href)} /> : null}
      <Button label="📱 Verify phone — coming soon" variant="secondary" disabled onPress={() => {}} />
      <ErrorText>{error}</ErrorText>
      <Button label="Sign out" variant="ghost" onPress={() => { qc.clear(); supabase.auth.signOut(); }} />
      <Button label="Delete account" variant="ghost" onPress={confirmDelete} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 112, height: 112, borderRadius: 56, backgroundColor: '#EFEDFF' },
  name: { fontSize: 24, fontWeight: '800', color: tokens.colors.text },
  muted: { color: tokens.colors.muted },
  card: { backgroundColor: tokens.colors.surface, borderRadius: tokens.radii.md, padding: tokens.spacing.lg, gap: 4, borderWidth: 1, borderColor: tokens.colors.border },
  h: { fontWeight: '800', color: tokens.colors.text },
});
