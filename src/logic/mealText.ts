// Reads a meal the way I'd say it: "3 eggs, 2 toast and a cup of rice" -> foods with servings.
// All on the phone. A phrase with any word it can't place comes back as not found, never as a half guess.
import { DISH_WORDS } from '../data/dishes';
import { MEAL_WORDS } from '../data/mealWords';
import type { Food } from './foods';
import { singular } from './pantry';
import { G_PER_OZ, KG_PER_LB } from './units';

export interface MealItem {
  /** What I typed for this item. */
  raw: string;
  /** The food words alone, as a lookup key. Remembering a hand-picked food uses this. */
  phrase: string;
  /** The food words as typed, for the search box. */
  name: string;
  /** Null when nothing matched. */
  food: Food | null;
  servings: number;
  /** The amount is assumed, not said (or was said in a unit this food can't convert). */
  check: boolean;
  /** Not found, but every word is a food I know: one dish ("orange chicken"), or a list that needs commas. */
  joined?: boolean;
}

const NUMBERS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, couple: 2, dozen: 12, half: 0.5, quarter: 0.25 };
const UNIT_ALIAS: Record<string, string> = { ounce: 'oz', pound: 'lb', lbs: 'lb', gram: 'g', gm: 'g', kilo: 'kg', tablespoon: 'tbsp', tbs: 'tbsp', teaspoon: 'tsp', milliliter: 'ml', strip: 'slice', pc: 'piece', pack: 'package', packet: 'package' };
const MASS: Record<string, number> = { oz: G_PER_OZ, lb: KG_PER_LB * 1000, g: 1, kg: 1000 };
/** In teaspoons. */
const VOLUME: Record<string, number> = { tsp: 1, tbsp: 3, 'fl oz': 6, cup: 48, ml: 1 / 4.92892 };
const COUNTED = new Set(['slice', 'piece', 'link', 'can', 'bottle', 'bar', 'container', 'package', 'stick', 'scoop', 'order', 'serving', 'glass', 'bowl', 'plate', 'handful', 'bag', 'shot']);
const isUnit = (w: string) => w in MASS || w in VOLUME || COUNTED.has(w);

const BREAK = new Set(['and', 'with', 'plus', 'then', 'on', 'also']);
const FILLER = new Set(['of', 'the', 'some', 'my', 'i', 'had', 'ate', 'have', 'just', 'x', 'for', 'was', 'today', 'about', 'around', 'like', 'um', 'uh', 'more', 'maybe']);
/** Skipped in "for lunch I had" and "lunch: 2 eggs", but part of the food in "breakfast burrito". */
const MEAL = new Set(['breakfast', 'lunch', 'dinner', 'snack']);
/** How it was made or how big: doesn't change which food it is. Dropped from food names too. */
const DESCRIBE = new Set(['cooked', 'grilled', 'baked', 'scrambled', 'boiled', 'steamed', 'roasted', 'plain', 'canned', 'large', 'medium', 'small', 'big', 'fresh', 'chopped', 'sliced', 'whole']);
/** Dishes whose describing word matters: a grilled cheese is not an ounce of cheese. */
const DISH = new Set(['grilled cheese', 'baked bean', 'baked oat', 'grilled chicken sandwich', 'grilled chicken wrap', 'steamed dumpling']);
/** True when the word at i only describes the food after it. */
const describes = (t: string[], i: number) => DESCRIBE.has(t[i]) && ![2, 3].some((n) => DISH.has([t[i], ...t.slice(i + 1, i + n).map(key)].join(' ')));
/** A typical cooked piece in grams, for "2 chicken breasts". Rough, so always marked to check. */
const PIECE: Record<string, number> = { 's:chicken-breast-cooked': 170, 's:chicken-thigh-cooked-skinless': 113, 's:pork-chop-cooked': 145 };

const FRACTIONS: Record<string, string> = { '½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3' };

