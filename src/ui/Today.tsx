// Today: the calorie ring, macros, supplements and each meal's entries.
import { useState } from 'react';
import { addDays, dayKey, niceDay } from '../logic/dates';
import { MEALS, reserve, streak, totals, type Entry, type Meal } from '../logic/foods';
import { fmtServings } from '../logic/units';
import { useLog, useSupplements, useSuppLog, useTargets } from '../state';
import { fmt, fmt1, MacroBar, Mascot, moodFor, Ring, Seg, Sheet, Stepper } from './bits';
import { AddFood } from './AddFood';
import { CheckInCard } from './CheckIn';

export function mealForNow(d = new Date()): Meal {
  const h = d.getHours();
  return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h < 21 ? 'dinner' : 'snacks';
}

export function Today({ date, setDate }: { date: string; setDate: (d: string) => void }) {
  const [log, setLog] = useLog();
  const [supps] = useSupplements();
  const [suppLog, setSuppLog] = useSuppLog();
  const t = useTargets();
  const [adding, setAdding] = useState<Meal | null>(null);
  const [editing, setEditing] = useState<Entry | null>(null);
  const today = dayKey();
  const entries = log[date] ?? [];
  const sum = totals(entries);
  const left = t.kcal - sum.kcal;
  const days = streak(log, today, addDays);
  const taken = suppLog[date] ?? [];

  const toggleSupp = (id: string) =>
    setSuppLog((prev) => {
      const cur = prev[date] ?? [];
      return { ...prev, [date]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
    });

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

      <section className="card hero">
        <div className="hero-nums">
          <div className="label">Calories eaten</div>
          <div className="big">{fmt(sum.kcal)}</div>
          <div className="of">of {fmt(t.kcal)} kcal</div>
          <div className="left">{left >= 0 ? `${fmt(left)} kcal to go` : `${fmt(-left)} kcal over target`}</div>
          {days > 1 && <div className="streak">{days} days logged in a row</div>}
        </div>
        <Ring value={sum.kcal} target={t.kcal}>
          <Mascot mood={moodFor(sum.kcal / t.kcal)} size={70} />
        </Ring>
      </section>

      <section className="card">
        <MacroBar label="Protein" value={sum.protein} target={t.protein} kind="p" />
        <MacroBar label="Carbs" value={sum.carbs} target={t.carbs} kind="c" />
        <MacroBar label="Fat" value={sum.fat} target={t.fat} kind="f" />
      </section>

      {supps.length > 0 && (
        <section className="supps" aria-label="Supplements">
          {supps.map((s) => {
            const on = taken.includes(s.id);
            return (
              <button key={s.id} className={`supp ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => toggleSupp(s.id)}>
                <span className="tick" aria-hidden="true">
                  {on ? '✓' : ''}
                </span>
                {s.name}
                {s.dose && <em>{s.dose}</em>}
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
              <h2>{m.label}</h2>
              <span className="muted">{items.length ? `${fmt(mt.kcal)} kcal · ${fmt(mt.protein)} g P` : ''}</span>
              <button className="add-btn" onClick={() => setAdding(m.id)} aria-label={`Add food to ${m.label}`}>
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
                        <b>{fmt(e.kcal)}</b> kcal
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

      {adding && <AddFood date={date} meal={adding} onClose={() => setAdding(null)} />}
      {editing && (
        <EntrySheet
          entry={editing}
          onClose={() => setEditing(null)}
          onSave={(e) => {
            setLog((prev) => ({ ...prev, [date]: (prev[date] ?? []).map((x) => (x.id === e.id ? e : x)) }));
            setEditing(null);
          }}
          onDelete={() => {
            setLog((prev) => ({ ...prev, [date]: (prev[date] ?? []).filter((x) => x.id !== editing.id) }));
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function EntrySheet({ entry, onClose, onSave, onDelete }: { entry: Entry; onClose: () => void; onSave: (e: Entry) => void; onDelete: () => void }) {
  const [servings, setServings] = useState(entry.servings);
  const [meal, setMeal] = useState<Meal>(entry.meal);
  const next = { ...reserve(entry, servings), meal };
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
        <div className="row end">
          <button className="btn ghost danger" onClick={onDelete}>
            Remove
          </button>
          <button className="btn primary" onClick={() => onSave(next)}>
            Save
          </button>
        </div>
      </div>
    </Sheet>
  );
}
