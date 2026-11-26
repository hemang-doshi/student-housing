import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HomesList } from '@/components/HomesList';
import { PeopleDeck } from '@/components/PeopleDeck';
import { Screen, Title } from '@/components/ui';
import { tokens } from '@/theme/tokens';

type Mode = 'homes' | 'people';

export default function Home() {
  const params = useLocalSearchParams<{ mode?: Mode; propertyId?: string; areas?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode ?? 'homes');
  useEffect(() => { if (params.mode) setMode(params.mode); }, [params.mode, params.propertyId]);
  const areas = params.areas ? params.areas.split(',') : undefined;

  return (
    <Screen>
      <Title>What are you looking for?</Title>
      <View style={styles.toggle} accessibilityRole="tablist">
        {(['homes', 'people'] as Mode[]).map((m) => (
          <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}
            style={[styles.seg, mode === m && styles.segOn]}>
            <Text style={[styles.segText, mode === m && styles.segTextOn]}>{m === 'homes' ? '🏠 Homes' : '❤️ People'}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flex: 1 }}>
        {mode === 'homes' ? <HomesList key={params.areas ?? ''} initialAreas={areas} /> : <PeopleDeck propertyId={params.propertyId} />}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  toggle: { flexDirection: 'row', backgroundColor: tokens.colors.border, borderRadius: tokens.radii.pill, padding: 4 },
  seg: { flex: 1, paddingVertical: 10, borderRadius: tokens.radii.pill, alignItems: 'center' },
  segOn: { backgroundColor: tokens.colors.surface },
  segText: { fontWeight: '600', color: tokens.colors.muted },
  segTextOn: { color: tokens.colors.text },
});
