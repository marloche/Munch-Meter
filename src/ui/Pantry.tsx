// Pantry, Supercook-style: type, paste or dictate to add; tap chips in aisle cards; check what's at home in My pantry.
import { useEffect, useMemo, useRef, useState } from 'react';
import { AISLES, ESSENTIAL_IDS, INGREDIENTS, INGREDIENT_BY_ID, type Ingredient } from '../data/pantry';
import { LIBRARY } from '../data/library';
import { CUSTOM, ingredientName, parseIngredients, searchIngredients, usesGroup } from '../logic/pantry';
import { useGroceryExtras, usePantry, usePantrySeed } from '../state';
import { Sheet } from './bits';
import { Icon, type IconName } from './pixel';

const ESSENTIALS_AISLE = 'Pantry Essentials';
const OWN_AISLE = 'My own items';

export const AISLE_ICON: Record<string, IconName> = {
  [ESSENTIALS_AISLE]: 'sack',
  'Vegetables & Greens': 'carrot',
  Mushrooms: 'mushroom',
  Fruits: 'apple',
  Berries: 'strawberry',
  'Nuts & Seeds': 'acorn',
  Cheeses: 'cheese',
  'Dairy & Eggs': 'milk',
  'Dairy-Free & Meat Substitutes': 'leaf',
  Meats: 'steak',
  Poultry: 'drumstick',
  Fish: 'fish',
  'Seafood & Seaweed': 'shell',
  'Herbs & Spices': 'mortar',
  'Seasonings & Spice Blends': 'shaker',
  'Sugar & Sweeteners': 'honey',
  Baking: 'flour',
  'Grains & Cereals': 'rice',
  Legumes: 'pod',
  Pasta: 'noodles',
  'Bread & Salty Snacks': 'bread',
  'Oils & Fats': 'oil',
  'Dressings & Vinegars': 'dressing',
  Condiments: 'bottles',
  'Canned Food': 'can',
  'Sauces, Spreads & Dips': 'jar',
  Beverages: 'mug',
  'Supplements & Extracts': 'potion',
  [OWN_AISLE]: 'scroll',
};

const BY_AISLE = new Map(AISLES.map((a) => [a, INGREDIENTS.filter((i) => i.aisle === a)]));
const ESSENTIALS = ESSENTIAL_IDS.map((id) => INGREDIENT_BY_ID.get(id)!);
/** Ingredients some built-in recipe uses, so "find recipes" has something to show. */
const IN_RECIPES = new Set(INGREDIENTS.filter((i) => i.covers && LIBRARY.some((r) => usesGroup(r, i.covers!))).map((i) => i.id));
const ownItem = (id: string): Ingredient => ({ id, name: ingredientName(id), aisle: OWN_AISLE });
const ownId = (text: string) => CUSTOM + text.trim().toLowerCase().replace(/\s+/g, ' ');
const byName = (a: string, b: string) => ingredientName(a).localeCompare(ingredientName(b));

