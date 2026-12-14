// Theme: Auto follows the phone's light or dark mode; Me can force Grimoire dark or Parchment.
// CSS reads <html data-theme="dark|light">. index.html sets it before the first paint, so there is no flash.
import { useEffect } from 'react';
import { useSettings } from '../state';

export type Theme = 'auto' | 'dark' | 'light';

const BAR = { dark: '#0d0a14', light: '#e9dcbc' };
const LIGHT = '(prefers-color-scheme: light)';

export function applyTheme(t: Theme) {
  const mode = t === 'light' || (t === 'auto' && matchMedia(LIGHT).matches) ? 'light' : 'dark';
  document.documentElement.dataset.theme = mode;
  // Status bar color: each meta keeps its own scheme on Auto, both follow the choice otherwise.
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    const own = m.getAttribute('media')?.includes('light') ? 'light' : 'dark';
    m.setAttribute('content', BAR[t === 'auto' ? own : mode]);
  });
}

export function useTheme() {
  const [settings] = useSettings();
  const t = settings.theme ?? 'auto';
  useEffect(() => {
    applyTheme(t);
    if (t !== 'auto') return;
    const mq = matchMedia(LIGHT);
    const follow = () => applyTheme('auto');
    mq.addEventListener('change', follow);
    return () => mq.removeEventListener('change', follow);
  }, [t]);
}
