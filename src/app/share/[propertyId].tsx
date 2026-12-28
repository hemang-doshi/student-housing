import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text } from 'react-native';

import { useSession } from '@/auth/SessionProvider';
import { Body, Button, ErrorText, Screen, Title } from '@/components/ui';
import { useConversations } from '@/hooks/useConversations';
import { sendMessage } from '@/hooks/useMessages';
import { tokens } from '@/theme/tokens';

export default function ShareProperty() {
  const { propertyId } = useLocalSearchParams<{ propertyId: string }>();
  const router = useRouter();
  const { session } = useSession();
  const convs = useConversations();
  const [error, setError] = useState<string | null>(null);

  async function share(conversationId: string) {
    if (!session) return;
    const { error: e } = await sendMessage(conversationId, session.user.id, { kind: 'property', propertyId });
    if (e) return setError(e.message);
    router.replace(`/chat/${conversationId}` as Href);
  }

  return (
    <Screen>
      <Title>Share this home with…</Title>
      <ErrorText>{error}</ErrorText>
      <FlatList
        data={convs.data ?? []}
        keyExtractor={(c) => c.conversationId}
        ListEmptyComponent={<Body muted>You need a match before you can share homes.</Body>}
        renderItem={({ item }) => (
          <Pressable onPress={() => share(item.conversationId)} style={{ paddingVertical: 14 }} accessibilityRole="button">
            <Text style={{ fontSize: tokens.font.body, fontFamily: tokens.fonts.bodyBold, color: tokens.colors.text }}>{item.other.firstName}</Text>
          </Pressable>
        )}
      />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
