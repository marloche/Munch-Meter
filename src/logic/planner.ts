// Auto day planner: picks one dish per meal slot and scales servings so the day lands on the calorie target
// without falling short on protein. A small random search; fast enough to run on every tap.
import type { Food, Meal } from './foods';

export interface Candidate {
  food: Food;
  slot: Meal;
}

export interface PlannedMeal {
  slot: Meal;
  foodId: string;
  servings: number;
}

export interface PlanGoal {
  kcal: number;
  protein: number;
}

const STEP = 0.25;
const MIN = 0.5;
const MAX = 2.5;

/** Slots to fill, given which meals already have food logged. Two snacks on big days. */
export function openSlots(filled: Set<Meal>, kcalLeft: number): Meal[] {
  const slots: Meal[] = (['breakfast', 'lunch', 'dinner'] as Meal[]).filter((m) => !filled.has(m));
  slots.push('snacks');
  if (kcalLeft > 2000) slots.push('snacks');
  return slots;
}

/** How far a set of picks is from the goal. Lower is better. Missing protein costs more than a few kcal. */
export function score(picks: { food: Food; servings: number }[], goal: PlanGoal): number {
  const kcal = picks.reduce((s, p) => s + p.food.kcal * p.servings, 0);
  const protein = picks.reduce((s, p) => s + p.food.protein * p.servings, 0);
  const kcalErr = Math.abs(kcal - goal.kcal) / Math.max(1, goal.kcal);
  const proteinShort = Math.max(0, goal.protein - protein) / Math.max(1, goal.protein);
  const oddServings = picks.reduce((s, p) => s + Math.abs(p.servings - 1), 0) / Math.max(1, picks.length);
  return kcalErr * 4 + proteinShort * 3 + oddServings * 0.15;
}

const snap = (n: number) => Math.min(MAX, Math.max(MIN, Math.round(n / STEP) * STEP));

/**
 * Scale servings toward the calorie goal: first all together, then nudge one at a time while it helps.
 * `fixed` holds servings that must not change (meals kept through a shuffle).
 */
export function fitServings(foods: Food[], goal: PlanGoal, fixed: (number | null)[] = []): number[] {
  const fixedKcal = foods.reduce((s, f, i) => s + (fixed[i] != null ? f.kcal * fixed[i]! : 0), 0);
  const base = foods.reduce((s, f, i) => s + (fixed[i] != null ? 0 : f.kcal), 0);
  const start = snap(base > 0 ? (goal.kcal - fixedKcal) / base : 1);
  let servings = foods.map((_, i) => fixed[i] ?? start);
  let best = score(foods.map((food, i) => ({ food, servings: servings[i] })), goal);
  for (let round = 0; round < 6; round++) {
    let improved = false;
    for (let i = 0; i < foods.length; i++) {
      if (fixed[i] != null) continue;
      for (const d of [STEP, -STEP]) {
        const next = [...servings];
        next[i] = snap(next[i] + d);
        const s = score(foods.map((food, j) => ({ food, servings: next[j] })), goal);
        if (s < best - 1e-9) {
          best = s;
          servings = next;
          improved = true;
        }
      }
    }
    if (!improved) break;
  }
  return servings;
}

/**
 * Builds a day. `keep` pins meals by index (for "shuffle this one"); `avoid` keeps a slot from repeating what it had.
 * `rng` is injectable so tests are repeatable.
 */
export function planDay(
  candidates: Candidate[],
  slots: Meal[],
  goal: PlanGoal,
  opts: { rng?: () => number; tries?: number; keep?: (PlannedMeal | null)[]; avoid?: (string | null)[] } = {},
): PlannedMeal[] {
  const rng = opts.rng ?? Math.random;
  const tries = opts.tries ?? 250;
  const bySlot = new Map<Meal, Candidate[]>();
  for (const c of candidates) bySlot.set(c.slot, [...(bySlot.get(c.slot) ?? []), c]);
  const foodById = new Map(candidates.map((c) => [c.food.id, c.food]));
  const usable = slots.map((s, i) => (opts.keep?.[i] ? s : (bySlot.get(s) ?? []).length ? s : null));

  let best: { picks: PlannedMeal[]; s: number } | null = null;
  for (let t = 0; t < tries; t++) {
    const chosen: Food[] = [];
    const chosenSlots: Meal[] = [];
    const fixed: (number | null)[] = [];
    const used = new Set<string>();
    usable.forEach((slot, i) => {
      if (!slot) return;
      const kept = opts.keep?.[i];
      if (kept) {
        const f = foodById.get(kept.foodId);
        if (f) {
          chosen.push(f);
          chosenSlots.push(slot);
          fixed.push(kept.servings);
          used.add(f.id);
        }
        return;
      }
      const pool = (bySlot.get(slot) ?? []).filter((c) => !used.has(c.food.id) && c.food.id !== opts.avoid?.[i]);
      const list = pool.length ? pool : bySlot.get(slot)!;
      const pick = list[Math.floor(rng() * list.length)].food;
      chosen.push(pick);
      chosenSlots.push(slot);
      fixed.push(null);
      used.add(pick.id);
    });
    if (!chosen.length) return [];
    const servings = fitServings(chosen, goal, fixed);
    const s = score(chosen.map((food, i) => ({ food, servings: servings[i] })), goal);
    if (!best || s < best.s) best = { s, picks: chosen.map((f, i) => ({ slot: chosenSlots[i], foodId: f.id, servings: servings[i] })) };
  }
  return best!.picks;
}
