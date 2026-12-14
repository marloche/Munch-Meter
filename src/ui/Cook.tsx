// Cook: what's in my pantry, what I can make with it, and a planned day that hits my targets.
import { useEffect, useMemo, useState } from 'react';
import { LIBRARY, type LibraryRecipe, type RecipeKind } from '../data/library';
import { GROUP_OF, INGREDIENT_BY_ID } from '../data/pantry';
import { dayKey } from '../logic/dates';
import { entryFrom, MEALS, scale, totals, uid, type Food, type Meal } from '../logic/foods';
import { coveredGroups, ingredientName, matchRecipe, rankByPantry, usesGroup, type Match } from '../logic/pantry';
import { openSlots, planDay, type Candidate } from '../logic/planner';
import { recipeFoodId, type Recipe } from '../logic/recipes';
import { fmtServings } from '../logic/units';
import { libraryFoodId, useAllFoods, useDayPlan, useLog, usePantry, usePlan, useRecipes, useTargets, type DayPlanMeal } from '../state';
import { fmt, fmt1, Seg, Sheet, Stepper } from './bits';
import { Pantry } from './Pantry';
import { Photo } from './pixel';

export type CookView = 'ideas' | 'pantry' | 'plan';
const PREP_IDS = new Set(LIBRARY.filter((r) => r.kind === 'prep').map((r) => libraryFoodId(r.id)));
const MEAL_LABEL = Object.fromEntries(MEALS.map((m) => [m.id, m.label])) as Record<Meal, string>;

export function Cook({ view, setView }: { view: CookView; setView: (v: CookView) => void }) {
  // "Recipes with X", from a row in My pantry.
  const [using, setUsing] = useState<string | null>(null);
  const showIdeas = (id: string | null) => {
    setUsing(id);
    setView('ideas');
    window.scrollTo(0, 0);
  };
  return (
    <div className="page">
      <h1 className="page-title">Cook</h1>
      <Seg
        label="Cook sections"
        value={view}
        onChange={setView}
        options={[
          { id: 'plan', label: 'Plan my day' },
          { id: 'ideas', label: 'What can I make' },
          { id: 'pantry', label: 'Pantry' },
        ]}
      />
      {view === 'pantry' && <Pantry goIdeas={() => showIdeas(null)} findRecipes={showIdeas} />}
      {view === 'ideas' && <Ideas goPantry={() => setView('pantry')} using={using} clearUsing={() => setUsing(null)} />}
      {view === 'plan' && <PlanMyDay />}
    </div>
  );
}

/* ---------- What can I make ---------- */

interface Idea {
  r: LibraryRecipe;
  food: Food;
  match: Match;
}

function useIdeas(): Idea[] {
  const { byId } = useAllFoods();
  const [pantry] = usePantry();
  return useMemo(() => {
    const have = coveredGroups(pantry);
    return LIBRARY.map((r) => ({ r, food: byId.get(libraryFoodId(r.id))!, match: matchRecipe(r, have) })).filter((x) => x.food);
  }, [byId, pantry]);
}

