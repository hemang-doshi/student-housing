import { Image } from 'expo-image';
import { type Href, useRouter, useScrollToTop } from 'expo-router';
import { useRef } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { EmptyState, Screen, Skeleton, Title } from '@/components/ui';
import { previewText, useConversations } from '@/hooks/useConversations';
import { avatarUrl } from '@/lib/storage';
import { tokens } from '@/theme/tokens';

const time = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '');

export default function Matches() {
  const router = useRouter();
  const q = useConversations();
  const listRef = useRef<FlatList>(null);
  useScrollToTop(listRef);
  return (
    <Screen>
      <Title>Matches</Title>
      {q.isLoading ? (
        <View style={{ gap: 16, marginTop: 12 }}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Skeleton width={52} height={52} radius={26} />
              <View style={{ flex: 1, gap: 8 }}><Skeleton width="40%" /><Skeleton width="75%" height={13} /></View>
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={q.data ?? []}
          keyExtractor={(c) => c.conversationId}
          refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={tokens.colors.primary} />}
          ListEmptyComponent={
            <EmptyState icon="person.2" title="No matches yet"
              body="Like people in Home → People. When someone likes you back, your chat opens here."
              action={{ label: 'Find people', onPress: () => router.navigate('/(tabs)/home?mode=people' as Href) }} />
          }
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: tokens.colors.border }} />}
          renderItem={({ item }) => (
            <Pressable style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]} onPress={() => router.push(`/chat/${item.conversationId}` as Href)}
              accessibilityRole="button" accessibilityLabel={`Chat with ${item.other.firstName}. ${previewText(item.last)}`}>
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
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: tokens.colors.primarySoft },
  name: { fontSize: tokens.font.body, fontFamily: tokens.fonts.bodyBold, color: tokens.colors.text },
  preview: { color: tokens.colors.muted, marginTop: 2 },
  time: { color: tokens.colors.muted, fontSize: tokens.font.small },
});
