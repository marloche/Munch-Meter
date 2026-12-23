// "What can I make?" Matches recipes against the pantry, Supercook-style, and reads typed, pasted or dictated lists.
import { ALIASES, GROUP_BY_ID, GROUP_OF, GROUP_STAND_IN, INGREDIENTS, INGREDIENT_BY_ID, slug } from '../data/pantry';
import type { LibraryRecipe } from '../data/library';

export interface Match {
  /** Required ingredient groups the recipe needs. */
  need: number;
  have: number;
  /** Names of required groups not in the pantry. */
  missing: string[];
}

/** Optional ingredients never count against a recipe. Foods outside any group count as missing. */
export function matchRecipe(r: Pick<LibraryRecipe, 'items'>, pantry: Set<string>): Match {
  const groups = new Set<string>();
  const ungrouped: string[] = [];
  for (const it of r.items) {
    if ('optional' in it && it.optional) continue;
    const g = GROUP_OF.get(it.foodId);
    if (g) groups.add(g);
    else ungrouped.push(it.foodId);
  }
  const missing = [...groups].filter((g) => !pantry.has(g)).map((g) => GROUP_BY_ID.get(g)!.name);
  return { need: groups.size + ungrouped.length, have: groups.size - missing.length, missing: [...missing, ...ungrouped.map(() => 'another item')] };
}

/** Ready to cook first, then fewest missing, then the most of my pantry used. */
export function rankByPantry<T extends { match: Match }>(list: T[]): T[] {
  return [...list].sort((a, b) => a.match.missing.length - b.match.missing.length || b.match.have - a.match.have);
}

/** Does the recipe use this match group at all (optional items too)? */
export const usesGroup = (r: Pick<LibraryRecipe, 'items'>, group: string) => r.items.some((it) => GROUP_OF.get(it.foodId) === group);

/** My own pantry items (not in the catalog) are saved as "c:<name>". */
export const CUSTOM = 'c:';

export const ingredientName = (id: string) => INGREDIENT_BY_ID.get(id)?.name ?? (id.startsWith(CUSTOM) ? id.slice(CUSTOM.length) : id);

/** The match groups my pantry covers: each ingredient counts for the group it stands in for. */
export function coveredGroups(pantry: Iterable<string>): Set<string> {
  const groups = new Set<string>();
  for (const id of pantry) {
    const g = INGREDIENT_BY_ID.get(id)?.covers;
    if (g) groups.add(g);
  }
  return groups;
}

/** Older versions saved match-group ids ("chicken"). Swap each for its stand-in ingredient ("chicken-breast"); drop what's unknown. */
export function upgradePantry(ids: string[]): string[] {
  const out: string[] = [];
  for (const id of ids) {
    const next = INGREDIENT_BY_ID.has(id) || id.startsWith(CUSTOM) ? id : GROUP_STAND_IN.get(id);
    if (next && !out.includes(next)) out.push(next);
  }
  return out;
}

// ---------- Reading what I type ----------