function Ideas({ goPantry, using, clearUsing }: { goPantry: () => void; using: string | null; clearUsing: () => void }) {
  const [pantry] = usePantry();
  const ideas = useIdeas();
  const [kind, setKind] = useState<RecipeKind>('daily');
  const [open, setOpen] = useState<Idea | null>(null);
  const group = using ? INGREDIENT_BY_ID.get(using)?.covers : undefined;
  // Recipes with one ingredient show cook-now and prep together; otherwise the switch picks.
  const list = rankByPantry(ideas.filter((i) => (group ? usesGroup(i.r, group) : i.r.kind === kind)));
  const ready = list.filter((i) => i.match.missing.length === 0).length;
  return (
    <>
      {using ? (
        <div className="using">
          <span>
            Recipes with <b>{ingredientName(using)}</b>
          </span>
          <button className="btn ghost" onClick={clearUsing}>
            Show all
          </button>
        </div>
      ) : (
        <Seg
          label="Recipe type"
          value={kind}
          onChange={setKind}
          options={[
            { id: 'daily', label: 'Cook now' },
            { id: 'prep', label: 'Meal prep' },
          ]}
        />
      )}
      {pantry.length === 0 ? (
        <button className="card empty-cta" onClick={goPantry}>
          <b>Tell me what's at home</b>
          <span>Tap your ingredients in Pantry and the recipes you can make float to the top.</span>
        </button>
      ) : (
        <p className="hint">
          {ready} ready to cook with what you have{list.length > ready ? '; the rest need 1 or more items' : ''}.
        </p>
      )}
      <ul className="idea-list">
        {list.map((i) => (
          <li key={i.r.id}>
            <button className="card idea" onClick={() => setOpen(i)}>
              <Photo id={i.r.id} size={56} />
              <span className="idea-body">
              <span className="idea-top">
                <span className="food-name">{i.r.name}</span>
                <span className={`badge ${i.match.missing.length ? '' : 'ok'}`}>
                  {i.match.missing.length === 0 ? 'Ready' : `Need ${i.match.missing.length}`}
                </span>
              </span>
              <span className="food-sub">
                {fmt(i.food.kcal)} kcal · {fmt(i.food.protein)} g protein {i.r.kind === 'prep' ? `per serving · makes ${i.r.yields}` : ''} · {i.r.minutes} min
              </span>
              {pantry.length > 0 && i.match.missing.length > 0 && <span className="food-sub missing">Missing: {i.match.missing.join(', ')}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {open && <RecipeSheet idea={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** A meal from Plan my day: its Log button logs the planned servings and ticks the plan row. */
interface Planned {
  label: string;
  onLog: () => void;
}

function RecipeSheet({ idea, onClose, planned }: { idea: Idea; onClose: () => void; planned?: Planned }) {
  const { r, food } = idea;
  const { byId } = useAllFoods();
  const [pantry] = usePantry();
  const [, setLog] = useLog();
  const [recipes, setRecipes] = useRecipes();
  const [, setPlan] = usePlan();
  const [servings, setServings] = useState(1);
  const [meal, setMeal] = useState<Meal>(r.slot);
  const [done, setDone] = useState('');
  const have = useMemo(() => coveredGroups(pantry), [pantry]);
  const t = scale(food, servings);

  const log = () => {
    const today = dayKey();
    setLog((prev) => ({ ...prev, [today]: [...(prev[today] ?? []), entryFrom(food, servings, meal)] }));
    setDone(`Logged to ${MEAL_LABEL[meal]}`);
  };
  const addToPrep = () => {
    if (!recipes.some((x) => x.id === r.id))
      setRecipes((prev) => [...prev, { id: r.id, name: r.name, yields: r.yields, items: r.items.map(({ foodId, servings: s }) => ({ foodId, servings: s })) }]);
    const fid = recipeFoodId({ id: r.id, name: r.name, yields: r.yields, items: [] });
    setPlan((prev) => (prev.some((p) => p.foodId === fid) ? prev.map((p) => (p.foodId === fid ? { ...p, amount: p.amount + 1 } : p)) : [...prev, { id: uid(), foodId: fid, amount: 1 }]));
    setDone('Added to this week’s prep plan and grocery list');
  };

  return (
    <Sheet title={r.name} onClose={onClose}>
      {done && <div className="toast" role="status">{done}</div>}
      <Photo id={r.id} size={144} className="hero-photo" />
      <p className="food-sub">
        {r.kind === 'prep' ? `Batch of ${r.yields} servings · ` : ''}
        {r.minutes} min · per serving {fmt(food.kcal)} kcal, {fmt1(food.protein)} g protein
      </p>
      <h3 className="list-head">Ingredients{r.kind === 'prep' ? ' (whole batch)' : ''}</h3>
      <ul className="ingredient-check">
        {r.items.map((it) => {
          const f = byId.get(it.foodId);
          const g = GROUP_OF.get(it.foodId);
          const ok = !!g && have.has(g);
          return (
            <li key={it.foodId} className={ok ? 'have' : ''}>
              <span className="mark" aria-label={ok ? 'Have it' : 'Need it'}>
                {ok ? '✓' : '○'}
              </span>
              <span>
                {f?.name} <span className="muted">· {fmtServings(it.servings)} × {f?.serving}</span>
                {it.optional ? <em> (optional)</em> : null}
              </span>
            </li>
          );
        })}
      </ul>
      <h3 className="list-head">Steps</h3>
      <ol className="steps">
        {r.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      {r.kind === 'prep' && (
        <button className="btn wide" onClick={addToPrep}>
          Add batch to my prep plan
        </button>
      )}
      {planned ? (
        <button
          className="btn primary wide"
          onClick={() => {
            planned.onLog();
            onClose();
          }}
        >
          {planned.label}
        </button>
      ) : (
        <div className="log-box">
          <div className="row center">
            <Stepper label="servings" value={servings} onChange={setServings} />
            <span className="muted">servings · {fmt(t.kcal)} kcal</span>
          </div>
          <Seg label="Meal" value={meal} onChange={setMeal} options={MEALS.map((m) => ({ id: m.id, label: m.label }))} />
          <button className="btn primary wide" onClick={log}>
            Log {fmtServings(servings)} serving{servings === 1 ? '' : 's'} today
          </button>
        </div>
      )}
    </Sheet>
  );
}

/** One of my own recipes (Prep, Recipes) picked by the planner: what goes in it. */
function OwnRecipeSheet({ recipe, food, onClose, planned }: { recipe: Recipe; food: Food; onClose: () => void; planned?: Planned }) {
  const { byId } = useAllFoods();
  return (
    <Sheet title={recipe.name} onClose={onClose}>
      <p className="food-sub">
        My recipe · batch of {recipe.yields} servings · per serving {fmt(food.kcal)} kcal, {fmt1(food.protein)} g protein
      </p>
      <h3 className="list-head">Ingredients (whole batch)</h3>
      <ul className="ingredient-check">
        {recipe.items.map((it) => {
          const f = byId.get(it.foodId);
          return (
            <li key={it.foodId}>
              <span className="mark" aria-hidden="true">
                ·
              </span>
              <span>
                {f?.name ?? 'Missing food'} <span className="muted">· {fmtServings(it.servings)} × {f?.serving}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="hint">Edit it in Prep, Recipes.</p>
      {planned && (
        <button
          className="btn primary wide"
          onClick={() => {
            planned.onLog();
            onClose();
          }}
        >
          {planned.label}
        </button>
      )}
    </Sheet>
  );
}

/* ---------- Plan my day ---------- */

function PlanMyDay() {
  const { byId } = useAllFoods();
  const [log, setLog] = useLog();
  const [recipes] = useRecipes();
  const [pantry] = usePantry();
  const [plan, setPlan] = useDayPlan();
  const t = useTargets();
  const ideas = useIdeas();
  const today = dayKey();
  const eaten = totals(log[today] ?? []);
  const filled = new Set((log[today] ?? []).map((e) => e.meal));
  const current = plan && plan.date === today ? plan : null;
  const [pantryOnly, setPantryOnly] = useState(current?.pantryOnly ?? false);
  const [viewing, setViewing] = useState<DayPlanMeal | null>(null);

  // Everything the planner may pick: recipe ideas (cook-now and prep servings) plus my own recipes for lunch and dinner.
  const candidates = useMemo<Candidate[]>(() => {
    const list: Candidate[] = ideas.filter((i) => !pantryOnly || i.match.missing.length === 0).map((i) => ({ food: i.food, slot: i.r.slot }));
    if (!pantryOnly)
      for (const r of recipes) {
        const f = byId.get(recipeFoodId(r));
        if (f && f.kcal > 150) list.push({ food: f, slot: 'lunch' }, { food: f, slot: 'dinner' });
      }
    return list;
  }, [ideas, recipes, byId, pantryOnly]);

  // What's left to eat once the logged food (minus planned meals already logged from here) is counted.
  const goal = { kcal: Math.max(0, t.kcal - eaten.kcal), protein: Math.max(0, t.protein - eaten.protein) };

  const build = (keepAt?: number) => {
    const fresh = !current || keepAt === undefined;
    const slots = fresh ? openSlots(filled, goal.kcal) : current!.meals.map((m) => m.slot);
    const prev = current?.meals ?? [];
    const logged = prev.filter((m) => m.logged);
    // Logged meals already count in `goal`; plan only the rest.
    const openIdx = fresh ? slots.map((_, i) => i) : prev.map((m, i) => (m.logged ? -1 : i)).filter((i) => i >= 0);
    const openSlotsList = fresh ? slots : openIdx.map((i) => prev[i].slot);
    const keep = fresh ? undefined : openIdx.map((i) => (i === keepAt ? null : prev[i]));
    const avoid = fresh ? undefined : openIdx.map((i) => (i === keepAt ? prev[i].foodId : null));
    const picks = planDay(candidates, openSlotsList, goal, { keep, avoid });
    const meals: DayPlanMeal[] = picks.map((p) => ({ ...p, id: uid(), logged: false }));
    const merged = fresh ? meals : prev.map((m, i) => (m.logged ? m : meals[openIdx.indexOf(i)] ?? m));
    setPlan(() => ({ date: today, pantryOnly, meals: fresh ? meals : merged.length ? merged : logged }));
  };

  // First visit of the day: make a plan right away.
  useEffect(() => {
    if (!current && candidates.length && goal.kcal > 150) build();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logMeal = (m: DayPlanMeal) => {
    const f = byId.get(m.foodId);
    if (!f) return;
    setLog((prev) => ({ ...prev, [today]: [...(prev[today] ?? []), entryFrom(f, m.servings, m.slot)] }));
    setPlan((p) => (p ? { ...p, meals: p.meals.map((x) => (x.id === m.id ? { ...x, logged: true } : x)) } : p));
  };

  const open = current?.meals.filter((m) => !m.logged) ?? [];
  const planned = open.reduce(
    (s, m) => {
      const f = byId.get(m.foodId);
      return f ? { kcal: s.kcal + f.kcal * m.servings, protein: s.protein + f.protein * m.servings } : s;
    },
    { kcal: 0, protein: 0 },
  );

  return (
    <>
      <section className="card dayplan-sum">
        <p>
          Left today: <b>{fmt(goal.kcal)} kcal</b> and <b>{fmt(goal.protein)} g protein</b>.
          {current && open.length > 0 && (
            <>
              {' '}
              This plan covers {fmt(planned.kcal)} kcal and {fmt(planned.protein)} g.
            </>
          )}
        </p>
        <label className="switch">
          <input
            type="checkbox"
            checked={pantryOnly}
            onChange={(e) => setPantryOnly(e.target.checked)}
            disabled={pantry.length === 0}
          />
          <span>Only use what’s in my pantry{pantry.length === 0 ? ' (pantry is empty)' : ''}</span>
        </label>
        <button className="btn primary wide" onClick={() => build()} disabled={!candidates.length || goal.kcal < 150}>
          {current ? 'Make a new plan' : 'Plan my day'}
        </button>
        {goal.kcal < 150 && <p className="hint">Quest complete: today's target is hit. Munch is full!</p>}
        {pantryOnly && !candidates.length && <p className="hint">Nothing is fully covered by your pantry yet. Add a few staples or turn this off.</p>}
      </section>

      {current && (
        <ul className="dayplan-list">
          {current.meals.map((m, i) => {
            const f = byId.get(m.foodId);
            if (!f) return null;
            return (
              <li key={m.id} className={`card dayplan-item ${m.logged ? 'logged' : ''}`}>
                <div className="row between">
                  <span className="slot">{MEAL_LABEL[m.slot]}</span>
                  <span className="muted small">
                    {fmt(f.kcal * m.servings)} kcal · {fmt(f.protein * m.servings)} g P
                  </span>
                </div>
                <button className="row tight dayplan-food" aria-label={`Open recipe: ${f.name}`} onClick={() => setViewing(m)}>
                  {m.foodId.startsWith('b:') ? <Photo id={m.foodId.slice(2)} size={48} /> : null}
                  <span className="food-main">
                    <span className="food-name">{f.name}</span>
                    <span className="food-sub">
                      {fmtServings(m.servings)} serving{m.servings === 1 ? '' : 's'}
                      {PREP_IDS.has(m.foodId) ? ' from a prep batch' : ''}
                    </span>
                  </span>
                  <span className="open-chev" aria-hidden="true">
                    ›
                  </span>
                </button>
                {m.logged ? (
                  <span className="logged-note">✓ Logged</span>
                ) : (
                  <div className="row end">
                    <button className="btn ghost" onClick={() => build(i)} disabled={!candidates.some((c) => c.slot === m.slot && c.food.id !== m.foodId)}>
                      Shuffle
                    </button>
                    <button className="btn primary" onClick={() => logMeal(m)}>
                      Log it
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {viewing && <PlannedSheet meal={viewing} ideas={ideas} onLog={() => logMeal(viewing)} onClose={() => setViewing(null)} />}
    </>
  );
}

/** The recipe behind a planned meal: built-in recipes get the full sheet, my own recipes their ingredient list. */
function PlannedSheet({ meal, ideas, onLog, onClose }: { meal: DayPlanMeal; ideas: Idea[]; onLog: () => void; onClose: () => void }) {
  const { byId } = useAllFoods();
  const [recipes] = useRecipes();
  const f = byId.get(meal.foodId);
  const planned = meal.logged ? undefined : { label: `Log ${fmtServings(meal.servings)} serving${meal.servings === 1 ? '' : 's'} to ${MEAL_LABEL[meal.slot]}`, onLog };
  const idea = ideas.find((i) => i.food.id === meal.foodId);
  if (idea) return <RecipeSheet idea={idea} onClose={onClose} planned={planned} />;
  const own = recipes.find((r) => recipeFoodId(r) === meal.foodId);
  if (own && f) return <OwnRecipeSheet recipe={own} food={f} onClose={onClose} planned={planned} />;
  return null;
}
