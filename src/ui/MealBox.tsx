// "What did you eat?": type or dictate a whole meal, check what it read, log it all. Plus one-tap usual meals.
import { useEffect, useMemo, useState } from 'react';
import { cloneEntries, entryFrom, MEALS, scale, totals, type Entry, type Food, type Meal } from '../logic/foods';
import { mealParser } from '../logic/mealText';
import { usualMeals } from '../logic/usuals';
import { useAllFoods, useLastServings, useLog, useMealWords } from '../state';
import { AddFood } from './AddFood';
import { fmt, Seg, Stepper } from './bits';

const LABEL = Object.fromEntries(MEALS.map((m) => [m.id, m.label.toLowerCase()])) as Record<Meal, string>;

/** What I changed on a row, kept while I go on typing. */
interface Fix {
  food?: Food;
  servings?: number;
  drop?: boolean;
}

export function MealBox({ date, nowMeal, onLog }: { date: string; nowMeal: Meal; onLog: (add: Entry[], msg: string) => void }) {
  const { list } = useAllFoods();
  const [log] = useLog();
  const [usual, setUsual] = useLastServings();
  const [learned, setLearned] = useMealWords();
  const [text, setText] = useState('');
  const [settled, setSettled] = useState('');
  const [fixes, setFixes] = useState<Record<string, Fix>>({});
  const [picked, setPicked] = useState<Meal | null>(null);
  const [swap, setSwap] = useState<{ key: string; phrase: string; query: string } | null>(null);
  const meal = picked ?? nowMeal;

  // Read after a short pause, so half-typed words don't flash as "not found".
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(text), 350);
    return () => window.clearTimeout(id);
  }, [text]);

  const parse = useMemo(() => mealParser(list, { usual, learned }), [list, usual, learned]);
  const rows = useMemo(() => {
    const seen: Record<string, number> = {};
    return parse(settled).flatMap((item) => {
      seen[item.raw] = (seen[item.raw] ?? 0) + 1;
      const key = `${item.raw}#${seen[item.raw]}`;
      const fix = fixes[key] ?? {};
      if (fix.drop) return [];
      return [
        {
          ...item,
          key,
          food: fix.food ?? item.food,
          servings: fix.servings ?? item.servings,
          check: item.check && fix.servings === undefined,
        },
      ];
    });
  }, [parse, settled, fixes]);

  const patch = (key: string, f: Fix) => setFixes((prev) => ({ ...prev, [key]: { ...prev[key], ...f } }));
  const found = rows.flatMap((r) => (r.food ? [{ ...r, food: r.food }] : []));
  const missing = rows.filter((r) => !r.food);
  const sum = found.reduce((n, r) => n + r.food.kcal * r.servings, 0);
  const eaten = (log[date] ?? []).some((e) => e.meal === meal);
  const usuals = useMemo(() => (eaten ? [] : usualMeals(log, date, meal)), [eaten, log, date, meal]);

  const logAll = () => {
    const add = found.map((r) => entryFrom(r.food, r.servings, meal));
    setUsual((prev) => ({ ...prev, ...Object.fromEntries(found.map((r) => [r.food.id, r.servings])) }));
    onLog(add, `Added ${add.length} to ${LABEL[meal]}`);
    // What it couldn't find stays in the box, so nothing gets lost.
    const rest = missing.map((r) => r.raw).join(', ');
    setText(rest);
    setSettled(rest);
    setFixes({});
  };

  return (
    <section className="card meal-box" aria-label="Log a meal">
      <h2>What did you eat?</h2>
      <textarea
        aria-label="What did you eat?"
        placeholder="3 eggs, 2 toast, cup of rice"
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <Seg label="Meal" value={meal} onChange={setPicked} options={MEALS.map((m) => ({ id: m.id, label: m.label }))} />

      {!text.trim() &&
        usuals.map((u) => (
          <button key={u.key} className="usual" onClick={() => onLog(cloneEntries(u.entries, meal), `Added your usual ${LABEL[meal]}`)}>
            <span className="food-main">
              <span className="food-name">Usual {LABEL[meal]}</span>
              <span className="food-sub">{u.entries.map((e) => e.name).join(' + ')}</span>
            </span>
            <span className="food-nums">
              <span>
                <b>{fmt(totals(u.entries).kcal)}</b> kcal
              </span>
              <span>Tap to log</span>
            </span>
          </button>
        ))}

      {rows.length > 0 && (
        <ul className="meal-rows">
          {rows.map((r) => (
            <li key={r.key} className="meal-row">
              <div className="meal-row-top">
                <button className="swap" onClick={() => setSwap({ key: r.key, phrase: r.phrase, query: r.food ? '' : r.name })}>
                  <span className="food-name">{r.food ? r.food.name : r.raw}</span>
                  <span className="food-sub">
                    {r.food ? (
                      <>
                        {r.check && <span className="look">Check the amount · </span>}
                        tap to change
                      </>
                    ) : (
                      <span className="missing">{r.joined ? 'Not found. One dish? Tap to search. Several? Add commas' : 'Not found. Tap to search'}</span>
                    )}
                  </span>
                </button>
                <button className="icon-btn" aria-label={`Remove ${r.food?.name ?? r.raw}`} onClick={() => patch(r.key, { drop: true })}>
                  ✕
                </button>
              </div>
              {r.food && (
                <div className="meal-row-amt">
                  <Stepper label={`servings of ${r.food.name}`} value={r.servings} onChange={(servings) => patch(r.key, { servings })} />
                  <span className="muted">× {r.food.serving}</span>
                  <span className="kcal">
                    <b>{fmt(scale(r.food, r.servings).kcal)}</b> kcal
                  </span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {found.length > 0 && (
        <button className="btn primary wide" onClick={logAll} disabled={text !== settled}>
          Log {found.length === 1 ? 'it' : `all ${found.length}`} · {fmt(sum)} kcal
        </button>
      )}
      {found.length > 0 && missing.length > 0 && <p className="hint">Anything not found stays in the box.</p>}

      {swap && (
        <AddFood
          pickTitle="Pick the food"
          startQuery={swap.query}
          onClose={() => setSwap(null)}
          onPick={(food, servings) => {
            patch(swap.key, { food, servings });
            // Next time this phrase means this food.
            if (swap.phrase) setLearned((prev) => ({ ...prev, [swap.phrase]: food.id }));
          }}
        />
      )}
    </section>
  );
}
