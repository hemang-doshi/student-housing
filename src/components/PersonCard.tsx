import type { PublicPerson } from '@matching/api';
import type { CompatiblePeopleMatch } from '@matching/types';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BadgeList } from '@/components/Badge';
import { MatchPill } from '@/components/PropertyCard';
import { Icon } from '@/components/ui';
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
      <View style={styles.photoWrap}>
        <Image source={{ uri: avatarUrl(p.photoUrl) }} style={StyleSheet.absoluteFill} contentFit="contain" />
        <View style={styles.pillPos}><MatchPill value={match.overall} /></View>
        {/* Always visible, even on short screens: the explanation is the trust feature of the deck. */}
        <Pressable onPress={onWhy} accessibilityRole="button" accessibilityLabel={`Why am I seeing ${p.firstName}?`} hitSlop={10} style={styles.why}>
          <Icon name="info.circle.fill" size={14} color={tokens.colors.primary} fallback="ℹ" />
          <Text style={styles.whyText}>Why?</Text>
        </Pressable>
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>{`${p.firstName}, ${p.age}`}</Text>
        <Text style={styles.muted} numberOfLines={1}>{p.universityName}{p.course ? ` · ${p.course}` : ''}</Text>
        <Text style={styles.muted} numberOfLines={1}>
          {[budgetText(p), p.areas[0] && areaName(p.areas[0]), p.moveIn && `from ${formatMonth(p.moveIn)}`].filter(Boolean).join('  ·  ')}
        </Text>
        <View style={styles.chips}>{p.chips.slice(0, 3).map((c) => <Text key={c} style={styles.chip}>{c}</Text>)}</View>
        <BadgeList badges={p.badges} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, backgroundColor: tokens.colors.surface, borderRadius: tokens.radii.lg, overflow: 'hidden', borderWidth: 1, borderColor: tokens.colors.border },
  photoWrap: { flex: 1, minHeight: 90, backgroundColor: tokens.colors.accentSoft },
  pillPos: { position: 'absolute', left: 12, top: 12 },
  why: { position: 'absolute', right: 12, top: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,252,247,0.94)',
    borderRadius: tokens.radii.pill, paddingHorizontal: 10, paddingVertical: 5 },
  whyText: { fontFamily: tokens.fonts.bodyBold, fontSize: 13, color: tokens.colors.primary },
  body: { paddingHorizontal: tokens.spacing.lg, paddingVertical: tokens.spacing.md, gap: 4 },
  name: { fontSize: 24, fontFamily: tokens.fonts.display, color: tokens.colors.text, letterSpacing: -0.3 },
  muted: { fontFamily: tokens.fonts.body, color: tokens.colors.muted, fontSize: tokens.font.small },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chip: { backgroundColor: tokens.colors.primarySoft, color: tokens.colors.text, borderRadius: tokens.radii.pill, paddingHorizontal: 10, paddingVertical: 4,
    fontSize: 13, fontFamily: tokens.fonts.bodyMedium, overflow: 'hidden' },
});
