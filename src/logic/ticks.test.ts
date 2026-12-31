import { describe, expect, it } from 'vitest';
import { STAPLES } from '../data/staples';
import { STARTER_PLAN, STARTER_RECIPES } from '../data/starters';
import { entryFrom, totals, type Entry, type Meal } from './foods';
import { recipeToFood } from './recipes';
import { foodsLine, freshen, mealState, missedYesterday, nextOpen, normalFromPlan, pastMeals, restOfDay, sizeEntry, SIZES, type NormalDay } from './ticks';

const base = new Map(STAPLES.map((f) => [f.id, f]));
const foods = new Map([...base, ...STARTER_RECIPES.map((r) => recipeToFood(r, base)).map((f) => [f.id, f] as const)]);
const recipes = new Map(STARTER_RECIPES.map((r) => [r.id, r]));
const day = normalFromPlan(STARTER_PLAN, recipes, foods);
const e = (id: string, meal: Meal, n = 1): Entry => entryFrom(foods.get(id)!, n, meal);
const T = '2026-12-23';
const Y = '2026-12-22';

describe('normal day', () => {
  it('fills in from the starter prep plan', () => {
    expect(foodsLine(day.breakfast)).toBe('3 × Egg, 2 × Bread');
    expect(day.lunch[0].foodId).toBe('r:chicken-rice-bowls');
    expect(day.dinner[0].foodId).toBe('r:beef-bean-burritos');
    expect(day.snacks[0].foodId).toBe('r:munch-shake');
    expect(Math.round(totals(Object.values(day).flat()).kcal)).toBe(2724);
  });

  it('uses one batch for both meals, and an empty plan for nothing', () => {
    const one = normalFromPlan(STARTER_PLAN.slice(0, 1), recipes, foods);
    expect(one.dinner[0].foodId).toBe('r:chicken-rice-bowls');
    expect(Object.values(normalFromPlan([], recipes, foods)).flat()).toEqual([]);
  });

  it('follows an edited food and keeps one that is gone', () => {
    const egg = foods.get('s:egg-large')!;
    expect(freshen(day.breakfast.slice(0, 1), new Map([[egg.id, { ...egg, kcal: 100 }]]))[0].kcal).toBe(300);
    expect(freshen(day.breakfast, new Map())).toEqual(day.breakfast);
  });
});

describe('ticks', () => {
  it('a meal is open until something is logged or it is skipped', () => {
    expect(mealState([], [], 'lunch')).toBe('open');
    expect(mealState([], ['lunch'], 'lunch')).toBe('skipped');
    expect(mealState([e('s:banana', 'lunch')], ['lunch'], 'lunch')).toBe('eaten');
  });

  it('extras and nudges never tick a meal', () => {
    expect(mealState([{ ...e('s:banana', 'lunch'), foodId: null, serving: 'quick add', extra: true }, { ...e('s:banana', 'lunch'), extra: true }], [], 'lunch')).toBe('open');
  });

  it('adds only what is still open, as fresh copies', () => {
    const rest = restOfDay(day, [e('s:banana', 'breakfast')], ['dinner']);
    expect([...new Set(rest.map((x) => x.meal))]).toEqual(['lunch', 'snacks']);
    expect(rest[0].id).not.toBe(day.lunch[0].id);
    expect(nextOpen([e('s:banana', 'breakfast')], ['lunch'])).toBe('dinner');
    expect(nextOpen([], ['breakfast', 'lunch', 'dinner', 'snacks'])).toBeNull();
  });

  it('asks about yesterday only when it is really empty', () => {
    const n: NormalDay = { since: '2026-12-20', meals: day };
    expect(missedYesterday(n, {}, {}, T, '')).toBe(true);
    expect(missedYesterday(n, { [Y]: [] }, {}, T, '')).toBe(true);
    expect(missedYesterday(null, {}, {}, T, '')).toBe(false);
    expect(missedYesterday({ ...n, since: T }, {}, {}, T, '')).toBe(false);
    expect(missedYesterday(n, { [Y]: [e('s:banana', 'lunch')] }, {}, T, '')).toBe(false);
    expect(missedYesterday(n, {}, { [Y]: ['lunch'] }, T, '')).toBe(false);
    expect(missedYesterday(n, {}, {}, T, Y)).toBe(false);
  });

  it('sizes are calories only', () => {
    expect(sizeEntry(SIZES[2], 'dinner')).toMatchObject({ name: 'Big dinner', kcal: 1000, protein: 0, foodId: null });
  });
});

describe('had before', () => {
  it('puts repeats first with the newest amounts, and leaves out the normal meal, sizes and old days', () => {
    const log = {
      [Y]: [e('s:banana', 'dinner', 2)],
      '2026-12-21': [e('s:apple', 'dinner')],
      '2026-12-20': [e('s:banana', 'dinner')],
      '2026-12-19': [sizeEntry(SIZES[0], 'dinner')],
      '2026-12-18': [{ ...day.dinner[0] }],
      '2026-11-01': [e('s:orange', 'dinner')],
      [T]: [e('s:orange', 'dinner')],
    };
    const got = pastMeals(log, T, 'dinner', day.dinner);
    expect(got.map((m) => m.entries[0].foodId)).toEqual(['s:banana', 's:apple']);
    expect(got[0]).toMatchObject({ times: 2 });
    expect(got[0].entries[0].servings).toBe(2);
  });
});
