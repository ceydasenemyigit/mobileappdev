import { Platform } from 'react-native';

import type { ThemeId } from '@/types';

export type { ThemeId };

export const PixelFont = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export interface ThemeColors {
  // Core 3-tier retro pixel-art palette
  background: string; // Main screen background
  backgroundDeep: string; // Deeper companion tone of background
  surface: string; // Dark/deep cards, text editor boxes, bottom nav bar
  surfaceInput: string; // Inset text inputs & empty cells inside dark surfaces
  surfaceElevated: string; // Secondary cards, hover/elevated rows inside dark surfaces
  surfaceLight: string; // Crisp pixel-bordered light title banners & highlighted pills
  cardLight: string; // Alias for surfaceLight
  surfaceLightMuted: string; // Soft muted variant of surfaceLight
  pixelBorder: string; // Crisp 2-3px pixel border (#111611)
  primary: string; // Primary retro action button fill
  primaryDark: string; // Secondary dark retro button fill
  primaryText: string; // High-contrast text on primary buttons
  accent: string; // Soft muted theme highlight
  accentGold: string; // Warm lantern gold (stars, streaks, birthday banner)

  // High-contrast text tokens
  textPrimary: string; // Primary readable text on dark `surface`
  textSecondary: string; // Muted readable text on dark `surface`
  textMuted: string; // Placeholder / dimmed text on dark `surface`
  textDisabled: string; // Out-of-month calendar dates on dark `surface`
  textOnLight: string; // Crisp dark text on `surfaceLight` / `cardLight`
  textMutedOnLight: string; // Secondary text on `surfaceLight` / `cardLight`
  textOnBackground: string; // High-contrast text rendered directly over `background`
  textMutedOnBackground: string; // Secondary/kicker text rendered directly over `background`

  // Status & navigation tokens
  border: string;
  danger: string;
  dangerSoft: string;
  tabBarBackground: string;
  tabBarBorder: string;
  tabIconActive: string;
  tabIconInactive: string;
}

export interface ThemePaletteDefinition {
  id: ThemeId;
  name: string;
  shortName: string;
  subtitle: string;
  statusBarStyle: 'light' | 'dark';
  colors: ThemeColors;
}

const PIXEL_BORDER = '#111611';
const LANTERN_GOLD = '#E0B973';
const PIXEL_DANGER = '#D96B5C';