/** Lower-case words and numbers. "6oz" -> 6 oz; "2%" and "80/20" stay whole. */
function tokens(s: string): string[] {
  const t = s
    .toLowerCase()
    .replace(/[½¼¾⅓⅔]/g, (c) => ` ${FRACTIONS[c]}`)
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/&/g, ' and ')
    // The burger, not a quarter of something.
    .replace(/\bquarter pounder/g, 'quarterpounder')
    .replace(/\bfl\.? ?oz\b|\bfluid ounces?\b/g, ' floz ');
  return t.match(/\d+%|\d+\/\d+|\d*\.\d+|\d+|[a-z]+/g) ?? [];
}

// "cookie" and "cookies" have to land on the same key.
const key = (w: string) => (w.length > 4 && w.endsWith('ie') ? `${w.slice(0, -2)}y` : singular(w));
const unitOf = (w: string | undefined): string | null => {
  if (!w) return null;
  if (w === 'floz') return 'fl oz';
  const k = w === 'glasses' ? 'glass' : singular(w);
  const u = UNIT_ALIAS[w] ?? UNIT_ALIAS[k] ?? k;
  return isUnit(u) ? u : null;
};

function numberAt(w: string | undefined): number | null {
  if (!w) return null;
  if (/^\d*\.?\d+$/.test(w)) return Number(w);
  const f = /^(\d+)\/(\d+)$/.exec(w);
  // 80/20 and 93/7 are ground meat, not amounts.
  if (f) return Number(f[1]) < Number(f[2]) ? Number(f[1]) / Number(f[2]) : null;
  return NUMBERS[w] ?? (w === 'quarters' ? 0.25 : null);
}

/** An amount starting at i: "3", "1 1/2", "half a", "two and a half", "a couple of", "three quarters". */
function readAmount(t: string[], i: number): { n: number; next: number } | null {
  let n = numberAt(t[i]);
  if (n === null) return null;
  let at = i + 1;
  const article = t[i] === 'a' || t[i] === 'an';
  for (;;) {
    const w = t[at];
    if (n < 1 && (w === 'a' || w === 'an')) at++;
    else if (w === 'dozen') (n *= 12), at++;
    else if (w === 'quarters') (n *= 0.25), at++;
    else if (article && at === i + 1 && (w === 'half' || w === 'quarter' || w === 'couple')) (n = NUMBERS[w]), at++;
    else if (Number.isInteger(n) && !article && /^\d+\/\d+$/.test(w ?? '') && numberAt(w) !== null) (n += numberAt(w)!), at++;
    else if (Number.isInteger(n) && w === 'and' && t[at + 1] === 'a' && (t[at + 2] === 'half' || t[at + 2] === 'quarter')) (n += NUMBERS[t[at + 2]]), (at += 3);
    else break;
  }
  return n > 0 ? { n, next: at } : null;
}

/** "1/2 cup" -> 0.5 cup; "2 slices" -> 2 slice; "12 fl oz" -> 12 fl oz. */
function readServing(s: string): { n: number; unit: string } {
  const t = tokens(s.replace(/\(.*?\)/g, ''));
  const a = readAmount(t, 0);
  const word = t[a?.next ?? 0];
  return { n: a?.n ?? 1, unit: unitOf(word) ?? (word ? key(word) : 'serving') };
}

