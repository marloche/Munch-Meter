// Prep: weekly meal-prep plan, the grocery list it makes, and recipes.
import { useMemo, useState } from 'react';
import { uid, type Food } from '../logic/foods';
import { batchTotals, groceryList, lineCost, planTotals, recipeFoodId, type Recipe } from '../logic/recipes';
import { fmtServings, lbOz } from '../logic/units';
import { ITEMS } from '../data/routine';
import { findIngredient, ingredientName } from '../logic/pantry';
import { easierOnly, has, lineFood, listed, stock, weekPlan } from '../logic/routine';
import { useAllFoods, useGroceryChecked, useGroceryExtras, usePantry, usePlan, usePrices, useRecipes, useRoutine, useSettings, useTargets } from '../state';
import { AddFood } from './AddFood';
import { fmt, fmt1, NumField, num, Seg, Sheet, Stepper } from './bits';
import { RoutinePrep } from './Routine';

type Tab = 'plan' | 'groceries' | 'recipes';

export function Prep() {
  const [tab, setTab] = useState<Tab>('plan');
  const [routine] = useRoutine();
  return (
    <div className="page">
      <h1 className="page-title">Meal prep</h1>
      <Seg
        label="Prep sections"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'plan', label: 'Plan' },
          { id: 'groceries', label: 'Groceries' },
          { id: 'recipes', label: 'Recipes' },
        ]}
      />
      {tab === 'plan' && (routine?.on ? <RoutinePrep /> : <Plan />)}
      {tab === 'groceries' && <Groceries />}
      {tab === 'recipes' && <Recipes />}
    </div>
  );
}

function useMaps() {
  const { byId } = useAllFoods();
  const [recipes] = useRecipes();
  const recipeMap = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  return { byId, recipeMap };
}

