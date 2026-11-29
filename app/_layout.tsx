import { useEffect, useState } from 'react';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppLockProvider } from '@/components/LockScreen';
import { CompanionProvider } from '@/context/CompanionContext';
import { initDatabase } from '@/db/database';
import { ThemeContextProvider, useAppTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigatorShell() {
  const { colors, statusBarStyle } = useAppTheme();

  const navigationTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: colors.background,
      card: colors.surface,
      text: colors.textPrimary,
      border: colors.pixelBorder,
      primary: colors.accent,
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={statusBarStyle} />
      <CompanionProvider>
        <AppLockProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="birthdays" />
            <Stack.Screen name="quotes" />
          </Stack>
        </AppLockProvider>
      </CompanionProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    initDatabase()
      .catch((error) => {
        console.error('Failed to initialize DailyDiary database:', error);
      })
      .finally(() => {
        if (mounted) {
          setDbReady(true);
          SplashScreen.hideAsync().catch(() => {});
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (!dbReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeContextProvider>
        <RootNavigatorShell />
      </ThemeContextProvider>
    </SafeAreaProvider>
  );
}
