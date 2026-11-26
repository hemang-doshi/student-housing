import { Tabs } from 'expo-router';
import { Text } from 'react-native';

import { useMatchListener } from '@/hooks/useMatchListener';
import { tokens } from '@/theme/tokens';

const icon = (glyph: string) => ({ focused }: { focused: boolean }) => <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{glyph}</Text>;

export default function TabsLayout() {
  useMatchListener();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: tokens.colors.primary }}>
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: icon('🏠') }} />
      <Tabs.Screen name="matches" options={{ title: 'Matches', tabBarIcon: icon('💬') }} />
      <Tabs.Screen name="saved" options={{ title: 'Saved', tabBarIcon: icon('❤️') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('👤') }} />
    </Tabs>
  );
}
