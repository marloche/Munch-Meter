// The daily routine on screen: the start page, the morning page, today's list, and the easier version and exits behind "Don't feel like it".
import { useMemo, useState, useSyncExternalStore } from 'react';
import { dishesOf, ITEMS, PREP, ROUTINE_KCAL, STEPS, SWAPS, type Dish, type Step, type StepId } from '../data/routine';
import { addDays, dayKey, parseDay } from '../logic/dates';
import { entryFrom, totals, type Entry } from '../logic/foods';
import { ingredientName } from '../logic/pantry';
import {
  allowAgain,
  amount,
  asStep,
  avoidWith,
  canMake,
  cap,
  clock,
  contents,
  dayTotals,
  dishEntries,
  dishFor,
  dishTotals,
  easierFor,
  familyOf,
  has,
  missingParts,
  partNames,
  prepSteps,
  routineRows,
  stock,
  timeOf,
  turnedOff,
  versionsFor,
  weekView,
  without,
  type Row,
} from '../logic/routine';
import { useAllFoods, useGroceryExtras, useLog, useMissedSeen, usePantry, useProfile, useRoutine, useRoutineDays, useTargets } from '../state';
import { AddFood } from './AddFood';
import { fmt, fmt1, Mascot, Seg, Sheet } from './bits';
import { MealBox } from './MealBox';
import { Icon, type IconName } from './pixel';

const STEP_ICON: Record<StepId, IconName> = { pre: 'juice', shake: 'shake', bowl: 'bowl', bagel: 'bagel', pasta: 'noodles', milk: 'milk' };
/** The versions that look different from the rest of their meal. */
const DISH_ICON: Record<string, IconName> = { 'egg-cheese': 'egg', 'egg-cream': 'egg', yogurt: 'strawberry', 'fried-rice': 'egg', burrito: 'bowl', honey: 'honey', cookies: 'cookie', dark: 'chocolate' };
const iconFor = (step: Step, dish: Dish): IconName => DISH_ICON[dish.id ?? ''] ?? STEP_ICON[step.id];
const EMPTY: string[] = [];

// ---------- The clock ----------

