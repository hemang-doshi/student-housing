import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { type Href, useRouter, useScrollToTop } from 'expo-router';
import { useRef } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyState, Icon, PressableScale, Screen, Skeleton, Title } from '@/components/ui';
import { useSaved } from '@/hooks/useSaved';
import { formatINR } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { areaName } from '@/lib/reference';
import { supabase } from '@/lib/supabase';
import { innerRadius, tokens } from '@/theme/tokens';

const ROW_PAD = 10;

function RowSkeleton() {
  return (
    <View style={styles.row}>
      <Skeleton width={72} height={72} radius={innerRadius(tokens.radii.lg, ROW_PAD)} />
      <View style={{ flex: 1, gap: 8 }}><Skeleton width="70%" /><Skeleton width="45%" height={13} /></View>
    </View>
  );
}

export default function Saved() {
  const router = useRouter();
  const listRef = useRef<FlatList>(null);
  useScrollToTop(listRef);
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
      {ids.length === 0 ? (
        <EmptyState icon="heart" title="No saved homes yet" body="Tap the heart on any home to keep it here and compare later."
          action={{ label: 'Browse homes', onPress: () => router.navigate('/(tabs)/home' as Href) }} />
      ) : q.isLoading ? <View style={{ gap: 12 }}><RowSkeleton /><RowSkeleton /><RowSkeleton /></View> : (
        <FlatList
          ref={listRef}
          data={q.data ?? []}
          keyExtractor={(p) => p.id}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          renderItem={({ item }) => (
            <PressableScale style={styles.row} scaleTo={0.98} onPress={() => router.push(`/property/${item.id}` as Href)} accessibilityRole="button"
              accessibilityLabel={`${item.title}, ${formatINR(item.rent)} a month in ${areaName(item.area_id)}`}>
              <Image source={{ uri: item.photos?.[0] }} style={styles.img} />
              <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.muted}>{formatINR(item.rent)}/month · {areaName(item.area_id)}</Text>
              </View>
              <Pressable onPress={() => { haptics.tap(); toggle(item.id).catch(() => haptics.error()); }} hitSlop={10} style={styles.heart}
                accessibilityRole="button" accessibilityLabel="Remove from saved">
                <Icon name="heart.fill" size={20} color={tokens.colors.danger} fallback="❤️" />
              </Pressable>
            </PressableScale>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Nested corners: the photo's radius is the row's radius minus its padding, so the curves run parallel.
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: tokens.colors.surface, borderRadius: tokens.radii.lg, padding: ROW_PAD, borderWidth: 1, borderColor: tokens.colors.border },
  img: { width: 72, height: 72, borderRadius: innerRadius(tokens.radii.lg, ROW_PAD), backgroundColor: tokens.colors.skeleton },
  heart: { width: tokens.hit, height: tokens.hit, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: tokens.fonts.bodyBold, color: tokens.colors.text },
  muted: { color: tokens.colors.muted, fontSize: tokens.font.small, marginTop: 2 },
});
