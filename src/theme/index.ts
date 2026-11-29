import { Platform } from 'react-native';

export const PixelFont = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export interface ThemeColors {
  // Core Retro Pixel-Art & Forest RPG tokens
  background: string; // #3D5A3C Forest Moss Green
  backgroundDeep: string; // #2E452D Deep Moss
  surface: string; // #1E2B1E Deep Pine Charcoal (editors, panels, dock)
  surfaceElevated: string; // #2C3E2B Pine Green (secondary cards, retro buttons)
  surfaceLight: string; // #E8ECE8 Crisp Pixel Off-White (title banners, highlighted cards)
  surfaceLightMuted: string; // #D3DCD3 Soft pixel gray
  pixelBorder: string; // #111611 Crisp 2-3px pixel border
  primary: string; // #4E734D Primary Forest RPG button
  primaryDark: string; // #2C3E2B Secondary dark forest button
  primaryText: string; // #FFFFFF Crisp button text
  accent: string; // #A3C99A Soft forest mint highlight
  accentGold: string; // #E0B973 Warm lantern gold (stars, streaks)

  // Text tokens
  textPrimary: string; // #F2F6F2 Primary text on dark forest surfaces
  textSecondary: string; // #B2C7B1 Muted sage text on dark forest surfaces
  textMuted: string; // #829B81 Dimmed text on dark forest surfaces
  textOnLight: string; // #111611 Crisp dark text on #E8ECE8 cards
  textMutedOnLight: string; // #425442 Secondary text on #E8ECE8 cards

  // Status & compatibility tokens
  border: string;
  danger: string;
  dangerSoft: string;
  tabBarBackground: string;
  tabBarBorder: string;
  tabIconActive: string;
  tabIconInactive: string;
}

export const Palette = {
  forestMoss: '#3D5A3C',
  forestDeep: '#2E452D',
  pineCharcoal: '#1E2B1E',
  pineMid: '#2C3E2B',
  forestAction: '#4E734D',
  pixelWhite: '#E8ECE8',
  pixelGray: '#D3DCD3',
  pixelInk: '#111611',
  mintGlow: '#A3C99A',
  lanternGold: '#E0B973',
  pixelCoral: '#D96B5C',
} as const;

export const ForestPixelColors: ThemeColors = {
  background: Palette.forestMoss,
  backgroundDeep: Palette.forestDeep,
  surface: Palette.pineCharcoal,
  surfaceElevated: Palette.pineMid,
  surfaceLight: Palette.pixelWhite,
  surfaceLightMuted: Palette.pixelGray,
  pixelBorder: Palette.pixelInk,
  primary: Palette.forestAction,
  primaryDark: Palette.pineMid,
  primaryText: '#FFFFFF',
  accent: Palette.mintGlow,
  accentGold: Palette.lanternGold,

  textPrimary: '#F2F6F2',
  textSecondary: '#B2C7B1',
  textMuted: '#7E987D',
  textOnLight: Palette.pixelInk,
  textMutedOnLight: '#425442',

  border: Palette.pixelInk,
  danger: Palette.pixelCoral,
  dangerSoft: '#3A201E',
  tabBarBackground: Palette.pineCharcoal,
  tabBarBorder: Palette.pixelInk,
  tabIconActive: '#FFFFFF',
  tabIconInactive: '#7E987D',
};

export const Radius = {
  none: 0,
  pixel: 4,
  sm: 6,
  md: 8,
  card: 8,
  dock: 16,
  pill: 999,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const HabitColorPresets = [
  '#4E734D', // Forest Moss
  '#76A373', // Fern Green
  '#E0B973', // Lantern Gold
  '#6A8EAE', // Brook Blue
  '#C9845B', // Acorn Amber
  '#B57A9E', // Woodland Berry
  '#8AA86B', // Sprout Leaf
  '#5A8C7D', // Pine Mist
] as const;

export interface AppTheme {
  isDark: boolean;
  colors: ThemeColors;
  fontPixel: string;
  radius: typeof Radius;
  spacing: typeof Spacing;
}

export function useAppTheme(): AppTheme {
  return {
    isDark: true,
    colors: ForestPixelColors,
    fontPixel: PixelFont,
    radius: Radius,
    spacing: Spacing,
  };
}
