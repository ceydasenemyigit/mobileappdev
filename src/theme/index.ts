import { useColorScheme } from 'react-native';

export interface ThemeColors {
  // Core Cozy Coffee & Cream tokens
  background: string; // #F7EBDD Warm Cream / Parchment
  surface: string; // #FFFDF9 Soft Off-White
  surfaceMuted: string; // #F7EBDD / subtle cream fill for capsule rows
  caramel: string; // #D4B494 Warm Caramel / Latte
  caramelSoft: string; // #EFE0CE Soft Latte tint
  espresso: string; // #6B4E3D Deep Espresso Brown (Primary Brand & CTA)
  espressoText: string; // #FFFDF9 Crisp off-white text on espresso buttons
  mocha: string; // #8C7262 Roasted Mocha (Secondary / muted text)
  sand: string; // #E6D5C3 Soft Sand (Borders & dividers)

  // Semantic roles
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryText: string;

  // Backward-compatible editorial aliases mapped to Cozy Coffee & Cream
  sage: string;
  sageSoft: string;
  terracotta: string;
  terracottaSoft: string;
  gold: string;
  goldSoft: string;
  danger: string;
  dangerSoft: string;

  // Navigation chrome
  tabBarBackground: string;
  tabBarBorder: string;
  tabIconActive: string;
  tabIconInactive: string;
}

export const Palette = {
  cream: '#F7EBDD',
  offWhite: '#FFFDF9',
  caramel: '#D4B494',
  caramelSoft: '#EFE0CE',
  espresso: '#6B4E3D',
  mocha: '#8C7262',
  sand: '#E6D5C3',
  mutedDanger: '#A64B3C',
} as const;

export const LightColors: ThemeColors = {
  background: Palette.cream,
  surface: Palette.offWhite,
  surfaceMuted: Palette.cream,
  caramel: Palette.caramel,
  caramelSoft: Palette.caramelSoft,
  espresso: Palette.espresso,
  espressoText: Palette.offWhite,
  mocha: Palette.mocha,
  sand: Palette.sand,

  border: Palette.sand,
  textPrimary: Palette.espresso,
  textSecondary: Palette.mocha,
  textMuted: '#A18878',
  primary: Palette.espresso,
  primaryText: Palette.offWhite,

  sage: Palette.espresso,
  sageSoft: Palette.caramelSoft,
  terracotta: Palette.caramel,
  terracottaSoft: Palette.cream,
  gold: Palette.caramel,
  goldSoft: Palette.caramelSoft,
  danger: Palette.mutedDanger,
  dangerSoft: '#F4DFD8',

  tabBarBackground: Palette.offWhite,
  tabBarBorder: Palette.sand,
  tabIconActive: Palette.espresso,
  tabIconInactive: Palette.mocha,
};

export const DarkColors: ThemeColors = {
  background: '#1E1713',
  surface: '#281F1A',
  surfaceMuted: '#322620',
  caramel: '#C59F7B',
  caramelSoft: '#3A2C23',
  espresso: '#D4B494',
  espressoText: '#1E1713',
  mocha: '#B89F8D',
  sand: '#3E2F26',

  border: '#3E2F26',
  textPrimary: '#F7EBDD',
  textSecondary: '#B89F8D',
  textMuted: '#8C7262',
  primary: '#D4B494',
  primaryText: '#1E1713',

  sage: '#D4B494',
  sageSoft: '#3A2C23',
  terracotta: '#C59F7B',
  terracottaSoft: '#322620',
  gold: '#D4B494',
  goldSoft: '#3A2C23',
  danger: '#D87A68',
  dangerSoft: '#3D231E',

  tabBarBackground: '#241C17',
  tabBarBorder: '#3E2F26',
  tabIconActive: '#D4B494',
  tabIconInactive: '#8C7262',
};

export const Radius = {
  sm: 8,
  md: 12,
  card: 18,
  xl: 20,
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

/**
 * Curated Cozy Coffee & Warm Earth accent presets for Habits
 */
export const HabitColorPresets = [
  '#6B4E3D', // Deep Espresso
  '#9C6B4E', // Cinnamon Roast
  '#B68D65', // Warm Caramel
  '#8C7262', // Roasted Mocha
  '#7D5A4F', // Spiced Cocoa
  '#A67B5B', // Hazelnut Latte
  '#5A4235', // Dark Roast
  '#C4A07A', // Honey Oat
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
