// Today: the calorie ring, quick actions, macros, supplements and each meal's entries.
import { useEffect, useRef, useState } from 'react';
import { addDays, dayKey, niceDay } from '../logic/dates';
import { cloneEntries, MEALS, nudgeEntry, reserve, savableItems, streak, suppStreak, totals, uid, type Entry, type Meal } from '../logic/foods';
import { weekSummary } from '../logic/summary';
import { fmtServings } from '../logic/units';
import { emptyYesterday, routineCovers } from '../logic/routine';
import { mealEntries, missedYesterday } from '../logic/ticks';
import { useLog, useMissedSeen, useNormalDay, useRecipes, useRoutine, useSkips, useSupplements, useSuppLog, useTargets } from '../state';
import { fmt, fmt1, MacroBar, Mascot, MOOD_LABEL, moodFor, Ring, Seg, Sheet, Stepper } from './bits';
import { Icon, MEAL_ICON } from './pixel';
import { AddFood } from './AddFood';
import { CheckInCard } from './CheckIn';
import { MealBox } from './MealBox';
import { nextLine, RoutineCard, useRoutineDay, useRoutineEntries } from './Routine';
import { MealWasSheet, MissedCard, mealName, NormalDaySetup, TickCard, useNormalMeals } from './Ticks';

export function mealForNow(d = new Date()): Meal {
  const h = d.getHours();
  return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h < 21 ? 'dinner' : 'snacks';
}

const MEAL_LABEL = Object.fromEntries(MEALS.map((m) => [m.id, m.label])) as Record<Meal, string>;

export interface Undo {
  msg: string;
  revert?: () => void;
}

