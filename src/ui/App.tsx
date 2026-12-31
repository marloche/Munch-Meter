import { useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from './pixel';
import { dayKey } from '../logic/dates';
import { showMorning } from '../logic/routine';
import { profileSaved, useProfile, useRoutine } from '../state';
import { About } from './About';
import { Cook, type CookView } from './Cook';
import { Me } from './Me';
import { Prep } from './Prep';
import { Morning, RoutineStart, useRoutineSwitch } from './Routine';
import { useSoundCues } from './sound';
import { useTheme } from './theme';
import { Today, type Undo } from './Today';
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
  const [note, setNote] = useState<Undo | null>(null);
  const [reopened, setReopened] = useState(false);
  const [, wake] = useState(0);
  const [routine] = useRoutine();
  const [, setProfile] = useProfile();
  const [asked, setAsked] = useState(profileSaved);
  const { start, stop } = useRoutineSwitch();
  const nav = useRef<HTMLElement>(null);
  // Full screen, before anything else: my numbers if this phone has none, the offer to start the routine (once each),
  // then its morning page (once a day, or whenever I reopen it from Today).
  const cover = !asked ? 'about' : routine === null ? 'start' : (reopened && routine.on && !routine.paused) || showMorning(routine, dayKey(), new Date().getHours()) ? 'morning' : null;
  useSoundCues();
  useTheme();

  // In braces: newer browsers return a promise here, and React would take it for a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [cover]);

  // Bars that float above the tab bar (Pantry's) need its height, which grows with iOS text size.
  useEffect(() => {
    const el = nav.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--tabbar-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, [cover]);

  // Coming back to the app on a new day jumps to the new day, and to the morning page once it's morning.
  useEffect(() => {
    let last = dayKey();
    const onShow = () => {
      if (document.visibilityState !== 'visible') return;
      const now = dayKey();
      if (now !== last) {
        last = now;
        setDate(now);
      }
      wake((n) => n + 1);
    };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, []);

  if (cover)
    return (
      <div className="app">
        {cover === 'about' ? (
          <About
            onSave={(p) => {
              setProfile(() => p);
              setAsked(true);
            }}
          />
        ) : cover === 'start' ? (
          <RoutineStart onStart={start} onKeep={stop} />
        ) : (
          <Morning
            onDone={(done) => {
              setReopened(false);
              setNote(done ?? null);
              setDate(dayKey());
              setTab('today');
            }}
          />
        )}
      </div>
    );

  return (
    <div className="app">
      <main>
        {tab === 'today' && (
          <Today
            date={date}
            setDate={setDate}
            note={note}
            goMorning={() => setReopened(true)}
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
          <button key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => {
            setNote(null);
            setTab(t.id);
          }}>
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