/** "berries" -> "berry", "tomatoes" -> "tomato", "eggs" -> "egg". Both sides of a lookup go through this, so odd cases still match. */
export function singular(w: string): string {
  if (w.length <= 3) return w;
  if (w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (/(ch|sh|x|ss|o)es$/.test(w)) return w.slice(0, -2);
  if (/[^su]s$/.test(w)) return w.slice(0, -1);
  return w;
}

/** Plain lower-case words: accents, "&" and punctuation evened out. */
const words = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(' ')
    .filter(Boolean);

/** The lookup key for a name: its words, each made singular. */
export const norm = (s: string) => words(s).map(singular).join(' ');

/** Key -> ingredient id, for names and aliases. Names win over aliases. */
const INDEX = new Map<string, string>();
for (const [alias, name] of Object.entries(ALIASES)) INDEX.set(norm(alias), slug(name));
for (const i of INGREDIENTS) INDEX.set(norm(i.name), i.id);
const KEYS: [string, string][] = [
  ...INGREDIENTS.map((i): [string, string] => [i.id, norm(i.name)]),
  ...Object.entries(ALIASES).map(([alias, name]): [string, string] => [slug(name), norm(alias)]),
];

/** The catalog id for a name typed exactly (plurals and aliases allowed), if there is one. */
export const findIngredient = (name: string) => INDEX.get(norm(name));

/** Suggestions while typing: exact, then starts-with, then a later word starts with it, then anywhere. */
export function searchIngredients(q: string, custom: string[] = [], limit = 8): string[] {
  const k = norm(q);
  if (!k) return [];
  const scored: [number, number, string][] = [];
  const consider = (id: string, key: string, order: number) => {
    const s = key === k ? 0 : key.startsWith(k) ? 1 : key.includes(` ${k}`) ? 2 : key.includes(k) ? 3 : -1;
    if (s >= 0) scored.push([s, order, id]);
  };
  KEYS.forEach(([id, key], i) => consider(id, key, i));
  custom.forEach((id, i) => consider(id, norm(id.slice(CUSTOM.length)), KEYS.length + i));
  scored.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return [...new Set(scored.map((x) => x[2]))].slice(0, limit);
}

// Filler when people list things out loud ("a dozen eggs and 2 cans of black beans").
const STOP = new Set(['and', 'or', 'a', 'an', 'the', 'some', 'of', 'with', 'plus', 'also', 'i', 'have', 'got', 'my', 'in', 'fresh', 'dozen', 'bag', 'can', 'box', 'jar', 'bottle', 'pack', 'lb', 'lbs', 'pound', 'oz', 'ounce', 'kg', 'gallon', 'cup', 'tbsp', 'tsp', 'bunch', 'head', 'half', 'whole', 'large', 'small', 'big', 'need', 'add', 'more']);
// Every kitchen has these, so recipes assume them. Checked as typed, so "peppers" still finds bell pepper.
const ASSUMED = new Set(['salt', 'pepper', 'black pepper', 'water', 'salt and pepper', 'ice']);

export interface Parsed {
  /** Catalog ids found, in the order they came. */
  ids: string[];
  /** Single words read as the most common item that ends with them ("beans" -> black beans). */
  guessed: [string, string][];
  /** Words or phrases with no match. */
  unknown: string[];
}

/** One word -> the first item (in shop order) whose name ends with it: "beans" -> black beans, "noodles" -> egg noodle. */
function guess(w: string): string | undefined {
  for (const [id, key] of KEYS) if (key.endsWith(` ${w}`)) return id;
  return undefined;
}

/**
 * A typed, pasted or dictated list -> catalog items. Commas, semicolons and new lines split it;
 * inside each piece the longest names win, so "chicken breast and half & half" finds both.
 */
export function parseIngredients(text: string): Parsed {
  const ids: string[] = [];
  const guessed: [string, string][] = [];
  const unknown: string[] = [];
  const add = (id: string) => {
    if (!ids.includes(id)) ids.push(id);
  };
  for (const part of text.split(/[,;\n\r•|]+/)) {
    const raw = words(part);
    const keys = raw.map(singular);
    let miss: string[] = [];
    const flush = () => {
      if (miss.length) unknown.push(miss.join(' '));
      miss = [];
    };
    let i = 0;
    while (i < keys.length) {
      let used = 0;
      for (let n = Math.min(5, keys.length - i); n > 0; n--) {
        if (ASSUMED.has(raw.slice(i, i + n).join(' '))) {
          used = n;
          break;
        }
        const id = INDEX.get(keys.slice(i, i + n).join(' '));
        if (id) {
          add(id);
          used = n;
          break;
        }
      }
      if (used) {
        flush();
        i += used;
        continue;
      }
      const w = keys[i];
      if (STOP.has(w) || /^\d+$/.test(w)) {
        flush();
      } else {
        const g = guess(w);
        if (g) {
          flush();
          add(g);
          guessed.push([raw[i], g]);
        } else miss.push(raw[i]);
      }
      i++;
    }
    flush();
  }
  return { ids, guessed, unknown };
}
