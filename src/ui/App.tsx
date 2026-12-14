import { useEffect, useState } from 'react';
import { dayKey } from '../logic/dates';
import { Me } from './Me';
import { Prep } from './Prep';
import { Today } from './Today';
import { Weight } from './Weight';

type Tab = 'today' | 'weight' | 'prep' | 'me';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Today', icon: '◉' },
  { id: 'weight', label: 'Weight', icon: '⚖' },
  { id: 'prep', label: 'Prep', icon: '☰' },
  { id: 'me', label: 'Me', icon: '☺' },
];

export function App() {
  const [tab, setTab] = useState<Tab>('today');
  const [date, setDate] = useState(dayKey());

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
        {tab === 'today' && <Today date={date} setDate={setDate} />}
        {tab === 'weight' && <Weight />}
        {tab === 'prep' && <Prep />}
        {tab === 'me' && <Me />}
      </main>
      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
            <span aria-hidden="true">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
