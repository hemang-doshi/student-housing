import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useSession } from '@/auth/SessionProvider';
import { Body, Button, Chip, ChipRow, ErrorText, Screen, Subtitle, Title } from '@/components/ui';
import { api } from '@/lib/api';
import { uploadFile } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { submitIdentity } from '@/verify/submitIdentity';
import { tokens } from '@/theme/tokens';

const ID_TYPES = [
  { id: 'student_id', label: 'Student ID' }, { id: 'pan', label: 'PAN card' },
  { id: 'driving_licence', label: 'Driving licence' }, { id: 'aadhaar', label: 'Aadhaar (masked)' },
];

/** Camera when available; the simulator has none, so fall back to the photo library. */
async function capture(front: boolean): Promise<string | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7,
    cameraType: front ? ImagePicker.CameraType.front : ImagePicker.CameraType.back };
  try {
    if (perm.granted) {
      const r = await ImagePicker.launchCameraAsync(opts);
      return r.canceled ? null : r.assets[0].uri;
    }
  } catch { /* no camera (simulator) */ }
  const r = await ImagePicker.launchImageLibraryAsync(opts);
  return r.canceled ? null : r.assets[0].uri;
}

export default function VerifyIdentity() {
  const router = useRouter();
  const { session, refreshProfile } = useSession();
  const [idType, setIdType] = useState<string | null>(null);
  const [idUri, setIdUri] = useState<string | null>(null);
  const [selfieUri, setSelfieUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<'passed' | 'failed' | 'manual_review' | null>(null);

  async function submit() {
    if (!session || !idUri || !selfieUri) return;
    setBusy(true); setError(null);
    try {
      const r = await submitIdentity(session.user.id, idUri, selfieUri, {
        upload: (b, p, u) => uploadFile(b, p, u),
        remove: async (paths) => { await supabase.storage.from('id-checks').remove(paths); },
        verify: api.verifyIdentity,
      });
      setResult(r.status);
      await refreshProfile();
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(false); }
  }

  if (result) {
    return (
      <Screen>
        <Title>{result === 'passed' ? '🪪 Identity verified' : result === 'manual_review' ? 'Under review' : 'We couldn’t verify that'}</Title>
        <Body>{result === 'passed' ? 'Your photos have been deleted. Only the badge is kept.' : 'Your photos have been deleted. You can try again.'}</Body>
        <Button label="Done" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Title>Verify your identity</Title>
      <Subtitle>A photo of an ID and a selfie. We delete both right after the check and never store ID numbers.</Subtitle>
      <ChipRow>{ID_TYPES.map((t) => <Chip key={t.id} label={t.label} selected={idType === t.id} onPress={() => setIdType(t.id)} />)}</ChipRow>
      {idType === 'aadhaar' ? <Body muted>Use a masked Aadhaar (only the last 4 digits visible), from DigiLocker or UIDAI.</Body> : null}
      <View style={{ flexDirection: 'row', gap: tokens.spacing.md }}>
        <View style={{ flex: 1, gap: 8 }}>
          {idUri ? <Image source={{ uri: idUri }} style={{ height: 110, borderRadius: 12 }} /> : null}
          <Button label={idUri ? 'Retake ID' : '1 · Photo of ID'} variant="secondary" disabled={!idType} onPress={async () => setIdUri(await capture(false))} />
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          {selfieUri ? <Image source={{ uri: selfieUri }} style={{ height: 110, borderRadius: 12 }} /> : null}
          <Button label={selfieUri ? 'Retake selfie' : '2 · Selfie'} variant="secondary" disabled={!idUri} onPress={async () => setSelfieUri(await capture(true))} />
        </View>
      </View>
      <ErrorText>{error}</ErrorText>
      <Button label="Submit for verification" onPress={submit} loading={busy} disabled={!idUri || !selfieUri} />
      <Button label="Not now" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
