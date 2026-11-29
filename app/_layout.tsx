import { useEffect, useState } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppLockProvider } from '@/components/LockScreen';
import { initDatabase } from '@/db/database';
import { useAppTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { isDark, colors } = useAppTheme();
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

  const navigationTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: colors.background,
          card: colors.surface,
          text: colors.textPrimary,
          border: colors.border,
          primary: colors.sage,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: colors.background,
          card: colors.surface,
          text: colors.textPrimary,
          border: colors.border,
          primary: colors.sage,
        },
      };

  if (!dbReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <AppLockProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
          </Stack>
        </AppLockProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
