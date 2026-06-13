import { useCallback, useEffect, useState } from 'react';
import { getSetting, setSetting } from '../lib/db';

type Theme = 'light' | 'dark';

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>('dark');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getSetting<Theme>('theme', 'dark').then((saved) => {
      setThemeState(saved);
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    void setSetting('theme', theme);
  }, [theme, ready]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  return { theme, toggleTheme, ready };
}
