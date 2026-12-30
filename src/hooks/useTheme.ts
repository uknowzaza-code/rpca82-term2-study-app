import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'rpca82-theme-v2';

export interface UseThemeResult {
  theme: ThemeMode;
  setTheme: (next: ThemeMode | ((prev: ThemeMode) => ThemeMode)) => void;
  toggleTheme: () => void;
  isDark: boolean;
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      const storage = globalThis.localStorage;
      if (
        storage &&
        typeof storage.getItem === 'function' &&
        typeof storage.setItem === 'function'
      ) {
        return storage;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function readStoredTheme(): ThemeMode {
  const storage = getSafeStorage();
  if (storage) {
    try {
      const raw = storage.getItem(THEME_STORAGE_KEY);
      if (raw === 'dark' || raw === 'light') {
        return raw;
      }
    } catch {
      // Fall through to system preference check.
    }
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function applyDocumentTheme(theme: ThemeMode): void {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.theme = theme;
  }
}

function persistTheme(theme: ThemeMode): void {
  const storage = getSafeStorage();
  if (!storage) {
    return;
  }
  try {
    storage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage write errors in restricted browser contexts.
  }
}

/**
 * Manages light/dark theme state, persisting to localStorage under
 * `rpca82-theme-v2` and syncing `document.documentElement.dataset.theme`.
 */
export function useTheme(): UseThemeResult {
  const [theme, setThemeState] = useState<ThemeMode>(() => readStoredTheme());

  useEffect(() => {
    applyDocumentTheme(theme);
    persistTheme(theme);
  }, [theme]);

  const setTheme = useCallback(
    (next: ThemeMode | ((prev: ThemeMode) => ThemeMode)) => {
      setThemeState((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next;
        applyDocumentTheme(resolved);
        persistTheme(resolved);
        return resolved;
      });
    },
    [],
  );

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const resolved = prev === 'light' ? 'dark' : 'light';
      applyDocumentTheme(resolved);
      persistTheme(resolved);
      return resolved;
    });
  }, []);

  return {
    theme,
    setTheme,
    toggleTheme,
    isDark: theme === 'dark',
  };
}
