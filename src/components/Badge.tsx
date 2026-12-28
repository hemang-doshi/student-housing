import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '@/theme/tokens';

export type Badges = { university: boolean; identity: boolean; phone: boolean };

const LABELS: Record<keyof Badges, string> = { university: 'University verified', identity: 'Identity verified', phone: 'Phone verified' };

export function Badge({ kind }: { kind: keyof Badges }) {
  return (
    <View style={styles.badge} accessibilityLabel={LABELS[kind]}>
      <Text style={styles.text}>✓ {LABELS[kind]}</Text>
    </View>
  );
}

export function BadgeList({ badges }: { badges: Badges }) {
  const on = (Object.keys(badges) as (keyof Badges)[]).filter((k) => badges[k]);
  if (!on.length) return null;
  return <View style={styles.row}>{on.map((k) => <Badge key={k} kind={k} />)}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { backgroundColor: tokens.colors.successSoft, borderRadius: tokens.radii.pill, paddingHorizontal: 10, paddingVertical: 4 },
  text: { color: tokens.colors.success, fontSize: tokens.font.small, fontFamily: tokens.fonts.bodyBold },
});
