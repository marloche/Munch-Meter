// The daily routine: which meals today has, what counts as done, and what to do when I'm out of something or a food is off.
// Nothing here logs by itself: a meal only counts after a tap.
import { BUY_DRY, dishesOf, FAMILIES, ITEMS, PREP, STEPS, SWAPS, type Dish, type Part, type Step, type StepId } from '../data/routine';
import { addDays, parseDay } from './dates';
import { entryFrom, scale, ZERO, type Entry, type Food, type Totals } from './foods';
import type { PlanItem } from './recipes';

/** My own protein powder: `servings` of that food make one scoop. */
export interface Scoop {
  foodId: string;
  servings: number;
}

export interface Routine {
  /** False = I'm on my normal day instead. */
  on: boolean;
  /** The day I started. Days before this keep the normal-day tick list. */
  since: string;
  /** The day I last switched it off, so switching straight back picks up where it was. */
  stopped?: string;
  /** I'm sick: no morning page and no prompts until I turn it back on. */
  paused?: boolean;
  /** Foods I turned off. */
  avoid: string[];
  /** The last day I got past the morning page. */
  seen: string;
  /** Calories starting the routine added to my target, taken off again when I switch back. */
  bump: number;
  scoop?: Scoop;
}

export interface RoutineDay {
  lift?: boolean;
  /** Meals I couldn't have (no food, or it made me feel bad). */
  out?: StepId[];
  /** The version I chose instead of the planned one, for this day only. */
  pick?: Partial<Record<StepId, string>>;
}
export type RoutineDays = Record<string, RoutineDay>;

// ---------- Dishes ----------

const FRACTIONS: [number, string][] = [
  [0.25, '¼'],
  [0.33, '⅓'],
  [0.5, '½'],
  [0.67, '⅔'],
  [0.75, '¾'],
];
export function fraction(n: number): string {
  const whole = Math.floor(n + 0.02);
  const rest = n - whole;
  if (rest < 0.05) return String(whole);
  const f = FRACTIONS.find(([v]) => Math.abs(v - rest) < 0.05);
  return f ? `${whole || ''}${f[1]}` : String(Math.round(n * 100) / 100);
}

/** 1.5 servings of milk -> ["1½ cups", "whole milk"]. */
export function amount({ foodId, servings }: Part): [string, string] {
  const it = ITEMS[foodId];
  if (!it) return [String(servings), foodId];
  const n = servings * it.per;
  const unit = it.unit && n > 1 && !['oz', 'tbsp'].includes(it.unit) ? `${it.unit}s` : it.unit;
  return [`${fraction(n)}${unit ? ` ${unit}` : ''}`, !it.unit && n > 1 ? (it.many ?? it.name) : it.name];
}

/** The dish without the foods I turned off: swapped where there is a stand-in, dropped where there isn't. */
export function without(dish: Dish, avoid: string[]): Dish {
  if (!dish.parts.some((x) => avoid.includes(x.foodId))) return dish;
  const parts = new Map<string, number>();
  let { name } = dish;
  for (const x of dish.parts) {
    let { foodId, servings } = x;
    if (avoid.includes(foodId)) {
      const swap = SWAPS[foodId];
      if (!swap || avoid.includes(swap[0])) continue;
      const [was, is] = [ITEMS[foodId].word, ITEMS[swap[0]].word];
      if (was && is) name = name.replace(was, is);
      [foodId, servings] = [swap[0], servings * swap[1]];
    }
    parts.set(foodId, (parts.get(foodId) ?? 0) + servings);
  }
  name = name.replace(/^(.+) & \1$/, '$1');
  return { ...dish, name, parts: [...parts].map(([foodId, servings]) => ({ foodId, servings })) };
}

/**
 * What I can choose between for a meal that changes: the versions with nothing turned off in them.
 * If every one has something, then the ones where a stand-in covers it.
 */
