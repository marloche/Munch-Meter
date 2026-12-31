import { describe, expect, it } from 'vitest';
import { addDays, dayKey, diffDays, parseDay } from './dates';
import { bmr, computeTargets, DEFAULT_PROFILE, profileFrom } from './targets';
import { checkInDue, suggest, trendLine, weekAvg, weeksToGoal, type Weigh } from './trend';
import { entryFrom, recentFoodIds, reserve, searchFoods, streak, totals, type Entry } from './foods';
import { batchTotals, groceryList, lineCost, planTotals, recipeToFood, type Recipe } from './recipes';
import { isBarcode, parseProduct } from './off';
import { feetIn, lbOz } from './units';
import { STAPLES } from '../data/staples';
import { STARTER_PLAN, STARTER_RECIPES } from '../data/starters';

const foods = new Map(STAPLES.map((f) => [f.id, f]));

describe('units', () => {
  it('formats grams as lb/oz', () => {
    expect(lbOz(85)).toBe('3 oz');
    expect(lbOz(453.6)).toBe('1 lb');
    expect(lbOz(510)).toBe('1 lb 2 oz');
    expect(feetIn(68)).toBe(`5'8"`);
  });
});

describe('dates', () => {
  it('adds days across month and DST edges', () => {
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffDays('2026-11-01', '2026-11-08')).toBe(7);
    expect(dayKey(parseDay('2026-12-13'))).toBe('2026-12-13');
  });
});

describe('targets', () => {
  // Worked out by hand: 725.7 + 1079.5 - 150 + 5 = 1660.2, x 1.45 = 2407.4, + 250 = 2657.
  it('works out the targets for the made-up default profile', () => {
    expect(Math.round(bmr('male', 160, 68, 30))).toBe(1660);
    expect(Math.round(bmr('female', 160, 68, 30))).toBe(1494);
    const t = computeTargets(DEFAULT_PROFILE);
    expect(t.tdee).toBe(2407);
    expect(t.kcal).toBe(2660);
    expect(t.protein).toBe(130);
    expect(t.fat).toBe(75);
    expect(t.carbs).toBe(365);
  });
  it('applies the calorie offset and recomputes protein from current weight', () => {
    const t = computeTargets({ ...DEFAULT_PROFILE, kcalOffset: 150 }, 180);
    expect(t.kcal).toBe(2940);
    expect(t.protein).toBe(145);
  });
  it('makes a profile only once every number is filled in', () => {
    const d = { sex: 'female' as const, age: 40, heightIn: 64, startLb: 130, goalLb: 140 };
    expect(profileFrom(d)).toEqual({ ...DEFAULT_PROFILE, ...d });
    for (const k of ['age', 'heightIn', 'startLb', 'goalLb'] as const) {
      expect(profileFrom({ ...d, [k]: '' })).toBeNull();
      expect(profileFrom({ ...d, [k]: 0 })).toBeNull();
    }
  });
});

/** Daily weigh-ins over `days` days ending on `end`, gaining `perWeek` lb/week from `start`. */
function series(end: string, days: number, start: number, perWeek: number): Weigh[] {
  return Array.from({ length: days }, (_, i) => ({ date: addDays(end, i - days + 1), lb: start + (perWeek / 7) * i }));
}

describe('trend and check-in', () => {
  const today = '2026-12-31';
  it('waits without enough weigh-ins', () => {
    expect(suggest(series(today, 5, 160, 0.5), today, 'slow').kind).toBe('wait');
  });
  it('holds when on pace', () => {
    const s = suggest(series(today, 21, 160, 0.4), today, 'slow');
    expect(s.kind).toBe('hold');
    expect(s.thisWeek).toBeCloseTo(0.4, 5);
  });
  it('suggests +150 after two slow weeks', () => {
    const s = suggest(series(today, 21, 160, 0.1), today, 'slow');
    expect(s).toMatchObject({ kind: 'up', kcal: 150 });
  });
  it('only holds after one slow week', () => {
    expect(suggest(series(today, 14, 160, 0.1), today, 'slow').kind).toBe('hold');
  });
  it('suggests -100 when gaining too fast', () => {
    expect(suggest(series(today, 14, 160, 1.2), today, 'slow')).toMatchObject({ kind: 'down', kcal: -100 });
  });
  it('averages and smooths', () => {
    const w = [
      { date: '2026-12-01', lb: 160 },
      { date: '2026-12-02', lb: 162 },
      { date: '2026-12-03', lb: 161 },
    ];
    expect(weekAvg(w, '2026-12-03')).toBe(161);
    expect(trendLine(w).map((x) => x.lb)).toEqual([160, 161, 161]);
    expect(weeksToGoal(160, 170, 0.5)).toBe(20);
    expect(weeksToGoal(160, 170, 0)).toBeNull();
    expect(checkInDue(null, today)).toBe(true);
    expect(checkInDue('2026-12-28', today)).toBe(false);
  });
});

