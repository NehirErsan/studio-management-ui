// (EKLENDİ) Renk teması: seçimi <html data-theme="..."> üzerine yazar ve tarayıcıda hatırlar.
// Temalar arasında geçiş, destekleyen tarayıcılarda tıklanan noktadan yayılan dairesel bir animasyonla yapılır.
import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export const THEMES = [
  { id: 'bordo', label: 'Bordo', hint: 'Aydınlık inci zemin, bordo vurgular' },
  { id: 'antrasit', label: 'Antrasit', hint: 'Koyu antrasit zemin, göz yormayan tonlar' },
];
const STORAGE_KEY = 'studio-theme';
const BAR_COLORS = { bordo: '#2b2e34', antrasit: '#16181c' };

function savedTheme() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}

// İlk açılış: önce kayıtlı seçim, yoksa işletim sisteminin açık/koyu tercihi.
export function initialTheme() {
  const saved = savedTheme();
  if (THEMES.some((theme) => theme.id === saved)) return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'antrasit' : 'bordo';
}

export default function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || initialTheme());

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLORS[theme]);
    try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* gizli sekmede kayıt olmayabilir */ }
  }, [theme]);

  const changeTheme = useCallback((next, event) => {
    if (next === theme) return;
    const root = document.documentElement;
    const apply = () => { root.dataset.theme = next; setTheme(next); };
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduceMotion) {
      root.classList.add('theme-fading');
      apply();
      window.setTimeout(() => root.classList.remove('theme-fading'), 450);
      return;
    }
    // Animasyon, düğmenin bulunduğu noktadan başlar.
    const rect = event?.currentTarget?.getBoundingClientRect();
    root.style.setProperty('--reveal-x', rect ? `${rect.left + rect.width / 2}px` : '100%');
    root.style.setProperty('--reveal-y', rect ? `${rect.top + rect.height / 2}px` : '0px');
    document.startViewTransition(() => flushSync(apply));
  }, [theme]);

  return { theme, changeTheme };
}
