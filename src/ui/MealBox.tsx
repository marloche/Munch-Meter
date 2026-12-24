// The food box: type or dictate anything, check what it read, log it all. An extra on Today, or a whole meal in "Dinner was...".
import { useEffect, useMemo, useState } from 'react';
import { entryFrom, scale, type Entry, type Food, type Meal } from '../logic/foods';
import { mealParser } from '../logic/mealText';
import { useAllFoods, useLastServings, useMealWords } from '../state';
import { AddFood } from './AddFood';
import { fmt, Seg, Stepper } from './bits';
import { Icon } from './pixel';

type Which = 'extra' | Exclude<Meal, 'snacks'>;
/** An extra never ticks a meal off; picking a meal does. */
const WHICH: { id: Which; label: string }[] = [
  { id: 'extra', label: 'Extra' },
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
];

/** What I changed on a row, kept while I go on typing. */
interface Fix {
  food?: Food;
  servings?: number;
  drop?: boolean;
}

export function MealBox({
  meal: fixed,
  placeholder,
  onLog,
  onScan,
}: {
  /** Log to this meal. Without it the box logs extras, or the meal I pick. */
  meal?: Meal;
  placeholder: string;
  onLog: (add: Entry[], msg: string) => void;
  onScan: () => void;
}) {
  const { list } = useAllFoods();
  const [usual, setUsual] = useLastServings();
  const [learned, setLearned] = useMealWords();
  const [text, setText] = useState('');
  const [settled, setSettled] = useState('');
  const [fixes, setFixes] = useState<Record<string, Fix>>({});
  const [picked, setPicked] = useState<Which>('extra');
  const [swap, setSwap] = useState<{ key: string; phrase: string; query: string } | null>(null);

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

  const logAll = () => {
    const extra = !fixed && picked === 'extra';
    const meal = fixed ?? (picked === 'extra' ? 'snacks' : picked);
    const add = found.map((r) => ({ ...entryFrom(r.food, r.servings, meal), ...(extra ? { extra } : {}) }));
    setUsual((prev) => ({ ...prev, ...Object.fromEntries(found.map((r) => [r.food.id, r.servings])) }));
    onLog(add, extra ? `Added ${add.length} extra` : `Logged ${meal === 'snacks' ? 'snack' : meal}`);
    // What it couldn't find stays in the box, so nothing gets lost.
    const rest = missing.map((r) => r.raw).join(', ');
    setText(rest);
    setSettled(rest);
    setFixes({});
    setPicked('extra');
  };

  return (
    <section className={`meal-box ${fixed ? '' : 'card'}`} aria-label={fixed ? 'Type or say it' : 'Anything extra'}>
      <div className="ask">
        <textarea aria-label={fixed ? 'What was it?' : 'Anything extra?'} placeholder={placeholder} rows={text.length > 24 ? 3 : 1} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="action" onClick={onScan}>
          <Icon name="scan" size={20} />
          Scan
        </button>
      </div>
      {!fixed && text.trim() !== '' && <Seg label="Which meal" value={picked} onChange={setPicked} options={WHICH} />}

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
