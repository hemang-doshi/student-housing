import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { type Href, useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Screen, Title } from '@/components/ui';
import { useSaved } from '@/hooks/useSaved';
import { formatINR } from '@/lib/format';
import { areaName } from '@/lib/reference';
import { supabase } from '@/lib/supabase';
import { tokens } from '@/theme/tokens';

export default function Saved() {
  const router = useRouter();
  const { saved, toggle } = useSaved();
  const ids = [...saved];
  const q = useQuery({
    queryKey: ['saved-rows', ids.sort().join(',')],
    enabled: ids.length > 0,
    queryFn: async () => (await supabase.from('properties').select('id, title, rent, area_id, photos').in('id', ids)).data ?? [],
  });
  return (
    <Screen>
      <Title>Saved homes</Title>
      {ids.length === 0 ? <Body muted>Tap 🤍 on a home to save it here.</Body> : q.isLoading ? <ActivityIndicator color={tokens.colors.primary} /> : (
        <FlatList
          data={q.data ?? []}
          keyExtractor={(p) => p.id}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          renderItem={({ item }) => (
            <Pressable style={styles.row} onPress={() => router.push(`/property/${item.id}` as Href)} accessibilityRole="button">
              <Image source={{ uri: item.photos?.[0] }} style={styles.img} />
              <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.muted}>{formatINR(item.rent)}/month · {areaName(item.area_id)}</Text>
              </View>
              <Pressable onPress={() => toggle(item.id)} hitSlop={10} accessibilityLabel="Unsave"><Text style={{ fontSize: 20 }}>❤️</Text></Pressable>
            </Pressable>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: tokens.colors.surface, borderRadius: tokens.radii.md, padding: 10, borderWidth: 1, borderColor: tokens.colors.border },
  img: { width: 72, height: 72, borderRadius: 10, backgroundColor: tokens.colors.border },
  title: { fontWeight: '700', color: tokens.colors.text },
  muted: { color: tokens.colors.muted, fontSize: tokens.font.small, marginTop: 2 },
});
