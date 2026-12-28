import { BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, useFonts } from '@expo-google-fonts/figtree';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { routeFor } from '@/auth/route';
import { SessionProvider, useSession } from '@/auth/SessionProvider';
import { queryClient } from '@/lib/queryClient';

/** Keeps the user in the right section: signed out → auth, unfinished → onboarding, else the app. */
function Gate() {
  const { session, profile, loading } = useSession();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading || (segments as string[]).length === 0) return; // splash decides first
    const target = routeFor({ session: Boolean(session), onboardingCompleted: profile?.onboardingCompleted ?? null });
    const group = segments[0];
    const inAuth = group === '(auth)';
    const inOnboarding = group === '(onboarding)';
    const inVerify = group === 'verify'; // reachable both during onboarding and from the profile
    if (!session && !inAuth) router.replace(target);
    else if (session && profile && !profile.onboardingCompleted && !inOnboarding && !inVerify) router.replace(target);
    else if (session && profile?.onboardingCompleted && (inAuth || inOnboarding)) router.replace(target);
  }, [session, profile, loading, segments, router]);

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold, Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold,
  });
  // Render nothing for the few ms fonts take, so text never flashes in the system font. On error, carry on with system fonts.
  if (!fontsLoaded && !fontError) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <SessionProvider>
            <StatusBar style="dark" />
            <Gate />
          </SessionProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
