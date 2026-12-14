// The add-food sheet: search, recents, favorites, scan, quick add, new food, online lookup.
import { useCallback, useMemo, useRef, useState } from 'react';
import { entryFrom, MEALS, recentFoodIds, scale, searchFoods, uid, type Food, type Meal } from '../logic/foods';
import { lookupBarcode, searchOnline } from '../logic/off';
import { fmtServings, lbOz } from '../logic/units';
import { useAllFoods, useCustomFoods, useFavorites, useLastServings, useLog } from '../state';
import { fmt, fmt1, NumField, num, Seg, Sheet, Stepper } from './bits';
import { FoodForm } from './FoodForm';
import { PhotoGuess } from './PhotoGuess';
import { Scanner } from './Scanner';

type View = 'browse' | 'pick' | 'quick' | 'new' | 'scan' | 'photo';
type Tab = 'recent' | 'favorites' | 'recipes' | 'mine';

export function FoodRow({ food, onClick, right }: { food: Food; onClick: () => void; right?: React.ReactNode }) {
  return (
    <li>
      <button className="food-row" onClick={onClick}>
        <span className="food-main">
          <span className="food-name">{food.name}</span>
          <span className="food-sub">
            {food.brand ? `${food.brand} · ` : ''}
            {food.serving}
            {food.source === 'off' ? ' · online' : ''}
          </span>
        </span>
        <span className="food-nums">
          <span><b>{fmt(food.kcal)}</b> kcal</span>
          <span>{fmt1(food.protein)} g P</span>
        </span>
        {right}
      </button>
    </li>
  );
}

interface Props {
  onClose: () => void;
  /** Log mode: adds an entry to this day. */
  date?: string;
  meal?: Meal;
  /** Pick mode: hands the choice back instead of logging. */
  onPick?: (food: Food, servings: number) => void;
  pickTitle?: string;
  noRecipes?: boolean;
  /** Open straight on the barcode camera. */
  startScan?: boolean;
  /** Open straight on the photo guess. */
  startPhoto?: boolean;
}