export const THEME_PALETTES: ReadonlyArray<ThemePaletteDefinition> = [
  {
    id: 'forest',
    name: 'Forest Green',
    shortName: 'Forest',
    subtitle: 'Mossy Woodland',
    statusBarStyle: 'light',
    colors: {
      background: '#3D5A3C',
      backgroundDeep: '#2E452D',
      surface: '#1E2B1E',
      surfaceInput: '#152015',
      surfaceElevated: '#2C3E2B',
      surfaceLight: '#E8ECE8',
      cardLight: '#E8ECE8',
      surfaceLightMuted: '#D3DCD3',
      pixelBorder: PIXEL_BORDER,
      primary: '#4E734D',
      primaryDark: '#2C3E2B',
      primaryText: '#FFFFFF',
      accent: '#5C8A5A',
      accentGold: LANTERN_GOLD,
      textPrimary: '#F2F6F2',
      textSecondary: '#B2C7B1',
      textMuted: '#7E987D',
      textDisabled: '#4E634D',
      textOnLight: '#111611',
      textMutedOnLight: '#425442',
      textOnBackground: '#F2F6F2',
      textMutedOnBackground: '#C4DEC0',
      border: PIXEL_BORDER,
      danger: PIXEL_DANGER,
      dangerSoft: '#3A201E',
      tabBarBackground: '#1E2B1E',
      tabBarBorder: PIXEL_BORDER,
      tabIconActive: '#FFFFFF',
      tabIconInactive: '#7E987D',
    },
  },
  {
    id: 'brown',
    name: 'Soft Brown',
    shortName: 'Brown',
    subtitle: 'Warm Cocoa',
    statusBarStyle: 'light',
    colors: {
      background: '#7A6352',
      backgroundDeep: '#5E4B3D',
      surface: '#3D2E24',
      surfaceInput: '#2C2019',
      surfaceElevated: '#4F3D31',
      surfaceLight: '#F3ECE6',
      cardLight: '#F3ECE6',
      surfaceLightMuted: '#E2D6CC',
      pixelBorder: PIXEL_BORDER,
      primary: '#876B56',
      primaryDark: '#4F3D31',
      primaryText: '#FFFFFF',
      accent: '#9E826D',
      accentGold: LANTERN_GOLD,
      textPrimary: '#F9F3EE',
      textSecondary: '#D2C0B2',
      textMuted: '#A18D7E',
      textDisabled: '#6B584B',
      textOnLight: '#1A1410',
      textMutedOnLight: '#5C4A3D',
      textOnBackground: '#FAF6F2',
      textMutedOnBackground: '#EDE0D5',
      border: PIXEL_BORDER,
      danger: PIXEL_DANGER,
      dangerSoft: '#4A2420',
      tabBarBackground: '#3D2E24',
      tabBarBorder: PIXEL_BORDER,
      tabIconActive: '#F3ECE6',
      tabIconInactive: '#A18D7E',
    },
  },
  {
    id: 'purple',
    name: 'Soft Purple',
    shortName: 'Purple',
    subtitle: 'Dusty Lavender',
    statusBarStyle: 'light',
    colors: {
      background: '#6B5B7B',
      backgroundDeep: '#524561',
      surface: '#32293B',
      surfaceInput: '#241D2B',
      surfaceElevated: '#453952',
      surfaceLight: '#EFEBF3',
      cardLight: '#EFEBF3',
      surfaceLightMuted: '#DDD5E6',
      pixelBorder: PIXEL_BORDER,
      primary: '#78658C',
      primaryDark: '#453952',
      primaryText: '#FFFFFF',
      accent: '#8E7BA3',
      accentGold: LANTERN_GOLD,
      textPrimary: '#F7F4FA',
      textSecondary: '#C9BDD6',
      textMuted: '#998AA8',
      textDisabled: '#655873',
      textOnLight: '#17121C',
      textMutedOnLight: '#534561',
      textOnBackground: '#F8F5FB',
      textMutedOnBackground: '#E1D7EC',
      border: PIXEL_BORDER,
      danger: '#E27A6E',
      dangerSoft: '#47242C',
      tabBarBackground: '#32293B',
      tabBarBorder: PIXEL_BORDER,
      tabIconActive: '#EFEBF3',
      tabIconInactive: '#998AA8',
    },
  },
  {
    id: 'orange',
    name: 'Soft Orange',
    shortName: 'Orange',
    subtitle: 'Muted Terracotta',
    statusBarStyle: 'dark',
    colors: {
      background: '#B07A5B',
      backgroundDeep: '#8F5F44',
      surface: '#4A3022',
      surfaceInput: '#362218',
      surfaceElevated: '#5F3F2E',
      surfaceLight: '#F7EFEA',
      cardLight: '#F7EFEA',
      surfaceLightMuted: '#E9DBD2',
      pixelBorder: PIXEL_BORDER,
      primary: '#9E6343',
      primaryDark: '#5F3F2E',
      primaryText: '#FFFFFF',
      accent: '#CC9272',
      accentGold: '#E8C57B',
      textPrimary: '#FBF5F1',
      textSecondary: '#DEC4B5',
      textMuted: '#B39381',
      textDisabled: '#7A5D4D',
      textOnLight: '#1F130D',
      textMutedOnLight: '#6B4835',
      textOnBackground: '#1F120A',
      textMutedOnBackground: '#3B2314',
      border: PIXEL_BORDER,
      danger: '#EE7B6C',
      dangerSoft: '#572620',
      tabBarBackground: '#4A3022',
      tabBarBorder: PIXEL_BORDER,
      tabIconActive: '#F7EFEA',
      tabIconInactive: '#B39381',
    },
  },
  {
    id: 'pink',
    name: 'Soft Pink',
    shortName: 'Pink',
    subtitle: 'Dusty Rose',
    statusBarStyle: 'light',
    colors: {
      background: '#9E6B76',
      backgroundDeep: '#7D515B',
      surface: '#42282E',
      surfaceInput: '#301C21',
      surfaceElevated: '#57363E',
      surfaceLight: '#F6ECEE',
      cardLight: '#F6ECEE',
      surfaceLightMuted: '#E7D5D9',
      pixelBorder: PIXEL_BORDER,
      primary: '#945D69',
      primaryDark: '#57363E',
      primaryText: '#FFFFFF',
      accent: '#BD8894',
      accentGold: '#E5C37E',
      textPrimary: '#FBF4F6',
      textSecondary: '#DCC2C8',
      textMuted: '#AE8E96',
      textDisabled: '#755860',
      textOnLight: '#1D1114',
      textMutedOnLight: '#66434B',
      textOnBackground: '#FFF8FA',
      textMutedOnBackground: '#F7DFE4',
      border: PIXEL_BORDER,
      danger: '#F07D73',
      dangerSoft: '#542127',
      tabBarBackground: '#42282E',
      tabBarBorder: PIXEL_BORDER,
      tabIconActive: '#F6ECEE',
      tabIconInactive: '#AE8E96',
    },
  },
  {
    id: 'gray',
    name: 'Soft Gray',
    shortName: 'Gray',
    subtitle: 'Warm Stone',
    statusBarStyle: 'light',
    colors: {
      background: '#6E7375',
      backgroundDeep: '#555A5C',
      surface: '#2E3133',
      surfaceInput: '#212325',
      surfaceElevated: '#404447',
      surfaceLight: '#EFF0F1',
      cardLight: '#EFF0F1',
      surfaceLightMuted: '#DCDFE1',
      pixelBorder: PIXEL_BORDER,
      primary: '#6D7375',
      primaryDark: '#404447',
      primaryText: '#FFFFFF',
      accent: '#8C9294',
      accentGold: LANTERN_GOLD,
      textPrimary: '#F5F6F7',
      textSecondary: '#C2C7C9',
      textMuted: '#92989B',
      textDisabled: '#606568',
      textOnLight: '#141617',
      textMutedOnLight: '#4E5355',
      textOnBackground: '#F7F8F9',
      textMutedOnBackground: '#DFE3E5',
      border: PIXEL_BORDER,
      danger: PIXEL_DANGER,
      dangerSoft: '#422524',
      tabBarBackground: '#2E3133',
      tabBarBorder: PIXEL_BORDER,
      tabIconActive: '#EFF0F1',
      tabIconInactive: '#92989B',
    },
  },
  {
    id: 'blue-gray',
    name: 'Soft Blue-Gray',
    shortName: 'Blue-Gray',
    subtitle: 'Misty Slate',
    statusBarStyle: 'light',
    colors: {
      background: '#5E7282',
      backgroundDeep: '#485966',
      surface: '#26313A',
      surfaceInput: '#1B232A',
      surfaceElevated: '#364552',
      surfaceLight: '#EBF0F4',
      cardLight: '#EBF0F4',
      surfaceLightMuted: '#D6E0E8',
      pixelBorder: PIXEL_BORDER,
      primary: '#5A7082',
      primaryDark: '#364552',
      primaryText: '#FFFFFF',
      accent: '#7B92A4',
      accentGold: LANTERN_GOLD,
      textPrimary: '#F2F6FA',
      textSecondary: '#BACAD6',
      textMuted: '#899DAC',
      textDisabled: '#576876',
      textOnLight: '#11181E',
      textMutedOnLight: '#425463',
      textOnBackground: '#F3F7FA',
      textMutedOnBackground: '#D5E2EC',
      border: PIXEL_BORDER,
      danger: PIXEL_DANGER,
      dangerSoft: '#402427',
      tabBarBackground: '#26313A',
      tabBarBorder: PIXEL_BORDER,
      tabIconActive: '#EBF0F4',
      tabIconInactive: '#899DAC',
    },
  },
  {
    id: 'butter',
    name: 'Butter Yellow',
    shortName: 'Butter',
    subtitle: 'Cream Butter',
    statusBarStyle: 'dark',
    colors: {
      background: '#B8A86C',
      backgroundDeep: '#968750',
      surface: '#474024',
      surfaceInput: '#332E19',
      surfaceElevated: '#5C5330',
      surfaceLight: '#FAF7EB',
      cardLight: '#FAF7EB',
      surfaceLightMuted: '#EBE5CD',
      pixelBorder: PIXEL_BORDER,
      primary: '#D4C382',
      primaryDark: '#5C5330',
      primaryText: '#1A180D',
      accent: '#D4C382',
      accentGold: '#F0D584',
      textPrimary: '#FCF9EF',
      textSecondary: '#DED6B5',
      textMuted: '#B3A982',
      textDisabled: '#7A7150',
      textOnLight: '#1A180D',
      textMutedOnLight: '#59512F',
      textOnBackground: '#1A180D',
      textMutedOnBackground: '#383219',
      border: PIXEL_BORDER,
      danger: '#EA7B6C',
      dangerSoft: '#522821',
      tabBarBackground: '#474024',
      tabBarBorder: PIXEL_BORDER,
      tabIconActive: '#FAF7EB',
      tabIconInactive: '#B3A982',
    },
  },
] as const;

export const THEME_PALETTES_BY_ID: Record<ThemeId, ThemePaletteDefinition> =
  THEME_PALETTES.reduce(
    (acc, palette) => {
      acc[palette.id] = palette;
      return acc;
    },
    {} as Record<ThemeId, ThemePaletteDefinition>
  );

export const ForestPixelColors: ThemeColors = THEME_PALETTES_BY_ID.forest.colors;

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
