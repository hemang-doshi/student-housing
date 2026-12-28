import type { PublicProperty } from '@matching/api';
import type { CompatibleHomeMatch } from '@matching/types';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, PressableScale } from '@/components/ui';
import { foodLabel, genderLabel, kindOfListing, priceLabel } from '@/lib/listing';
import { areaById, areaName } from '@/lib/reference';
import { tokens } from '@/theme/tokens';

const c = tokens.colors;
const INSET = 12;
const MARK = require('../../assets/brand/adaptive-icon-foreground.png');

export function MatchPill({ value }: { value: number }) {
  return (
    <View style={styles.pill} accessibilityLabel={`${value} percent match`}><Text style={styles.pillText}>{value}% match</Text></View>
  );
}

/**
 * Hero image, most honest option first: the listing's own photo, then a real photo of the neighbourhood
 * (labelled as such), then brand art. We never put a stock room photo on a real, named place.
 */
export function ListingHero({ property: p, height, children }: { property: PublicProperty; height: number; children?: React.ReactNode }) {
  const area = areaById(p.areaId);
  const own = p.photos[0];
  const hood = !own ? area?.photo_url : null;
  return (
    <View style={{ height, backgroundColor: c.skeleton }}>
      {own || hood ? (
        <Image source={{ uri: own ?? hood! }} style={StyleSheet.absoluteFill} contentFit="cover" transition={tokens.motion.base} />
      ) : (
        <LinearGradient colors={tokens.gradients.canopy} start={{ x: 0.2, y: 0 }} end={{ x: 0.9, y: 1 }} style={[StyleSheet.absoluteFill, styles.art]}>
          <Image source={MARK} style={{ width: height * 0.7, height: height * 0.7, opacity: 0.9 }} contentFit="contain" />
        </LinearGradient>
      )}
      <LinearGradient colors={tokens.gradients.photoScrim} style={styles.scrim} />
      {hood ? <Text style={styles.hoodTag}>{`${areaName(p.areaId)} · neighbourhood photo`}</Text> : null}
      {children}
    </View>
  );
}

export function PropertyCard({ property: p, match, saved, onPress, onToggleSave }: {
  property: PublicProperty; match: CompatibleHomeMatch; saved: boolean; onPress(): void; onToggleSave(): void;
}) {
  const price = priceLabel(p);
  const tags = [genderLabel(p.genderPolicy), foodLabel(p.food, p.mealsPerDay), p.operator].filter(Boolean) as string[];
  return (
    <PressableScale onPress={onPress} style={styles.card} scaleTo={0.985} accessibilityRole="button"
      accessibilityLabel={`${p.title}, ${price.prefix ?? ''} ${price.amount} ${price.unit === '/bed' ? 'per bed' : 'a month'}${price.estimate ? ', estimated' : ''}, in ${areaName(p.areaId)}, ${match.overall} percent match`}>
      <ListingHero property={p} height={190}>
        <View style={styles.overlay}><MatchPill value={match.overall} /></View>
        {/* Visual 36pt, hit area 52pt via hitSlop (Fitts's law). */}
        <Pressable onPress={onToggleSave} style={styles.save} hitSlop={8} accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove from saved' : 'Save home'} accessibilityState={{ selected: saved }}>
          <Icon name={saved ? 'heart.fill' : 'heart'} size={18} color={saved ? c.accent : c.text} fallback={saved ? '❤️' : '🤍'} />
        </Pressable>
        <View style={styles.priceRow}>
          {price.prefix ? <Text style={styles.priceSmall}>{price.prefix} </Text> : null}
          <Text style={styles.price}>{price.amount}</Text>
          <Text style={styles.priceSmall}>{price.unit}</Text>
          {price.estimate ? <View style={styles.est}><Text style={styles.estText}>Est.</Text></View> : null}
        </View>
      </ListingHero>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>{p.title}</Text>
        <View style={styles.meta}>
          <Icon name="mappin.circle.fill" size={13} color={c.muted} fallback="📍" />
          <Text style={styles.muted}>{`${areaName(p.areaId)} · ${kindOfListing(p)}`}</Text>
          {p.verified ? <><Text style={styles.muted}>·</Text><Icon name="checkmark.seal.fill" size={12} color={c.success} fallback="✓" /><Text style={[styles.muted, { color: c.success }]}>Verified</Text></> : null}
        </View>
        {tags.length ? (
          <View style={styles.tags}>
            {tags.map((t) => <Text key={t} style={[styles.tag, t === genderLabel(p.genderPolicy) && styles.tagAccent]}>{t}</Text>)}
          </View>
        ) : null}
        {match.reasons.length ? (
          <View style={styles.reasons}>
            {match.reasons.slice(0, 2).map((r) => (
              <View key={r} style={styles.reason}>
                <Icon name="checkmark.circle.fill" size={13} color={c.primary} fallback="✓" />
                <Text style={styles.reasonText} numberOfLines={1}>{r}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: tokens.radii.lg, overflow: 'hidden', borderWidth: 1, borderColor: c.border },
  art: { alignItems: 'center', justifyContent: 'center' },
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '60%' },
  hoodTag: { position: 'absolute', left: INSET + 2, top: INSET + 34, fontFamily: tokens.fonts.bodyMedium, fontSize: 11, color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
  overlay: { position: 'absolute', left: INSET, top: INSET },
  save: { position: 'absolute', right: INSET, top: INSET, width: 36, height: 36, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,252,247,0.94)', borderRadius: 18 },
  priceRow: { position: 'absolute', left: INSET + 2, bottom: 10, flexDirection: 'row', alignItems: 'baseline' },
  price: { fontFamily: tokens.fonts.display, fontSize: 26, color: '#FFFFFF', letterSpacing: -0.4 },
  priceSmall: { fontFamily: tokens.fonts.bodySemibold, fontSize: 13, color: 'rgba(255,255,255,0.9)' },
  est: { marginLeft: 8, alignSelf: 'center', backgroundColor: 'rgba(255,252,247,0.92)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  estText: { fontFamily: tokens.fonts.bodyBold, fontSize: 11, color: c.warning },
  body: { padding: tokens.spacing.lg, gap: 6 },
  title: { fontFamily: tokens.fonts.displayBold, fontSize: 18, color: c.text, letterSpacing: -0.2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  muted: { fontFamily: tokens.fonts.body, fontSize: tokens.font.small, color: c.muted },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { fontFamily: tokens.fonts.bodySemibold, fontSize: 12, color: c.primary, backgroundColor: c.primarySoft, borderRadius: tokens.radii.pill,
    paddingHorizontal: 10, paddingVertical: 3, overflow: 'hidden' },
  tagAccent: { color: c.accent, backgroundColor: c.accentSoft },
  reasons: { gap: 2, marginTop: 2 },
  reason: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reasonText: { flex: 1, fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.font.small, color: c.primary },
  pill: { backgroundColor: c.primary, borderRadius: tokens.radii.pill, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { color: c.primaryText, fontFamily: tokens.fonts.bodyBold, fontSize: tokens.font.small },
});
