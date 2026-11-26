import { type ReactNode, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tokens } from '@/theme/tokens';

import { SwipeableCard } from './SwipeableCard';

/** Taps closer together than this are treated as one (double-tap guard). */
export const ACTION_COOLDOWN_MS = 400;

export function SwipeDeck<T extends { id: string }>({ items, onLike, onPass, renderCard, empty }: {
  items: T[]; onLike(id: string): void; onPass(id: string): void; renderCard(item: T): ReactNode; empty?: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const lastAction = useRef(0);
  const current = items[index];

  function act(dir: 'like' | 'pass') {
    const now = Date.now();
    if (!current || now - lastAction.current < ACTION_COOLDOWN_MS) return;
    lastAction.current = now;
    (dir === 'like' ? onLike : onPass)(current.id);
    setIndex((i) => i + 1);
  }

  if (!current) return <>{empty ?? null}</>;

  return (
    <View style={{ flex: 1, gap: tokens.spacing.md }}>
      <View style={{ flex: 1 }}>
        <SwipeableCard key={current.id} onSwipe={act}>{renderCard(current)}</SwipeableCard>
      </View>
      <View style={styles.actions}>
        <Pressable testID="deck-pass" accessibilityRole="button" accessibilityLabel="Pass" onPress={() => act('pass')} style={[styles.btn, styles.pass]}>
          <Text style={styles.passText}>Pass</Text>
        </Pressable>
        <Pressable testID="deck-like" accessibilityRole="button" accessibilityLabel="Like" onPress={() => act('like')} style={[styles.btn, styles.like]}>
          <Text style={styles.likeText}>Like</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: tokens.spacing.md },
  btn: { flex: 1, height: 54, borderRadius: tokens.radii.pill, alignItems: 'center', justifyContent: 'center' },
  pass: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border },
  like: { backgroundColor: tokens.colors.primary },
  passText: { fontSize: 17, fontWeight: '700', color: tokens.colors.text },
  likeText: { fontSize: 17, fontWeight: '700', color: tokens.colors.primaryText },
});
