import { useEffect, useState, type ReactElement } from 'react';
import { dayKey } from '../logic/dates';
import { Cook, type CookView } from './Cook';
import { Me } from './Me';
import { Prep } from './Prep';
import { Today } from './Today';
import { Weight } from './Weight';

type Tab = 'today' | 'cook' | 'prep' | 'weight' | 'me';
// Simple 24px line icons, drawn with the tab bar's stroke style.
const ICONS: Record<Tab, ReactElement> = {
  today: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5" />
    </svg>
  ),
  cook: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6v-3zM2.5 11h19M9 7.5c0-1.5 1-1.5 1-3M13.5 7.5c0-1.5 1-1.5 1-3" />
    </svg>
  ),
  weight: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3.5" y="4" width="17" height="16" rx="4" />
      <path d="M8.5 10a4.5 4.5 0 0 1 7 0M12 10l1.5-1.8" />
    </svg>
  ),
  prep: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 4.5h12M6 4.5v15h12v-15M9 9h6M9 12.5h6M9 16h3.5" />
    </svg>
  ),
  me: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 19.5a7 7 0 0 1 14 0" />
    </svg>
  ),
};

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
      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
            {ICONS[t.id]}
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
