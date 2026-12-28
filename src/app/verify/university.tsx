import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useSession } from '@/auth/SessionProvider';
import { Body, Button, ErrorText, Field, Screen, Subtitle, Title } from '@/components/ui';
import { api } from '@/lib/api';
import { tokens } from '@/theme/tokens';

const REASONS: Record<string, string> = {
  domain_not_allowed: 'That email isn’t from your university’s domain.',
  no_university: 'Pick your university first.',
  wrong_code: 'That code is wrong. Try again.',
  expired: 'That code expired. Send a new one.',
  too_many_attempts: 'Too many tries. Send a new code.',
  email_unavailable: 'Email sending isn’t set up yet.',
};

export default function VerifyUniversity() {
  const router = useRouter();
  const { refreshProfile } = useSession();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function send() {
    setBusy(true); setError(null);
    try {
      const r = await api.sendUniversityCode(email);
      setDevCode(r.devCode ?? null);
      setSent(true);
    } catch (e) {
      setError(REASONS[(e as Error).message] ?? (e as Error).message);
    } finally { setBusy(false); }
  }

  async function confirm() {
    setBusy(true); setError(null);
    try {
      await api.confirmUniversityCode(code);
      await refreshProfile();
      setDone(true);
    } catch (e) {
      setError(REASONS[(e as Error).message] ?? (e as Error).message);
    } finally { setBusy(false); }
  }

  if (done) {
    return (
      <Screen>
        <Title>🎓 University verified</Title>
        <Body>Your profile now shows the University verified badge.</Body>
        <Button label="Done" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Title>Verify your university</Title>
      <Subtitle>We’ll send a 6-digit code to your university email. It’s never shown to anyone.</Subtitle>
      {!sent ? (
        <>
          <Field label="University email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@christuniversity.in" />
          <ErrorText>{error}</ErrorText>
          <Button label="Send code" onPress={send} loading={busy} disabled={!email.includes('@')} />
        </>
      ) : (
        <>
          {devCode ? (
            <View style={{ backgroundColor: tokens.colors.warningSoft, borderRadius: tokens.radii.md, padding: tokens.spacing.md }}>
              <Text style={{ color: tokens.colors.warning, fontFamily: tokens.fonts.bodyBold }}>Dev mode — no email is sent yet. Your code: {devCode}</Text>
            </View>
          ) : null}
          <Field label="Code" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" />
          <ErrorText>{error}</ErrorText>
          <Button label="Verify" onPress={confirm} loading={busy} disabled={code.length !== 6} />
          <Button label="Send a new code" variant="ghost" onPress={send} />
        </>
      )}
      <Button label="Not now" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
