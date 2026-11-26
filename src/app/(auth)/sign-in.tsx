import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Body, Button, ErrorText, Field, Screen, Subtitle, Title } from '@/components/ui';
import { supabase } from '@/lib/supabase';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_AFTER_S = 30;

export default function SignIn() {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function sendCode() {
    setError(null);
    if (!EMAIL_RE.test(email.trim())) return setError('Enter a valid email address.');
    setBusy(true);
    const { error: e } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    setBusy(false);
    if (e) return setError(e.message);
    setStep('code');
    setWait(RESEND_AFTER_S);
  }

  async function verify() {
    setError(null);
    if (!/^\d{6}$/.test(code)) return setError('The code is 6 digits.');
    setBusy(true);
    const { error: e } = await supabase.auth.verifyOtp({ email: email.trim(), token: code, type: 'email' });
    setBusy(false);
    if (e) setError(/expired|invalid/i.test(e.message) ? 'That code is wrong or has expired. Try again or resend.' : e.message);
    // On success the session listener routes onward.
  }

  async function devLogin(which: 1 | 2) {
    setError(null);
    setBusy(true);
    const { error: e } = await supabase.auth.signInWithPassword({
      email: (which === 1 ? process.env.EXPO_PUBLIC_DEV_TEST_EMAIL_1 : process.env.EXPO_PUBLIC_DEV_TEST_EMAIL_2) ?? '',
      password: process.env.EXPO_PUBLIC_DEV_TEST_PASSWORD ?? '',
    });
    setBusy(false);
    if (e) setError(e.message);
  }

  return (
    <Screen scroll>
      <Title>{step === 'email' ? 'Welcome to Homie' : 'Check your email'}</Title>
      <Subtitle>
        {step === 'email' ? 'Sign in or create an account with your email.' : `We sent a 6-digit code to ${email.trim()}.`}
      </Subtitle>
      {step === 'email' ? (
        <>
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email"
            keyboardType="email-address" placeholder="you@example.com" />
          <ErrorText>{error}</ErrorText>
          <Button label="Send code" onPress={sendCode} loading={busy} />
        </>
      ) : (
        <>
          <Field label="Code" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad" autoComplete="one-time-code" placeholder="123456" />
          <ErrorText>{error}</ErrorText>
          <Button label="Continue" onPress={verify} loading={busy} />
          <Button label={wait > 0 ? `Resend code in ${wait}s` : 'Resend code'} variant="ghost" disabled={wait > 0} onPress={sendCode} />
          <Button label="Use a different email" variant="ghost" onPress={() => { setStep('email'); setCode(''); }} />
        </>
      )}
      {__DEV__ ? (
        <View style={{ marginTop: 32, gap: 8 }}>
          <Body muted>Developer shortcuts</Body>
          <Button label="Use test account 1" variant="secondary" onPress={() => devLogin(1)} />
          <Button label="Use test account 2" variant="secondary" onPress={() => devLogin(2)} />
        </View>
      ) : null}
    </Screen>
  );
}
