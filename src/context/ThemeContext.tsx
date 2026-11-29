import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { getAppThemeId, setAppThemeId } from '@/db/database';
import {
  PixelFont,
  Radius,
  Spacing,
  THEME_PALETTES_BY_ID,
  type ThemeColors,
  type ThemeId,
  type ThemePaletteDefinition,
} from '@/theme/palettes';

export interface AppTheme {
  themeId: ThemeId;
  palette: ThemePaletteDefinition;
  isDark: boolean;
  statusBarStyle: 'light' | 'dark';
  colors: ThemeColors;
  fontPixel: string;
  radius: typeof Radius;
  spacing: typeof Spacing;
  selectTheme: (next: ThemeId) => Promise<void>;
}

const defaultPalette = THEME_PALETTES_BY_ID.forest;

const ThemeContext = createContext<AppTheme>({
  themeId: 'forest',
  palette: defaultPalette,
  isDark: true,
  statusBarStyle: defaultPalette.statusBarStyle,
  colors: defaultPalette.colors,
  fontPixel: PixelFont,
  radius: Radius,
  spacing: Spacing,
  selectTheme: async () => {},
});

export function useAppTheme(): AppTheme {
  return useContext(ThemeContext);
}

export function ThemeContextProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeId] = useState<ThemeId>('forest');

  useEffect(() => {
    let mounted = true;
    getAppThemeId()
      .then((saved) => {
        if (mounted) {
          setThemeId(saved);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const selectTheme = useCallback(async (next: ThemeId) => {
    setThemeId(next);
    await setAppThemeId(next);
  }, []);

  const value = useMemo<AppTheme>(() => {
    const palette = THEME_PALETTES_BY_ID[themeId] ?? defaultPalette;
    return {
      themeId: palette.id,
      palette,
      isDark: true,
      statusBarStyle: palette.statusBarStyle,
      colors: palette.colors,
      fontPixel: PixelFont,
      radius: Radius,
      spacing: Spacing,
      selectTheme,
    };
  }, [selectTheme, themeId]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
