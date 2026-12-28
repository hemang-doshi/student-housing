import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { type Href, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Message } from '@/hooks/messages';
import { formatINR } from '@/lib/format';
import { areaName } from '@/lib/reference';
import { supabase } from '@/lib/supabase';
import { tokens } from '@/theme/tokens';

function ChatImage({ path }: { path: string }) {
  const q = useQuery({
    queryKey: ['signed', path],
    staleTime: 50 * 60_000,
    queryFn: async () => (await supabase.storage.from('chat-images').createSignedUrl(path, 3600)).data?.signedUrl ?? null,
  });
  return <Image source={q.data ? { uri: q.data } : undefined} style={styles.image} contentFit="cover" />;
}

export function PropertyShareCard({ propertyId }: { propertyId: string }) {
  const router = useRouter();
  const q = useQuery({
    queryKey: ['property-row', propertyId],
    queryFn: async () => (await supabase.from('properties').select('id, title, rent, area_id, photos').eq('id', propertyId).maybeSingle()).data,
  });
  if (!q.data) return <Text style={styles.muted}>🏠 Shared a home</Text>;
  return (
    <Pressable onPress={() => router.push(`/property/${propertyId}` as Href)} style={styles.share} accessibilityRole="button">
      <Image source={{ uri: q.data.photos?.[0] }} style={styles.shareImg} />
      <View style={{ padding: 10 }}>
        <Text style={styles.shareTitle} numberOfLines={1}>{q.data.title}</Text>
        <Text style={styles.muted}>{formatINR(q.data.rent)}/month · {areaName(q.data.area_id)}</Text>
      </View>
    </Pressable>
  );
}

export function MessageBubble({ m, mine }: { m: Message; mine: boolean }) {
  return (
    <View style={[styles.row, mine ? { justifyContent: 'flex-end' } : null]}>
      <View style={[styles.bubble, mine ? styles.mine : styles.theirs, m.pending && { opacity: 0.6 }]}>
        {m.kind === 'text' ? <Text style={[styles.text, mine && { color: '#fff' }]}>{m.body}</Text> : null}
        {m.kind === 'image' && m.image_path ? <ChatImage path={m.image_path} /> : null}
        {m.kind === 'property' && m.property_id ? <PropertyShareCard propertyId={m.property_id} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginVertical: 3 },
  bubble: { maxWidth: '78%', borderRadius: 18, padding: 10 },
  mine: { backgroundColor: tokens.colors.primary, borderBottomRightRadius: 4 },
  theirs: { backgroundColor: tokens.colors.surface, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: tokens.colors.border },
  text: { fontSize: tokens.font.body, color: tokens.colors.text, lineHeight: 21 },
  image: { width: 220, height: 220, borderRadius: 12, backgroundColor: tokens.colors.border },
  share: { width: 230, backgroundColor: tokens.colors.surface, borderRadius: 12, overflow: 'hidden' },
  shareImg: { width: 230, height: 110, backgroundColor: tokens.colors.border },
  shareTitle: { fontFamily: tokens.fonts.bodyBold, color: tokens.colors.text },
  muted: { color: tokens.colors.muted, fontSize: tokens.font.small },
});
