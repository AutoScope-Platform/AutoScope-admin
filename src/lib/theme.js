import { useEffect, useState } from 'react';

const KEY = 'autoscope-admin:theme';

/** Light by default; the choice is remembered on this device. */
export function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem(KEY) || 'light');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(KEY, theme);
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'light' ? 'dark' : 'light'))];
}

document.documentElement.dataset.theme = localStorage.getItem(KEY) || 'light';
