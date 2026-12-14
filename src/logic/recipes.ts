// Recipes (batches for meal prep), the weekly prep plan and the grocery list built from it.
import { G_PER_OZ } from './units';
import { scale, ZERO, type Food, type Totals } from './foods';

export interface RecipeItem {
  foodId: string;
  servings: number;
}

export interface Recipe {
  id: string;
  name: string;
  /** How many servings one batch makes. */
  yields: number;
  items: RecipeItem[];
}

export const recipeFoodId = (r: Recipe) => `r:${r.id}`;

/** Whole-batch nutrition and weight. Unknown foods are skipped. */
export function batchTotals(r: Recipe, foods: Map<string, Food>): Totals & { grams: number } {
  let t = { ...ZERO, grams: 0 };
  for (const it of r.items) {
    const f = foods.get(it.foodId);
    if (!f) continue;
    const s = scale(f, it.servings);
    t = { kcal: t.kcal + s.kcal, protein: t.protein + s.protein, carbs: t.carbs + s.carbs, fat: t.fat + s.fat, grams: t.grams + f.grams * it.servings };
  }
  return t;
}

/** A recipe as a loggable food: one serving = one share of the batch. */
export function recipeToFood(r: Recipe, foods: Map<string, Food>, id = recipeFoodId(r), cat = 'my recipes'): Food {
  const t = batchTotals(r, foods);
  const y = Math.max(1, r.yields);
  return {
    id,
    name: r.name,
    serving: `1 serving (1/${y} batch)`,
    grams: t.grams / y,
    kcal: t.kcal / y,
    protein: t.protein / y,
    carbs: t.carbs / y,
    fat: t.fat / y,
    source: 'recipe',
    cat,
  };
}

/** One line of the prep plan: a recipe (batches) or a single food (servings). */
export interface PlanItem {
  id: string;
  foodId: string;
  /** Batches for recipes, servings for foods. */
  amount: number;
}

export interface GroceryLine {
  foodId: string;
  name: string;
  serving: string;
  servings: number;
  grams: number;
  /** What to buy: cooked meat shrinks ~25%, so raw weight is cooked / 0.75. */
  buyGrams: number;
}

/** Cooked meat and fish lose about a quarter of their weight. */
export const RAW_FACTOR = 1 / 0.75;
const boughtRaw = (f: Food) => f.cat === 'protein' && /\bcooked\b/i.test(f.name);

/** Expands recipes into their ingredients and adds up each food across the plan. */
export function groceryList(plan: PlanItem[], recipes: Map<string, Recipe>, foods: Map<string, Food>): GroceryLine[] {
  const lines = new Map<string, GroceryLine>();
  const add = (foodId: string, servings: number) => {
    const f = foods.get(foodId);
    if (!f || servings <= 0) return;
    const line = lines.get(foodId) ?? { foodId, name: f.name, serving: f.serving, servings: 0, grams: 0, buyGrams: 0 };
    line.servings += servings;
    line.grams += f.grams * servings;
    line.buyGrams += f.grams * servings * (boughtRaw(f) ? RAW_FACTOR : 1);
    lines.set(foodId, line);
  };
  for (const p of plan) {
    const r = p.foodId.startsWith('r:') ? recipes.get(p.foodId.slice(2)) : undefined;
    if (r) for (const it of r.items) add(it.foodId, it.servings * p.amount);
    else add(p.foodId, p.amount);
  }
  return [...lines.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Plan nutrition for the whole week. Recipe amounts are batches. */
export function planTotals(plan: PlanItem[], recipes: Map<string, Recipe>, foods: Map<string, Food>): Totals {
  let t = ZERO;
  for (const p of plan) {
    const r = p.foodId.startsWith('r:') ? recipes.get(p.foodId.slice(2)) : undefined;
    const s = r ? scale(batchTotals(r, foods), p.amount) : foods.get(p.foodId) ? scale(foods.get(p.foodId)!, p.amount) : ZERO;
    t = { kcal: t.kcal + s.kcal, protein: t.protein + s.protein, carbs: t.carbs + s.carbs, fat: t.fat + s.fat };
  }
  return t;
}

/** What one package costs and how much it holds, entered once per food. */
export interface Price {
  price: number;
  packOz: number;
}

/** Packages to buy and their cost; null when no price is set for the food. */
export function lineCost(line: GroceryLine, price: Price | undefined): { packs: number; cost: number } | null {
  if (!price || price.packOz <= 0) return null;
  const packs = Math.max(1, Math.ceil(line.buyGrams / (price.packOz * G_PER_OZ) - 1e-9));
  return { packs, cost: packs * price.price };
}
