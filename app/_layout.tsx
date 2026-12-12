import NetInfo from '@react-native-community/netinfo';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { AuthProvider, useAuth } from '@/src/auth/AuthContext';
import { syncOfflinePatients } from '@/src/offline/patientQueue';
import type { UserRole } from '@/src/types/auth';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function roleHomeSegment(role: UserRole): string {
  switch (role) {
    case 'educator':
      return 'educator';
    case 'rm':
      return 'rm';
    case 'digitaleducator':
      return 'digital';
    case 'pm':
    case 'mis':
      return 'pm-mis';
  }
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { isLoading, isAuthenticated, role } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const currentGroup = segments[0] as string | undefined;
    const inAuthGroup = currentGroup === '(auth)';

    if (!isAuthenticated || !role) {
      if (!inAuthGroup) {
        router.replace('/(auth)/login' as any);
      }
      return;
    }

    const targetGroup = roleHomeSegment(role);
    if (currentGroup !== targetGroup) {
      router.replace(`/${targetGroup}` as any);
    }
  }, [isLoading, isAuthenticated, role, segments, router]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const runSync = async () => {
      const res = await syncOfflinePatients();
      if (res.synced > 0) {
        void queryClient.invalidateQueries({ queryKey: ['educator', 'patients'] });
        void queryClient.invalidateQueries({ queryKey: ['digital', 'patients'] });
      }
    };

    void runSync();
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        void runSync();
      }
    });

    return () => unsubscribe();
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#1d3557" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)/login" />
        <Stack.Screen name="educator" />
        <Stack.Screen name="rm" />
        <Stack.Screen name="digital" />
        <Stack.Screen name="pm-mis" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}
