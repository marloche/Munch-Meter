import { useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from './pixel';
import { dayKey } from '../logic/dates';
import { Cook, type CookView } from './Cook';
import { Me } from './Me';
import { Prep } from './Prep';
import { useSoundCues } from './sound';
import { useTheme } from './theme';
import { Today } from './Today';
import { Weight } from './Weight';

type Tab = 'today' | 'cook' | 'prep' | 'weight' | 'me';
// The tab bar is an inventory hotbar: one pixel item per slot.
const ICONS: Record<Tab, IconName> = { today: 'heart', cook: 'cauldron', prep: 'chest', weight: 'kettlebell', me: 'helmet' };

const TABS: { id: Tab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'cook', label: 'Cook' },
  { id: 'prep', label: 'Prep' },
  { id: 'weight', label: 'Weight' },
  { id: 'me', label: 'Me' },
];

export function App() {
  const [tab, setTab] = useState<Tab>('today');
  const [date, setDate] = useState(dayKey());
  const [cookView, setCookView] = useState<CookView>('plan');
  const nav = useRef<HTMLElement>(null);
  useSoundCues();
  useTheme();

  // Bars that float above the tab bar (Pantry's) need its height, which grows with iOS text size.
  useEffect(() => {
    const el = nav.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--tabbar-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Coming back to the app on a new day jumps to the new day.
  useEffect(() => {
    let last = dayKey();
    const onShow = () => {
      if (document.visibilityState !== 'visible') return;
      const now = dayKey();
      if (now !== last) {
        last = now;
        setDate(now);
      }
    };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, []);

  return (
    <div className="app">
      <main>
        {tab === 'today' && (
          <Today
            date={date}
            setDate={setDate}
            goPlan={() => {
              setCookView('plan');
              setTab('cook');
            }}
          />
        )}
        {tab === 'cook' && <Cook view={cookView} setView={setCookView} />}
        {tab === 'weight' && <Weight />}
        {tab === 'prep' && <Prep />}
        {tab === 'me' && <Me />}
      </main>
      <nav className="tabs" aria-label="Sections" ref={nav}>
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
            <span className="px-slot">
              <Icon name={ICONS[t.id]} size={24} />
            </span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