export function versionsFor(step: Step, avoid: string[] = []): Dish[] {
  const all = step.versions ?? [];
  const clean = all.filter((d) => d.parts.every((x) => !avoid.includes(x.foodId)));
  if (clean.length) return clean;
  const covered = (id: string) => !avoid.includes(id) || (!!SWAPS[id] && !avoid.includes(SWAPS[id][0]));
  return all.filter((d) => d.parts.every((x) => covered(x.foodId))).map((d) => without(d, avoid));
}

/** The day's version of a meal: my pick, or the planned one. With everything in it turned off, the easier version steps in. */
export function dishFor(step: Step, date: string, avoid: string[] = [], pick?: string): Dish {
  const weekday = parseDay(date).getDay();
  if (step.versions) {
    const list = versionsFor(step, avoid);
    const hit = list.find((d) => d.id === pick) ?? list.find((d) => d.id === step.week?.[weekday]) ?? list[weekday % list.length];
    if (hit) return hit;
  } else {
    const dish = without(step.weekday?.[weekday] ?? step.dish, avoid);
    if (dish.parts.length) return dish;
  }
  return without(step.easier, avoid);
}

export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const CARB = ['s:pasta-cooked', 's:white-rice-cooked'];
const IN_BOX = [...CARB, 's:chicken-breast-cooked', 's:ground-beef-90-10-cooked'];
/** Which prepped box a dish starts from. Read from the food, so a stand-in counts as what it is. */
export function boxOf(dish: Dish): 'pasta' | 'rice' | null {
  const carb = dish.boxed && dish.parts.find((x) => CARB.includes(x.foodId));
  return carb ? (carb.foodId === CARB[0] ? 'pasta' : 'rice') : null;
}

/** "1 bagel, 2 eggs, ½ oz cheddar", or once there are boxes, what goes on one: "Pasta box, ½ cup marinara". */
export function contents(dish: Dish, prepped = false): string {
  const box = prepped ? boxOf(dish) : null;
  const add = dish.parts.filter((x) => !box || !IN_BOX.includes(x.foodId)).map((x) => amount(x).join(' '));
  return [...(box ? [`${cap(box)} box`] : []), ...add].join(', ');
}

/** The day's meals in order, minus any with nothing left to eat in them. */
export function stepsFor(lift: boolean, avoid: string[] = []): Step[] {
  return STEPS.filter((s) => (!s.only || s.only === (lift ? 'lift' : 'rest')) && [s.dish, s.easier].some((d) => without(d, avoid).parts.length > 0));
}
export const timeOf = (step: Step, lift: boolean) => step.time[lift ? 'lift' : 'rest'];
/** 750 -> "12:30", 1290 -> "9:30". */
export const clock = (min: number) => `${Math.floor(min / 60) % 12 || 12}:${String(min % 60).padStart(2, '0')}`;

const resolve = ({ foodId, servings }: Part, foods: Map<string, Food>, scoop?: Scoop): [Food, number] | null => {
  if (scoop && foodId === 's:whey-protein-powder') {
    const mine = foods.get(scoop.foodId);
    if (mine) return [mine, servings * scoop.servings];
  }
  const f = foods.get(foodId);
  return f ? [f, servings] : null;
};

export function dishTotals(dish: Dish, foods: Map<string, Food>, scoop?: Scoop): Totals {
  return dish.parts.reduce<Totals>((t, part) => {
    const hit = resolve(part, foods, scoop);
    if (!hit) return t;
    const s = scale(...hit);
    return { kcal: t.kcal + s.kcal, protein: t.protein + s.protein, carbs: t.carbs + s.carbs, fat: t.fat + s.fat };
  }, ZERO);
}

/** Log entries for one meal, one per food, all marked with the step they tick. */
export function dishEntries(step: Step, dish: Dish, foods: Map<string, Food>, scoop?: Scoop): Entry[] {
  return dish.parts.flatMap((part) => {
    const hit = resolve(part, foods, scoop);
    return hit ? [{ ...entryFrom(...hit, step.meal), step: { id: step.id, as: dish.name } }] : [];
  });
}

/** Marks other food as what I had for this step. */
export const asStep = (entries: Entry[], step: Step): Entry[] =>
  entries.map(({ extra: _, ...e }) => ({ ...e, meal: step.meal, step: { id: step.id, as: 'Something else' } }));

