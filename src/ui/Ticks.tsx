// The tick list: my normal day with one box per meal, plus the few ways out when a meal was different.
import { useMemo, useState } from 'react';
import { dayKey } from '../logic/dates';
import { cloneEntries, entryFrom, MEALS, reserve, totals, type Entry, type Meal } from '../logic/foods';
import { foodsLine, freshen, mealEntries, mealState, nextOpen, normalFromPlan, pastMeals, restOfDay, sizeEntry, SIZES, type NormalDay } from '../logic/ticks';
import { useAllFoods, useLog, useNormalDay, usePlan, useRecipes, useTargets } from '../state';
import { AddFood } from './AddFood';
import { fmt, MacroBar, Sheet, Stepper } from './bits';
import { MealBox } from './MealBox';
import { Icon, MEAL_ICON } from './pixel';

/** "Snack" reads better than "Snacks" for one row. */
export const mealName = (m: Meal) => (m === 'snacks' ? 'Snack' : MEALS.find((x) => x.id === m)!.label);
const kcalOf = (items: Entry[]) => fmt(totals(items).kcal);

/** Normal meals with today's numbers; null until the normal day is set. */
export function useNormalMeals(): NormalDay['meals'] | null {
  const [normal] = useNormalDay();
  const { byId } = useAllFoods();
  return useMemo(() => normal && (Object.fromEntries(MEALS.map(({ id }) => [id, freshen(normal.meals[id] ?? [], byId)])) as NormalDay['meals']), [normal, byId]);
}

export function TickCard({
  normal,
  entries,
  skips,
  onAdd,
  onUntick,
  onUnskip,
  onOther,
}: {
  normal: NormalDay['meals'];
  entries: Entry[];
  skips: Meal[];
  onAdd: (add: Entry[], msg: string) => void;
  onUntick: (meal: Meal) => void;
  onUnskip: (meal: Meal) => void;
  onOther: (meal: Meal) => void;
}) {
  const now = nextOpen(entries, skips);
  const rest = restOfDay(normal, entries, skips);
  const none = MEALS.every(({ id }) => mealState(entries, skips, id) === 'open');
  return (
    <section className="card tick-card" aria-label="Meals">
      {MEALS.map(({ id }) => {
        const state = mealState(entries, skips, id);
        const items = state === 'eaten' ? mealEntries(entries, id) : normal[id];
        const tap = () => {
          if (state === 'eaten') onUntick(id);
          else if (state === 'skipped') onUnskip(id);
          else if (items.length) onAdd(cloneEntries(items, id), `Ticked ${mealName(id).toLowerCase()}`);
          else onOther(id);
        };
        return (
          <div key={id} className={`tick-row ${id === now ? 'now' : ''}`}>
            <button className={`supp ${state === 'eaten' ? 'on' : ''}`} role="checkbox" aria-checked={state === 'eaten'} onClick={tap}>
              <span className="px-slot small" aria-hidden="true">
                <Icon name={MEAL_ICON[id]} size={20} />
              </span>
              <span className="supp-text">
                <span className="supp-name">{mealName(id)}</span>
                <span className="supp-sub">
                  {state === 'skipped' ? (
                    'Skipped'
                  ) : items.length ? (
                    <>
                      <span className="tick-foods">{foodsLine(items)}</span>
                      <span className="tick-kcal">{kcalOf(items)} kcal</span>
                    </>
                  ) : (
                    'Tap to say what it was'
                  )}
                </span>
              </span>
              <span className="supp-box" aria-hidden="true">
                {state === 'eaten' ? '✓' : state === 'skipped' ? '–' : ''}
              </span>
            </button>
            {id === now && items.length > 0 && (
              <button className="chip-btn tick-alt" onClick={() => onOther(id)}>
                Ate something else
              </button>
            )}
          </div>
        );
      })}
      {rest.length > 0 && (
        <button className="btn primary wide" onClick={() => onAdd(rest, none ? 'Ticked the whole day' : 'Ticked the rest')}>
          {none ? 'Ate all of it' : 'Ate the rest'} · {kcalOf(rest)} kcal
        </button>
      )}
    </section>
  );
}

/** "Dinner was...": a size, a meal I had before, or typed, said or scanned. */
export function MealWasSheet({
  date,
  meal,
  normal,
  onAdd,
  onSkip,
  onScan,
  onClose,
}: {
  date: string;
  meal: Meal;
  normal: Entry[];
  onAdd: (add: Entry[], msg: string) => void;
  onSkip: () => void;
  onScan: () => void;
  onClose: () => void;
}) {
  const [log] = useLog();
  const past = useMemo(() => pastMeals(log, date, meal, normal), [log, date, meal, normal]);
  const msg = `Logged ${mealName(meal).toLowerCase()}`;
  return (
    <Sheet title={`${mealName(meal)} was...`} onClose={onClose}>
      <h3 className="list-head">Just the size</h3>
      <div className="sizes">
        {SIZES.map((s) => (
          <button key={s.label} aria-label={`${s.label}, ${s.kcal} calories`} onClick={() => onAdd([sizeEntry(s, meal)], msg)}>
            {s.label}
            <b>{fmt(s.kcal)}</b>
          </button>
        ))}
      </div>
      <p className="hint">A size counts calories only, not protein.</p>
      {past.length > 0 && (
        <>
          <h3 className="list-head">Had before</h3>
          {past.map((p) => (
            <button key={p.key} className="had" onClick={() => onAdd(cloneEntries(p.entries, meal), msg)}>
              {foodsLine(p.entries)}
              <span>
                <b>{kcalOf(p.entries)}</b> kcal
              </span>
            </button>
          ))}
        </>
      )}
      <h3 className="list-head">Or type, say or scan it</h3>
      <MealBox meal={meal} placeholder="burger and a coke" onLog={onAdd} onScan={onScan} />
      <button className="btn ghost wide" onClick={onSkip}>
        I skipped it
      </button>
    </Sheet>
  );
}

