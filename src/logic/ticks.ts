// The tick list: my normal day, which meals are done, and what is left to tick.
// Nothing here logs by itself: a meal only counts after a tap.
import { addDays } from './dates';
import { cloneEntries, entryFrom, MEALS, scale, uid, type Entry, type Food, type Meal } from './foods';
import type { PlanItem, Recipe } from './recipes';

/** What I normally eat. Entries are templates: logging one makes a fresh copy. */
export interface NormalDay {
  /** The day I set it up. Days before this are never asked about. */
  since: string;
  meals: Record<Meal, Entry[]>;
}

/** Meals I skipped, per day. "Not eaten" is different from "not logged yet". */
export type Skips = Record<string, Meal[]>;

const BREAKFAST = /\b(egg|bread|toast|oat|oats|oatmeal|cereal|bagel|yogurt|pancakes?|waffles?|bacon|sausage|banana|milk)\b/i;
const SNACK = /\b(shake|smoothie|bar|bars)\b/i;

/** A first guess from the week's prep plan: batches are lunch and dinner, the rest is spread over 7 days. */
export function normalFromPlan(plan: PlanItem[], recipes: Map<string, Recipe>, foods: Map<string, Food>): NormalDay['meals'] {
  const day: NormalDay['meals'] = { breakfast: [], lunch: [], dinner: [], snacks: [] };
  const batches: Food[] = [];
  for (const p of plan) {
    const food = foods.get(p.foodId);
    if (!food) continue;
    const recipe = p.foodId.startsWith('r:') ? recipes.get(p.foodId.slice(2)) : undefined;
    if (recipe && recipe.yields > 1) {
      batches.push(food);
      continue;
    }
    // Less than about every other day isn't a normal day.
    if (p.amount < 4) continue;
    const meal: Meal = !SNACK.test(food.name) && BREAKFAST.test(food.name) ? 'breakfast' : 'snacks';
    day[meal].push(entryFrom(food, Math.max(1, Math.round(p.amount / 7)), meal));
  }
  if (batches[0]) {
    day.lunch.push(entryFrom(batches[0], 1, 'lunch'));
    day.dinner.push(entryFrom(batches[1] ?? batches[0], 1, 'dinner'));
  }
  return day;
}

/** Today's numbers for a normal meal: follows a recipe I edited, keeps the saved copy of a food that is gone. */
export function freshen(items: Entry[], foods: Map<string, Food>): Entry[] {
  return items.map((e) => {
    const f = e.foodId ? foods.get(e.foodId) : undefined;
    return f ? { ...e, name: f.name, serving: f.serving, ...scale(f, e.servings) } : e;
  });
}

export type MealState = 'open' | 'eaten' | 'skipped';

/** Extras and +100 nudges sit in a meal without ticking it. */
export const mealEntries = (entries: Entry[], meal: Meal) => entries.filter((e) => e.meal === meal && !e.extra);

export function mealState(entries: Entry[], skips: Meal[], meal: Meal): MealState {
  if (mealEntries(entries, meal).length) return 'eaten';
  return skips.includes(meal) ? 'skipped' : 'open';
}

/** Fresh copies of every normal meal that isn't eaten or skipped yet. */
export function restOfDay(normal: NormalDay['meals'], entries: Entry[], skips: Meal[]): Entry[] {
  return MEALS.flatMap(({ id }) => (mealState(entries, skips, id) === 'open' ? cloneEntries(normal[id], id) : []));
}

/** The first meal still open: the one that offers "Ate something else". */
export function nextOpen(entries: Entry[], skips: Meal[]): Meal | null {
  return MEALS.find(({ id }) => mealState(entries, skips, id) === 'open')?.id ?? null;
}

/** Yesterday has nothing in it, and I was already using the tick list. */
export function missedYesterday(normal: NormalDay | null, log: Record<string, Entry[]>, skips: Skips, today: string, seen: string): boolean {
  const day = addDays(today, -1);
  return !!normal && normal.since <= day && seen !== day && !log[day]?.length && !skips[day]?.length;
}

export const SIZES = [
  { label: 'Small', kcal: 400 },
  { label: 'Normal', kcal: 700 },
  { label: 'Big', kcal: 1000 },
];

/** "It was big": calories only, because a size says nothing about protein. */
export function sizeEntry(size: (typeof SIZES)[number], meal: Meal): Entry {
  const what = meal === 'snacks' ? 'snack' : meal;
  return { id: uid(), foodId: null, name: `${size.label} ${what}`, meal, servings: 1, serving: 'quick add', kcal: size.kcal, protein: 0, carbs: 0, fat: 0 };
}

export interface PastMeal {
  key: string;
  /** The newest logged copy, so amounts follow what I eat now. */
  entries: Entry[];
  times: number;
}

const DAYS = 28;
export const mealKey = (entries: Entry[]) => [...new Set(entries.map((e) => e.foodId ?? e.name))].sort().join('|');

/** Other things I had for this meal in the last 28 days, most often first, then newest. */
export function pastMeals(log: Record<string, Entry[]>, date: string, meal: Meal, normal: Entry[], limit = 3): PastMeal[] {
  const seen = new Map<string, PastMeal>();
  const usual = mealKey(normal);
  for (let back = 1; back <= DAYS; back++) {
    const items = mealEntries(log[addDays(date, -back)] ?? [], meal);
    // Bare sizes are already one tap above this list.
    if (!items.some((e) => e.foodId)) continue;
    const key = mealKey(items);
    const had = seen.get(key);
    if (had) had.times++;
    else if (key !== usual) seen.set(key, { key, entries: items, times: 1 });
  }
  return [...seen.values()].sort((a, b) => b.times - a.times).slice(0, limit);
}

/** "Egg, large" is just "Egg" on a tick row. Only built-in foods are named that way. */
const short = (e: Entry) => (e.foodId?.startsWith('s:') ? e.name.replace(/,.*| \(.*/, '') : e.name);
/** "3 × Egg, 2 × Bread". */
export const foodsLine = (items: Entry[]) => items.map((e) => (e.servings === 1 ? short(e) : `${Math.round(e.servings * 100) / 100} × ${short(e)}`)).join(', ');