export const dayTotals = (date: string, lift: boolean, avoid: string[], foods: Map<string, Food>, scoop?: Scoop): Totals =>
  stepsFor(lift, avoid)
    .map((s) => dishTotals(dishFor(s, date, avoid), foods, scoop))
    .reduce((a, b) => ({ kcal: a.kcal + b.kcal, protein: a.protein + b.protein, carbs: a.carbs + b.carbs, fat: a.fat + b.fat }), ZERO);

// ---------- The day ----------

/** What ticked this step. Breakfast, lunch and dinner logged any other way count too; a loose snack doesn't. */
export function stepEntries(entries: Entry[], step: Step): Entry[] {
  return entries.filter((e) => (e.step ? e.step.id === step.id : !e.extra && step.meal !== 'snacks' && e.meal === step.meal));
}

export type StepState = 'eaten' | 'missed' | 'open';
export interface Row {
  step: Step;
  state: StepState;
  /** I said I couldn't have it, so it isn't called missed. */
  out: boolean;
  /** The one to have next. */
  now: boolean;
  entries: Entry[];
}

/**
 * The day in order. A meal is missed once the next one's time comes, and the next one takes over: nothing gets doubled up.
 * `minutes` is the time now, or null for a day that is over.
 */
export function routineRows(entries: Entry[], day: RoutineDay | undefined, minutes: number | null, avoid: string[] = []): Row[] {
  const lift = !!day?.lift;
  const steps = stepsFor(lift, avoid);
  let found = false;
  return steps.map((step, i) => {
    const had = stepEntries(entries, step);
    const next = steps[i + 1];
    const late = minutes === null || (!!next && timeOf(next, lift) <= minutes);
    const out = !!day?.out?.includes(step.id);
    const state: StepState = had.length ? 'eaten' : late || out ? 'missed' : 'open';
    const now = state === 'open' && !found;
    if (now) found = true;
    return { step, state, out, now, entries: had };
  });
}

/** The morning page opens once a day, from 4 AM, so a late-night snack doesn't start tomorrow. */
export const MORNING_FROM = 4;
export const showMorning = (r: Routine | null, today: string, hour: number): boolean => !!r?.on && !r.paused && r.seen !== today && hour >= MORNING_FROM;

export const routineCovers = (r: Routine | null, date: string): r is Routine => !!r?.on && date >= r.since;

/** Yesterday was a routine day with nothing logged, and I haven't answered for it yet. */
export function emptyYesterday(r: Routine | null, log: Record<string, Entry[]>, today: string, seen: string): boolean {
  const day = addDays(today, -1);
  return routineCovers(r, day) && !r.paused && seen !== day && !log[day]?.length;
}

// ---------- What I have ----------

export const has = (foodId: string, pantry: Set<string>) => !ITEMS[foodId] || ITEMS[foodId].pantry.some((id) => pantry.has(id));
export const missingParts = (dish: Dish, pantry: Set<string>): Part[] => dish.parts.filter((x) => !has(x.foodId, pantry));

/** Marks a food as in the house, or out. */
export function stock(pantry: string[], foodId: string, on: boolean): string[] {
  const ids = ITEMS[foodId]?.pantry ?? [];
  if (!on) return pantry.filter((id) => !ids.includes(id));
  return ids.some((id) => pantry.includes(id)) || !ids[0] ? pantry : [...pantry, ids[0]];
}

