// Weigh-in trend and the weekly calorie check-in.
import { addDays, diffDays } from './dates';
import { PACE, type Pace } from './targets';

export interface Weigh {
  date: string;
  lb: number;
}

/** Average of weigh-ins in the 7 days ending on `end`. Needs at least `min` weigh-ins, else null. */
export function weekAvg(weights: Weigh[], end: string, min = 3): number | null {
  const start = addDays(end, -6);
  const inWeek = weights.filter((w) => w.date >= start && w.date <= end);
  if (inWeek.length < min) return null;
  return inWeek.reduce((s, w) => s + w.lb, 0) / inWeek.length;
}

/** For each weigh-in: the average of weigh-ins over its trailing 7 days (smooths water swings). */
export function trendLine(weights: Weigh[]): Weigh[] {
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((w) => ({ date: w.date, lb: weekAvg(sorted, w.date, 1)! }));
}

export interface Suggestion {
  kind: 'up' | 'down' | 'hold' | 'wait';
  kcal: number;
  /** Gain this week vs last week (lb), from 7-day averages. */
  thisWeek: number | null;
  lastWeek: number | null;
  message: string;
}

/**
 * Compares three back-to-back 7-day averages.
 * Gain under the band two weeks running: +150 kcal. Gain over the band this week: -100 kcal.
 */
export function suggest(weights: Weigh[], today: string, pace: Pace): Suggestion {
  const { low, high } = PACE[pace];
  const w0 = weekAvg(weights, today);
  const w1 = weekAvg(weights, addDays(today, -7));
  const w2 = weekAvg(weights, addDays(today, -14));
  if (w0 === null || w1 === null)
    return { kind: 'wait', kcal: 0, thisWeek: null, lastWeek: null, message: 'Need 3+ weigh-ins in each of the last 2 weeks.' };
  const thisWeek = w0 - w1;
  const lastWeek = w2 === null ? null : w1 - w2;
  const f = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)} lb`;
  if (thisWeek > high)
    return { kind: 'down', kcal: -100, thisWeek, lastWeek, message: `${f(thisWeek)} this week is faster than ${high} lb. Ease off a little.` };
  if (thisWeek < low && lastWeek !== null && lastWeek < low)
    return { kind: 'up', kcal: 150, thisWeek, lastWeek, message: `${f(lastWeek)}, then ${f(thisWeek)}: under ${low} lb two weeks running. Eat a bit more.` };
  if (thisWeek < low)
    return { kind: 'hold', kcal: 0, thisWeek, lastWeek, message: `${f(thisWeek)} this week, a bit slow. Hold one more week before changing.` };
  return { kind: 'hold', kcal: 0, thisWeek, lastWeek, message: `${f(thisWeek)} this week: right on pace. Keep going.` };
}

/** Weeks until goal at the current weekly gain, or null if not gaining. */
export function weeksToGoal(currentAvg: number, goalLb: number, perWeek: number | null): number | null {
  if (currentAvg >= goalLb) return 0;
  if (!perWeek || perWeek <= 0.05) return null;
  return Math.ceil((goalLb - currentAvg) / perWeek);
}

export function latestWeight(weights: Weigh[]): Weigh | null {
  return weights.reduce<Weigh | null>((a, w) => (!a || w.date > a.date ? w : a), null);
}

/** Check-in is due a week after the last one, once there's enough data. */
export function checkInDue(lastCheckIn: string | null, today: string): boolean {
  return !lastCheckIn || diffDays(lastCheckIn, today) >= 7;
}