export function Today({ date, setDate, goPlan, note }: { date: string; setDate: (d: string) => void; goPlan: () => void; note?: Undo | null }) {
  const [log, setLog] = useLog();
  const [supps] = useSupplements();
  const [suppLog, setSuppLog] = useSuppLog();
  const t = useTargets();
  const [adding, setAdding] = useState<{ meal: Meal; scan?: boolean; extra?: boolean } | null>(null);
  const [normal] = useNormalDay();
  const normalMeals = useNormalMeals();
  const [skipLog, setSkips] = useSkips();
  const [missedSeen, setMissedSeen] = useMissedSeen();
  const [other, setOther] = useState<Meal | null>(null);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [mealMenu, setMealMenu] = useState<Meal | null>(null);
  const [undo, setUndo] = useState<Undo | null>(null);
  const [routine] = useRoutine();
  const plan = useRoutineDay(date);
  const fillYesterday = useRoutineEntries(addDays(dayKey(), -1));
  const timer = useRef<number>(0);
  const today = dayKey();
  const entries = log[date] ?? [];
  const sum = totals(entries);
  const left = t.kcal - sum.kcal;
  const days = streak(log, today, addDays);
  const taken = suppLog[date] ?? [];
  const ratio = t.kcal > 0 ? sum.kcal / t.kcal : 0;
  const mood = moodFor(ratio);
  const week = weekSummary(log, today, t.kcal);
  const nowMeal = date === today ? mealForNow() : 'snacks';

  const say = (u: Undo) => {
    setUndo(u);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setUndo(null), 6000);
  };
  // What I did on the morning page can be undone here.
  useEffect(() => {
    if (note) say(note);
    return () => window.clearTimeout(timer.current);
  }, []);

  const addTo = (day: string, add: Entry[]) => setLog((prev) => ({ ...prev, [day]: [...(prev[day] ?? []), ...add] }));
  const removeIds = (day: string, ids: string[]) => setLog((prev) => ({ ...prev, [day]: (prev[day] ?? []).filter((e) => !ids.includes(e.id)) }));

  const toggleSupp = (id: string) =>
    setSuppLog((prev) => {
      const cur = prev[date] ?? [];
      return { ...prev, [date]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
    });

  const skips = skipLog[date] ?? [];
  const setSkip = (meal: Meal, on: boolean) =>
    setSkips((prev) => ({ ...prev, [date]: [...(prev[date] ?? []).filter((m) => m !== meal), ...(on ? [meal] : [])] }));
  /** Adds entries with an Undo note. */
  const logAdd = (add: Entry[], msg: string, day = date) => {
    addTo(day, add);
    say({ msg, revert: () => removeIds(day, add.map((e) => e.id)) });
  };
  const untick = (meal: Meal) => {
    const gone = mealEntries(entries, meal);
    removeIds(date, gone.map((e) => e.id));
    say({ msg: `Unticked ${mealName(meal).toLowerCase()}`, revert: () => addTo(date, gone) });
  };

  const nudge = (kcal: number) => {
    const e = nudgeEntry(kcal, nowMeal);
    logAdd([e], `Added ${kcal} kcal`);
  };

  if (!normalMeals && !routine?.on) return <NormalDaySetup />;
  const yesterday = addDays(today, -1);
  const onRoutine = routineCovers(routine, date);
  const live = onRoutine && date === today && !routine.paused;
  const missed =
    date !== today || routine?.paused
      ? null
      : routineCovers(routine, yesterday)
        ? emptyYesterday(routine, log, today, missedSeen) && { ask: 'Did you eat the routine?', fill: fillYesterday }
        : normalMeals &&
          missedYesterday(normal, log, skipLog, today, missedSeen) && { ask: 'Was it your normal day?', fill: () => MEALS.flatMap(({ id }) => cloneEntries(normalMeals[id], id)) };

  return (
    <div className="page">
      <header className="day-nav">
        <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">
          ‹
        </button>
        <button className="day-title" onClick={() => setDate(today)} aria-label="Go to today">
          {niceDay(date, today)}
        </button>
        <button className="icon-btn" onClick={() => setDate(addDays(date, 1))} aria-label="Next day" disabled={date >= today}>
          ›
        </button>
      </header>

      {missed && (
        <MissedCard
          ask={missed.ask}
          kcal={totals(missed.fill()).kcal}
          onYes={() => logAdd(missed.fill(), 'Filled in yesterday', yesterday)}
          onNo={() => {
            setMissedSeen(() => yesterday);
            setDate(yesterday);
          }}
        />
      )}

      <section className="card hero">
        <div className="hero-nums">
          <div className="big">{fmt(sum.kcal)}</div>
          <div className="of">of {fmt(t.kcal)} kcal</div>
          <div className="left">{live ? nextLine(plan, left) : left >= 0 ? `${fmt(left)} to go` : `${fmt(-left)} over target`}
            {days > 1 && !live && <span className="streak"> · {days} days in a row</span>}</div>
          {onRoutine && !routine.paused ? (
            <button className="chip-btn day-type" onClick={() => plan.setLift(!plan.lift)} aria-label={`${plan.lift ? 'Lifting' : 'Rest'} day. Change to a ${plan.lift ? 'rest' : 'lifting'} day`}>
              {plan.lift ? 'Lifting day' : 'Rest day'} <span aria-hidden="true">⇄</span>
            </button>
          ) : (
            !(onRoutine && routine.paused) && <div className="mood-label">{MOOD_LABEL[mood]}</div>
          )}
        </div>
        <Ring value={sum.kcal} target={t.kcal}>
          <Mascot mood={mood} ratio={ratio} size={78} />
        </Ring>
      </section>

      {onRoutine ? (
        <RoutineCard
          key={`routine-${date}`}
          day={plan}
          onAdd={logAdd}
          onRemove={(gone, msg) => {
            removeIds(date, gone.map((e) => e.id));
            say({ msg, revert: () => addTo(date, gone) });
          }}
          say={(msg, revert) => say({ msg, revert })}
        />
      ) : (
        normalMeals && (
          <TickCard
            normal={normalMeals}
            entries={entries}
            skips={skips}
            onAdd={logAdd}
            onUntick={untick}
            onUnskip={(m) => setSkip(m, false)}
            onOther={setOther}
          />
        )
      )}

      <MealBox key={date} placeholder="Anything extra? Type or say it" onLog={logAdd} onScan={() => setAdding({ meal: 'snacks', scan: true, extra: true })} />

      <section className="actions" aria-label="Quick actions">
        <button className="action" onClick={() => setAdding({ meal: 'snacks', extra: true })}>
          <Icon name="glass" size={22} />
          Search
        </button>
        {date === today && (
          <button className="action" onClick={goPlan}>
            <Icon name="scroll" size={22} />
            Plan day
          </button>
        )}
        <button className="action nudge" onClick={() => nudge(100)} aria-label="Add 100 calories">
          +100
        </button>
        <button className="action nudge" onClick={() => nudge(250)} aria-label="Add 250 calories">
          +250
        </button>
      </section>

      <section className="card">
        <MacroBar label="Protein" value={sum.protein} target={t.protein} kind="p" />
        <MacroBar label="Carbs" value={sum.carbs} target={t.carbs} kind="c" />
        <MacroBar label="Fat" value={sum.fat} target={t.fat} kind="f" />
      </section>

      {supps.length > 0 && (
        <section className="card supps" aria-label="Supplements">
          {supps.map((s) => {
            const on = taken.includes(s.id);
            const run = suppStreak(suppLog, s.id, date, addDays);
            const when = date === today ? 'today' : 'this day';
            return (
              <button key={s.id} className={`supp ${on ? 'on' : ''}`} role="checkbox" aria-checked={on} onClick={() => toggleSupp(s.id)}>
                <span className="px-slot small" aria-hidden="true">
                  <Icon name="potion" size={20} />
                </span>
                <span className="supp-text">
                  <span className="supp-name">
                    {s.name}
                    {s.dose && <em> · {s.dose}</em>}
                  </span>
                  <span className="supp-sub">
                    {on ? `Taken ${when}` : `Not taken ${when}`}
                    {run > 1 ? ` · ${run}-day streak` : ''}
                  </span>
                </span>
                <span className="supp-box" aria-hidden="true">
                  {on ? '✓' : ''}
                </span>
              </button>
            );
          })}
        </section>
      )}

      {date === today && <CheckInCard />}

      {MEALS.map((m) => {
        const items = entries.filter((e) => e.meal === m.id);
        const mt = totals(items);
        return (
          <section key={m.id} className="card meal">
            <div className="meal-head">
              <span className="px-slot small">
                <Icon name={MEAL_ICON[m.id]} size={20} />
              </span>
              <div className="meal-title">
                <h2>{m.label}</h2>
                {items.length > 0 && <span className="muted">{`${fmt(mt.kcal)} kcal · ${fmt(mt.protein)} g P`}</span>}
              </div>
              <button className="icon-btn more" onClick={() => setMealMenu(m.id)} aria-label={`More for ${m.label}`}>
                ···
              </button>
              <button className="add-btn" onClick={() => setAdding({ meal: m.id })} aria-label={`Add food to ${m.label}`}>
                Add
              </button>
            </div>
            {items.length > 0 && (
              <ul className="entries">
                {items.map((e) => (
                  <li key={e.id}>
                    <button className="entry" onClick={() => setEditing(e)}>
                      <span className="food-main">
                        <span className="food-name">{e.name}</span>
                        <span className="food-sub">
                          {e.serving === 'quick add' ? 'quick add' : `${fmtServings(e.servings)} × ${e.serving}`}
                        </span>
                      </span>
                      <span className="food-nums">
                        <span>
                          <b>{fmt(e.kcal)}</b> kcal
                        </span>
                        <span>{fmt1(e.protein)} g P</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      {date === today && week.daysLogged > 0 && (
        <section className="card week" aria-label="Last 7 days">
          <h2>Last 7 days</h2>
          <div className="week-stats">
            <div>
              <b>{fmt(week.avgKcal)}</b>
              <span>avg kcal</span>
            </div>
            <div>
              <b>{fmt(week.avgProtein)} g</b>
              <span>avg protein</span>
            </div>
            <div>
              <b>
                {week.daysHit}/{week.daysLogged}
              </b>
              <span>days on target</span>
            </div>
          </div>
          <p className="hint">
            {week.avgKcal >= t.kcal * 0.95
              ? 'Averaging on target. That is how the scale moves.'
              : `About ${fmt(t.kcal - week.avgKcal)} kcal a day short on average. A shake or a +250 nudge closes it.`}
          </p>
        </section>
      )}

      {undo && (
        <div className="snack" role="status">
          <span>{undo.msg}</span>
          {undo.revert && (
            <button
              onClick={() => {
                undo.revert!();
                setUndo(null);
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}

      {other && normalMeals && (
        <MealWasSheet
          date={date}
          meal={other}
          normal={normalMeals[other]}
          onAdd={(add, msg) => {
            setSkip(other, false);
            logAdd(add, msg);
            setOther(null);
          }}
          onSkip={() => {
            const meal = other;
            setSkip(meal, true);
            say({ msg: `Skipped ${mealName(meal).toLowerCase()}`, revert: () => setSkip(meal, false) });
            setOther(null);
          }}
          onScan={() => {
            setAdding({ meal: other, scan: true });
            setOther(null);
          }}
          onClose={() => setOther(null)}
        />
      )}
      {adding && <AddFood date={date} meal={adding.meal} extra={adding.extra} startScan={adding.scan} onClose={() => setAdding(null)} />}
      {mealMenu && (
        <MealSheet
          date={date}
          meal={mealMenu}
          onClose={() => setMealMenu(null)}
          onDone={(u) => {
            setMealMenu(null);
            say(u);
          }}
        />
      )}
      {editing && (
        <EntrySheet
          entry={editing}
          date={date}
          onClose={() => setEditing(null)}
          onSave={(e, day) => {
            if (day === date) setLog((prev) => ({ ...prev, [date]: (prev[date] ?? []).map((x) => (x.id === e.id ? e : x)) }));
            else {
              setLog((prev) => ({ ...prev, [date]: (prev[date] ?? []).filter((x) => x.id !== e.id), [day]: [...(prev[day] ?? []), e] }));
              say({ msg: `Moved to ${niceDay(day, today)}` });
            }
            setEditing(null);
          }}
          onDelete={() => {
            const gone = editing;
            removeIds(date, [gone.id]);
            setEditing(null);
            say({ msg: `Removed ${gone.name}`, revert: () => addTo(date, [gone]) });
          }}
        />
      )}
    </div>
  );
}

/** Per-meal actions: copy from yesterday, copy to today, save as a meal, clear. */
function MealSheet({ date, meal, onClose, onDone }: { date: string; meal: Meal; onClose: () => void; onDone: (u: Undo) => void }) {
  const [log, setLog] = useLog();
  const [, setRecipes] = useRecipes();
  const today = dayKey();
  const items = (log[date] ?? []).filter((e) => e.meal === meal);
  const yesterday = addDays(date, -1);
  const prevItems = (log[yesterday] ?? []).filter((e) => e.meal === meal);
  const savable = savableItems(items);
  const [name, setName] = useState('');

  const copy = (from: Entry[], to: string, label: string) => {
    const add = cloneEntries(from, meal);
    const ids = add.map((e) => e.id);
    setLog((prev) => ({ ...prev, [to]: [...(prev[to] ?? []), ...add] }));
    onDone({ msg: label, revert: () => setLog((prev) => ({ ...prev, [to]: (prev[to] ?? []).filter((e) => !ids.includes(e.id)) })) });
  };

  return (
    <Sheet title={MEAL_LABEL[meal]} onClose={onClose}>
      <div className="menu">
        <button className="menu-item" disabled={!prevItems.length} onClick={() => copy(prevItems, date, `Copied ${prevItems.length} from ${niceDay(yesterday, today)}`)}>
          <b>Copy from {niceDay(yesterday, today).toLowerCase()}</b>
          <span>{prevItems.length ? `${prevItems.length} items · ${fmt(totals(prevItems).kcal)} kcal` : 'Nothing logged there'}</span>
        </button>
        {date !== today && (
          <button className="menu-item" disabled={!items.length} onClick={() => copy(items, today, `Copied ${items.length} to today`)}>
            <b>Eat this again today</b>
            <span>{items.length ? `${items.length} items · ${fmt(totals(items).kcal)} kcal` : 'Nothing in this meal'}</span>
          </button>
        )}
        <button
          className="menu-item danger"
          disabled={!items.length}
          onClick={() => {
            const ids = items.map((e) => e.id);
            setLog((prev) => ({ ...prev, [date]: (prev[date] ?? []).filter((e) => !ids.includes(e.id)) }));
            onDone({ msg: `Cleared ${MEAL_LABEL[meal].toLowerCase()}`, revert: () => setLog((prev) => ({ ...prev, [date]: [...(prev[date] ?? []), ...items] })) });
          }}
        >
          <b>Clear this meal</b>
          <span>You can undo for a few seconds</span>
        </button>
      </div>
      <form
        className="form save-meal"
        onSubmit={(e) => {
          e.preventDefault();
          if (!savable.length || !name.trim()) return;
          setRecipes((prev) => [...prev, { id: uid(), name: name.trim(), yields: 1, items: savable }]);
          onDone({ msg: `Saved “${name.trim()}”. Find it under Recipes when you add food.` });
        }}
      >
        <h3 className="list-head">Save as a meal</h3>
        <p className="hint">
          {savable.length
            ? 'One tap to log the whole thing next time.'
            : 'Add foods first. Quick adds and recipes can’t go inside a saved meal.'}
          {savable.length > 0 && savable.length < items.length ? ' Quick adds and recipes are left out.' : ''}
        </p>
        <div className="row">
          <input aria-label="Meal name" placeholder="e.g. Usual breakfast" value={name} onChange={(e) => setName(e.target.value)} disabled={!savable.length} />
          <button className="btn" disabled={!savable.length || !name.trim()}>
            Save
          </button>
        </div>
      </form>
    </Sheet>
  );
}

function EntrySheet({
  entry,
  date,
  onClose,
  onSave,
  onDelete,
}: {
  entry: Entry;
  date: string;
  onClose: () => void;
  onSave: (e: Entry, day: string) => void;
  onDelete: () => void;
}) {
  const [servings, setServings] = useState(entry.servings);
  const [meal, setMeal] = useState<Meal>(entry.meal);
  const [day, setDay] = useState(date);
  const today = dayKey();
  // Moved to another meal, an extra becomes part of that meal, and a routine meal's food lets go of its step.
  const next: Entry = { ...reserve(entry, servings), meal, extra: meal === entry.meal ? entry.extra : undefined, step: meal === entry.meal ? entry.step : undefined };
  return (
    <Sheet title={entry.name} onClose={onClose}>
      <div className="pick">
        {entry.serving !== 'quick add' && (
          <div className="row center">
            <Stepper label="servings" value={servings} onChange={setServings} />
            <span className="muted">× {entry.serving}</span>
          </div>
        )}
        <div className="preview">
          <div>
            <b>{fmt(next.kcal)}</b>
            <span>kcal</span>
          </div>
          <div className="p">
            <b>{fmt1(next.protein)}</b>
            <span>protein</span>
          </div>
          <div className="c">
            <b>{fmt1(next.carbs)}</b>
            <span>carbs</span>
          </div>
          <div className="f">
            <b>{fmt1(next.fat)}</b>
            <span>fat</span>
          </div>
        </div>
        <Seg label="Meal" value={meal} onChange={setMeal} options={MEALS.map((m) => ({ id: m.id, label: m.label }))} />
        <label className="field inline">
          <span>Day</span>
          <input type="date" value={day} max={today} onChange={(e) => e.target.value && setDay(e.target.value)} />
        </label>
        <div className="row end">
          <button className="btn ghost danger" onClick={onDelete}>
            Remove
          </button>
          <button className="btn primary" onClick={() => onSave(next, day)}>
            {day === date ? 'Save' : 'Move'}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
