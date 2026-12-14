import { describe, expect, it } from 'vitest';
import { STAPLES } from '../data/staples';
import { LIBRARY } from '../data/library';
import { GROUP_OF, PANTRY_GROUPS } from '../data/pantry';
import { matchRecipe, rankByPantry } from './pantry';
import { fitServings, openSlots, planDay, score, type Candidate } from './planner';
import { recipeToFood } from './recipes';
import { weekSummary } from './summary';
import { cloneEntries, entryFrom, nudgeEntry, savableItems, type Meal } from './foods';
import { moodFor } from '../ui/bits';

const foods = new Map(STAPLES.map((f) => [f.id, f]));
const libFoods = LIBRARY.map((r) => ({ r, food: recipeToFood(r, foods, `b:${r.id}`, 'recipe ideas') }));

/** Small seeded random so planner tests are repeatable. */
function seeded(seed = 7) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('pantry and recipe library', () => {
  it('only points at real built-in foods', () => {
    for (const g of PANTRY_GROUPS) for (const f of g.foods) expect(foods.has(f), `${g.name}: ${f}`).toBe(true);
    for (const r of LIBRARY) for (const it of r.items) expect(foods.has(it.foodId), `${r.name}: ${it.foodId}`).toBe(true);
    expect(new Set(LIBRARY.map((r) => r.id)).size).toBe(LIBRARY.length);
  });
  it('has daily and prep ideas for every meal', () => {
    for (const slot of ['breakfast', 'lunch', 'dinner', 'snacks'] as Meal[]) {
      expect(LIBRARY.some((r) => r.kind === 'daily' && r.slot === slot), slot).toBe(true);
    }
    expect(LIBRARY.filter((r) => r.kind === 'prep').length).toBeGreaterThanOrEqual(10);
  });
  it('every required ingredient belongs to a pantry group', () => {
    for (const r of LIBRARY) for (const it of r.items) if (!it.optional) expect(GROUP_OF.has(it.foodId), `${r.name}: ${it.foodId}`).toBe(true);
  });
  it('matches by group and ignores optional items', () => {
    const tacos = LIBRARY.find((r) => r.id === 'beef-tacos')!;
    expect(matchRecipe(tacos, new Set(['tortillas', 'ground-beef', 'cheese']))).toEqual({ need: 3, have: 3, missing: [] });
    const m = matchRecipe(tacos, new Set(['tortillas']));
    expect(m.missing).toEqual(['Ground beef', 'Cheese']);
    const ranked = rankByPantry([{ id: 'a', match: m }, { id: 'b', match: { need: 3, have: 3, missing: [] } }]);
    expect(ranked[0].id).toBe('b');
  });
  it('counts chicken breast as chicken for a thigh recipe', () => {
    const bowl = LIBRARY.find((r) => r.id === 'chicken-rice-bowl')!;
    expect(matchRecipe(bowl, new Set(['rice', 'chicken'])).missing).toEqual([]);
  });
});

describe('day planner', () => {
  const candidates: Candidate[] = libFoods.map(({ r, food }) => ({ food, slot: r.slot }));
  it('opens slots for meals not eaten yet, two snacks on big days', () => {
    expect(openSlots(new Set(), 2690)).toEqual(['breakfast', 'lunch', 'dinner', 'snacks', 'snacks']);
    expect(openSlots(new Set<Meal>(['breakfast']), 1500)).toEqual(['lunch', 'dinner', 'snacks']);
  });
  it('lands a full day within 8% of 2,690 kcal with at least 120 g protein', () => {
    const goal = { kcal: 2690, protein: 120 };
    const plan = planDay(candidates, openSlots(new Set(), goal.kcal), goal, { rng: seeded() });
    const byId = new Map(candidates.map((c) => [c.food.id, c.food]));
    const kcal = plan.reduce((s, p) => s + byId.get(p.foodId)!.kcal * p.servings, 0);
    const protein = plan.reduce((s, p) => s + byId.get(p.foodId)!.protein * p.servings, 0);
    expect(Math.abs(kcal - goal.kcal) / goal.kcal).toBeLessThan(0.08);
    expect(protein).toBeGreaterThanOrEqual(goal.protein);
    expect(new Set(plan.map((p) => p.foodId)).size).toBe(plan.length);
    for (const p of plan) expect(p.servings).toBeGreaterThanOrEqual(0.5);
  });
  it('plans just the rest of the day', () => {
    const goal = { kcal: 1200, protein: 50 };
    const plan = planDay(candidates, ['dinner', 'snacks'], goal, { rng: seeded(3) });
    expect(plan.map((p) => p.slot)).toEqual(['dinner', 'snacks']);
  });
  it('keeps pinned meals and changes the shuffled one', () => {
    const goal = { kcal: 2690, protein: 120 };
    const slots = openSlots(new Set(), goal.kcal);
    const first = planDay(candidates, slots, goal, { rng: seeded() });
    const keep = first.map((p, i) => (i === 1 ? null : p));
    const avoid = first.map((p, i) => (i === 1 ? p.foodId : null));
    const next = planDay(candidates, slots, goal, { rng: seeded(11), keep, avoid });
    expect(next[0]).toEqual(first[0]);
    expect(next[1].foodId).not.toBe(first[1].foodId);
  });
  it('fits servings and scores sensibly', () => {
    const f = libFoods[0].food;
    const s = fitServings([f], { kcal: f.kcal * 2, protein: 0 });
    expect(s[0]).toBe(2);
    expect(score([{ food: f, servings: 1 }], { kcal: f.kcal, protein: 0 })).toBe(0);
  });
});

describe('repeat, copy and nudges', () => {
  const egg = foods.get('s:egg-large')!;
  it('copies entries with new ids into another meal', () => {
    const a = entryFrom(egg, 2, 'breakfast');
    const [b] = cloneEntries([a], 'snacks');
    expect(b.id).not.toBe(a.id);
    expect({ ...b, id: a.id, meal: 'breakfast' }).toEqual(a);
    expect(b.meal).toBe('snacks');
  });
  it('saves only real foods into a meal', () => {
    const items = [entryFrom(egg, 2, 'lunch'), nudgeEntry(250, 'lunch'), { ...entryFrom(egg, 1, 'lunch'), foodId: 'b:egg-burrito' }];
    expect(savableItems(items)).toEqual([{ foodId: 's:egg-large', servings: 2 }]);
  });
  it('nudges add calories only', () => {
    const n = nudgeEntry(100, 'snacks');
    expect([n.kcal, n.protein, n.carbs, n.fat, n.foodId]).toEqual([100, 0, 0, 0, null]);
  });
});

describe('week summary and mascot', () => {
  it('averages logged days and counts days on target', () => {
    const egg = foods.get('s:egg-large')!;
    const log = {
      '2026-12-12': [entryFrom(egg, 40, 'lunch')], // 2,880 kcal
      '2026-12-11': [entryFrom(egg, 20, 'lunch')], // 1,440 kcal
      '2026-12-13': [entryFrom(egg, 1, 'lunch')], // today: ignored
    };
    const w = weekSummary(log, '2026-12-13', 2690);
    expect(w.daysLogged).toBe(2);
    expect(w.avgKcal).toBeCloseTo(2160);
    expect(w.daysHit).toBe(1);
  });
  it('goes from starving to full to stuffed', () => {
    expect([0, 0.3, 0.7, 1, 1.3].map(moodFor)).toEqual(['starving', 'hungry', 'munching', 'full', 'stuffed']);
  });
});
