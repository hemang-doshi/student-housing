import { useQuery } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Body, EmptyState, Skeleton } from '@/components/ui';
import { matchApi } from '@/lib/api';
import { swipe } from '@/lib/swipes';
import { tokens } from '@/theme/tokens';

import { caughtUpCopy } from './peopleEmpty';
import { PersonCard } from './PersonCard';
import { SwipeDeck } from './SwipeDeck';

export function PeopleDeck({ propertyId }: { propertyId?: string }) {
  const router = useRouter();
  // Passes aren't permanent: once the deck runs out you can look at people you passed again.
  const [revisiting, setRevisiting] = useState(false);
  const [checked, setChecked] = useState(false);
  const q = useQuery({
    queryKey: ['people', propertyId ?? null, revisiting],
    queryFn: () => matchApi.people({ propertyId, includePassed: revisiting || undefined }),
  });
  const copy = caughtUpCopy({ checked, revisiting });
  // Show the button spinning, then say "Checked just now" so a re-check that finds nobody doesn't look like a dead button.
  const checkAgain = async () => { setChecked(false); await q.refetch(); setChecked(true); };

  if (q.isLoading) {
    return (
      <View style={{ flex: 1, gap: tokens.spacing.md, paddingTop: tokens.spacing.md }} accessibilityLabel="Loading people">
        <Skeleton width="80%" />
        <Skeleton height={0} style={{ flex: 1 }} radius={tokens.radii.lg} />
        <View style={{ flexDirection: 'row', gap: tokens.spacing.md }}>
          <Skeleton height={54} radius={tokens.radii.pill} style={{ flex: 1 }} />
          <Skeleton height={54} radius={tokens.radii.pill} style={{ flex: 1 }} />
        </View>
      </View>
    );
  }
  if (q.isError || !q.data) {
    return <EmptyState icon="wifi.exclamationmark" title="Couldn’t load people" body="Check your connection and try again."
      action={{ label: 'Try again', onPress: () => q.refetch() }} />;
  }
  const items = q.data.results.map((r) => ({ id: r.person.id, ...r }));
  const n = q.data.count;
  const scoreOf = (id: string) => items.find((i) => i.id === id)?.match.overall;

  return (
    <View style={{ flex: 1, gap: tokens.spacing.md, paddingTop: tokens.spacing.md }}>
      <Body muted>
        {n === 0 ? 'No one new right now.'
          : revisiting ? `Here ${n === 1 ? 'is the 1 person' : `are the ${n} people`} you passed. Take another look.`
          : `We found ${n} ${n === 1 ? 'person' : 'people'} who look compatible with your lifestyle${propertyId ? ' and this home' : ''}.`}
      </Body>
      <SwipeDeck
        key={`${propertyId ?? ''}-${q.dataUpdatedAt}`}
        items={items}
        onLike={(id) => swipe(id, 'like', scoreOf(id)).catch(() => {})}
        onPass={(id) => swipe(id, 'pass', scoreOf(id)).catch(() => {})}
        renderCard={(i) => <PersonCard person={i.person} match={i.match} onWhy={() => router.push(`/person/${i.id}` as Href)} />}
        empty={
          <EmptyState icon="sparkles" title={copy.title} body={copy.body}
            action={{ label: 'Check again', onPress: checkAgain, loading: q.isFetching }}
            secondary={copy.showRevisit
              ? { label: 'Review people you passed', onPress: () => { setChecked(false); setRevisiting(true); } }
              : { label: 'Back to new people', onPress: () => { setChecked(false); setRevisiting(false); } }} />
        }
      />
    </View>
  );
}
