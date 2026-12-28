import { useQuery } from '@tanstack/react-query';
import { type Href, useRouter, useScrollToTop } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Chip, EmptyState, Skeleton } from '@/components/ui';
import { useSaved } from '@/hooks/useSaved';
import { matchApi } from '@/lib/api';
import { activeFilterCount, applyQuick, QUICK_FILTERS, type QuickFilter, resultsSummary } from '@/lib/filters';
import { formatINR } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { AREAS } from '@/lib/reference';
import { tokens } from '@/theme/tokens';

import { PropertyCard } from './PropertyCard';

const RENTS = [8000, 10000, 12000, 15000];
/** Only the first screenful staggers in; later rows appear instantly so scrolling never waits on animation. */
const STAGGERED = 4;

export function HomeCardSkeleton() {
  return (
    <View style={styles.skelCard} accessibilityLabel="Loading homes">
      <Skeleton height={180} radius={0} />
      <View style={{ padding: tokens.spacing.lg, gap: 8 }}>
        <Skeleton width="70%" height={18} />
        <Skeleton width="45%" height={13} />
        <Skeleton width="35%" height={16} />
      </View>
    </View>
  );
}

export function HomesList({ initialAreas }: { initialAreas?: string[] }) {
  const router = useRouter();
  const listRef = useRef<FlatList>(null);
  useScrollToTop(listRef); // tapping the active Home tab returns to the top
  const { saved, toggle } = useSaved();
  const [areaIds, setAreaIds] = useState<string[]>(initialAreas ?? []);
  const [maxRent, setMaxRent] = useState<number | undefined>();
  const [quick, setQuick] = useState<QuickFilter[]>([]);
  const q = useQuery({ queryKey: ['homes', areaIds, maxRent], queryFn: () => matchApi.homes({ areaIds, maxRent }) });
  const results = applyQuick((q.data?.results ?? []).map((r) => ({ ...r, ...r.property })), quick);
  const filtersOn = activeFilterCount({ areaIds, maxRent, types: quick });
  const clear = () => { setAreaIds([]); setMaxRent(undefined); setQuick([]); };

  const flip = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

  const header = (
    <View style={{ gap: tokens.spacing.sm, marginBottom: tokens.spacing.md }}>
      {/* Rows bleed to the screen edge so the next chip peeks out, hinting there's more (closure). */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipBleed} contentContainerStyle={styles.row}>
        {filtersOn > 0 ? <Chip label={`Clear (${filtersOn})`} onPress={clear} /> : null}
        {QUICK_FILTERS.map((f) => <Chip key={f.id} label={f.label} selected={quick.includes(f.id)} onPress={() => setQuick(flip(quick, f.id))} />)}
        {RENTS.map((r) => <Chip key={r} label={`Under ${formatINR(r)}`} selected={maxRent === r} onPress={() => setMaxRent(maxRent === r ? undefined : r)} />)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipBleed} contentContainerStyle={styles.row}>
        {AREAS.map((a) => <Chip key={a.id} label={a.name} selected={areaIds.includes(a.id)} onPress={() => setAreaIds(flip(areaIds, a.id))} />)}
      </ScrollView>
      {q.data ? <Text style={styles.summary} accessibilityLiveRegion="polite">{resultsSummary(results.length, filtersOn)}</Text> : null}
    </View>
  );

  if (q.isError) {
    return (
      <View>
        {header}
        <EmptyState icon="wifi.exclamationmark" title="Couldn’t load homes"
          body={__DEV__ ? `Check your connection and try again.\n\n[dev] ${(q.error as Error)?.message ?? 'unknown error'}` : 'Check your connection and try again.'}
          action={{ label: 'Try again', onPress: () => q.refetch() }} />
      </View>
    );
  }

  return (
    <FlatList
      ref={listRef}
      data={results}
      keyExtractor={(r) => r.property.id}
      ListHeaderComponent={header}
      ItemSeparatorComponent={() => <View style={{ height: tokens.spacing.lg }} />}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={tokens.colors.primary} />}
      ListEmptyComponent={q.isLoading
        ? <View style={{ gap: tokens.spacing.lg }}><HomeCardSkeleton /><HomeCardSkeleton /></View>
        : <EmptyState icon="house" title="No homes match yet"
            body="Try widening your areas or budget."
            action={filtersOn ? { label: 'Clear filters', onPress: clear } : undefined} />}
      renderItem={({ item, index }) => (
        <Animated.View entering={index < STAGGERED ? FadeInDown.duration(tokens.motion.slow).delay(index * tokens.motion.stagger) : undefined}>
          <PropertyCard property={item.property} match={item.match} saved={saved.has(item.property.id)}
            onToggleSave={() => { haptics.tap(); toggle(item.property.id).catch(() => haptics.error()); }}
            onPress={() => router.push(`/property/${item.property.id}` as Href)} />
        </Animated.View>
      )}
      style={styles.listBleed}
      contentContainerStyle={{ paddingBottom: 40, paddingHorizontal: tokens.spacing.xl }}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  // The list spans the full screen width (its content is re-padded) so chip rows can scroll edge to edge.
  listBleed: { marginHorizontal: -tokens.spacing.xl },
  chipBleed: { marginHorizontal: -tokens.spacing.xl },
  row: { gap: tokens.spacing.sm, paddingHorizontal: tokens.spacing.xl },
  summary: { fontFamily: tokens.fonts.body, fontSize: tokens.font.small, color: tokens.colors.muted },
  skelCard: { backgroundColor: tokens.colors.surface, borderRadius: tokens.radii.lg, overflow: 'hidden', borderWidth: 1, borderColor: tokens.colors.border },
});
