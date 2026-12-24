import { useState } from 'react';

/** `public/theme.js` sets the first theme before the page paints. */
export function useTheme(): [boolean, (dark: boolean) => void] {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  return [dark, (next) => {
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { /* storage can be blocked */ }
    setDark(next);
  }];
}
