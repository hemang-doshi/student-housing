import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Dimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MatchBreakdown } from '@/components/MatchBreakdown';
import { ListingHero, MatchPill } from '@/components/PropertyCard';
import { Body, Button, DetailSkeleton, Icon } from '@/components/ui';
import { useSaved } from '@/hooks/useSaved';
import { matchApi } from '@/lib/api';
import { logEvent } from '@/lib/events';
import { formatINR } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { foodLabel, genderLabel, kindOfListing, priceLabel, unitLabel } from '@/lib/listing';
import { areaById, areaName } from '@/lib/reference';
import { tokens } from '@/theme/tokens';

const W = Dimensions.get('window').width;
const AMENITY: Record<string, string> = {
  wifi: 'Wi-Fi', washing_machine: 'Washing machine', parking: 'Parking', power_backup: 'Power backup', ac: 'AC', geyser: 'Geyser',
  housekeeping: 'Housekeeping', meals: 'Meals included', gym: 'Gym', security: '24×7 security', lift: 'Lift', fridge: 'Fridge',
  cctv: 'CCTV', laundry: 'Laundry', ro_water: 'RO water',
};

export default function PropertyPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { saved, toggle } = useSaved();
  const q = useQuery({ queryKey: ['home', id], queryFn: () => matchApi.homes({ propertyId: id }) });
  useEffect(() => { logEvent('view_property', id); }, [id]);

  const r = q.data?.results[0];
  if (q.isLoading) return <DetailSkeleton />;
  if (!r) {
    return (
      <SafeAreaView style={{ flex: 1, padding: 24, gap: 12 }}>
        <Body>This home doesn’t fit your budget, areas or move-in date any more.</Body>
        <Button label="Back" variant="secondary" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }
  const p = r.property;
  const price = priceLabel(p);
  const area = areaById(p.areaId);
  const rules = [p.houseRules.smoking ? 'Smoking allowed' : 'No smoking', p.houseRules.pets ? 'Pets allowed' : 'No pets',
    p.houseRules.guests ? 'Guests allowed' : 'No overnight guests'];
  const facts: [string, string | null][] = [
    ['For', genderLabel(p.genderPolicy) ?? 'Everyone'],
    ['Food', foodLabel(p.food, p.mealsPerDay)],
    ['Gate closes', p.curfew ? to12h(p.curfew) : p.listingKind === 'pg_bed' ? 'No curfew listed' : null],
    ['Deposit', p.depositMonths ? `${p.depositMonths} month${p.depositMonths === 1 ? '' : 's'}${p.deposit ? ` (${formatINR(p.deposit)})` : ''}` : p.deposit ? formatINR(p.deposit) : null],
    ['Lock-in', p.lockInMonths ? `${p.lockInMonths} months` : null],
    ['Notice', p.noticeDays ? `${p.noticeDays} days` : null],
    ['Electricity', p.electricity === 'included' ? 'Included' : p.electricity === 'separate' ? 'Billed separately' : null],
    ['Brokerage', p.brokerage === 0 ? 'None' : p.brokerage ? formatINR(p.brokerage) : null],
  ];
  const saveIt = () => { haptics.tap(); toggle(p.id).catch(() => haptics.error()); };

  return (
    <View style={{ flex: 1, backgroundColor: tokens.colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        {p.photos.length > 1 ? (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
            {p.photos.map((u) => <Image key={u} source={{ uri: u }} style={{ width: W, height: 280 }} contentFit="cover" />)}
          </ScrollView>
        ) : <ListingHero property={p} height={280} />}
        <SafeAreaView edges={['top']} style={styles.topBar} pointerEvents="box-none">
          <Pressable onPress={() => router.back()} style={styles.round} accessibilityRole="button" accessibilityLabel="Back" hitSlop={6}>
            <Icon name="chevron.left" size={17} color={tokens.colors.text} weight="bold" fallback="‹" />
          </Pressable>
          <Pressable onPress={saveIt} style={styles.round} accessibilityRole="button" hitSlop={6}
            accessibilityLabel={saved.has(p.id) ? 'Remove from saved' : 'Save home'} accessibilityState={{ selected: saved.has(p.id) }}>
            <Icon name={saved.has(p.id) ? 'heart.fill' : 'heart'} size={18} color={saved.has(p.id) ? tokens.colors.accent : tokens.colors.text} fallback={saved.has(p.id) ? '❤️' : '🤍'} />
          </Pressable>
        </SafeAreaView>
        <View style={styles.body}>
          <Text style={styles.kicker}>{`${kindOfListing(p)} · ${areaName(p.areaId)}`}</Text>
          <Text style={styles.title} accessibilityRole="header">{p.title}</Text>
          {p.operator ? <Text style={styles.muted}>{`Run by ${p.operator}`}</Text> : null}
          <View style={styles.priceRow}>
            {price.prefix ? <Text style={styles.priceSmall}>{`${price.prefix} `}</Text> : null}
            <Text style={styles.price}>{price.amount}</Text>
            <Text style={styles.priceSmall}>{price.unit}</Text>
            {price.estimate ? <Text style={styles.estTag}>Estimated</Text> : null}
          </View>

          {p.detailsUnconfirmed ? (
            <View style={styles.notice} accessibilityRole="summary">
              <Icon name="info.circle.fill" size={18} color={tokens.colors.warning} fallback="ℹ️" />
              <Text style={styles.noticeText}>
                This place is real, but the owner hasn’t confirmed rent or house details yet. Numbers marked “Estimated” are typical for {areaName(p.areaId)}. Always visit before paying anything.
              </Text>
            </View>
          ) : null}

          {p.units.length ? (
            <View style={styles.section}>
              <Text style={styles.h}>Room options</Text>
              <View style={styles.card}>
                {p.units.map((u, i) => (
                  <View key={`${u.kind}-${u.ac}`} style={[styles.unitRow, i > 0 && styles.divider]}>
                    <Text style={styles.unitName}>{unitLabel(u)}</Text>
                    <Text style={styles.unitPrice}>{`${formatINR(u.rent)}`}<Text style={styles.muted}>{' /month'}</Text></Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.h}>Living here</Text>
            <View style={styles.factGrid}>
              {facts.filter(([, v]) => v).map(([k, v]) => (
                <View key={k} style={styles.fact}><Text style={styles.factKey}>{k}</Text><Text style={styles.factVal}>{v}</Text></View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={styles.h}>How well it fits you</Text><MatchPill value={r.match.overall} />
            </View>
            <MatchBreakdown categories={r.match.categories} reasons={r.match.reasons} warnings={r.match.warnings} />
          </View>

          <View style={styles.section}>
            <Text style={styles.h}>What’s included</Text>
            <View style={styles.chips}>
              {p.amenities.map((a) => <Text key={a} style={styles.chip}>{AMENITY[a] ?? a}</Text>)}
              {rules.map((x) => <Text key={x} style={[styles.chip, styles.chipMuted]}>{x}</Text>)}
            </View>
          </View>

          {p.description ? <View style={styles.section}><Text style={styles.h}>About</Text><Body>{p.description}</Body></View> : null}

          {p.lat && p.lng ? (
            <View style={styles.section}>
              <Text style={styles.h}>Where it is</Text>
              <MapView style={styles.map} initialRegion={{ latitude: p.lat, longitude: p.lng, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
                scrollEnabled={false} zoomEnabled={false} liteMode>
                <Marker coordinate={{ latitude: p.lat, longitude: p.lng }} title={p.title} pinColor={tokens.colors.primary} />
              </MapView>
              {p.address ? <Text style={styles.addr}>{p.address}</Text> : null}
              <Text style={styles.muted}>{p.source === 'osm' ? 'Map pin from OpenStreetMap. Confirm the exact address with the owner before visiting.' : 'Confirm the exact address with the owner before visiting.'}</Text>
            </View>
          ) : null}

          <View style={[styles.section, styles.flatmates]}>
            <Text style={styles.h}>Need flatmates?</Text>
            <Body>{r.lookingCount === 0 ? 'No one compatible is looking for this kind of home yet.'
              : `${r.lookingCount} compatible ${r.lookingCount === 1 ? 'person is' : 'people are'} looking for this kind of home.`}</Body>
            {r.lookingCount > 0 ? (
              <Button label="See compatible people" icon="person.2.fill" onPress={() => router.push(`/(tabs)/home?mode=people&propertyId=${p.id}` as Href)} />
            ) : null}
          </View>

          <Text style={styles.credit}>
            {[p.sourceAttribution ? `Listing data ${p.sourceAttribution}` : null,
              !p.photos.length && area?.photo_credit ? `Photo: ${area.photo_credit.author}, ${area.photo_credit.license}, via ${area.photo_credit.source}` : null]
              .filter(Boolean).join('\n')}
          </Text>
        </View>
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <Button label="Share to a chat" icon="paperplane.fill" onPress={() => { logEvent('share_property', p.id); router.push(`/share/${p.id}` as Href); }} />
      </SafeAreaView>
    </View>
  );
}

function to12h(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'pm' : 'am'}`;
}

const c = tokens.colors;
const styles = StyleSheet.create({
  topBar: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16 },
  round: { backgroundColor: 'rgba(255,252,247,0.94)', width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  body: { padding: tokens.spacing.xl, gap: 6 },
  kicker: { fontFamily: tokens.fonts.bodySemibold, fontSize: 13, color: c.primary, textTransform: 'uppercase', letterSpacing: 0.6 },
  title: { fontSize: 26, lineHeight: 30, fontFamily: tokens.fonts.display, color: c.text, letterSpacing: -0.5 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 6, flexWrap: 'wrap' },
  price: { fontSize: 28, fontFamily: tokens.fonts.display, color: c.text, letterSpacing: -0.4 },
  priceSmall: { fontFamily: tokens.fonts.bodySemibold, fontSize: 14, color: c.muted },
  estTag: { marginLeft: 8, fontFamily: tokens.fonts.bodyBold, fontSize: 12, color: c.warning, backgroundColor: c.warningSoft, borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  muted: { fontFamily: tokens.fonts.body, fontSize: tokens.font.small, color: c.muted },
  notice: { flexDirection: 'row', gap: 10, backgroundColor: c.warningSoft, borderRadius: tokens.radii.md, padding: tokens.spacing.md, marginTop: tokens.spacing.md },
  noticeText: { flex: 1, fontFamily: tokens.fonts.body, fontSize: 14, lineHeight: 20, color: c.text },
  section: { marginTop: tokens.spacing.xl, gap: tokens.spacing.sm },
  h: { fontSize: 19, fontFamily: tokens.fonts.displayBold, color: c.text, letterSpacing: -0.2 },
  card: { backgroundColor: c.surface, borderRadius: tokens.radii.md, borderWidth: 1, borderColor: c.border },
  unitRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: tokens.spacing.lg, minHeight: 50 },
  divider: { borderTopWidth: 1, borderTopColor: c.border },
  unitName: { fontFamily: tokens.fonts.bodySemibold, fontSize: 15, color: c.text },
  unitPrice: { fontFamily: tokens.fonts.displayBold, fontSize: 17, color: c.text },
  factGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.spacing.sm },
  fact: { width: '48%', flexGrow: 1, backgroundColor: c.surface, borderRadius: tokens.radii.md, borderWidth: 1, borderColor: c.border, padding: tokens.spacing.md, gap: 2 },
  factKey: { fontFamily: tokens.fonts.bodyMedium, fontSize: 12, color: c.muted, textTransform: 'uppercase', letterSpacing: 0.4 },
  factVal: { fontFamily: tokens.fonts.bodySemibold, fontSize: 15, color: c.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { fontFamily: tokens.fonts.bodyMedium, fontSize: 13, color: c.primary, backgroundColor: c.primarySoft, borderRadius: tokens.radii.pill,
    paddingHorizontal: 12, paddingVertical: 5, overflow: 'hidden' },
  chipMuted: { color: c.text, backgroundColor: c.skeleton },
  map: { height: 190, borderRadius: tokens.radii.md, overflow: 'hidden' },
  addr: { fontFamily: tokens.fonts.bodyMedium, fontSize: 14, color: c.text },
  flatmates: { backgroundColor: c.accentSoft, padding: tokens.spacing.lg, borderRadius: tokens.radii.lg },
  credit: { marginTop: tokens.spacing.xl, fontFamily: tokens.fonts.body, fontSize: 11, lineHeight: 16, color: c.muted },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: tokens.spacing.lg, backgroundColor: c.bg, borderTopWidth: 1, borderTopColor: c.border },
});