export function AddFood({ onClose, date, meal: initialMeal = 'snacks', onPick, pickTitle, noRecipes, startScan, startPhoto }: Props) {
  const { list, byId } = useAllFoods();
  const [log, setLog] = useLog();
  const [custom, setCustom] = useCustomFoods();
  const [favs, setFavs] = useFavorites();
  const [lastServings, setLastServings] = useLastServings();
  const [view, setView] = useState<View>(startScan ? 'scan' : startPhoto ? 'photo' : 'browse');
  const [tab, setTab] = useState<Tab>('recent');
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<Food | null>(null);
  const [servings, setServings] = useState(1);
  const [meal, setMeal] = useState<Meal>(initialMeal);
  const [online, setOnline] = useState<{ state: 'idle' | 'loading' | 'done' | 'error'; items: Food[]; msg?: string }>({ state: 'idle', items: [] });
  const [newPrefill, setNewPrefill] = useState<Partial<Food> | undefined>();
  const [flash, setFlash] = useState('');
  const abort = useRef<AbortController | null>(null);

  const usable = useMemo(() => (noRecipes ? list.filter((f) => f.source !== 'recipe') : list), [list, noRecipes]);
  const results = useMemo(() => searchFoods(usable, query), [usable, query]);
  const tabFoods = useMemo(() => {
    const ids =
      tab === 'recent'
        ? recentFoodIds(log)
        : tab === 'favorites'
          ? favs
          : tab === 'recipes'
            ? usable.filter((f) => f.source === 'recipe').map((f) => f.id)
            : usable.filter((f) => f.source === 'custom' || f.source === 'off').map((f) => f.id);
    return ids.map((id) => byId.get(id)).filter((f): f is Food => !!f && (!noRecipes || f.source !== 'recipe'));
  }, [tab, log, favs, usable, byId, noRecipes]);

  const choose = (f: Food) => {
    setChosen(f);
    setServings(lastServings[f.id] ?? 1);
    setView('pick');
  };

  /** Saves an online food locally so it works offline and shows up in search next time. */
  const keep = (f: Food) => {
    if (f.source === 'off' && !custom.some((c) => c.id === f.id)) setCustom((prev) => [...prev, f]);
  };

  const add = () => {
    if (!chosen) return;
    keep(chosen);
    // Next time this food opens on the same amount.
    if (!onPick) setLastServings((prev) => ({ ...prev, [chosen.id]: servings }));
    if (onPick) {
      onPick(chosen, servings);
      onClose();
      return;
    }
    if (!date) return;
    const e = entryFrom(chosen, servings, meal);
    setLog((prev) => ({ ...prev, [date]: [...(prev[date] ?? []), e] }));
    setFlash(`Added ${chosen.name}`);
    setView('browse');
    setQuery('');
    setChosen(null);
    setTimeout(() => setFlash(''), 1800);
  };

  const goOnline = async () => {
    abort.current?.abort();
    const ac = new AbortController();
    abort.current = ac;
    setOnline({ state: 'loading', items: [] });
    try {
      const items = await searchOnline(query, ac.signal);
      setOnline({ state: 'done', items, msg: items.length ? undefined : 'Nothing found online.' });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setOnline({ state: 'error', items: [], msg: 'Online search failed. Are you offline?' });
    }
  };

  const onCode = useCallback(
    async (code: string) => {
      const mine = custom.find((f) => f.barcode === code);
      if (mine) return choose(mine);
      setView('browse');
      setFlash('Looking up barcode…');
      try {
        const f = await lookupBarcode(code);
        setFlash('');
        if (f) choose(f);
        else {
          setNewPrefill({ barcode: code });
          setView('new');
          setFlash('Not in Open Food Facts yet. Enter it from the label once.');
          setTimeout(() => setFlash(''), 3500);
        }
      } catch {
        setFlash('');
        setNewPrefill({ barcode: code });
        setView('new');
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [custom],
  );

  const title =
    view === 'scan' ? 'Scan barcode' : view === 'photo' ? 'Guess from photo' : view === 'quick' ? 'Quick add' : view === 'new' ? 'New food' : pickTitle ?? `Add to ${MEALS.find((m) => m.id === meal)!.label}`;

  const back = view !== 'browse' && (
    <button className="btn ghost back" onClick={() => setView('browse')}>
      ‹ Back
    </button>
  );

  return (
    <Sheet title={title} onClose={onClose}>
      {flash && <div className="toast" role="status">{flash}</div>}

      {view === 'browse' && (
        <>
          <input
            className="search"
            type="search"
            placeholder="Search foods"
            aria-label="Search foods"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOnline({ state: 'idle', items: [] });
            }}
          />
          <div className="quick-actions">
            <button className="chip-btn" onClick={() => setView('scan')}>
              Scan barcode
            </button>
            <button className="chip-btn" onClick={() => setView('photo')}>
              Photo guess
            </button>
            {!onPick && (
              <button className="chip-btn" onClick={() => setView('quick')}>
                Quick add
              </button>
            )}
            <button
              className="chip-btn"
              onClick={() => {
                setNewPrefill(query ? { name: query } : undefined);
                setView('new');
              }}
            >
              New food
            </button>
          </div>

          {query.trim() ? (
            <>
              <ul className="food-list">
                {results.map((f) => (
                  <FoodRow key={f.id} food={f} onClick={() => choose(f)} />
                ))}
              </ul>
              {results.length === 0 && <p className="empty">No match in your foods.</p>}
              {online.state === 'idle' && (
                <button className="btn wide" onClick={goOnline}>
                  Search online for “{query.trim()}”
                </button>
              )}
              {online.state === 'loading' && <p className="hint">Searching Open Food Facts…</p>}
              {online.msg && <p className="hint">{online.msg}</p>}
              {online.items.length > 0 && (
                <>
                  <h3 className="list-head">Online (Open Food Facts)</h3>
                  <ul className="food-list">
                    {online.items.map((f) => (
                      <FoodRow key={f.id} food={f} onClick={() => choose(f)} />
                    ))}
                  </ul>
                </>
              )}
            </>
          ) : (
            <>
              <Seg
                label="Food lists"
                value={tab}
                onChange={setTab}
                options={[
                  { id: 'recent', label: 'Recent' },
                  { id: 'favorites', label: 'Favorites' },
                  ...(noRecipes ? [] : [{ id: 'recipes' as Tab, label: 'Recipes' }]),
                  { id: 'mine', label: 'My foods' },
                ]}
              />
              <ul className="food-list">
                {tabFoods.map((f) => (
                  <FoodRow key={f.id} food={f} onClick={() => choose(f)} />
                ))}
              </ul>
              {tabFoods.length === 0 && (
                <p className="empty">
                  {tab === 'recent'
                    ? 'Nothing logged yet. Search above: 150+ staples are built in.'
                    : tab === 'favorites'
                      ? 'Tap ☆ on a food to keep it here.'
                      : tab === 'recipes'
                        ? 'Make recipes in the Prep tab.'
                        : 'Foods you create or scan show up here.'}
                </p>
              )}
            </>
          )}
        </>
      )}

      {view === 'pick' && chosen && (
        <div className="pick">
          {back}
          <div className="pick-head">
            <div>
              <h3>{chosen.name}</h3>
              <p className="food-sub">
                {chosen.brand ? `${chosen.brand} · ` : ''}1 serving = {chosen.serving}
                {chosen.grams ? ` (${lbOz(chosen.grams)})` : ''}
              </p>
            </div>
            <button
              className="icon-btn star"
              aria-pressed={favs.includes(chosen.id)}
              aria-label={favs.includes(chosen.id) ? 'Remove from favorites' : 'Add to favorites'}
              onClick={() => {
                keep(chosen);
                setFavs((prev) => (prev.includes(chosen.id) ? prev.filter((x) => x !== chosen.id) : [chosen.id, ...prev]));
              }}
            >
              {favs.includes(chosen.id) ? '★' : '☆'}
            </button>
          </div>
          <div className="row center">
            <Stepper label="servings" value={servings} onChange={setServings} />
            <span className="muted">servings</span>
          </div>
          <div className="chips">
            {[0.5, 1, 1.5, 2, 3].map((n) => (
              <button key={n} className={`chip-btn ${servings === n ? 'on' : ''}`} onClick={() => setServings(n)}>
                {fmtServings(n)}
              </button>
            ))}
          </div>
          <PreviewNums food={chosen} servings={servings} />
          {!onPick && (
            <Seg label="Meal" value={meal} onChange={setMeal} options={MEALS.map((m) => ({ id: m.id, label: m.label }))} />
          )}
          <button className="btn primary wide" onClick={add}>
            {onPick ? 'Choose' : `Add ${fmt(chosen.kcal * servings)} kcal`}
          </button>
        </div>
      )}

      {view === 'quick' && date && (
        <>
          {back}
          <QuickAdd
            meal={meal}
            onMeal={setMeal}
            onAdd={(e) => {
              setLog((prev) => ({ ...prev, [date]: [...(prev[date] ?? []), e] }));
              onClose();
            }}
          />
        </>
      )}

      {view === 'new' && (
        <>
          {back}
          <FoodForm
            initial={newPrefill}
            onSave={(f) => {
              setCustom((prev) => [...prev, f]);
              choose(f);
            }}
          />
        </>
      )}

      {view === 'photo' && (
        <>
          {back}
          <PhotoGuess byId={byId} allowed={(f) => !noRecipes || f.source !== 'recipe'} onChoose={choose} onSearch={() => setView('browse')} />
        </>
      )}

      {view === 'scan' && (
        <>
          {back}
          <Scanner onCode={onCode} />
        </>
      )}
    </Sheet>
  );
}

