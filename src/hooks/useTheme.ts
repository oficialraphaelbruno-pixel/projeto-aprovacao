import { useEffect, useState } from 'react';
export type Theme = 'light' | 'dark' | 'system';
export function applyTheme(t: Theme) {
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  try { localStorage.setItem('pa-theme', t); } catch { /* preferência local apenas visual */ }
}
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => { try { return (localStorage.getItem('pa-theme') as Theme) || 'system'; } catch { return 'system'; } });
  useEffect(() => { applyTheme(theme); }, [theme]);
  return { theme, setTheme };
}