/** How many of the food's servings an amount is. `check` when it had to assume. */
export function toServings(food: Food, n: number | null, unit: string | null, usual?: number): { servings: number; check: boolean } {
  const s = readServing(food.serving);
  const measured = s.unit in MASS || (s.unit in VOLUME && s.unit !== 'fl oz');
  // "A pizza" is not one slice.
  const pizza = !unit && /pizza/i.test(food.name);
  // One banana or one can is a safe reading; one cup of rice or 2 cookies is only a starting point.
  if (n === null) return usual ? { servings: usual, check: false } : { servings: 1, check: measured || pizza || (s.n !== 1 && s.unit !== 'fl oz') };
  if (unit === 'serving') return { servings: n, check: false };
  // "8 pieces of sushi" when a serving is "1 roll (6 pieces)".
  const pieces = unit === 'piece' && /\((\d+) pieces\)/.exec(food.serving);
  if (pieces) return { servings: n / Number(pieces[1]), check: false };
  if (unit === s.unit) return { servings: n / s.n, check: false };
  if (unit && unit in MASS) {
    // "12 oz coke" means fluid ounces.
    if (unit === 'oz' && s.unit === 'fl oz') return { servings: n / s.n, check: false };
    if (food.grams > 0) return { servings: (n * MASS[unit]) / food.grams, check: false };
  }
  if (unit && unit in VOLUME && s.unit in VOLUME) return { servings: (n * VOLUME[unit]) / (s.n * VOLUME[s.unit]), check: false };
  if (unit === 'glass' && s.unit in VOLUME) return { servings: (n * VOLUME.cup) / (s.n * VOLUME[s.unit]), check: true };
  if (!unit || unit === 'piece') {
    if (PIECE[food.id]) return { servings: (n * PIECE[food.id]) / food.grams, check: true };
    if (s.unit === 'fl oz') return { servings: n, check: false };
    if (!measured) return { servings: n / s.n, check: pizza };
    // "10 almonds" must not become 10 ounces: start at one serving and ask.
    return { servings: 1, check: true };
  }
  if (s.unit === 'fl oz' && (unit === 'can' || unit === 'bottle')) return { servings: n, check: false };
  return { servings: 1, check: true };
}

const nameKeys = (s: string) =>
  tokens(s.replace(/\(.*?\)/g, ' '))
    .filter((w, i, all) => !FILLER.has(w) && (w === 'whole' || !describes(all, i)))
    .map(key);

type Lookup = (words: string[]) => Food | null;

function buildLookup(foods: Food[], learned: Record<string, string>): Lookup {
  const byId = new Map(foods.map((f) => [f.id, f]));
  const byName = new Map(foods.map((f) => [f.name, f]));
  const exact = new Map<string, Food>();
  // Later wins: everyday words, then full names, then my own foods, then what I picked by hand.
  for (const [w, name] of [...Object.entries(DISH_WORDS), ...Object.entries(MEAL_WORDS)]) if (byName.has(name)) exact.set(tokens(w).map(key).join(' '), byName.get(name)!);
  const rows = foods.map((f) => ({ f, words: nameKeys(f.name) }));
  const own = (f: Food) => f.source === 'custom' || f.source === 'off' || f.id.startsWith('r:');
  for (const mine of [false, true])
    for (const { f, words } of rows) {
      const k = words.join(' ');
      if (own(f) === mine && k && (mine || !exact.has(k))) exact.set(k, f);
    }
  for (const [phrase, id] of Object.entries(learned)) if (byId.has(id)) exact.set(phrase, byId.get(id)!);

  return (words) => {
    const hit = exact.get(words.join(' '));
    if (hit || words.includes('and') || words.includes('with')) return hit ?? null;
    let best: Food | null = null;
    let top = 0;
    for (const { f, words: name } of rows) {
      if (!words.every((w) => name.includes(w))) continue;
      const cover = words.length / name.length;
      // Half a name is a guess: "french" is not French fries. Recipes and dishes need nearly all of it, or "chicken rice" would log chicken fried rice.
      if ((f.source === 'recipe' || f.id.startsWith('u:') ? cover > 0.75 : cover > 0.5) && cover > top) (best = f), (top = cover);
    }
    return best;
  };
}

export interface MealOptions {
  /** Servings last logged per food id: used when I don't say an amount. */
  usual?: Record<string, number>;
  /** Phrase -> food id, from foods I picked by hand before. */
  learned?: Record<string, string>;
}

