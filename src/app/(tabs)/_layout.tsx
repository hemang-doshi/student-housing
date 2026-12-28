import type { SFSymbol } from 'expo-symbols';
import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';

import { Icon } from '@/components/ui';
import { useMatchListener } from '@/hooks/useMatchListener';
import { haptics } from '@/lib/haptics';
import { tokens } from '@/theme/tokens';

// Familiar SF Symbols instead of emoji (Jakob's law); filled when active so the current tab reads at a glance.
function icon(name: SFSymbol, fallback: string) {
  return function TabIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    return <Icon name={focused ? (`${name}.fill` as SFSymbol) : name} size={22} color={color} fallback={fallback} />;
  };
}

export default function TabsLayout() {
  useMatchListener();
  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarActiveTintColor: tokens.colors.primary, tabBarInactiveTintColor: tokens.colors.muted }}
      screenListeners={{ tabPress: () => haptics.select() }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: icon('house', '🏠') }} />
      <Tabs.Screen name="matches" options={{ title: 'Matches', tabBarIcon: icon('bubble.left.and.bubble.right', '💬') }} />
      <Tabs.Screen name="saved" options={{ title: 'Saved', tabBarIcon: icon('heart', '❤️') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person.crop.circle', '👤') }} />
    </Tabs>
  );
}
