import type { CategoryScore } from '@matching/types';
import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '@/theme/tokens';

const LABELS: Record<string, string> = {
  budget: 'Budget', location: 'Location', moveIn: 'Move-in date', lease: 'Lease length', cleanliness: 'Cleanliness',
  sleep: 'Sleep', noise: 'Noise', social: 'Social', guests: 'Guests', smoking: 'Smoking', pets: 'Pets', food: 'Food',
  personality: 'Personality', roomType: 'Room type', houseRules: 'House rules',
};

const barColor = (s: number) => (s >= 80 ? tokens.colors.success : s >= 50 ? tokens.colors.primary : tokens.colors.warning);

export function MatchBreakdown({ categories, reasons, warnings, summary }: {
  categories: CategoryScore[]; reasons: string[]; warnings: string[]; summary?: string;
}) {
  const known = categories.filter((c) => c.known);
  return (
    <View style={{ gap: tokens.spacing.md }}>
      {summary ? <Text style={styles.summary}>{summary}</Text> : null}
      <View style={{ gap: 10 }}>
        {known.map((c) => (
          <View key={c.category}>
            <Text style={styles.row}>{`${LABELS[c.category] ?? c.category} — ${c.score}%`}</Text>
            <View style={styles.track}><View style={[styles.bar, { width: `${c.score}%`, backgroundColor: barColor(c.score) }]} /></View>
          </View>
        ))}
      </View>
      {reasons.map((r) => <Text key={r} style={styles.reason}>{`✓ ${r}`}</Text>)}
      {warnings.map((w) => <Text key={w} style={styles.warning}>{`⚠ ${w}`}</Text>)}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { fontSize: tokens.font.body, color: tokens.colors.text, fontStyle: 'italic', lineHeight: 22 },
  row: { fontSize: tokens.font.small, color: tokens.colors.text, fontFamily: tokens.fonts.bodySemibold, marginBottom: 4 },
  track: { height: 6, borderRadius: 3, backgroundColor: tokens.colors.border },
  bar: { height: 6, borderRadius: 3 },
  reason: { color: tokens.colors.success, fontFamily: tokens.fonts.bodySemibold },
  warning: { color: tokens.colors.warning, fontFamily: tokens.fonts.bodySemibold },
});