function PreviewNums({ food, servings }: { food: Food; servings: number }) {
  const t = scale(food, servings);
  return (
    <div className="preview">
      <div>
        <b>{fmt(t.kcal)}</b>
        <span>kcal</span>
      </div>
      <div className="p">
        <b>{fmt1(t.protein)}</b>
        <span>protein</span>
      </div>
      <div className="c">
        <b>{fmt1(t.carbs)}</b>
        <span>carbs</span>
      </div>
      <div className="f">
        <b>{fmt1(t.fat)}</b>
        <span>fat</span>
      </div>
    </div>
  );
}

function QuickAdd({ meal, onMeal, onAdd }: { meal: Meal; onMeal: (m: Meal) => void; onAdd: (e: ReturnType<typeof entryFrom>) => void }) {
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState<number | ''>('');
  const [protein, setProtein] = useState<number | ''>('');
  const [carbs, setCarbs] = useState<number | ''>('');
  const [fat, setFat] = useState<number | ''>('');
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        if (kcal === '') return;
        onAdd({
          id: uid(),
          foodId: null,
          name: name.trim() || 'Quick add',
          meal,
          servings: 1,
          serving: 'quick add',
          kcal: num(kcal),
          protein: num(protein),
          carbs: num(carbs),
          fat: num(fat),
        });
      }}
    >
      <p className="hint">For when you just know the numbers (eating out, a friend's cooking).</p>
      <label className="field">
        <span>What (optional)</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Chipotle bowl" />
      </label>
      <div className="grid2">
        <NumField label="Calories" value={kcal} onChange={setKcal} suffix="kcal" />
        <NumField label="Protein" value={protein} onChange={setProtein} suffix="g" />
        <NumField label="Carbs" value={carbs} onChange={setCarbs} suffix="g" />
        <NumField label="Fat" value={fat} onChange={setFat} suffix="g" />
      </div>
      <Seg label="Meal" value={meal} onChange={onMeal} options={MEALS.map((m) => ({ id: m.id, label: m.label }))} />
      <button className="btn primary wide" disabled={kcal === ''}>
        Add
      </button>
    </form>
  );
}
