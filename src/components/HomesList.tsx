import type { AccommodationType } from '@matching/types';
import { useQuery } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, Text, View } from 'react-native';

import { Body, Button, Chip } from '@/components/ui';
import { useSaved } from '@/hooks/useSaved';
import { matchApi } from '@/lib/api';
import { formatINR } from '@/lib/format';
import { AREAS } from '@/lib/reference';
import { tokens } from '@/theme/tokens';

import { PropertyCard } from './PropertyCard';

const RENTS = [10000, 15000, 20000, 30000];
const TYPES: { id: AccommodationType; label: string }[] = [
  { id: 'pg', label: 'PG' }, { id: 'private_room', label: 'Room' }, { id: 'studio', label: 'Studio' },
  { id: '1bhk', label: '1 BHK' }, { id: '2bhk', label: '2 BHK' }, { id: '3bhk', label: '3 BHK' },
];

export function HomesList({ initialAreas }: { initialAreas?: string[] }) {
  const router = useRouter();
  const { saved, toggle } = useSaved();
  const [areaIds, setAreaIds] = useState<string[]>(initialAreas ?? []);
  const [maxRent, setMaxRent] = useState<number | undefined>();
  const [types, setTypes] = useState<AccommodationType[]>([]);
  const q = useQuery({ queryKey: ['homes', areaIds, maxRent, types], queryFn: () => matchApi.homes({ areaIds, maxRent, types }) });

  const flip = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

  const header = (
    <View style={{ gap: tokens.spacing.sm, marginBottom: tokens.spacing.md }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {RENTS.map((r) => <Chip key={r} label={`≤ ${formatINR(r)}/person`} selected={maxRent === r} onPress={() => setMaxRent(maxRent === r ? undefined : r)} />)}
        {TYPES.map((t) => <Chip key={t.id} label={t.label} selected={types.includes(t.id)} onPress={() => setTypes(flip(types, t.id))} />)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {AREAS.map((a) => <Chip key={a.id} label={a.name} selected={areaIds.includes(a.id)} onPress={() => setAreaIds(flip(areaIds, a.id))} />)}
      </ScrollView>
      {q.data ? <Body muted>{`${q.data.results.length} homes match your budget, areas and move-in date.`}</Body> : null}
    </View>
  );

  if (q.isLoading) return <ActivityIndicator style={{ marginTop: 40 }} color={tokens.colors.primary} />;
  if (q.isError) {
    return (
      <View style={{ gap: 12, marginTop: 24 }}>
        <Body>Couldn’t load homes. Check your connection.</Body>
        <Button label="Try again" variant="secondary" onPress={() => q.refetch()} />
      </View>
    );
  }

  return (
    <FlatList
      data={q.data?.results ?? []}
      keyExtractor={(r) => r.property.id}
      ListHeaderComponent={header}
      ItemSeparatorComponent={() => <View style={{ height: tokens.spacing.lg }} />}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} />}
      ListEmptyComponent={<Text style={{ color: tokens.colors.muted }}>No homes match these filters. Try widening your areas or budget.</Text>}
      renderItem={({ item }) => (
        <PropertyCard property={item.property} match={item.match} saved={saved.has(item.property.id)}
          onToggleSave={() => toggle(item.property.id)}
          onPress={() => router.push(`/property/${item.property.id}` as Href)} />
      )}
      contentContainerStyle={{ paddingBottom: 40 }}
    />
  );
}