export function Pantry({ goIdeas, findRecipes }: { goIdeas: () => void; findRecipes: (id: string) => void }) {
  const [pantry, setPantry] = usePantry();
  const [seed, setSeed] = usePantrySeed();
  const [mine, setMine] = useState(false);
  const have = useMemo(() => new Set(pantry), [pantry]);
  const toggle = (id: string) => setPantry((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const add = (ids: string[]) => setPantry((prev) => [...prev, ...ids.filter((id) => !prev.includes(id))]);
  const own = pantry.filter((id) => id.startsWith(CUSTOM)).sort(byName).map(ownItem);
  const undoSeed = () => {
    const added = new Set(seed.added);
    setPantry((prev) => prev.filter((id) => !added.has(id)));
    setSeed((s) => ({ ...s, open: false }));
  };

  return (
    <>
      {seed.open && (
        <div className="card seed-note" role="status">
          <span>Added the {seed.added.length} ingredients from your Supercook pantry.</span>
          <button className="btn ghost" onClick={undoSeed}>
            Undo
          </button>
          <button className="icon-btn small" aria-label="Keep them and close this note" onClick={() => setSeed((s) => ({ ...s, open: false }))}>
            ✕
          </button>
        </div>
      )}
      <PantrySearch have={have} onToggle={toggle} onAdd={add} />
      <p className="hint">Tap what you have at home. Salt, pepper and water are assumed.</p>
      <AisleCard name={ESSENTIALS_AISLE} items={ESSENTIALS} have={have} onToggle={toggle} />
      {AISLES.map((a) => (
        <AisleCard key={a} name={a} items={BY_AISLE.get(a)!} have={have} onToggle={toggle} />
      ))}
      {own.length > 0 && <AisleCard name={OWN_AISLE} items={own} have={have} onToggle={toggle} />}
      <div className="pantry-spacer" aria-hidden="true" />
      <div className="pantry-bar">
        <button className="btn" onClick={() => setMine(true)}>
          My pantry <span className="count">{pantry.length}</span>
        </button>
        <button className="btn primary" onClick={goIdeas}>
          See recipes
        </button>
      </div>
      {mine && <MyPantry onClose={() => setMine(false)} goIdeas={goIdeas} findRecipes={findRecipes} />}
    </>
  );
}

/** One aisle: icon, how many I have, and its chips. Long aisles show the common ones first, then "+N more". */
function AisleCard({ name, items, have, onToggle }: { name: string; items: Ingredient[]; have: Set<string>; onToggle: (id: string) => void }) {
  const [open, setOpen] = useState(true);
  const [all, setAll] = useState(false);
  const n = items.filter((i) => have.has(i.id)).length;
  const shown = all || items.length <= 15 ? items.length : 12;
  return (
    <section className="card aisle">
      <h2 className="aisle-h">
        <button className="aisle-head" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="px-slot small">
            <Icon name={AISLE_ICON[name] ?? 'scroll'} size={22} />
          </span>
          <span className="aisle-title">
            <span className="aisle-name">{name}</span>
            <span className="aisle-count">
              <b>{n}</b>/{items.length} ingredients
            </span>
          </span>
          <span className="chev" aria-hidden="true">
            ▾
          </span>
        </button>
      </h2>
      {open && (
        <div className="chips">
          {items.slice(0, shown).map((i) => (
            <button key={i.id} className={`chip-btn ${have.has(i.id) ? 'on' : ''}`} aria-pressed={have.has(i.id)} onClick={() => onToggle(i.id)}>
              {i.name}
            </button>
          ))}
          {shown < items.length && (
            <button className="chip-btn more" onClick={() => setAll(true)}>
              +{items.length - shown} more
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/** One box for everything: type to find, tap to add or remove; paste or dictate a list to add it all. */
function PantrySearch({ have, onToggle, onAdd }: { have: Set<string>; onToggle: (id: string) => void; onAdd: (ids: string[]) => void }) {
  const [q, setQ] = useState('');
  const [note, setNote] = useState<{ added: string[]; had: number; unknown: string[] } | null>(null);
  const text = q.trim();
  const parsed = useMemo(() => parseIngredients(q), [q]);
  const isList = parsed.ids.length > 1 || /[,;]/.test(q);
  const custom = useMemo(() => [...have].filter((id) => id.startsWith(CUSTOM)), [have]);
  const hits = !isList && text ? searchIngredients(text, custom) : [];
  const fresh = parsed.ids.filter((id) => !have.has(id));

  const addList = () => {
    onAdd(fresh);
    setNote({ added: fresh, had: parsed.ids.length - fresh.length, unknown: parsed.unknown });
    setQ('');
  };
  const addOwn = (names: string[]) => {
    const ids = names.map(ownId);
    onAdd(ids);
    setNote((n) => ({ added: [...(n?.added ?? []), ...ids], had: n?.had ?? 0, unknown: [] }));
    setQ('');
  };
  const pick = (id: string) => {
    onToggle(id);
    setNote(null);
    setQ('');
  };
  // Enter only ever adds: a list, one recognised item, or the top suggestion.
  const submit = () => {
    if (!text) return;
    if (parsed.ids.length) addList();
    else if (hits[0] && !have.has(hits[0])) pick(hits[0]);
  };

  return (
    <div className="pantry-search">
      <input
        className="search"
        type="search"
        value={q}
        placeholder="Add, remove or paste ingredients"
        aria-label="Add, remove or paste ingredients"
        enterKeyHint="done"
        autoComplete="off"
        onChange={(e) => {
          setQ(e.target.value);
          setNote(null);
        }}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
        onPaste={(e) => {
          // Text boxes drop line breaks, so a pasted column would run together. Keep each line as its own item.
          const t = e.clipboardData.getData('text');
          if (!/[\r\n]/.test(t)) return;
          e.preventDefault();
          const el = e.currentTarget;
          const list = t.split(/\s*[\r\n]+\s*/).filter(Boolean).join(', ');
          setQ(q.slice(0, el.selectionStart ?? q.length) + list + q.slice(el.selectionEnd ?? q.length));
          setNote(null);
        }}
      />

      {isList && text && (
        <div className="card list-preview">
          <p>
            {fresh.length ? (
              <>
                Add <b>{fresh.length}</b>: {fresh.map(ingredientName).join(', ')}
              </>
            ) : parsed.ids.length ? (
              'All of these are already in your pantry.'
            ) : (
              'No ingredients found yet.'
            )}
          </p>
          {parsed.unknown.length > 0 && <p className="muted small">Not found: {parsed.unknown.join(', ')}</p>}
          <button className="btn primary wide" onClick={addList} disabled={!fresh.length}>
            Add {fresh.length} ingredient{fresh.length === 1 ? '' : 's'}
          </button>
        </div>
      )}

      {hits.length > 0 && (
        <ul className="suggest">
          {hits.map((id) => {
            const on = have.has(id);
            return (
              <li key={id}>
                <button className={on ? 'on' : ''} aria-pressed={on} onClick={() => pick(id)}>
                  <span className="s-mark" aria-hidden="true">
                    {on ? '✓' : '+'}
                  </span>
                  <span className="s-name">{ingredientName(id)}</span>
                  <span className="s-aisle">{on ? 'tap to remove' : (INGREDIENT_BY_ID.get(id)?.aisle ?? OWN_AISLE)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {!isList && text.length > 1 && hits.length === 0 && (
        <button className="btn ghost wide own-btn" onClick={() => addOwn([text])}>
          + Add “{text}” as my own item
        </button>
      )}

      {note && (
        <p className="hint pantry-note" role="status">
          {note.added.length ? `Added ${note.added.length}: ${note.added.map(ingredientName).join(', ')}.` : 'Nothing new to add.'}
          {note.had ? ` ${note.had} already in your pantry.` : ''}
          {note.unknown.length > 0 && (
            <>
              {' '}
              Not found: {note.unknown.join(', ')}.{' '}
              <button className="link-btn" onClick={() => addOwn(note.unknown)}>
                Add as my own
              </button>
            </>
          )}
        </p>
      )}
    </div>
  );
}

/** Everything at home, by aisle. Each row: recipes that use it, put it on the grocery list, or take it out. */
function MyPantry({ onClose, goIdeas, findRecipes }: { onClose: () => void; goIdeas: () => void; findRecipes: (id: string) => void }) {
  const [pantry, setPantry] = usePantry();
  const [extras, setExtras] = useGroceryExtras();
  const [msg, setMsg] = useState<{ text: string; undo?: () => void } | null>(null);
  const timer = useRef(0);
  const have = useMemo(() => new Set(pantry), [pantry]);
  const listed = new Set(extras.map((x) => x.id));
  useEffect(() => () => clearTimeout(timer.current), []);

  const say = (text: string, undo?: () => void) => {
    setMsg({ text, undo });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 4000);
  };
  const toggle = (id: string) => setPantry((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const add = (ids: string[]) => setPantry((prev) => [...prev, ...ids.filter((id) => !prev.includes(id))]);
  const remove = (id: string) => {
    setPantry((prev) => prev.filter((x) => x !== id));
    say(`Removed ${ingredientName(id)}`, () => add([id]));
  };
  const toggleList = (id: string) => {
    const name = ingredientName(id);
    if (listed.has(id)) {
      setExtras((prev) => prev.filter((x) => x.id !== id));
      say(`Took ${name} off the grocery list`);
    } else {
      setExtras((prev) => [...prev, { id, name }]);
      say(`Added ${name} to the grocery list (Prep, Groceries)`);
    }
  };

  const groups: [string, string[]][] = [];
  for (const a of AISLES) {
    const ids = BY_AISLE.get(a)!.filter((i) => have.has(i.id)).map((i) => i.id);
    if (ids.length) groups.push([a, ids.sort(byName)]);
  }
  const own = pantry.filter((id) => id.startsWith(CUSTOM)).sort(byName);
  if (own.length) groups.push([OWN_AISLE, own]);

  return (
    <Sheet
      title="My pantry"
      onClose={onClose}
      footer={
        <div className="row">
          <button className="btn" onClick={onClose}>
            Add more
          </button>
          <button
            className="btn primary"
            onClick={() => {
              onClose();
              goIdeas();
            }}
          >
            See recipes
          </button>
        </div>
      }
    >
      {msg && (
        <div className="toast" role="status">
          <span>{msg.text}</span>
          {msg.undo && (
            <button
              onClick={() => {
                msg.undo!();
                setMsg(null);
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
      <p className="muted">
        You have <b>{pantry.length}</b> ingredient{pantry.length === 1 ? '' : 's'}.
      </p>
      <PantrySearch have={have} onToggle={toggle} onAdd={add} />
      {groups.map(([aisle, ids]) => (
        <section key={aisle} className="mine-aisle">
          <h3 className="mine-head">
            <span className="px-slot small">
              <Icon name={AISLE_ICON[aisle] ?? 'scroll'} size={20} />
            </span>
            {aisle}
          </h3>
          <ul className="mine-list">
            {ids.map((id) => {
              const name = ingredientName(id);
              const canFind = IN_RECIPES.has(id);
              return (
                <li key={id}>
                  <span className="mine-name">{name}</span>
                  <button
                    className="icon-btn act"
                    disabled={!canFind}
                    aria-label={canFind ? `Recipes with ${name}` : `No recipes use ${name} yet`}
                    onClick={() => {
                      onClose();
                      findRecipes(id);
                    }}
                  >
                    <Icon name="search" size={18} />
                  </button>
                  <button className="icon-btn act" aria-pressed={listed.has(id)} aria-label={`${name} on the grocery list`} onClick={() => toggleList(id)}>
                    <Icon name="cart" size={20} />
                  </button>
                  <button className="icon-btn act" aria-label={`Remove ${name}`} onClick={() => remove(id)}>
                    <Icon name="trash" size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {pantry.length > 0 && (
        <button
          className="btn ghost danger wide"
          onClick={() => {
            if (confirm(`Clear all ${pantry.length} ingredients from your pantry?`)) setPantry(() => []);
          }}
        >
          Clear pantry
        </button>
      )}
    </Sheet>
  );
}
