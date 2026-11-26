import type { PublicPerson } from '@matching/api';
import type { CompatiblePeopleMatch } from '@matching/types';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BadgeList } from '@/components/Badge';
import { MatchPill } from '@/components/PropertyCard';
import { formatINR, formatMonth } from '@/lib/format';
import { areaName } from '@/lib/reference';
import { avatarUrl } from '@/lib/storage';
import { tokens } from '@/theme/tokens';

export function budgetText(p: Pick<PublicPerson, 'budgetMin' | 'budgetMax'>) {
  if (p.budgetMin === null || p.budgetMax === null) return null;
  return p.budgetMin === p.budgetMax ? formatINR(p.budgetMin) : `${formatINR(p.budgetMin)}–${formatINR(p.budgetMax)}`;
}

export function PersonCard({ person: p, match, onWhy }: { person: PublicPerson; match: CompatiblePeopleMatch; onWhy(): void }) {
  return (
    <View style={styles.card}>
      <Image source={{ uri: avatarUrl(p.photoUrl) }} style={styles.photo} contentFit="cover" />
      <View style={styles.body}>
        <View style={styles.row}>
          <Text style={styles.name}>{p.firstName}, {p.age}</Text>
          <MatchPill value={match.overall} />
        </View>
        <Text style={styles.muted}>{p.universityName}{p.course ? ` · ${p.course}` : ''}</Text>
        <Text style={styles.muted}>
          {[budgetText(p) && `💰 ${budgetText(p)}`, p.areas[0] && `📍 ${areaName(p.areas[0])}`, p.moveIn && `📅 ${formatMonth(p.moveIn)}`].filter(Boolean).join('   ')}
        </Text>
        <View style={styles.chips}>{p.chips.slice(0, 4).map((c) => <Text key={c} style={styles.chip}>{c}</Text>)}</View>
        <BadgeList badges={p.badges} />
        <Pressable onPress={onWhy} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.why}>Why am I seeing this? ›</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, backgroundColor: tokens.colors.surface, borderRadius: tokens.radii.lg, overflow: 'hidden', borderWidth: 1, borderColor: tokens.colors.border },
  photo: { flex: 1, minHeight: 200, backgroundColor: '#EFEDFF' },
  body: { padding: tokens.spacing.lg, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 24, fontWeight: '800', color: tokens.colors.text },
  muted: { color: tokens.colors.muted, fontSize: tokens.font.small },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chip: { backgroundColor: tokens.colors.bg, borderRadius: tokens.radii.pill, paddingHorizontal: 10, paddingVertical: 4, fontSize: tokens.font.small, overflow: 'hidden' },
  why: { color: tokens.colors.primary, fontWeight: '700', marginTop: 4 },
});