const minuteNow = () => Math.floor(Date.now() / 60_000);
const watchMinute = (fn: () => void) => {
  const id = window.setInterval(fn, 15_000);
  document.addEventListener('visibilitychange', fn);
  return () => {
    window.clearInterval(id);
    document.removeEventListener('visibilitychange', fn);
  };
};
/** Minutes after midnight, kept current so the next meal lights up on time. */
function useMinutes(): number {
  useSyncExternalStore(watchMinute, minuteNow);
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

// ---------- Shared state ----------

/** Turns the routine on or off. On moves my target to what the routine is built for; off takes that back. */
export function useRoutineSwitch() {
  const [routine, setRoutine] = useRoutine();
  const [, setProfile] = useProfile();
  const [, setPantry] = usePantry();
  const [, setMissedSeen] = useMissedSeen();
  const t = useTargets();
  const addToTarget = (n: number) => n && setProfile((p) => ({ ...p, kcalOffset: p.kcalOffset + n }));
  return {
    start: () => {
      if (routine?.on) return;
      const bump = Math.max(0, ROUTINE_KCAL - t.kcal);
      addToTarget(bump);
      // Protein powder is the one thing I said I own that isn't on the starter pantry list.
      if (!routine) setPantry((prev) => stock(prev, 's:whey-protein-powder', true));
      setRoutine((r) => ({ avoid: [], seen: '', ...r, on: true, paused: false, since: r?.since && r.stopped === dayKey() ? r.since : dayKey(), bump }));
    },
    stop: () => {
      if (routine?.on) addToTarget(-routine.bump);
      setRoutine((r) => ({ avoid: [], seen: '', since: '', ...r, on: false, paused: false, stopped: dayKey(), bump: 0 }));
    },
    /** Better again. Today goes straight to the list, and the days I was sick don't get asked about. */
    resume: () => {
      setMissedSeen(() => addDays(dayKey(), -1));
      setRoutine((r) => r && { ...r, paused: false, seen: dayKey() });
    },
  };
}

/** Everything the routine screens need to know about one day. */
export function useRoutineDay(date: string) {
  const [routine, setRoutine] = useRoutine();
  const [days, setDays] = useRoutineDays();
  const [log] = useLog();
  const [pantryList, setPantry] = usePantry();
  const [, setExtras] = useGroceryExtras();
  const { byId } = useAllFoods();
  const minutes = useMinutes();
  const pantry = useMemo(() => new Set(pantryList), [pantryList]);
  const day = days[date];
  const lift = !!day?.lift;
  const avoid = routine?.avoid ?? EMPTY;
  const scoop = routine?.scoop;
  const isToday = date === dayKey();
  const entries = log[date] ?? [];
  const rows = routineRows(entries, day, isToday ? minutes : null, avoid);
  const setOut = (id: StepId, on: boolean) =>
    setDays((prev) => {
      const out = (prev[date]?.out ?? []).filter((x) => x !== id);
      return { ...prev, [date]: { ...prev[date], out: on ? [...out, id] : out } };
    });
  return {
    routine,
    setRoutine,
    date,
    lift,
    isToday,
    avoid,
    scoop,
    foods: byId,
    pantry,
    rows,
    next: rows.find((r) => r.now),
    setLift: (on: boolean) => setDays((prev) => ({ ...prev, [date]: { ...prev[date], lift: on } })),
    setOut,
    /** What I picked for a meal that changes, if I did. */
    picked: day?.pick,
    setPick: (id: StepId, version: string | undefined) => setDays((prev) => ({ ...prev, [date]: { ...prev[date], pick: { ...prev[date]?.pick, [id]: version } } })),
    dish: (step: Step) => dishFor(step, date, avoid, day?.pick?.[step.id]),
    sum: (dish: Dish) => dishTotals(dish, byId, scoop),
    entriesFor: (step: Step, dish: Dish) => dishEntries(step, dish, byId, scoop),
    setHave: (foodId: string, on: boolean) => setPantry((prev) => stock(prev, foodId, on)),
    /** Puts what I'm out of on the grocery list. */
    toBuy: (dish: Dish) => {
      const ids = missingParts(dish, pantry).map((x) => ITEMS[x.foodId].pantry[0]);
      setExtras((prev) => [...prev.filter((x) => !ids.includes(x.id)), ...ids.map((id) => ({ id, name: ingredientName(id) }))]);
    },
  };
}
type Day = ReturnType<typeof useRoutineDay>;

// ---------- Small pieces ----------

function Amounts({ dish, day }: { dish: Dish; day: Day }) {
  return (
    <ul className="amounts">
      {dish.parts.map((x) => {
        const [n, name] = amount(x);
        const out = !has(x.foodId, day.pantry);
        return (
          <li key={x.foodId} className={out ? 'out' : ''}>
            <b>{n}</b>
            <span>{name}</span>
            {out && <em>out</em>}
          </li>
        );
      })}
    </ul>
  );
}

/** "Out of oats and dates": one tap puts them on the list, or says I have them after all. */
function MissingNote({ dish, day, hint }: { dish: Dish; day: Day; hint?: string }) {
  const [extras] = useGroceryExtras();
  const out = missingParts(dish, day.pantry);
  if (!out.length) return null;
  const waiting = out.filter((x) => !extras.some((e) => e.id === ITEMS[x.foodId].pantry[0] && !e.done));
  return (
    <div className="missing-note">
      <p>
        <b>Out of {partNames(out)}</b>
        {hint && <span className="muted">{hint}</span>}
      </p>
      <div className="two">
        {waiting.length > 0 ? (
          <button className="btn" onClick={() => day.toBuy(dish)}>
            Add {waiting.length} to groceries
          </button>
        ) : (
          <span className="on-list">✓ On your list</span>
        )}
        <button className="btn ghost" onClick={() => out.forEach((x) => day.setHave(x.foodId, true))}>
          I have {out.length > 1 ? 'them' : 'it'}
        </button>
      </div>
    </div>
  );
}

const ate = (dish: Dish) => (dish.drink ? 'Drank it' : 'Ate it');

// ---------- Start page, once ----------

export function RoutineStart({ onStart, onKeep }: { onStart: () => void; onKeep: () => void }) {
  const { byId } = useAllFoods();
  const t = useTargets();
  const today = dayKey();
  const rest = dayTotals(today, false, [], byId);
  const lift = dayTotals(today, true, [], byId);
  const dishes = STEPS.map((s) => ({ step: s, dish: dishFor(s, today) }));
  return (
    <main className="page">
      <h1 className="page-title">The routine</h1>
      <p className="muted">Today's meals, in order. The snack, dinner and night drink change through the week. No deciding, no skipping.</p>
      <section className="card tick-card">
        {dishes.map(({ step: s, dish }) => (
          <div key={s.id} className="tick-row">
            <div className="supp">
              <span className="px-slot small" aria-hidden="true">
                <Icon name={iconFor(s, dish)} size={20} />
              </span>
              <span className="supp-text">
                <span className="supp-name">{dish.name}</span>
                <span className="supp-sub">
                  {fmt(dishTotals(dish, byId).kcal)} kcal{s.only ? ` · ${s.only === 'lift' ? 'lifting' : 'rest'} days` : ''}
                </span>
              </span>
            </div>
          </div>
        ))}
      </section>
      <p className="hint">
        {fmt(rest.kcal)} kcal on rest days, {fmt(lift.kcal)} when you lift.
        {t.kcal < ROUTINE_KCAL && ` Your target goes from ${fmt(t.kcal)} to ${fmt(ROUTINE_KCAL)}.`}
      </p>
      <button className="btn primary wide big-go" onClick={onStart}>
        Start it
      </button>
      <button className="btn ghost wide" onClick={onKeep}>
        Keep my normal day
      </button>
      <p className="hint center">You can switch any time in Me. Your log and normal day stay saved.</p>
    </main>
  );
}

// ---------- Morning page ----------

interface Note {
  msg: string;
  revert?: () => void;
}

export function Morning({ onDone }: { onDone: (note?: Note) => void }) {
  const day = useRoutineDay(dayKey());
  const [, setLog] = useLog();
  const [easy, setEasy] = useState(false);
  const leave = (msg?: string, revert?: () => void) => {
    day.setRoutine((r) => r && { ...r, seen: day.date });
    onDone(msg ? { msg, revert } : undefined);
  };
  const log = (add: Entry[], msg: string) => {
    const { date } = day;
    const ids = add.map((e) => e.id);
    setLog((prev) => ({ ...prev, [date]: [...(prev[date] ?? []), ...add] }));
    leave(msg, () => setLog((prev) => ({ ...prev, [date]: (prev[date] ?? []).filter((e) => !ids.includes(e.id)) })));
  };
  const row = day.next;
  const dish = row && day.dish(row.step);
  const sum = dish && day.sum(dish);
  const backup = row?.step.backup && without(row.step.backup, day.avoid);
  // A long list with a note under it needs the room, so everything still fits one screen.
  const tight = !!dish && dish.parts.length > 3 && missingParts(dish, day.pantry).length > 0;
  return (
    <main className={`morning ${tight ? 'tight' : ''}`}>
      <Seg<'rest' | 'lift'>
        label="Lifting today?"
        value={day.lift ? 'lift' : 'rest'}
        onChange={(v) => day.setLift(v === 'lift')}
        options={[
          { id: 'rest', label: 'Rest day' },
          { id: 'lift', label: 'Lifting day' },
        ]}
      />
      {row && dish && sum ? (
        <>
          <div className="morning-mid">
            <h1>
              <span>I start my day with</span> {dish.name}
            </h1>
            <div className="morning-art" aria-hidden="true">
              <Icon name={iconFor(row.step, dish)} size={tight ? 48 : 112} />
              <Mascot mood="hungry" size={tight ? 40 : 62} ratio={0} />
            </div>
          </div>
          <section className="card">
            <Amounts dish={dish} day={day} />
            <p className="dish-sum">
              <b>{fmt(sum.kcal)}</b> kcal
              {row.step.id === 'pre' ? (
                <>
                  <b>{fmt(sum.carbs)}</b> g carbs
                </>
              ) : (
                <>
                  <b>{fmt(sum.protein)}</b> g protein
                </>
              )}
            </p>
            <MissingNote dish={dish} day={day} hint={backup && !missingParts(backup, day.pantry).length ? 'Fruit works too: have 2 bananas.' : undefined} />
          </section>
          <div className="morning-foot">
            <button className="btn primary wide big-go" onClick={() => leave()}>
              Let's go
            </button>
            <div className="two ends">
              <button className="btn ghost" onClick={() => log(day.entriesFor(row.step, dish), `Logged ${dish.name}`)}>
                Already had it
              </button>
              <button className="btn ghost" onClick={() => setEasy(true)}>
                Don't feel like it
              </button>
            </div>
          </div>
          {easy && <StepSheet day={day} step={row.step} onLog={log} onLeave={leave} onClose={() => setEasy(false)} />}
        </>
      ) : (
        <>
          <div className="morning-mid">
            <h1>
              <span>Today's meals are</span> All done
            </h1>
            <Mascot mood="full" size={112} ratio={1} />
          </div>
          <div className="morning-foot">
            <button className="btn primary wide big-go" onClick={() => leave()}>
              Let's go
            </button>
          </div>
        </>
      )}
    </main>
  );
}

// ---------- Today's list ----------

/** What the hero says under the calories. */
export function nextLine(day: Day, left: number): string {
  if (day.next) return `${day.dish(day.next.step).name} is next`;
  return left >= 0 ? `${fmt(left)} to go` : `${fmt(-left)} over target`;
}

const PREP_NIGHTS = [3, 4, 5];

export function RoutineCard({
  day,
  onAdd,
  onRemove,
  say,
}: {
  day: Day;
  onAdd: (add: Entry[], msg: string) => void;
  onRemove: (gone: Entry[], msg: string) => void;
  say: (msg: string, revert?: () => void) => void;
}) {
  const [open, setOpen] = useState<Step | null>(null);
  const [choosing, setChoosing] = useState<Step | null>(null);
  const { resume } = useRoutineSwitch();
  const minutes = useMinutes();
  const weekday = parseDay(day.date).getDay();
  // Boxes exist once there has been a prep Sunday since I started.
  const prepped = addDays(day.date, -weekday) >= (day.routine?.since ?? '');
  const boxes = prepped && weekday !== 0;
  const eat = (step: Step, dish: Dish) => {
    day.setOut(step.id, false);
    onAdd(day.entriesFor(step, dish), `Logged ${dish.name}`);
  };

  if (day.routine?.paused && day.isToday)
    return (
      <section className="card paused" aria-label="Routine paused">
        <h2>Paused</h2>
        <p className="muted">Eat what you can, when you can. The routine waits until you're better.</p>
        <button className="btn primary wide" onClick={resume}>
          Turn it back on
        </button>
      </section>
    );

  return (
    <section className="card tick-card routine" aria-label="Meals">
      {day.rows.map((row) => (
        <RoutineRow key={row.step.id} row={row} day={day} boxes={boxes} onEat={eat} onUndo={onRemove} onEasier={() => setOpen(row.step)} onChoose={() => setChoosing(row.step)} />
      ))}
      {day.isToday && weekday === 0 && <p className="hint">Prep day. The steps are in Prep.</p>}
      {day.isToday && !prepped && <p className="hint">Prep day is Sunday. Until then, make each meal fresh.</p>}
      {day.isToday && prepped && PREP_NIGHTS.includes(weekday) && minutes >= 17 * 60 && <p className="hint">Tonight: move tomorrow's 2 boxes from the freezer to the fridge.</p>}
      {choosing && (
        <VersionSheet
          day={day}
          step={choosing}
          prepped={boxes}
          onPick={(dish) => {
            const before = day.picked?.[choosing.id];
            day.setPick(choosing.id, dish.id);
            if (dish.id !== day.dish(choosing).id) say(`${dish.name} today`, () => day.setPick(choosing.id, before));
            setChoosing(null);
          }}
          onClose={() => setChoosing(null)}
        />
      )}
      {open && (
        <StepSheet
          day={day}
          step={open}
          onLog={(add, msg) => {
            day.setOut(open.id, false);
            onAdd(add, msg);
            setOpen(null);
          }}
          onLeave={(msg, revert) => {
            if (msg) say(msg, revert);
            setOpen(null);
          }}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}

function RoutineRow({
  row: { step, state, out: off, now, entries },
  day,
  boxes,
  onEat,
  onUndo,
  onEasier,
  onChoose,
}: {
  row: Row;
  day: Day;
  /** There are prepped boxes in the fridge. */
  boxes: boolean;
  onEat: (step: Step, dish: Dish) => void;
  onUndo: (gone: Entry[], msg: string) => void;
  onEasier: () => void;
  onChoose: () => void;
}) {
  const dish = day.dish(step);
  const had = state === 'eaten';
  const changes = !!step.versions;
  // The easier version keeps its own name; food logged any other way ticks the meal it stood in for.
  const as = entries.find((e) => e.step && e.step.as !== 'Something else')?.step?.as;
  const name = (had && as) || dish.name;
  const kcal = fmt(had ? totals(entries).kcal : day.sum(dish).kcal);
  const out = missingParts(dish, day.pantry);
  const sub = had
    ? `${as ? '' : 'Something else · '}${kcal} kcal`
    : state === 'missed'
      ? `${off ? 'Not today' : 'Missed'}. Tap if you ${dish.drink ? 'drank' : 'ate'} it`
      : `${kcal} kcal${now ? ` · ${changes ? contents(dish, boxes) : dish.how.toLowerCase()}` : ''}`;
  const body = (
    <>
      <span className="px-slot small" aria-hidden="true">
        <Icon name={iconFor(step, dish)} size={20} />
      </span>
      <span className="supp-text">
        <span className="supp-name">{name}</span>
        <span className="supp-sub">
          <span className="tick-foods">{sub}</span>
        </span>
        {now && changes && <span className="supp-sub">{dish.how}</span>}
      </span>
      <span className="step-time">{clock(timeOf(step, day.lift))}</span>
    </>
  );
  if (now)
    return (
      <div className="tick-row now">
        <div className="supp">{body}</div>
        {out.length > 0 && <MissingNote dish={dish} day={day} />}
        <div className="two">
          <button className="btn primary" onClick={() => onEat(step, dish)}>
            {ate(dish)}
          </button>
          <button className="btn" onClick={onEasier}>
            Don't feel like it
          </button>
        </div>
        {versionsFor(step, day.avoid).length > 1 && (
          <button className="btn ghost wide choose" onClick={onChoose}>
            <span aria-hidden="true">⇄</span> Something else
          </button>
        )}
      </div>
    );
  return (
    <div className={`tick-row ${state === 'missed' ? 'late' : ''}`}>
      <button className={`supp ${had ? 'on' : ''}`} role="checkbox" aria-checked={had} onClick={() => (had ? onUndo(entries, `Unticked ${name}`) : onEat(step, dish))}>
        {body}
        <span className="supp-box" aria-hidden="true">
          {had ? '✓' : state === 'missed' ? '–' : ''}
        </span>
      </button>
    </div>
  );
}

// ---------- "Something else" ----------

const ASK: Partial<Record<StepId, string>> = { bagel: 'Which snack?', pasta: 'Which dinner?', milk: 'Which one tonight?' };

/** The day's versions of a meal, the current one first. The shake and the beef and rice have none, so they never get here. */
function VersionSheet({ day, step, prepped, onPick, onClose }: { day: Day; step: Step; prepped: boolean; onPick: (dish: Dish) => void; onClose: () => void }) {
  const now = day.dish(step);
  const list = versionsFor(step, day.avoid);
  return (
    <Sheet title={ASK[step.id] ?? 'Which one?'} onClose={onClose}>
      {[...list.filter((d) => d.id === now.id), ...list.filter((d) => d.id !== now.id)].map((d) => {
        const sum = day.sum(d);
        const out = missingParts(d, day.pantry);
        const label = `${d.name}: ${contents(d, prepped)}. ${fmt(sum.kcal)} calories, ${fmt(sum.protein)} grams of protein${out.length ? `. Out of ${partNames(out)}` : ''}`;
        return (
          <button key={d.id} className={`exit version ${d.id === now.id ? 'picked' : ''}`} aria-pressed={d.id === now.id} aria-label={label} onClick={() => onPick(d)}>
            <span className="px-slot small" aria-hidden="true">
              <Icon name={iconFor(step, d)} size={22} />
            </span>
            <span className="version-text">
              <b>{d.name}</b>
              <small>{contents(d, prepped)}</small>
              {out.length > 0 && <small className="gone">Out of {partNames(out)}</small>}
            </span>
            <span className="version-n">
              <b>{fmt(sum.kcal)}</b>
              <small>{fmt(sum.protein)} g</small>
            </span>
          </button>
        );
      })}
      <p className="hint center">Tap one to have it today. Tomorrow goes back to the plan.</p>
    </Sheet>
  );
}

// ---------- "Don't feel like it" ----------

type View = 'easier' | 'why' | 'food' | 'bad';

/**
 * Not feeling like it leads to the easier version. The only ways past a meal are being sick,
 * a food that made me feel bad, or not having the food.
 */
function StepSheet({
  day,
  step,
  onLog,
  onLeave,
  onClose,
}: {
  day: Day;
  step: Step;
  onLog: (add: Entry[], msg: string) => void;
  /** Done here without logging. */
  onLeave: (msg?: string, revert?: () => void) => void;
  onClose: () => void;
}) {
  const [view, setView] = useState<View>('easier');
  const [scan, setScan] = useState(false);
  const main = day.dish(step);
  const easy = easierFor(step, day.avoid, day.pantry);
  const have = (dish: Dish) => onLog(day.entriesFor(step, dish), `Logged ${dish.name}`);
  const nums = (dish: Dish) => {
    const t = day.sum(dish);
    return `${fmt(t.kcal)} kcal · ${fmt(t.protein)} g`;
  };

  if (view === 'easier')
    return (
      <Sheet title={easy.drink ? 'Then drink it' : 'Then keep it small'} onClose={onClose}>
        <div className="versus">
          <div className="was">
            <span className="px-slot" aria-hidden="true">
              <Icon name={iconFor(step, main)} size={28} />
            </span>
            <b>{main.name}</b>
            <span>{nums(main)}</span>
          </div>
          <span className="arrow" aria-hidden="true">
            ›
          </span>
          <div className="is">
            <span className="px-slot" aria-hidden="true">
              <Icon name={step.id === 'pre' ? (easy.parts.length > 1 ? 'juice' : 'banana') : step.id === 'milk' ? 'jar' : step.id === 'bagel' ? 'milk' : 'shake'} size={28} />
            </span>
            <b>{easy.name}</b>
            <span>{nums(easy)}</span>
          </div>
        </div>
        <section className="card">
          <Amounts dish={easy} day={day} />
          <p className="hint">{easy.how}</p>
          <MissingNote dish={easy} day={day} />
        </section>
        <button className="btn primary wide big-go" onClick={() => have(easy)}>
          {ate(easy)}
        </button>
        <button className="btn wide" onClick={onClose}>
          Fine, I'll have the {main.name === 'The Shake' ? 'shake' : main.name}
        </button>
        <button className="btn ghost wide" onClick={() => setView('why')}>
          I actually can't today
        </button>
      </Sheet>
    );

  if (view === 'why')
    return (
      <Sheet title="What's going on?" onClose={onClose}>
        <button
          className="exit"
          onClick={() => {
            day.setRoutine((r) => r && { ...r, paused: true });
            onLeave('Routine paused', () => day.setRoutine((r) => r && { ...r, paused: false }));
          }}
        >
          <span className="px-slot small" aria-hidden="true">
            <Icon name="potion" size={22} />
          </span>
          <span>
            <b>I'm sick</b>
            <small>Pauses the routine until you turn it back on.</small>
          </span>
        </button>
        <button className="exit" onClick={() => setView('bad')}>
          <span className="px-slot small" aria-hidden="true">
            <Icon name="mushroom" size={22} />
          </span>
          <span>
            <b>A food made me feel bad</b>
            <small>Pick the food. It stays out until you allow it again.</small>
          </span>
        </button>
        <button className="exit" onClick={() => setView('food')}>
          <span className="px-slot small" aria-hidden="true">
            <Icon name="cart" size={22} />
          </span>
          <span>
            <b>I don't have the food</b>
            <small>Shows what you can make now and adds the rest to groceries.</small>
          </span>
        </button>
        <Emergency />
        <button className="btn ghost wide" onClick={() => setView('easier')}>
          Back to the easier one
        </button>
      </Sheet>
    );

  if (view === 'bad') {
    const mine = main.parts.map((x) => x.foodId);
    const rest = [...new Set(STEPS.flatMap((s) => [day.dish(s), ...versionsFor(s, day.avoid), without(s.easier, day.avoid)].flatMap((d) => d.parts)).map((x) => x.foodId))].filter((id) => !mine.includes(id));
    const pick = (id: string) => {
      const before = day.avoid;
      const family = familyOf(id);
      day.setRoutine((r) => r && { ...r, avoid: avoidWith(r.avoid, id) });
      day.setOut(step.id, true);
      onLeave(`${cap(family ? family.name : ITEMS[id].name)} is off. Allow it again in Me.`, () => {
        day.setRoutine((r) => r && { ...r, avoid: before });
        day.setOut(step.id, false);
      });
    };
    const chips = (ids: string[]) => (
      <div className="chips">
        {ids.map((id) => (
          <button key={id} className="chip-btn" onClick={() => pick(id)}>
            {ITEMS[id].name}
          </button>
        ))}
      </div>
    );
    return (
      <Sheet title="Which food?" onClose={onClose}>
        <Emergency />
        <h3 className="list-head">In {main.name}</h3>
        {chips(mine)}
        <h3 className="list-head">Another one</h3>
        {chips(rest)}
        <p className="hint">It leaves every meal, and this one is off for today. Picking one dairy, wheat or beef food turns off all of them. Cookies go with dairy, wheat or eggs.</p>
      </Sheet>
    );
  }

  const options = canMake(step, day.date, day.avoid, day.pantry, day.foods, day.scoop, undefined, day.picked?.[step.id]);
  return (
    <Sheet title="What's missing?" onClose={onClose}>
      <p className="hint">Tap anything you're out of.</p>
      <div className="chips">
        {main.parts.map(({ foodId }) => {
          const got = has(foodId, day.pantry);
          return (
            <button key={foodId} className={`chip-btn stock ${got ? '' : 'gone'}`} aria-pressed={!got} onClick={() => day.setHave(foodId, !got)}>
              {got ? ITEMS[foodId].name : `Out: ${ITEMS[foodId].name}`}
            </button>
          );
        })}
      </div>
      <MissingNote dish={main} day={day} />
      {options.length > 0 && (
        <>
          <h3 className="list-head">You can make this now</h3>
          {options.map((d) => (
            <button key={d.name} className="had" onClick={() => have(d)}>
              <span className="had-dish">
                <b>{d.name}</b>
                {d.parts.map((x) => amount(x).join(' ')).join(', ')}
              </span>
              <span>
                <b>{fmt(day.sum(d).kcal)}</b> kcal
              </span>
            </button>
          ))}
          <p className="hint">Tap the one you had.</p>
        </>
      )}
      <h3 className="list-head">Or whatever you had</h3>
      <MealBox meal={step.meal} placeholder="burger and a coke" onLog={(add, msg) => onLog(asStep(add, step), msg)} onScan={() => setScan(true)} />
      <button
        className="btn ghost wide"
        onClick={() => {
          day.setOut(step.id, true);
          onLeave('On to the next one', () => day.setOut(step.id, false));
        }}
      >
        Nothing here, go to the next meal
      </button>
      {scan && <AddFood pickTitle="What you had" startScan onClose={() => setScan(false)} onPick={(f, n) => onLog(asStep([entryFrom(f, n, step.meal)], step), `Logged ${f.name}`)} />}
    </Sheet>
  );
}

function Emergency() {
  return (
    <p className="emergency">
      Trouble breathing, or swelling in your face or throat? <a href="tel:911">Call 911</a>.
    </p>
  );
}

// ---------- Me ----------

export function RoutineSettings() {
  const [routine, setRoutine] = useRoutine();
  const { byId } = useAllFoods();
  const { start, stop, resume } = useRoutineSwitch();
  const [picking, setPicking] = useState(false);
  const on = !!routine?.on;
  const powder = routine?.scoop && byId.get(routine.scoop.foodId);
  const builtIn = byId.get('s:whey-protein-powder')!;
  const [food, n] = powder ? [powder, routine!.scoop!.servings] : [builtIn, 1];
  return (
    <section className="card form">
      <h2>Your day</h2>
      <Seg<'routine' | 'normal'>
        label="What Today shows"
        value={on ? 'routine' : 'normal'}
        onChange={(v) => (v === 'routine' ? start() : stop())}
        options={[
          { id: 'routine', label: 'The routine' },
          { id: 'normal', label: 'My normal day' },
        ]}
      />
      {on && routine ? (
        <>
          <p className="hint">
            {routine.bump > 0 ? `The routine added ${fmt(routine.bump)} kcal to your target. Switching back takes it off.` : 'Switching back keeps your log and your normal day.'}
          </p>
          {routine.paused && (
            <button className="btn primary" onClick={resume}>
              Turn it back on
            </button>
          )}
          <div className="row between">
            <span>
              <b>Protein powder</b>
              <span className="hint block">
                {powder ? powder.name : 'Built-in average'}: {fmt(food.kcal * n)} kcal, {fmt1(food.protein * n)} g a scoop
              </span>
            </span>
            <button className="btn" onClick={() => setPicking(true)}>
              {powder ? 'Change' : 'Scan mine'}
            </button>
          </div>
          {routine.avoid.length > 0 && (
            <>
              <h3 className="list-head">Turned off</h3>
              <div className="chips">
                {turnedOff(routine.avoid).map((id) => (
                  <button key={id} className="chip-btn" onClick={() => setRoutine((r) => r && { ...r, avoid: allowAgain(r.avoid, id) })}>
                    Allow {familyOf(id)?.name ?? ITEMS[id]?.name}
                  </button>
                ))}
              </div>
            </>
          )}
          <Shortfall />
        </>
      ) : (
        <p className="hint">The routine picks every meal for you, with a page to start each morning.</p>
      )}
      {picking && (
        <AddFood
          pickTitle="One scoop of your powder"
          startScan={!powder}
          noRecipes
          onClose={() => setPicking(false)}
          onPick={(f, servings) => setRoutine((r) => r && { ...r, scoop: f.id === builtIn.id ? undefined : { foodId: f.id, servings } })}
        />
      )}
    </section>
  );
}

/** Turning foods off, or a target that grew with me, can leave the day short. Say so instead of hiding it. */
function Shortfall() {
  const [routine] = useRoutine();
  const { byId } = useAllFoods();
  const t = useTargets();
  if (!routine) return null;
  // Days differ a little, so compare the week's average.
  const today = dayKey();
  const kcal = Array.from({ length: 7 }, (_, i) => dayTotals(addDays(today, i), false, routine.avoid, byId, routine.scoop).kcal).reduce((a, b) => a + b, 0) / 7;
  const short = t.kcal - kcal;
  return short > t.kcal * 0.05 ? <p className="hint">The routine comes to about {fmt(kcal)} kcal a day. That's {fmt(short)} under your target, so add extras.</p> : null;
}

// ---------- Prep ----------

/** What gets cooked on prep day. Everything else is put together on the day. */
const PREPPED = new Set(['s:chicken-breast-cooked', 's:pasta-cooked', ...STEPS.filter((s) => s.id === 'bowl').flatMap(dishesOf).flatMap((d) => d.parts.map((x) => x.foodId))]);

/** The week's meals, then the weekly session, in the order that keeps the stove busy. */
export function RoutinePrep() {
  const [routine] = useRoutine();
  const { byId } = useAllFoods();
  const avoid = routine?.avoid ?? EMPTY;
  const off = avoid.filter((id) => PREPPED.has(id));
  const week = weekView(avoid);
  const weekday = parseDay(dayKey()).getDay();
  return (
    <>
      <section className="card week-list" aria-label="This week's meals">
        <p>
          <b>Every day</b> {week.always}
        </p>
        <ul>
          {week.days.map((d, n) => (
            <li key={d.day} className={n === weekday ? 'today' : ''} aria-current={n === weekday ? 'date' : undefined}>
              <b>{d.day}</b>
              <span>
                <strong>{d.dinner}</strong>
                <small>{d.rest}</small>
              </span>
            </li>
          ))}
        </ul>
        <p className="hint">Lifting days skip the night drink. You have juice and dates before the gym instead.</p>
      </section>
      <section className="card">
        <p className="dish-sum bare">
          Sunday, <b>{PREP.minutes}</b> min, <b>{PREP.boxes}</b> boxes
        </p>
        {off.map((id) => {
          const swap = SWAPS[id]?.[0];
          return (
            <p key={id} className="hint">
              No {ITEMS[id].name}: {swap && !avoid.includes(swap) ? `use ${ITEMS[swap].name} instead.` : 'leave it out.'}
            </p>
          );
        })}
      </section>
      <ol className="card prep-steps">
        {prepSteps(avoid, byId).map((s) => (
          <li key={s.do}>
            <b>{s.do}</b>
            <span>{s.how}</span>
          </li>
        ))}
      </ol>
      <p className="hint">{PREP.store}</p>
      <p className="hint">Your own plan is saved. It comes back when you switch to your normal day in Me.</p>
    </>
  );
}

/** Yesterday as the routine would have logged it, for the one-tap fill-in. */
export function useRoutineEntries(date: string): () => Entry[] {
  const day = useRoutineDay(date);
  return () => day.rows.filter((r) => r.state !== 'eaten').flatMap((r) => day.entriesFor(r.step, day.dish(r.step)));
}
