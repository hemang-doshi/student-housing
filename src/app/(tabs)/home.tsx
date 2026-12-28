import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HomesList } from '@/components/HomesList';
import { PeopleDeck } from '@/components/PeopleDeck';
import { Icon, Screen, Title } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { tokens } from '@/theme/tokens';

type Mode = 'homes' | 'people';
const MODES: { id: Mode; label: string; icon: 'house.fill' | 'person.2.fill' }[] = [
  { id: 'homes', label: 'Homes', icon: 'house.fill' },
  { id: 'people', label: 'People', icon: 'person.2.fill' },
];

export default function Home() {
  const params = useLocalSearchParams<{ mode?: Mode; propertyId?: string; areas?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode ?? 'homes');
  const [peopleOpened, setPeopleOpened] = useState(mode === 'people');
  // A deep link (?mode=…&propertyId=…) switches the mode; adjusting state during render avoids an extra effect pass.
  const linkKey = `${params.mode ?? ''}|${params.propertyId ?? ''}`;
  const [seenLink, setSeenLink] = useState(linkKey);
  if (linkKey !== seenLink) {
    setSeenLink(linkKey);
    if (params.mode) setMode(params.mode);
  }
  if (mode === 'people' && !peopleOpened) setPeopleOpened(true);
  const areas = params.areas ? params.areas.split(',') : undefined;

  return (
    <Screen>
      <Image source={require('../../../assets/brand/logo-lockup.png')} style={styles.logo} contentFit="contain" accessibilityLabel="Homie" />
      <Title>Find your people. Find your place.</Title>
      <View style={styles.toggle} accessibilityRole="tablist">
        {MODES.map((m) => {
          const on = mode === m.id;
          return (
            <Pressable key={m.id} onPress={() => { if (!on) haptics.select(); setMode(m.id); }} accessibilityRole="tab"
              accessibilityState={{ selected: on }} style={[styles.seg, on && styles.segOn]}>
              <Icon name={m.icon} size={15} color={on ? tokens.colors.primary : tokens.colors.muted} fallback={m.id === 'homes' ? '🏠' : '👥'} />
              <Text style={[styles.segText, on && styles.segTextOn]}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {/* Both stay mounted once opened, so switching back keeps filters and scroll position. */}
      <View style={[styles.pane, mode !== 'homes' && styles.hidden]}>
        <HomesList key={params.areas ?? ''} initialAreas={areas} />
      </View>
      {peopleOpened ? (
        <View style={[styles.pane, mode !== 'people' && styles.hidden]}>
          <PeopleDeck propertyId={params.propertyId} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { width: 112, height: 24, marginBottom: -4 },
  toggle: { flexDirection: 'row', backgroundColor: tokens.colors.skeleton, borderRadius: tokens.radii.pill, padding: 4 },
  seg: { flex: 1, flexDirection: 'row', gap: 6, minHeight: tokens.hit - 4, borderRadius: tokens.radii.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: tokens.colors.surface, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  segText: { fontFamily: tokens.fonts.bodySemibold, color: tokens.colors.muted },
  segTextOn: { color: tokens.colors.text },
  pane: { flex: 1 },
  hidden: { display: 'none' },
});
