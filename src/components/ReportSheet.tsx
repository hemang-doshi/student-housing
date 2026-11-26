import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useSession } from '@/auth/SessionProvider';
import { useBlock } from '@/hooks/useBlock';
import { supabase } from '@/lib/supabase';
import { tokens } from '@/theme/tokens';

import { Body, Button, Chip, ChipRow, ErrorText, Field } from './ui';

export const REPORT_REASONS = [
  { id: 'fake_profile', label: 'Fake profile' },
  { id: 'harassment', label: 'Harassment' },
  { id: 'scam', label: 'Scam or asked for money' },
  { id: 'inappropriate_photos', label: 'Inappropriate photos' },
  { id: 'other', label: 'Something else' },
] as const;

export function ReportSheet({ visible, userId, name, onClose, onBlocked }: {
  visible: boolean; userId: string; name: string; onClose(): void; onBlocked?(): void;
}) {
  const { session } = useSession();
  const { block } = useBlock();
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function report() {
    if (!session || !reason) return;
    setBusy(true); setError(null);
    const { error: e } = await supabase.from('reports').insert({ reporter_id: session.user.id, reported_id: userId, reason, details: details.trim() || null });
    setBusy(false);
    if (e) return setError(e.message);
    setSent(true);
  }

  async function doBlock() {
    setBusy(true); setError(null);
    try {
      await block(userId);
      close();
      onBlocked?.();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  function close() {
    setReason(null); setDetails(''); setSent(false); setError(null);
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} />
      <View style={styles.sheet}>
        {sent ? (
          <>
            <Text style={styles.title}>Thanks for telling us</Text>
            <Body>Our team will review it. You can also block {name} so you never see each other again.</Body>
          </>
        ) : (
          <>
            <Text style={styles.title}>Report {name}</Text>
            <ChipRow>{REPORT_REASONS.map((r) => <Chip key={r.id} label={r.label} selected={reason === r.id} onPress={() => setReason(r.id)} />)}</ChipRow>
            <Field label="Details (optional)" value={details} onChangeText={setDetails} multiline style={{ height: 80, textAlignVertical: 'top', paddingTop: 10 }} />
            <Button label="Send report" onPress={report} disabled={!reason} loading={busy} />
          </>
        )}
        <ErrorText>{error}</ErrorText>
        <Button label={sent ? `Also block ${name}` : `Block ${name}`} variant="danger" onPress={doBlock} loading={busy && sent} />
        <Button label="Cancel" variant="ghost" onPress={close} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#0006' },
  sheet: { backgroundColor: tokens.colors.bg, padding: tokens.spacing.xl, gap: tokens.spacing.md, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 40 },
  title: { fontSize: 20, fontWeight: '800', color: tokens.colors.text },
});
