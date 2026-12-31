// Foods, log entries and day totals.

export type FoodSource = 'staple' | 'custom' | 'off' | 'recipe';

/** Nutrition is per one serving. */
export interface Food {
  id: string;
  name: string;
  brand?: string;
  serving: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  source: FoodSource;
  cat?: string;
  barcode?: string;
}

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snacks';
export const MEALS: { id: Meal; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snacks', label: 'Snacks' },
];

/** A logged item. Nutrition is copied in, so editing a food later never rewrites history. */
export interface Entry {
  id: string;
  foodId: string | null;
  name: string;
  meal: Meal;
  servings: number;
  serving: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** On top of the meal: counts for the day, but doesn't tick the meal off. */
  extra?: boolean;
  /** Logged from the daily routine: which meal it ticks, and what that meal was called. */
  step?: { id: string; as: string };
}

export interface Totals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export const ZERO: Totals = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Nutrition for `servings` of a food. */
export function scale(f: Totals, servings: number): Totals {
  return { kcal: f.kcal * servings, protein: f.protein * servings, carbs: f.carbs * servings, fat: f.fat * servings };
}

export function entryFrom(food: Food, servings: number, meal: Meal): Entry {
  return { id: uid(), foodId: food.id, name: food.name, meal, servings, serving: food.serving, ...scale(food, servings) };
}

/** Change an entry's servings; nutrition scales from its own snapshot. */
export function reserve(e: Entry, servings: number): Entry {
  const per = scale(e, 1 / e.servings);
  return { ...e, servings, ...scale(per, servings) };
}

export function totals(entries: Entry[]): Totals {
  return entries.reduce(
    (t, e) => ({ kcal: t.kcal + e.kcal, protein: t.protein + e.protein, carbs: t.carbs + e.carbs, fat: t.fat + e.fat }),
    ZERO,
  );
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Every word of the query must appear; names that start with the query rank first. */
export function searchFoods(foods: Food[], query: string, limit = 50): Food[] {
  const q = norm(query.trim());
  if (!q) return [];
  const words = q.split(/\s+/);
  const scored: { f: Food; s: number }[] = [];
  for (const f of foods) {
    const hay = norm(`${f.name} ${f.brand ?? ''} ${f.cat ?? ''}`);
    if (!words.every((w) => hay.includes(w))) continue;
    const name = norm(f.name);
    const s = (name.startsWith(q) ? 0 : name.includes(q) ? 1 : 2) * 1000 + name.length;
    scored.push({ f, s });
  }
  return scored.sort((a, b) => a.s - b.s).slice(0, limit).map((x) => x.f);
}

/** Most recently logged foods first, one row per food, from the newest days back. */
export function recentFoodIds(log: Record<string, Entry[]>, limit = 30): string[] {
  const seen = new Set<string>();
  const days = Object.keys(log).sort().reverse();
  for (const d of days) {
    for (const e of [...log[d]].reverse()) {
      if (e.foodId && !seen.has(e.foodId)) seen.add(e.foodId);
      if (seen.size >= limit) return [...seen];
    }
  }
  return [...seen];
}

/** Consecutive days with at least one entry, ending today (or yesterday if today is empty so far). */
export function streak(log: Record<string, Entry[]>, today: string, addDays: (k: string, n: number) => string): number {
  let day = log[today]?.length ? today : addDays(today, -1);
  let n = 0;
  while (log[day]?.length) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

/** Days in a row a supplement was ticked, up to `day`. A streak still counts while `day` itself isn't ticked yet. */
export function suppStreak(suppLog: Record<string, string[]>, id: string, day: string, addDays: (k: string, n: number) => string): number {
  let d = suppLog[day]?.includes(id) ? day : addDays(day, -1);
  let n = 0;
  while (suppLog[d]?.includes(id)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Copies of entries with fresh ids (for copying a meal to another day), optionally moved to another meal. */
export function cloneEntries(entries: Entry[], meal?: Meal): Entry[] {
  return entries.map((e) => ({ ...e, id: uid(), ...(meal ? { meal } : {}) }));
}

/** Food ids a meal can be saved from: recipes can't go inside recipes, and quick adds have no food. */
export function savableItems(entries: Entry[]): { foodId: string; servings: number }[] {
  return entries
    .filter((e): e is Entry & { foodId: string } => !!e.foodId && !e.foodId.startsWith('r:') && !e.foodId.startsWith('b:'))
    .map((e) => ({ foodId: e.foodId, servings: e.servings }));
}

/** A "+100 kcal" style entry for when you ate something small and don't care what. Never ticks a meal off. */
export function nudgeEntry(kcal: number, meal: Meal): Entry {
  return { id: uid(), foodId: null, name: `Extra ${kcal} kcal`, meal, servings: 1, serving: 'quick add', kcal, protein: 0, carbs: 0, fat: 0, extra: true };
}