describe('foods and log', () => {
  it('has unique staple ids and sane macros', () => {
    expect(new Set(STAPLES.map((f) => f.id)).size).toBe(STAPLES.length);
    expect(STAPLES.length).toBeGreaterThan(140);
    for (const f of STAPLES.filter((x) => !/beer/i.test(x.name))) { // alcohol adds 7 kcal/g outside the macros
      const fromMacros = f.protein * 4 + f.carbs * 4 + f.fat * 9;
      // Atwater estimate within 25% (or 15 kcal for tiny foods): catches typos.
      expect(Math.abs(fromMacros - f.kcal), f.name).toBeLessThanOrEqual(Math.max(15, f.kcal * 0.25));
    }
  });
  it('searches by every word, name-start first', () => {
    const r = searchFoods(STAPLES, 'milk');
    expect(r[0].name).toMatch(/milk/i);
    expect(searchFoods(STAPLES, 'chicken cooked').every((f) => /chicken/i.test(f.name))).toBe(true);
    expect(searchFoods(STAPLES, '  ')).toEqual([]);
  });
  it('snapshots nutrition and rescales entries', () => {
    const egg = foods.get('s:egg-large')!;
    const e = entryFrom(egg, 3, 'breakfast');
    expect(e.kcal).toBeCloseTo(216);
    const e2 = reserve(e, 2);
    expect(e2.kcal).toBeCloseTo(144);
    expect(totals([e, e2]).protein).toBeCloseTo(6.3 * 5);
  });
  it('lists recent foods and counts the streak', () => {
    const mk = (foodId: string): Entry => ({ ...entryFrom(foods.get(foodId)!, 1, 'lunch') });
    const log = { '2026-12-11': [mk('s:banana')], '2026-12-12': [mk('s:egg-large'), mk('s:banana')], '2026-12-13': [] };
    expect(recentFoodIds(log)).toEqual(['s:banana', 's:egg-large']);
    expect(streak(log, '2026-12-13', addDays)).toBe(2);
  });
});

describe('recipes and groceries', () => {
  it('starter recipes only use real staples', () => {
    for (const r of STARTER_RECIPES) for (const it of r.items) expect(foods.has(it.foodId), `${r.name}: ${it.foodId}`).toBe(true);
  });
  it('turns a recipe into a per-serving food', () => {
    const shake = STARTER_RECIPES[0];
    const t = batchTotals(shake, foods);
    expect(t.kcal).toBeCloseTo(149 * 2 + 105 + 190 + 150);
    const r: Recipe = { ...shake, yields: 2 };
    expect(recipeToFood(r, foods).kcal).toBeCloseTo(t.kcal / 2);
  });
  it('expands the plan into one line per food', () => {
    const recipes = new Map(STARTER_RECIPES.map((r) => [r.id, r]));
    const list = groceryList(STARTER_PLAN, recipes, foods);
    const rice = list.find((l) => l.foodId === 's:white-rice-dry')!;
    expect(rice.servings).toBe(16);
    const milk = list.find((l) => l.foodId === 's:whole-milk')!;
    expect(milk.servings).toBe(14);
    expect(list.find((l) => l.foodId === 's:egg-large')!.servings).toBe(18);
    const thigh = list.find((l) => l.foodId === 's:chicken-thigh-cooked-skinless')!;
    expect(thigh.buyGrams).toBeCloseTo(thigh.grams / 0.75);
    expect(rice.buyGrams).toBe(rice.grams);
    const week = planTotals(STARTER_PLAN, recipes, foods);
    expect(week.kcal / 7).toBeGreaterThan(1500);
  });
  it('prices packages', () => {
    const line = { foodId: 'x', name: 'Rice', serving: '1/4 cup', servings: 16, grams: 736, buyGrams: 736 };
    expect(lineCost(line, { price: 3, packOz: 32 })).toEqual({ packs: 1, cost: 3 });
    expect(lineCost(line, { price: 2, packOz: 16 })).toEqual({ packs: 2, cost: 4 });
    expect(lineCost(line, undefined)).toBeNull();
  });
});

describe('Open Food Facts', () => {
  it('parses per serving when the serving weight is known', () => {
    const f = parseProduct({
      code: '0123456789012',
      product_name: 'Peanut Butter',
      brands: 'Acme, Acme Foods',
      serving_size: '2 tbsp (32 g)',
      serving_quantity: 32,
      nutriments: { 'energy-kcal_100g': 588, proteins_100g: 25, carbohydrates_100g: 20, fat_100g: 50 },
    })!;
    expect(f).toMatchObject({ id: 'o:0123456789012', brand: 'Acme', serving: '2 tbsp (32 g)', grams: 32, kcal: 188, protein: 8, fat: 16 });
  });
  it('falls back to 100 g and kJ', () => {
    const f = parseProduct({ product_name: 'Thing', nutriments: { energy_100g: 418.4, proteins_100g: '5' } }, '12345678')!;
    expect(f).toMatchObject({ serving: '100 g', grams: 100, kcal: 100, protein: 5, barcode: '12345678' });
  });
  it('rejects products without calories or name', () => {
    expect(parseProduct({ product_name: 'X', nutriments: {} })).toBeNull();
    expect(parseProduct({ nutriments: { 'energy-kcal_100g': 1 } })).toBeNull();
    expect(parseProduct({ product_name: 'PB', brands: ['xx:Peanut Proud'], nutriments: { 'energy-kcal_100g': 560 } })!.brand).toBe('Peanut Proud');
    expect(isBarcode('0123456789012')).toBe(true);
    expect(isBarcode('12ab')).toBe(false);
  });
});