export function MissedCard({ kcal, onYes, onNo }: { kcal: number; onYes: () => void; onNo: () => void }) {
  return (
    <section className="card missed" aria-label="Yesterday">
      <h2>Yesterday's empty</h2>
      <p className="muted">Was it your normal day?</p>
      <div className="missed-two">
        {kcal > 0 && (
          <button className="btn primary" onClick={onYes}>
            Yes · {fmt(kcal)} kcal
          </button>
        )}
        <button className="btn" onClick={onNo}>
          Not really
        </button>
      </div>
    </section>
  );
}

/** "Your normal day": filled in from the prep plan the first time, editable from Me after that. */
export function NormalDaySetup({ onDone }: { onDone?: () => void }) {
  const [normal, setNormal] = useNormalDay();
  const saved = useNormalMeals();
  const [plan] = usePlan();
  const [recipes] = useRecipes();
  const { byId } = useAllFoods();
  const t = useTargets();
  const [meals, setMeals] = useState<NormalDay['meals']>(() => saved ?? normalFromPlan(plan, new Map(recipes.map((r) => [r.id, r])), byId));
  const [editing, setEditing] = useState<Meal | null>(null);
  const sum = totals(Object.values(meals).flat());
  return (
    <div className="page">
      <h1 className="page-title">Your normal day</h1>
      <p className="muted">{normal ? 'What the tick list on Today offers.' : "Filled in from your Prep plan. Fix what's wrong, once."}</p>
      <section className="card tick-card tick-set">
        {MEALS.map(({ id }) => (
          <div key={id} className="tick-row">
            <div className="supp">
              <span className="px-slot small" aria-hidden="true">
                <Icon name={MEAL_ICON[id]} size={20} />
              </span>
              <span className="supp-text">
                <span className="supp-name">{mealName(id)}</span>
                <span className="supp-sub">{meals[id].length ? `${foodsLine(meals[id])} · ${kcalOf(meals[id])} kcal` : 'Nothing yet'}</span>
              </span>
              <button className="chip-btn" aria-label={`Change ${mealName(id).toLowerCase()}`} onClick={() => setEditing(id)}>
                Change
              </button>
            </div>
          </div>
        ))}
      </section>
      <section className="card">
        <MacroBar label="Calories" value={sum.kcal} target={t.kcal} kind="kcal" unit="kcal" />
        <MacroBar label="Protein" value={sum.protein} target={t.protein} kind="p" />
      </section>
      <button
        className="btn primary wide"
        onClick={() => {
          setNormal(() => ({ since: normal?.since ?? dayKey(), meals }));
          onDone?.();
        }}
      >
        That's my day
      </button>
      {onDone && (
        <button className="btn ghost wide" onClick={onDone}>
          Cancel
        </button>
      )}
      {editing && <NormalMealSheet meal={editing} items={meals[editing]} onChange={(items) => setMeals((m) => ({ ...m, [editing]: items }))} onClose={() => setEditing(null)} />}
    </div>
  );
}

function NormalMealSheet({ meal, items, onChange, onClose }: { meal: Meal; items: Entry[]; onChange: (items: Entry[]) => void; onClose: () => void }) {
  const [adding, setAdding] = useState(false);
  return (
    <Sheet
      title={`Normal ${mealName(meal).toLowerCase()}`}
      onClose={onClose}
      footer={
        <button className="btn primary wide" onClick={onClose}>
          Done · {kcalOf(items)} kcal
        </button>
      }
    >
      <ul className="meal-rows">
        {items.map((e) => (
          <li key={e.id} className="meal-row">
            <div className="meal-row-top">
              <span className="food-name normal-name">{e.name}</span>
              <button className="icon-btn" aria-label={`Remove ${e.name}`} onClick={() => onChange(items.filter((x) => x.id !== e.id))}>
                ✕
              </button>
            </div>
            <div className="meal-row-amt">
              {e.foodId && (
                <>
                  <Stepper label={`servings of ${e.name}`} value={e.servings} onChange={(n) => onChange(items.map((x) => (x.id === e.id ? reserve(x, n) : x)))} />
                  <span className="muted">× {e.serving}</span>
                </>
              )}
              <span className="kcal">
                <b>{fmt(e.kcal)}</b> kcal
              </span>
            </div>
          </li>
        ))}
      </ul>
      <button className="btn wide" onClick={() => setAdding(true)}>
        Add a food
      </button>
      <h3 className="list-head">It changes a lot? Use a size</h3>
      <div className="sizes">
        {SIZES.map((s) => (
          <button key={s.label} aria-label={`${s.label}, ${s.kcal} calories`} onClick={() => onChange([sizeEntry(s, meal)])}>
            {s.label}
            <b>{fmt(s.kcal)}</b>
          </button>
        ))}
      </div>
      {adding && <AddFood pickTitle="Add a food" onClose={() => setAdding(false)} onPick={(f, n) => onChange([...items, entryFrom(f, n, meal)])} />}
    </Sheet>
  );
}