/** "dates", "dates and oats", "dates, oats and milk". */
export const listed = (names: string[], and = 'and') => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1]}`);
export const partNames = (parts: Part[], and?: string) => listed(parts.map((x) => ITEMS[x.foodId]?.many ?? ITEMS[x.foodId]?.name ?? x.foodId), and);

/** The easier version, or its backup when I'm out of something for it. */
export function easierFor(step: Step, avoid: string[], pantry: Set<string>): Dish {
  const easier = without(step.easier, avoid);
  const backup = step.backup && without(step.backup, avoid);
  return backup?.parts.length && missingParts(easier, pantry).length && !missingParts(backup, pantry).length ? backup : easier;
}

/** What I can make right now instead: another version, an easier one, this meal minus what's out, then the rest of the routine by closest calories. */
export function canMake(step: Step, date: string, avoid: string[], pantry: Set<string>, foods: Map<string, Food>, scoop?: Scoop, limit = 4, pick?: string): Dish[] {
  const own = dishFor(step, date, avoid, pick);
  const kcal = dishTotals(own, foods, scoop).kcal;
  const ready = (d: Dish) => d.parts.length > 0 && !missingParts(d, pantry).length;
  const first = [own, ...versionsFor(step, avoid), without(step.easier, avoid), ...(step.backup ? [without(step.backup, avoid)] : [])].filter(ready);
  // Before lifting it's juice, dates or fruit, nothing heavier.
  const others =
    step.id === 'pre'
      ? []
      : STEPS.filter((s) => s.id !== step.id && s.id !== 'pre')
          .flatMap((s) => [dishFor(s, date, avoid), without(s.easier, avoid)])
          .filter(ready)
          .sort((a, b) => Math.abs(dishTotals(a, foods, scoop).kcal - kcal) - Math.abs(dishTotals(b, foods, scoop).kcal - kcal));
  // Leaving something out still works while most of the meal is there.
  const out = missingParts(own, pantry);
  const less: Dish = { ...own, name: `${own.name}, no ${partNames(out, 'or')}`, parts: own.parts.filter((x) => !out.includes(x)) };
  const partly = out.length > 0 && less.parts.length > 0 && dishTotals(less, foods, scoop).kcal >= kcal * 0.75 ? [less] : [];
  const seen = new Set<string>();
  return [...first, ...partly, ...others].filter((d) => !seen.has(d.name) && !!seen.add(d.name)).slice(0, limit);
}

/** Turning off milk turns off the rest of the dairy too. */
export const familyOf = (foodId: string) => FAMILIES.find((f) => f.foods.includes(foodId));
const withFamily = (foodId: string) => {
  const f = familyOf(foodId);
  return f ? [...f.foods, ...(f.also ?? [])] : [foodId];
};
/** What leaves along with the families that are off, like cookies with dairy. */
const alongWith = (avoid: string[], except?: string) => FAMILIES.filter((f) => f.name !== except && f.foods.some((x) => avoid.includes(x))).flatMap((f) => f.also ?? []);
export const avoidWith = (avoid: string[], foodId: string) => [...new Set([...avoid, ...withFamily(foodId)])];
export const allowAgain = (avoid: string[], foodId: string) => {
  const gone = withFamily(foodId);
  const stay = alongWith(avoid, familyOf(foodId)?.name);
  return avoid.filter((x) => !gone.includes(x) || stay.includes(x));
};
/** One food for each thing I turned off, to offer it back: a family counts once. */
export const turnedOff = (avoid: string[]): string[] => {
  const along = alongWith(avoid);
  return [...new Set(avoid.filter((x) => !along.includes(x)).map((x) => familyOf(x)?.foods.find((f) => avoid.includes(f)) ?? x))];
};

// ---------- Shopping ----------

const LIFT_DAYS = [1, 3, 5];
/** A date on that weekday. 2027-01-03 is a Sunday; only the weekday matters. */
const weekdayDate = (d: number) => `2027-01-${String(3 + d).padStart(2, '0')}`;
/** One week of the routine as a shopping plan: 3 lifting days, 4 rest days. */
export function weekPlan(avoid: string[], foods: Map<string, Food>, scoop?: Scoop): PlanItem[] {
  const need = new Map<string, number>();
  for (let d = 0; d < 7; d++) {
    for (const step of stepsFor(LIFT_DAYS.includes(d), avoid)) {
      for (const part of dishFor(step, weekdayDate(d), avoid).parts) {
        const hit = resolve(part, foods, scoop);
        if (!hit) continue;
        const dry = foods.get(BUY_DRY[hit[0].id] ?? '');
        const [id, n] = dry ? [dry.id, (hit[1] * hit[0].kcal) / dry.kcal] : [hit[0].id, hit[1]];
        need.set(id, (need.get(id) ?? 0) + n);
      }
    }
  }
  return [...need].map(([foodId, n]) => ({ id: foodId, foodId, amount: n }));
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** The week at a glance: what never changes, then each day's dinner and the rest of what's different. */
export function weekView(avoid: string[]): { always: string; days: { day: string; dinner: string; rest: string }[] } {
  const steps = stepsFor(false, avoid);
  const fixed = steps.filter((s) => !s.versions);
  const usual = new Map(fixed.map((s) => [s.id, dishFor(s, weekdayDate(1), avoid).name]));
  return {
    always: [...usual.values()].join(', '),
    days: DAYS.map((day, d) => {
      const name = (s: Step) => dishFor(s, weekdayDate(d), avoid).name;
      const dinner = steps.find((s) => s.meal === 'dinner');
      const rest = steps.filter((s) => s !== dinner && name(s) !== usual.get(s.id)).map(name);
      return { day, dinner: dinner ? name(dinner) : '', rest: rest.join(' · ') };
    }),
  };
}

const quarter = (n: number) => fraction(Math.round(n * 4) / 4);
/** The prep steps with this week's amounts in them, so turning a food off changes the cooking too. */
export function prepSteps(avoid: string[], foods: Map<string, Food>): { do: string; how: string }[] {
  const need = new Map(weekPlan(avoid, foods).map((x) => [x.foodId, x.amount]));
  const [rice, pasta] = [need.get('s:white-rice-dry') ?? 0, need.get('s:pasta-dry') ?? 0];
  const lb = (pasta * (foods.get('s:pasta-dry')?.grams ?? 0)) / 453.6;
  const dry = [
    ...(rice ? [`cook ${quarter(rice / 4)} cups of dry rice`] : []),
    ...(pasta ? [`boil water for ${quarter(lb)} lb of pasta`] : []),
  ].join(', and ');
  const dinner = STEPS.find((s) => s.id === 'pasta')!;
  const boxes = (from: number, to: number) => {
    const kinds = DAYS.map((_, d) => boxOf(dishFor(dinner, weekdayDate(d), avoid))).slice(from, to + 1);
    return (['pasta', 'rice'] as const).map((k) => [k, kinds.filter((x) => x === k).length] as const).filter(([, n]) => n);
  };
  const cups = { pasta: '1½ cups pasta', rice: '1¼ cups rice' };
  const all = boxes(1, 6);
  const words: Record<string, string> = {
    dry: dry && `${cap(dry)}.`,
    boxes: all.length > 1 ? all.map(([k, n]) => `${n} ${n === 1 ? 'gets' : 'get'} ${cups[k]}`).join(', ') : all.map(([k]) => `All get ${cups[k]}`).join(''),
    sunday: dishFor(dinner, weekdayDate(0), avoid).name,
    fridge: boxes(1, 3).map(([k, n]) => `${n} chicken ${k}`).join(', '),
    freezer: boxes(4, 6).map(([k, n]) => `${n} chicken ${k}`).join(', '),
  };
  return PREP.steps.map((s) => ({ ...s, how: s.how.replace(/\{(\w+)\}/g, (_, w: string) => words[w]) }));
}

/** Foods only the easier versions need. They have to be in the house before a bad day, not after. */
export function easierOnly(avoid: string[], pantry: Set<string>): string[] {
  const main = new Set(STEPS.flatMap((s) => (s.versions ? versionsFor(s, avoid) : dishesOf(s))).flatMap((d) => without(d, avoid).parts.map((x) => x.foodId)));
  const easier = new Set(STEPS.flatMap((s) => without(s.easier, avoid).parts.map((x) => x.foodId)));
  return [...easier].filter((id) => !main.has(id) && !has(id, pantry));
}

/** The routine food a grocery line stands for, so ticking it off puts it in the pantry. */
export function lineFood(foodId: string, scoop?: Scoop): string {
  if (scoop?.foodId === foodId) return 's:whey-protein-powder';
  return Object.keys(BUY_DRY).find((k) => BUY_DRY[k] === foodId) ?? foodId;
}