function Plan() {
  const [plan, setPlan] = usePlan();
  const { byId, recipeMap } = useMaps();
  const t = useTargets();
  const [picking, setPicking] = useState(false);
  const week = planTotals(plan, recipeMap, byId);
  const perDay = { kcal: week.kcal / 7, protein: week.protein / 7 };

  return (
    <>
      <section className="card plan-sum">
        <p>
          This plan covers about <b>{fmt(perDay.kcal)} kcal</b> and <b>{fmt(perDay.protein)} g protein</b> a day, of your {fmt(t.kcal)} kcal /{' '}
          {fmt(t.protein)} g.
        </p>
        <div className="bar">
          <div style={{ width: `${Math.min(100, (perDay.kcal / t.kcal) * 100)}%` }} />
        </div>
        <p className="hint">The rest comes from whatever you eat day to day. Log as you eat: the plan is for shopping.</p>
      </section>

      <ul className="plan-list">
        {plan.map((p) => {
          const f = byId.get(p.foodId);
          const isRecipe = p.foodId.startsWith('r:');
          const r = isRecipe ? recipeMap.get(p.foodId.slice(2)) : undefined;
          if (!f) return null;
          return (
            <li key={p.id} className="card plan-item">
              <div className="food-main">
                <span className="food-name">{f.name}</span>
                <span className="food-sub">
                  {isRecipe ? `${r?.yields ?? 1} servings per batch` : f.serving} · {fmt((r ? batchTotals(r, byId).kcal : f.kcal) * p.amount)} kcal total
                </span>
              </div>
              <div className="row">
                <Stepper
                  label={isRecipe ? 'batches' : 'servings'}
                  value={p.amount}
                  step={isRecipe ? 0.5 : 1}
                  min={isRecipe ? 0.5 : 1}
                  onChange={(n) => setPlan((prev) => prev.map((x) => (x.id === p.id ? { ...x, amount: n } : x)))}
                />
                <span className="muted small">{isRecipe ? 'batches' : 'servings'}</span>
                <button className="icon-btn small" aria-label={`Remove ${f.name} from plan`} onClick={() => setPlan((prev) => prev.filter((x) => x.id !== p.id))}>
                  ✕
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {plan.length === 0 && <p className="empty">Add recipes or foods you'll prep or buy this week.</p>}
      <button className="btn wide" onClick={() => setPicking(true)}>
        Add recipe or food
      </button>
      {picking && (
        <AddFood
          pickTitle="Add to this week's plan"
          onClose={() => setPicking(false)}
          onPick={(food: Food, servings: number) =>
            setPlan((prev) => {
              const existing = prev.find((x) => x.foodId === food.id);
              if (existing) return prev.map((x) => (x === existing ? { ...x, amount: x.amount + servings } : x));
              return [...prev, { id: uid(), foodId: food.id, amount: servings }];
            })
          }
        />
      )}
    </>
  );
}

function Groceries() {
  const [plan] = usePlan();
  const { byId, recipeMap } = useMaps();
  const [checked, setChecked] = useGroceryChecked();
  const [extras, setExtras] = useGroceryExtras();
  const [extra, setExtra] = useState('');
  const [prices, setPrices] = usePrices();
  const [settings] = useSettings();
  const [pricing, setPricing] = useState<string | null>(null);
  const [routine] = useRoutine();
  const [pantryList, setPantry] = usePantry();
  const pantry = useMemo(() => new Set(pantryList), [pantryList]);
  const on = routine?.on ? routine : null;
  const addExtra = () => {
    const name = extra.trim();
    if (!name) return;
    // A pantry item keeps its id, so its cart button in My pantry shows it's on the list.
    const id = findIngredient(name) ?? `x:${uid()}`;
    setExtras((prev) => (prev.some((x) => x.id === id) ? prev : [...prev, { id, name: id.startsWith('x:') ? name : ingredientName(id) }]));
    setExtra('');
  };
  // On the routine, the list is one week of it. My own plan waits until I switch back.
  const lines = groceryList(on ? weekPlan(on.avoid, byId, on.scoop) : plan, recipeMap, byId);
  const buys = (foodId: string) => (on ? (ITEMS[lineFood(foodId, on.scoop)]?.pantry ?? []) : []);
  const covered = new Set(lines.flatMap((l) => buys(l.foodId)));
  const loose = extras.filter((x) => !covered.has(x.id));
  const spare = on ? easierOnly(on.avoid, pantry).filter((id) => !extras.some((x) => x.id === ITEMS[id].pantry[0])) : [];
  /** Bought means it's in the house, so the routine stops marking it as out. */
  const bought = (foodId: string) => {
    const ids = buys(foodId);
    if (!ids.length) return;
    setPantry((prev) => stock(prev, lineFood(foodId, on?.scoop), true));
    setExtras((prev) => prev.filter((x) => !ids.includes(x.id)));
  };
  const costs = lines.map((l) => lineCost(l, prices[l.foodId]));
  const total = costs.reduce((s, c) => s + (c?.cost ?? 0), 0);
  const unpriced = costs.filter((c) => !c).length;
  const over = total > settings.budget;

  return (
    <>
      <section className={`card budget ${over ? 'over' : ''}`}>
        <div className="row between">
          <span>Estimated total</span>
          <b>
            ${total.toFixed(2)} <span className="muted">/ ${settings.budget}</span>
          </b>
        </div>
        <div className="bar">
          <div style={{ width: `${Math.min(100, (total / settings.budget) * 100)}%` }} />
        </div>
        {unpriced > 0 && <p className="hint">{unpriced} items have no price yet. Tap $ to add what a package costs; it's remembered.</p>}
      </section>
      <ul className="grocery">
        {lines.map((l, i) => {
          const got = checked.includes(l.foodId);
          const out = !!on && !has(lineFood(l.foodId, on.scoop), pantry);
          const c = costs[i];
          const looksCountable = !/\b(oz|cup|tbsp|tsp|g)\b/.test(l.serving);
          return (
            <li key={l.foodId} className={got ? 'done' : ''}>
              <button
                className="check"
                role="checkbox"
                aria-checked={got}
                aria-label={out ? `${l.name}, out` : l.name}
                onClick={() => {
                  setChecked((prev) => (got ? prev.filter((x) => x !== l.foodId) : [...prev, l.foodId]));
                  if (!got) bought(l.foodId);
                }}
              >
                {got ? '✓' : ''}
              </button>
              <div className="food-main">
                <span className="food-name">
                  {l.name}
                  {out && <em className="out-tag"> out</em>}
                </span>
                <span className="food-sub">
                  {looksCountable ? `${fmtServings(Math.ceil(l.servings * 4) / 4)} × ${l.serving}` : `${fmtServings(l.servings)} × ${l.serving}`}
                  {l.grams ? (l.buyGrams > l.grams + 1 ? ` · ${lbOz(l.grams)} cooked ≈ ${lbOz(l.buyGrams)} raw` : ` · ${lbOz(l.grams)}`) : ''}
                </span>
              </div>
              <button className="price-btn" onClick={() => setPricing(l.foodId)} aria-label={`Set price for ${l.name}`}>
                {c ? `${c.packs}× $${c.cost.toFixed(2)}` : '$'}
              </button>
            </li>
          );
        })}
      </ul>
      {lines.length === 0 && <p className="empty">The list fills in from your plan.</p>}
      {on && <p className="hint">One week of the routine. Leave what you still have enough of.</p>}
      {spare.length > 0 && (
        <button className="btn wide tall" onClick={() => setExtras((prev) => [...prev, ...spare.map((id) => ({ id: ITEMS[id].pantry[0], name: ingredientName(ITEMS[id].pantry[0]) }))])}>
          Add {listed(spare.map((id) => ITEMS[id].name))} for the easier meals
        </button>
      )}

      <h3 className="list-head">Extras</h3>
      <form
        className="row extra-add"
        onSubmit={(e) => {
          e.preventDefault();
          addExtra();
        }}
      >
        <input className="search" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Add an item" aria-label="Add an item to the grocery list" enterKeyHint="done" />
        <button className="btn" type="submit" disabled={!extra.trim()}>
          Add
        </button>
      </form>
      {loose.length > 0 ? (
        <ul className="grocery">
          {loose.map((x) => (
            <li key={x.id} className={x.done ? 'done' : ''}>
              <button
                className="check"
                role="checkbox"
                aria-checked={!!x.done}
                aria-label={x.name}
                onClick={() => {
                  setExtras((prev) => prev.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)));
                  if (on && !x.done && !x.id.startsWith('x:')) setPantry((prev) => (prev.includes(x.id) ? prev : [...prev, x.id]));
                }}
              >
                {x.done ? '✓' : ''}
              </button>
              <div className="food-main">
                <span className="food-name">{x.name}</span>
              </div>
              <button className="icon-btn small" aria-label={`Remove ${x.name}`} onClick={() => setExtras((prev) => prev.filter((y) => y.id !== x.id))}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint">Anything else to buy. The cart button in Cook, Pantry, My pantry adds here too.</p>
      )}

      {(checked.length > 0 || extras.some((x) => x.done)) && (
        <button
          className="btn ghost wide"
          onClick={() => {
            setChecked(() => []);
            setExtras((prev) => prev.filter((x) => !x.done));
          }}
        >
          Start a new shop
        </button>
      )}
      {pricing && (
        <PriceSheet
          name={byId.get(pricing)?.name ?? ''}
          initial={prices[pricing]}
          onClose={() => setPricing(null)}
          onSave={(p) => {
            setPrices((prev) => {
              const next = { ...prev };
              if (p) next[pricing] = p;
              else delete next[pricing];
              return next;
            });
            setPricing(null);
          }}
        />
      )}
    </>
  );
}

function PriceSheet({ name, initial, onClose, onSave }: { name: string; initial?: { price: number; packOz: number }; onClose: () => void; onSave: (p: { price: number; packOz: number } | null) => void }) {
  const [price, setPrice] = useState<number | ''>(initial?.price ?? '');
  const [size, setSize] = useState<number | ''>(initial ? (initial.packOz >= 16 ? initial.packOz / 16 : initial.packOz) : '');
  const [unit, setUnit] = useState<'oz' | 'lb'>(initial && initial.packOz >= 16 ? 'lb' : 'oz');
  const ok = price !== '' && size !== '' && num(size) > 0;
  return (
    <Sheet title={`Price: ${name}`} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onSave({ price: num(price), packOz: unit === 'lb' ? num(size) * 16 : num(size) });
        }}
      >
        <p className="hint">What one package costs at your store, and how much it holds (from the label).</p>
        <NumField label="Price" value={price} onChange={setPrice} suffix="$" />
        <div className="row">
          <NumField label="Package size" value={size} onChange={setSize} suffix={unit} />
          <Seg label="Package unit" value={unit} onChange={setUnit} options={[{ id: 'oz', label: 'oz' }, { id: 'lb', label: 'lb' }]} />
        </div>
        <p className="hint">Liquids: 1 gallon of milk ≈ 8.6 lb, a dozen eggs ≈ 1.3 lb.</p>
        <div className="row end">
          {initial && (
            <button type="button" className="btn ghost danger" onClick={() => onSave(null)}>
              Clear
            </button>
          )}
          <button className="btn primary" disabled={!ok}>
            Save
          </button>
        </div>
      </form>
    </Sheet>
  );
}

function Recipes() {
  const [recipes, setRecipes] = useRecipes();
  const [plan, setPlan] = usePlan();
  const { byId } = useMaps();
  const [editing, setEditing] = useState<Recipe | null>(null);
  return (
    <>
      <ul className="food-list">
        {recipes.map((r) => {
          const t = batchTotals(r, byId);
          return (
            <li key={r.id}>
              <button className="food-row" onClick={() => setEditing(r)}>
                <span className="food-main">
                  <span className="food-name">{r.name}</span>
                  <span className="food-sub">
                    {r.yields} serving{r.yields === 1 ? '' : 's'} · {r.items.length} ingredients
                  </span>
                </span>
                <span className="food-nums">
                  <span><b>{fmt(t.kcal / r.yields)}</b> kcal/serving</span>
                  <span>{fmt1(t.protein / r.yields)} g P</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <button className="btn wide" onClick={() => setEditing({ id: uid(), name: '', yields: 4, items: [] })}>
        New recipe
      </button>
      {editing && (
        <RecipeEditor
          recipe={editing}
          isNew={!recipes.some((r) => r.id === editing.id)}
          onClose={() => setEditing(null)}
          onSave={(r) => {
            setRecipes((prev) => (prev.some((x) => x.id === r.id) ? prev.map((x) => (x.id === r.id ? r : x)) : [...prev, r]));
            setEditing(null);
          }}
          onDelete={() => {
            setRecipes((prev) => prev.filter((x) => x.id !== editing.id));
            setPlan((prev) => prev.filter((p) => p.foodId !== recipeFoodId(editing)));
            setEditing(null);
          }}
        />
      )}
    </>
  );
}

function RecipeEditor({ recipe, isNew, onClose, onSave, onDelete }: { recipe: Recipe; isNew: boolean; onClose: () => void; onSave: (r: Recipe) => void; onDelete: () => void }) {
  const { byId } = useMaps();
  const [r, setR] = useState(recipe);
  const [picking, setPicking] = useState(false);
  const t = batchTotals(r, byId);
  const per = Math.max(1, r.yields);
  const ok = r.name.trim() !== '' && r.items.length > 0;
  return (
    <Sheet
      title={isNew ? 'New recipe' : 'Edit recipe'}
      onClose={onClose}
      footer={
        <div className="row end">
          {!isNew && (
            <button className="btn ghost danger" onClick={onDelete}>
              Delete
            </button>
          )}
          <button className="btn primary" disabled={!ok} onClick={() => onSave({ ...r, name: r.name.trim() })}>
            Save recipe
          </button>
        </div>
      }
    >
      <div className="form">
        <label className="field">
          <span>Name</span>
          <input value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} placeholder="e.g. Turkey chili" />
        </label>
        <div className="row center">
          <span>One batch makes</span>
          <Stepper label="servings per batch" value={r.yields} step={1} min={1} onChange={(n) => setR({ ...r, yields: Math.max(1, Math.round(n)) })} />
          <span>servings</span>
        </div>
        <div className="preview">
          <div>
            <b>{fmt(t.kcal / per)}</b>
            <span>kcal/serving</span>
          </div>
          <div className="p">
            <b>{fmt1(t.protein / per)}</b>
            <span>protein</span>
          </div>
          <div className="c">
            <b>{fmt1(t.carbs / per)}</b>
            <span>carbs</span>
          </div>
          <div className="f">
            <b>{fmt1(t.fat / per)}</b>
            <span>fat</span>
          </div>
        </div>
        <h3 className="list-head">Ingredients (whole batch)</h3>
        <ul className="ingredients">
          {r.items.map((it, i) => {
            const f = byId.get(it.foodId);
            return (
              <li key={`${it.foodId}-${i}`}>
                <div className="food-main">
                  <span className="food-name">{f?.name ?? 'Missing food'}</span>
                  <span className="food-sub">
                    × {f?.serving} · {fmt((f?.kcal ?? 0) * it.servings)} kcal
                  </span>
                </div>
                <Stepper
                  label={`${f?.name} servings`}
                  value={it.servings}
                  onChange={(n) => setR({ ...r, items: r.items.map((x, j) => (j === i ? { ...x, servings: n } : x)) })}
                />
                <button className="icon-btn small" aria-label={`Remove ${f?.name}`} onClick={() => setR({ ...r, items: r.items.filter((_, j) => j !== i) })}>
                  ✕
                </button>
              </li>
            );
          })}
        </ul>
        <button className="btn wide" onClick={() => setPicking(true)}>
          Add ingredient
        </button>
      </div>
      {picking && (
        <AddFood
          pickTitle="Add ingredient"
          noRecipes
          onClose={() => setPicking(false)}
          onPick={(food, servings) => setR((cur) => ({ ...cur, items: [...cur.items, { foodId: food.id, servings }] }))}
        />
      )}
    </Sheet>
  );
}
