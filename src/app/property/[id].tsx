import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Dimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MatchBreakdown } from '@/components/MatchBreakdown';
import { MatchPill } from '@/components/PropertyCard';
import { Body, Button } from '@/components/ui';
import { useSaved } from '@/hooks/useSaved';
import { matchApi } from '@/lib/api';
import { logEvent } from '@/lib/events';
import { formatINR, formatMonth } from '@/lib/format';
import { areaName } from '@/lib/reference';
import { tokens } from '@/theme/tokens';

const W = Dimensions.get('window').width;
const AMENITY: Record<string, string> = {
  wifi: 'Wi-Fi', washing_machine: 'Washing machine', parking: 'Parking', power_backup: 'Power backup', ac: 'AC', geyser: 'Geyser',
  housekeeping: 'Housekeeping', meals: 'Meals included', gym: 'Gym', security: '24×7 security', lift: 'Lift', fridge: 'Fridge',
};

export default function PropertyPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { saved, toggle } = useSaved();
  const q = useQuery({ queryKey: ['home', id], queryFn: () => matchApi.homes({ propertyId: id }) });
  useEffect(() => { logEvent('view_property', id); }, [id]);

  const r = q.data?.results[0];
  if (q.isLoading) return <ActivityIndicator style={{ marginTop: 80 }} color={tokens.colors.primary} />;
  if (!r) {
    return (
      <SafeAreaView style={{ flex: 1, padding: 24, gap: 12 }}>
        <Body>This home doesn’t fit your budget, areas or move-in date any more.</Body>
        <Button label="Back" variant="secondary" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }
  const p = r.property;
  const rules = [p.houseRules.smoking ? '🚬 Smoking allowed' : '🚭 No smoking', p.houseRules.pets ? '🐶 Pets allowed' : '🚫 No pets',
    p.houseRules.guests ? '👥 Guests allowed' : '🚷 No guests'];

  return (
    <View style={{ flex: 1, backgroundColor: tokens.colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {p.photos.map((u) => <Image key={u} source={{ uri: u }} style={{ width: W, height: 280 }} contentFit="cover" />)}
        </ScrollView>
        <SafeAreaView edges={['top']} style={styles.topBar} pointerEvents="box-none">
          <Pressable onPress={() => router.back()} style={styles.round} accessibilityLabel="Back"><Text style={{ fontSize: 18 }}>‹</Text></Pressable>
          <Pressable onPress={() => toggle(p.id)} style={styles.round} accessibilityLabel={saved.has(p.id) ? 'Unsave' : 'Save'}>
            <Text style={{ fontSize: 18 }}>{saved.has(p.id) ? '❤️' : '🤍'}</Text>
          </Pressable>
        </SafeAreaView>
        <View style={styles.body}>
          <Text style={styles.title}>{p.title}</Text>
          <Text style={styles.muted}>📍 {areaName(p.areaId)}{p.verified ? '  ·  ✓ Property verified' : ''}</Text>
          <Text style={styles.price}>{formatINR(p.rent)}/month</Text>
          {p.listingKind === 'whole' && p.bedrooms > 1 ? <Text style={styles.sub}>{formatINR(r.match.perPersonRent)}/person</Text> : null}
          <Text style={styles.muted}>
            {p.bedrooms > 0 ? `${p.bedrooms} bedrooms` : 'Studio'} · {p.bathrooms} bathrooms · {p.furnished ? 'Furnished' : 'Unfurnished'}
            {p.deposit ? ` · Deposit ${formatINR(p.deposit)}` : ''}
          </Text>

          <View style={styles.section}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={styles.h}>Compatibility with you</Text><MatchPill value={r.match.overall} />
            </View>
            <MatchBreakdown categories={r.match.categories} reasons={r.match.reasons} warnings={r.match.warnings} />
          </View>

          {p.description ? <View style={styles.section}><Text style={styles.h}>About</Text><Body>{p.description}</Body></View> : null}
          <View style={styles.section}>
            <Text style={styles.h}>Property details</Text>
            <Body>{p.amenities.map((a) => AMENITY[a] ?? a).join(' · ') || 'No amenities listed'}</Body>
          </View>
          <View style={styles.section}><Text style={styles.h}>House rules</Text><Body>{rules.join('   ')}</Body></View>
          <View style={styles.section}>
            <Text style={styles.h}>Availability</Text>
            <Body>{`From ${formatMonth(p.availableFrom)}${p.minLeaseMonths ? ` · minimum ${p.minLeaseMonths} months` : ''}`}</Body>
          </View>
          {p.lat && p.lng ? (
            <View style={styles.section}>
              <Text style={styles.h}>Location</Text>
              <MapView style={styles.map} initialRegion={{ latitude: p.lat, longitude: p.lng, latitudeDelta: 0.03, longitudeDelta: 0.03 }}
                scrollEnabled={false} zoomEnabled={false}>
                <Marker coordinate={{ latitude: p.lat, longitude: p.lng }} title="Approximate location" />
              </MapView>
              <Text style={styles.muted}>Approximate location. The exact address is shared by the owner.</Text>
            </View>
          ) : null}

          <View style={[styles.section, styles.flatmates]}>
            <Text style={styles.h}>Need flatmates?</Text>
            <Body>{r.lookingCount === 0 ? 'No one compatible is looking for this kind of home yet.'
              : `${r.lookingCount} compatible ${r.lookingCount === 1 ? 'person is' : 'people are'} looking for this kind of home.`}</Body>
            {r.lookingCount > 0 ? (
              <Button label="View compatible people →" onPress={() => router.push(`/(tabs)/home?mode=people&propertyId=${p.id}` as Href)} />
            ) : null}
          </View>
        </View>
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <Button label="Share to a chat" variant="secondary" onPress={() => { logEvent('share_property', p.id); router.push(`/share/${p.id}` as Href); }} />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16 },
  round: { backgroundColor: 'rgba(255,255,255,0.92)', width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  body: { padding: tokens.spacing.xl, gap: 6 },
  title: { fontSize: 22, fontWeight: '800', color: tokens.colors.text },
  price: { fontSize: 22, fontWeight: '800', color: tokens.colors.text, marginTop: 8 },
  sub: { fontSize: tokens.font.body, color: tokens.colors.primary, fontWeight: '700' },
  muted: { fontSize: tokens.font.small, color: tokens.colors.muted },
  section: { marginTop: tokens.spacing.xl, gap: tokens.spacing.sm },
  h: { fontSize: 17, fontWeight: '800', color: tokens.colors.text },
  map: { height: 180, borderRadius: tokens.radii.md, overflow: 'hidden' },
  flatmates: { backgroundColor: '#EFEDFF', padding: tokens.spacing.lg, borderRadius: tokens.radii.lg },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: tokens.spacing.lg, backgroundColor: tokens.colors.bg },
});
