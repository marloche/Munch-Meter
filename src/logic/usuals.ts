// Usual meals: what I keep logging for a meal, ready to log again in one tap.
import { addDays } from './dates';
import type { Entry, Meal } from './foods';

export interface Usual {
  key: string;
  /** The newest logged copy, so amounts follow what I eat now. */
  entries: Entry[];
  times: number;
}

const DAYS = 28;

/**
 * The same set of foods logged for this meal on 2 or more of the last 28 days, most often first.
 * If no full set repeats, the foods that show up on at least 3 days and half the time.
 */
export function usualMeals(log: Record<string, Entry[]>, date: string, meal: Meal, limit = 2): Usual[] {
  const sets = new Map<string, Usual>();
  const single = new Map<string, Usual>();
  let logged = 0;
  for (let back = 1; back <= DAYS; back++) {
    const items = (log[addDays(date, -back)] ?? []).filter((e) => e.meal === meal && e.foodId);
    if (!items.length) continue;
    logged++;
    const bump = (map: Map<string, Usual>, key: string, entries: Entry[]) => {
      const had = map.get(key);
      if (had) had.times++;
      else map.set(key, { key, entries, times: 1 }); // walking back in time: the first seen is the newest
    };
    const ids = [...new Set(items.map((e) => e.foodId!))].sort();
    bump(sets, ids.join('|'), items);
    for (const id of ids) bump(single, id, items.filter((e) => e.foodId === id));
  }
  // Map order is newest first and sort is stable, so ties go to the more recent meal.
  const repeats = [...sets.values()].filter((u) => u.times >= 2).sort((a, b) => b.times - a.times);
  if (repeats.length) return repeats.slice(0, limit);
  const core = [...single.values()].filter((u) => u.times >= 3 && u.times * 2 >= logged);
  if (!core.length) return [];
  return [{ key: core.map((u) => u.key).sort().join('|'), entries: core.flatMap((u) => u.entries), times: Math.min(...core.map((u) => u.times)) }];
}
