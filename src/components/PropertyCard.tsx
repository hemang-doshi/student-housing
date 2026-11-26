import type { PublicProperty } from '@matching/api';
import type { CompatibleHomeMatch } from '@matching/types';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatINR } from '@/lib/format';
import { areaName } from '@/lib/reference';
import { tokens } from '@/theme/tokens';

export function MatchPill({ value }: { value: number }) {
  return (
    <View style={styles.pill}><Text style={styles.pillText}>{value}% match</Text></View>
  );
}

export function PropertyCard({ property: p, match, saved, onPress, onToggleSave }: {
  property: PublicProperty; match: CompatibleHomeMatch; saved: boolean; onPress(): void; onToggleSave(): void;
}) {
  const facts = [
    p.bedrooms > 0 ? `🛏 ${p.bedrooms} bed${p.bedrooms > 1 ? 's' : ''}` : '🛏 Studio',
    `🛁 ${p.bathrooms} bath${p.bathrooms > 1 ? 's' : ''}`,
    p.furnished ? '🛋 Furnished' : null,
  ].filter(Boolean).join('  ');
  return (
    <Pressable onPress={onPress} style={styles.card} accessibilityRole="button" accessibilityLabel={p.title}>
      <View>
        <Image source={{ uri: p.photos[0] }} style={styles.photo} contentFit="cover" transition={150} />
        <View style={styles.overlay}><MatchPill value={match.overall} /></View>
        <Pressable onPress={onToggleSave} style={styles.save} hitSlop={10} accessibilityLabel={saved ? 'Unsave' : 'Save'}>
          <Text style={{ fontSize: 20 }}>{saved ? '❤️' : '🤍'}</Text>
        </Pressable>
      </View>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>{p.title}</Text>
        <Text style={styles.muted}>📍 {areaName(p.areaId)}{p.verified ? '  ·  ✓ Verified' : ''}</Text>
        <Text style={styles.price}>
          {formatINR(p.rent)}/month
          {p.listingKind === 'whole' && p.bedrooms > 1 ? <Text style={styles.muted}>{`  ·  ${formatINR(match.perPersonRent)}/person`}</Text> : null}
        </Text>
        <Text style={styles.muted}>{facts}</Text>
        {match.reasons.length ? <Text style={styles.reasons} numberOfLines={2}>{match.reasons.map((r) => `✓ ${r}`).join('  ')}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: tokens.colors.surface, borderRadius: tokens.radii.lg, overflow: 'hidden', borderWidth: 1, borderColor: tokens.colors.border },
  photo: { height: 180, width: '100%', backgroundColor: tokens.colors.border },
  overlay: { position: 'absolute', left: 12, top: 12 },
  save: { position: 'absolute', right: 12, top: 10, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 20, padding: 6 },
  body: { padding: tokens.spacing.lg, gap: 4 },
  title: { fontSize: 17, fontWeight: '700', color: tokens.colors.text },
  price: { fontSize: tokens.font.body, fontWeight: '700', color: tokens.colors.text },
  muted: { fontSize: tokens.font.small, color: tokens.colors.muted, fontWeight: '400' },
  reasons: { fontSize: tokens.font.small, color: tokens.colors.success, marginTop: 4 },
  pill: { backgroundColor: tokens.colors.primary, borderRadius: tokens.radii.pill, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { color: tokens.colors.primaryText, fontWeight: '800', fontSize: tokens.font.small },
});