export function mealParser(foods: Food[], { usual = {}, learned = {} }: MealOptions = {}): (text: string) => MealItem[] {
  const find = buildLookup(foods, learned);

  return (text) => {
    const out: (MealItem & { said: boolean })[] = [];
    const amend = (n: number, unit: string | null, raw: string) => {
      const last = out[out.length - 1];
      if (!last?.food || last.said) return false;
      Object.assign(last, toServings(last.food, n, unit), { said: true, raw: `${last.raw} ${raw}` });
      return true;
    };

    for (const part of text.split(/[,;\n\r•|+]+|\.(?=\s|$)/)) {
      const t = tokens(part);
      /** Words that say nothing about which food it is. */
      const aside = (j: number) => {
        const w = t[j];
        const next = key(t[j + 1] ?? '');
        if (FILLER.has(w)) return true;
        if (MEAL.has(w) && t[j - 1] !== 'fruit') return t[j - 1] === 'for' || !next || FILLER.has(t[j + 1]) || numberAt(t[j + 1]) !== null;
        // "whole milk" is a name; "a whole avocado" is not.
        if (w === 'whole') return !find(['whole', next]);
        return describes(t, j);
      };
      let i = 0;
      while (i < t.length) {
        if (BREAK.has(t[i]) || aside(i)) {
          i++;
          continue;
        }
        const from = i;
        const amount = readAmount(t, i);
        if (amount) i = amount.next;
        while (i < t.length && aside(i)) i++;
        // "a slice of", "half a cup of". Without an amount only a leading unit counts: "handful of almonds".
        let unit = unitOf(t[i]);
        let n = amount?.n ?? null;
        // "two 8 oz steaks" is 16 oz.
        const each = amount && !unit ? readAmount(t, i) : null;
        if (each && unitOf(t[each.next])) {
          n = amount!.n * each.n;
          unit = unitOf(t[each.next]);
          i = each.next;
        }
        if (unit) {
          i++;
          n ??= 1;
        }

        // The food words: up to the next amount or a joining word, unless a known name runs across it ("mac and cheese").
        const words: string[] = [];
        const typed: string[] = [];
        const foods: { food: Food; plural: boolean }[] = [];
        let missed = false;
        while (i < t.length) {
          if (aside(i)) {
            i++;
            continue;
          }
          let used = 0;
          for (let len = Math.min(6, t.length - i); len > 0 && !used; len--) {
            const run = t.slice(i, i + len).filter((_, k) => !aside(i + k)).map(key);
            const food = run.length && !BREAK.has(t[i]) && !BREAK.has(t[i + len - 1]) ? find(run) : null;
            if (food) {
              const end = t[i + len - 1];
              foods.push({ food, plural: end.endsWith('s') && key(end) !== end });
              words.push(...run);
              typed.push(...t.slice(i, i + len));
              used = len;
            }
          }
          if (used) {
            i += used;
            continue;
          }
          if (BREAK.has(t[i]) || numberAt(t[i]) !== null) break;
          missed = true;
          words.push(key(t[i]));
          typed.push(t[i]);
          i++;
        }

        const raw = t.slice(from, i).join(' ').replace(/floz/g, 'fl oz');
        if (!words.length) {
          // "rice 1 cup", "banana x2": an amount with no food after it belongs to the food before it.
          if (n !== null && !amend(n, unit, raw) && (amount || unit)) out.push({ raw, phrase: '', name: '', food: null, servings: 1, check: true, said: true });
          continue;
        }
        // Two foods with nothing between them are usually one dish: almond milk is not almonds and milk.
        if (missed || foods.length > 1) {
          out.push({ raw, phrase: words.join(' '), name: typed.join(' '), food: null, servings: 1, check: true, joined: !missed, said: true });
          continue;
        }
        const [{ food, plural }] = foods;
        const said = n !== null;
        const amt = toServings(food, n, unit, usual[food.id]);
        // "eggs" with no number is more than one, but how many?
        if (!said && plural && !usual[food.id] && !/s$/.test(food.name.replace(/ \(.*/, ''))) amt.check = true;
        out.push({ raw, phrase: words.join(' '), name: typed.join(' '), food, ...amt, said });
      }
    }
    return out.map(({ said: _, ...item }) => item);
  };
}
