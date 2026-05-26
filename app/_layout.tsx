import '../global.css';

import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

import { ChallengeCompleteModal } from '@/components/challenge-complete-modal';
import { RewardOverlay } from '@/components/reward-overlay';
import { AppProvider } from '@/contexts/app-context';
import { AuthProvider, useAuth } from '@/contexts/auth-context';
import { HabitsProvider } from '@/contexts/habits-context';
import { RewardProvider } from '@/contexts/reward-context';

export const unstable_settings = {
  anchor: '(tabs)',
};

function SettingsHeaderBack() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';

  return (
    <Pressable onPress={() => router.back()} hitSlop={12} style={{ paddingHorizontal: 4 }}>
      <ThemedText style={{ color: Colors[colorScheme].tint, fontSize: 17 }}>Back</ThemedText>
    </Pressable>
  );
}

function RootNavigator() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const segments = useSegments();
  const { loading: authLoading, user } = useAuth();

  useEffect(() => {
    if (authLoading) return;

    const inAuth = segments[0] === 'auth';

    if (!user && !inAuth) {
      router.replace('/auth');
    } else if (user && inAuth) {
      router.replace('/(tabs)');
    }
  }, [authLoading, user, segments, router]);

  if (authLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#0a7ea4" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="auth" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen
            name="settings"
            options={{
              title: 'Settings',
              presentation: 'modal',
              headerShown: true,
              headerBackVisible: false,
              headerLeft: () => <SettingsHeaderBack />,
              headerTitleAlign: 'center',
            }}
          />
        </Stack>
        <RewardOverlay />
        <ChallengeCompleteModal />
      </View>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <HabitsProvider>
        <AppProvider>
          <RewardProvider>
            <RootNavigator />
          </RewardProvider>
        </AppProvider>
      </HabitsProvider>
    </AuthProvider>
  );
}
