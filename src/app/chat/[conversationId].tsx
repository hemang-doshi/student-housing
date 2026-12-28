import * as ImagePicker from 'expo-image-picker';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/SessionProvider';
import { MessageBubble } from '@/components/MessageBubble';
import { ReportSheet } from '@/components/ReportSheet';
import { Body, Button } from '@/components/ui';
import { useConversations } from '@/hooks/useConversations';
import { useMessages } from '@/hooks/useMessages';
import { tokens } from '@/theme/tokens';

export const SAFETY_TIP = 'Keep chats in Homie. Never pay a deposit before a viewing.';

export default function Chat() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const router = useRouter();
  const { session } = useSession();
  const me = session?.user.id;
  const convs = useConversations();
  const other = convs.data?.find((c) => c.conversationId === conversationId)?.other;
  const { messages, send, isClosed } = useMessages(conversationId);
  const [text, setText] = useState('');
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = useRef<FlatList>(null);

  useEffect(() => {
    if (isClosed) {
      const t = setTimeout(() => router.replace('/(tabs)/matches'), 1800);
      return () => clearTimeout(t);
    }
  }, [isClosed, router]);

  async function submit(input: Parameters<typeof send>[0]) {
    setError(null);
    try { await send(input); } catch (e) { setError((e as Error).message); }
  }

  async function pickImage() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!r.canceled) submit({ kind: 'image', localUri: r.assets[0].uri });
  }

  if (isClosed) {
    return <SafeAreaView style={{ flex: 1, padding: 24, justifyContent: 'center' }}><Body>This conversation is no longer available.</Body></SafeAreaView>;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: tokens.colors.bg }} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}><Text style={styles.back}>‹</Text></Pressable>
        <Text style={styles.name}>{other?.firstName ?? 'Chat'}</Text>
        <Pressable onPress={() => setMenu(!menu)} hitSlop={12} accessibilityLabel="Chat options"><Text style={styles.back}>⋯</Text></Pressable>
      </View>
      {menu && other ? (
        <View style={styles.menu}>
          <Button label="View profile" variant="ghost" onPress={() => { setMenu(false); router.push(`/person/${other.id}?from=chat` as Href); }} />
          <Button label="Report or block" variant="ghost" onPress={() => { setMenu(false); setReport(true); }} />
        </View>
      ) : null}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={list}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: tokens.spacing.lg }}
          ListHeaderComponent={<View style={styles.tip}><Text style={styles.tipText}>🛡️ {SAFETY_TIP}</Text></View>}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => <MessageBubble m={item} mine={item.sender_id === me} />}
        />
        {error ? <Text style={{ color: tokens.colors.danger, paddingHorizontal: 16 }}>{error}</Text> : null}
        <View style={styles.composer}>
          <Pressable onPress={pickImage} accessibilityLabel="Send a photo" hitSlop={8}><Text style={{ fontSize: 22 }}>📷</Text></Pressable>
          <TextInput style={styles.input} value={text} onChangeText={setText} placeholder="Message" multiline placeholderTextColor={tokens.colors.muted} />
          <Pressable onPress={() => { const t = text; setText(''); submit({ kind: 'text', body: t }); }} disabled={!text.trim()}
            accessibilityLabel="Send" style={[styles.send, !text.trim() && { opacity: 0.4 }]}>
            <Text style={{ color: '#fff', fontFamily: tokens.fonts.display }}>↑</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      {other ? <ReportSheet visible={report} userId={other.id} name={other.firstName} onClose={() => setReport(false)}
        onBlocked={() => router.replace('/(tabs)/matches')} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderColor: tokens.colors.border },
  back: { fontSize: 26, color: tokens.colors.primary, width: 32 },
  name: { fontSize: 17, fontFamily: tokens.fonts.display, color: tokens.colors.text },
  menu: { backgroundColor: tokens.colors.surface, borderBottomWidth: 1, borderColor: tokens.colors.border },
  tip: { backgroundColor: tokens.colors.warningSoft, borderRadius: 12, padding: 10, marginBottom: 12 },
  tipText: { color: tokens.colors.warning, fontSize: tokens.font.small },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, padding: 10, borderTopWidth: 1, borderColor: tokens.colors.border, backgroundColor: tokens.colors.surface },
  input: { flex: 1, maxHeight: 120, minHeight: 40, borderRadius: 20, backgroundColor: tokens.colors.bg, paddingHorizontal: 14, paddingTop: 10, fontSize: tokens.font.body, color: tokens.colors.text },
  send: { width: 40, height: 40, borderRadius: 20, backgroundColor: tokens.colors.primary, alignItems: 'center', justifyContent: 'center' },
});
