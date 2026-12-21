import { createContext, useCallback, useContext, useMemo } from 'react';
import { lightColors, type ThemeColors, type ThemeMode } from '../theme';

type ThemeContextValue = {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const mode: ThemeMode = 'light';
  const setMode = useCallback(() => undefined, []);
  const toggleTheme = useCallback(() => undefined, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: false,
      colors: lightColors,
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
