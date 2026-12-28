import { type ReactNode, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, PressableScale } from '@/components/ui';
import { haptics } from '@/lib/haptics';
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
  const next = items[index + 1];

  function act(dir: 'like' | 'pass') {
    const now = Date.now();
    if (!current || now - lastAction.current < ACTION_COOLDOWN_MS) return;
    lastAction.current = now;
    haptics.tap();
    (dir === 'like' ? onLike : onPass)(current.id);
    setIndex((i) => i + 1);
  }

  if (!current) return <>{empty ?? null}</>;

  return (
    <View style={{ flex: 1, gap: tokens.spacing.md }}>
      <View style={{ flex: 1 }}>
        {/* The next card waits underneath, slightly smaller, so the stack reads as a stack (closure, figure-ground). */}
        {next ? <View style={[StyleSheet.absoluteFill, styles.under]} pointerEvents="none" accessibilityElementsHidden /> : null}
        <SwipeableCard key={current.id} onSwipe={act}>{renderCard(current)}</SwipeableCard>
      </View>
      <Text style={styles.hint}>{`${index + 1} of ${items.length}`} · swipe or tap</Text>
      <View style={styles.actions}>
        <PressableScale testID="deck-pass" accessibilityRole="button" accessibilityLabel="Pass" onPress={() => act('pass')} style={[styles.btn, styles.pass]}>
          <Icon name="xmark" size={18} color={tokens.colors.text} weight="bold" fallback="✕" />
          <Text style={styles.passText}>Pass</Text>
        </PressableScale>
        <PressableScale testID="deck-like" accessibilityRole="button" accessibilityLabel="Like" onPress={() => act('like')} style={[styles.btn, styles.like]}>
          <Icon name="heart.fill" size={18} color={tokens.colors.primaryText} fallback="♥" />
          <Text style={styles.likeText}>Like</Text>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  under: { transform: [{ scale: 0.94 }, { translateY: 12 }], backgroundColor: tokens.colors.surface, borderRadius: tokens.radii.lg,
    borderWidth: 1, borderColor: tokens.colors.border },
  hint: { textAlign: 'center', fontSize: tokens.font.small, color: tokens.colors.muted },
  actions: { flexDirection: 'row', gap: tokens.spacing.md },
  btn: { flex: 1, flexDirection: 'row', gap: 8, minHeight: 54, borderRadius: tokens.radii.pill, alignItems: 'center', justifyContent: 'center' },
  pass: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border },
  like: { backgroundColor: tokens.colors.primary },
  passText: { fontSize: 17, fontFamily: tokens.fonts.bodyBold, color: tokens.colors.text },
  likeText: { fontSize: 17, fontFamily: tokens.fonts.bodyBold, color: tokens.colors.primaryText },
});
