import { Image } from 'expo-image';
import { type Href, useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Body, Screen, Title } from '@/components/ui';
import { previewText, useConversations } from '@/hooks/useConversations';
import { avatarUrl } from '@/lib/storage';
import { tokens } from '@/theme/tokens';

const time = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '');

export default function Matches() {
  const router = useRouter();
  const q = useConversations();
  return (
    <Screen>
      <Title>Matches</Title>
      {q.isLoading ? <ActivityIndicator color={tokens.colors.primary} /> : (
        <FlatList
          data={q.data ?? []}
          keyExtractor={(c) => c.conversationId}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} />}
          ListEmptyComponent={<Body muted>No matches yet. Like people in Home → People — when they like you back, you can chat here.</Body>}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: tokens.colors.border }} />}
          renderItem={({ item }) => (
            <Pressable style={styles.row} onPress={() => router.push(`/chat/${item.conversationId}` as Href)} accessibilityRole="button">
              <Image source={{ uri: avatarUrl(item.other.photoUrl) }} style={styles.avatar} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.other.firstName}</Text>
                <Text style={styles.preview} numberOfLines={1}>{previewText(item.last)}</Text>
              </View>
              <Text style={styles.time}>{time(item.last?.created_at)}</Text>
            </Pressable>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#EFEDFF' },
  name: { fontSize: tokens.font.body, fontWeight: '700', color: tokens.colors.text },
  preview: { color: tokens.colors.muted, marginTop: 2 },
  time: { color: tokens.colors.muted, fontSize: tokens.font.small },
});
