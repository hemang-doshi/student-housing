import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BadgeList } from '@/components/Badge';
import { MatchBreakdown } from '@/components/MatchBreakdown';
import { budgetText } from '@/components/PersonCard';
import { MatchPill } from '@/components/PropertyCard';
import { ReportSheet } from '@/components/ReportSheet';
import { Body, Button } from '@/components/ui';
import { matchApi } from '@/lib/api';
import { logEvent } from '@/lib/events';
import { formatMonth } from '@/lib/format';
import { areaName } from '@/lib/reference';
import { avatarUrl } from '@/lib/storage';
import { swipe } from '@/lib/swipes';
import { tokens } from '@/theme/tokens';

export default function PersonPage() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [reporting, setReporting] = useState(false);
  const q = useQuery({ queryKey: ['person', id], queryFn: () => matchApi.people({ personId: id }) });
  useEffect(() => { logEvent('view_profile', id); }, [id]);

  const r = q.data?.results[0];
  if (q.isLoading) return <ActivityIndicator style={{ marginTop: 80 }} color={tokens.colors.primary} />;
  if (!r) {
    return (
      <SafeAreaView style={{ flex: 1, padding: 24, gap: 12 }}>
        <Body>This profile isn’t available.</Body>
        <Button label="Back" variant="secondary" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }
  const p = r.person;

  async function act(dir: 'like' | 'pass') {
    await swipe(p.id, dir, r!.match.overall).catch(() => {});
    qc.invalidateQueries({ queryKey: ['people'] });
    router.back();
  }

  return (
    <View style={{ flex: 1, backgroundColor: tokens.colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <Image source={{ uri: avatarUrl(p.photoUrl) }} style={{ height: 320, backgroundColor: '#EFEDFF' }} contentFit="cover" />
        <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
          <Pressable onPress={() => router.back()} style={styles.round} accessibilityLabel="Back"><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
          <Pressable onPress={() => setReporting(true)} style={styles.round} accessibilityLabel="Report or block"><Text>⋯</Text></Pressable>
        </SafeAreaView>
        <View style={styles.body}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.name}>{p.firstName}, {p.age}</Text>
            <MatchPill value={r.match.overall} />
          </View>
          <Text style={styles.muted}>{p.universityName}{p.course ? ` · ${p.course}` : ''}</Text>
          <Text style={styles.muted}>
            {[budgetText(p) && `💰 ${budgetText(p)}/month`, p.moveIn && `📅 ${formatMonth(p.moveIn)}`].filter(Boolean).join('   ')}
          </Text>
          <Text style={styles.muted}>📍 {p.areas.map(areaName).join(', ')}</Text>
          <BadgeList badges={p.badges} />

          <Text style={styles.h}>Lifestyle</Text>
          <View style={styles.chips}>{p.chips.map((c) => <Text key={c} style={styles.chip}>{c}</Text>)}</View>

          {p.bio ? <><Text style={styles.h}>About me</Text><Body>“{p.bio}”</Body></> : null}

          <Text style={styles.h}>Why you match</Text>
          <MatchBreakdown categories={r.match.categories} reasons={r.match.reasons} warnings={r.match.warnings} summary={r.match.summary} />
        </View>
      </ScrollView>
      {from !== 'chat' ? (
        <SafeAreaView edges={['bottom']} style={styles.footer}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Button label="Pass" variant="secondary" onPress={() => act('pass')} /></View>
            <View style={{ flex: 1 }}><Button label="Like" onPress={() => act('like')} /></View>
          </View>
        </SafeAreaView>
      ) : null}
      <ReportSheet visible={reporting} userId={p.id} name={p.firstName} onClose={() => setReporting(false)} onBlocked={() => router.back()} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16 },
  round: { backgroundColor: 'rgba(255,255,255,0.92)', width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  body: { padding: tokens.spacing.xl, gap: 6 },
  name: { fontSize: 26, fontWeight: '800', color: tokens.colors.text },
  muted: { color: tokens.colors.muted, fontSize: tokens.font.small },
  h: { fontSize: 17, fontWeight: '800', color: tokens.colors.text, marginTop: tokens.spacing.xl },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: tokens.colors.surface, borderRadius: tokens.radii.pill, paddingHorizontal: 10, paddingVertical: 4, overflow: 'hidden' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: tokens.spacing.lg, backgroundColor: tokens.colors.bg },
});
