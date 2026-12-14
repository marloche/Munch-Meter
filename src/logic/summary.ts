// Last-7-days summary for the Today screen.
import { addDays } from './dates';
import { totals, type Entry } from './foods';

export interface WeekSummary {
  daysLogged: number;
  avgKcal: number;
  avgProtein: number;
  /** Days that reached at least 90% of the calorie target. */
  daysHit: number;
}

/** The 7 days before today (today is still in progress). Averages only count days with something logged. */
export function weekSummary(log: Record<string, Entry[]>, today: string, kcalTarget: number): WeekSummary {
  let days = 0;
  let kcal = 0;
  let protein = 0;
  let hit = 0;
  for (let i = 1; i <= 7; i++) {
    const entries = log[addDays(today, -i)];
    if (!entries?.length) continue;
    const t = totals(entries);
    days++;
    kcal += t.kcal;
    protein += t.protein;
    if (t.kcal >= kcalTarget * 0.9) hit++;
  }
  return { daysLogged: days, avgKcal: days ? kcal / days : 0, avgProtein: days ? protein / days : 0, daysHit: hit };
}
