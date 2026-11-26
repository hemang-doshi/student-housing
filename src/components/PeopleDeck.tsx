import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { Body, Button } from '@/components/ui';
import { matchApi } from '@/lib/api';
import { swipe } from '@/lib/swipes';
import { tokens } from '@/theme/tokens';

import { PersonCard } from './PersonCard';
import { SwipeDeck } from './SwipeDeck';

export function PeopleDeck({ propertyId }: { propertyId?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['people', propertyId ?? null], queryFn: () => matchApi.people({ propertyId }) });

  if (q.isLoading) return <ActivityIndicator style={{ marginTop: 40 }} color={tokens.colors.primary} />;
  if (q.isError || !q.data) {
    return (
      <View style={{ gap: 12, marginTop: 24 }}>
        <Body>Couldn’t load people. Check your connection.</Body>
        <Button label="Try again" variant="secondary" onPress={() => q.refetch()} />
      </View>
    );
  }
  const items = q.data.results.map((r) => ({ id: r.person.id, ...r }));
  const n = q.data.count;
  const scoreOf = (id: string) => items.find((i) => i.id === id)?.match.overall;

  return (
    <View style={{ flex: 1, gap: tokens.spacing.md, paddingTop: tokens.spacing.md }}>
      <Body muted>
        {n === 0 ? 'No one new right now.' : `We found ${n} ${n === 1 ? 'person' : 'people'} who look compatible with your lifestyle${propertyId ? ' and this home' : ''}.`}
      </Body>
      <SwipeDeck
        key={`${propertyId ?? ''}-${q.dataUpdatedAt}`}
        items={items}
        onLike={(id) => swipe(id, 'like', scoreOf(id)).catch(() => {})}
        onPass={(id) => swipe(id, 'pass', scoreOf(id)).catch(() => {})}
        renderCard={(i) => <PersonCard person={i.person} match={i.match} onWhy={() => router.push(`/person/${i.id}` as Href)} />}
        empty={
          <View style={{ gap: 12 }}>
            <Body>No more people right now. Try widening your areas or budget.</Body>
            <Button label="Refresh" variant="secondary" onPress={() => qc.invalidateQueries({ queryKey: ['people'] })} />
          </View>
        }
      />
    </View>
  );
}
