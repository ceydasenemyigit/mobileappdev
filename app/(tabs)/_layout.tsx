import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { BarChart3, BookOpen, Calendar, CheckCircle2 } from 'lucide-react-native';

import { useAppTheme } from '@/theme';

export default function TabsLayout() {
  const { colors, fontPixel } = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.tabIconActive,
        tabBarInactiveTintColor: colors.tabIconInactive,
        tabBarLabelStyle: {
          fontFamily: fontPixel,
          fontSize: 10,
          fontWeight: '700',
          marginTop: 2,
          letterSpacing: 0.4,
        },
        tabBarStyle: {
          backgroundColor: colors.tabBarBackground,
          borderTopColor: colors.pixelBorder,
          borderTopWidth: 3,
          borderLeftWidth: 2,
          borderRightWidth: 2,
          borderLeftColor: colors.pixelBorder,
          borderRightColor: colors.pixelBorder,
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          elevation: 0,
          shadowOpacity: 0,
          height: Platform.OS === 'ios' ? 84 : 66,
          paddingTop: 8,
          paddingBottom: Platform.OS === 'ios' ? 24 : 10,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Journal',
          tabBarIcon: ({ color, size }) => (
            <Calendar color={color} size={size - 2} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="habits"
        options={{
          title: 'Habits',
          tabBarIcon: ({ color, size }) => (
            <CheckCircle2 color={color} size={size - 2} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="logbook"
        options={{
          title: 'Logbook',
          tabBarIcon: ({ color, size }) => (
            <BookOpen color={color} size={size - 2} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: 'Insights',
          tabBarIcon: ({ color, size }) => (
            <BarChart3 color={color} size={size - 2} strokeWidth={2.2} />
          ),
        }}
      />
    </Tabs>
  );
}
