import { createContext, useCallback, useContext, useMemo } from 'react';
import { darkColors, type ThemeColors, type ThemeMode } from '../theme';

type ThemeContextValue = {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // The native storefront opens in the classic dark navy theme by default.
  // This keeps the APK aligned with the original mobile experience while the
  // website remains free to use its light storefront surface.
  const mode: ThemeMode = 'dark';
  const setMode = useCallback(() => undefined, []);
  const toggleTheme = useCallback(() => undefined, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: true,
      colors: darkColors,
      setMode,
      toggleTheme,
    }),
    [mode, setMode, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useAppTheme must be used inside ThemeProvider');
  return ctx;
}
