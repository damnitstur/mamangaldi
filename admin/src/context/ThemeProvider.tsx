import React from 'react';
import { ThemeContext, useThemeState } from '@/hooks/useTheme';

/**
 * ThemeProvider
 *
 * Wraps the app and provides theme context.
 * Persists selection to localStorage under the key 'vp-theme'.
 * Applies the `.dark` class on <html> for Shadcn compatibility.
 *
 * Usage:
 *   <ThemeProvider>
 *     <App />
 *   </ThemeProvider>
 *
 * In any component:
 *   const { theme, setTheme, resolvedTheme } = useTheme();
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const value = useThemeState();
  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}
