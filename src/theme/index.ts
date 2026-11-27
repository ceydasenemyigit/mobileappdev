import { useColorScheme } from 'react-native';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  sage: string;
  sageSoft: string;
  terracotta: string;
  terracottaSoft: string;
  gold: string;
  goldSoft: string;
  danger: string;
  dangerSoft: string;
  tabBarBackground: string;
  tabBarBorder: string;
  tabIconActive: string;
  tabIconInactive: string;
}

export const Palette = {
  cream: '#FAF9F6',
  charcoal: '#121212',
  sage: '#4A7C59',
  terracotta: '#D97757',
  gold: '#D4A043',
  danger: '#C84B31',
} as const;

export const LightColors: ThemeColors = {
  background: Palette.cream,
  surface: '#FFFFFF',
  surfaceMuted: '#F2EFE9',
  border: '#E6E1D6',
  textPrimary: '#1F1E1B',
  textSecondary: '#666159',
  textMuted: '#999388',
  sage: Palette.sage,
  sageSoft: '#E9F1EC',
  terracotta: Palette.terracotta,
  terracottaSoft: '#FBECE6',
  gold: Palette.gold,
  goldSoft: '#FAF2E1',
  danger: Palette.danger,
  dangerSoft: '#FCEAE6',
  tabBarBackground: '#FAF9F6',
  tabBarBorder: '#E6E1D6',
  tabIconActive: Palette.sage,
  tabIconInactive: '#8F897F',
};

export const DarkColors: ThemeColors = {
  background: Palette.charcoal,
  surface: '#1C1C1B',
  surfaceMuted: '#262523',
  border: '#2F2E2A',
  textPrimary: '#F5F3EE',
  textSecondary: '#B0AAA0',
  textMuted: '#78736A',
  sage: '#639B73',
  sageSoft: '#1E2D23',
  terracotta: '#E2896B',
  terracottaSoft: '#31211B',
  gold: '#E0B058',
  goldSoft: '#2E2618',
  danger: '#E06449',
  dangerSoft: '#331D18',
  tabBarBackground: '#161615',
  tabBarBorder: '#2A2926',
  tabIconActive: '#639B73',
  tabIconInactive: '#78736A',
};

export const Radius = {
  sm: 8,
  md: 12,
  card: 16,
  xl: 24,
  pill: 999,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Typography = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const, letterSpacing: -0.5 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const, letterSpacing: -0.3 },
  section: { fontSize: 17, lineHeight: 23, fontWeight: '600' as const, letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyMedium: { fontSize: 15, lineHeight: 22, fontWeight: '500' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const, letterSpacing: 0.4 },
} as const;

export const HabitColorPresets = [
  '#4A7C59', // Sage
  '#D97757', // Terracotta
  '#5C7C99', // Slate Blue
  '#C99B3B', // Ochre Gold
  '#8B6D9C', // Muted Plum
  '#5B8C85', // Eucalyptus
  '#B86B77', // Dusty Rose
  '#7D7463', // Warm Stone
] as const;

export interface AppTheme {
  isDark: boolean;
  colors: ThemeColors;
  radius: typeof Radius;
  spacing: typeof Spacing;
  typography: typeof Typography;
}

export function useAppTheme(): AppTheme {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return {
    isDark,
    colors: isDark ? DarkColors : LightColors,
    radius: Radius,
    spacing: Spacing,
    typography: Typography,
  };
}
