// App state: one shared, persisted store per kind of data (see store.ts for the key prefix).
import { useMemo } from 'react';
import type { Routine, RoutineDays } from './logic/routine';
import { load, save, sharedStored } from './store';
import { STAPLES } from './data/staples';
import { DISHES } from './data/dishes';
import { STARTER_PANTRY_IDS } from './data/pantry';
import { upgradePantry } from './logic/pantry';
import { STARTER_PLAN, STARTER_RECIPES } from './data/starters';
import { LIBRARY } from './data/library';
import { DEFAULT_PROFILE, computeTargets, type Profile } from './logic/targets';
import { latestWeight, weekAvg, type Weigh } from './logic/trend';
import { dayKey } from './logic/dates';
import type { Entry, Food } from './logic/foods';
import type { NormalDay, Skips } from './logic/ticks';
import type { PlannedMeal } from './logic/planner';
import { recipeToFood, type PlanItem, type Price, type Recipe } from './logic/recipes';

export interface Supplement {
  id: string;
  name: string;
  dose: string;
}

export interface CheckIn {
  date: string;
  kcal: number;
  accepted: boolean;
}

export const useProfile = sharedStored<Profile>('profile', DEFAULT_PROFILE);
/** False on a phone that never saved a profile, where only the made-up default is available. */
export const profileSaved = () => load<Profile | null>('profile', null) !== null;
export const useLog = sharedStored<Record<string, Entry[]>>('log', {});
export const useWeights = sharedStored<Weigh[]>('weights', []);
export const useCustomFoods = sharedStored<Food[]>('foods', []);
export const useRecipes = sharedStored<Recipe[]>('recipes', STARTER_RECIPES);
export const useFavorites = sharedStored<string[]>('favorites', []);
export const useSupplements = sharedStored<Supplement[]>('supplements', [{ id: 'creatine', name: 'Creatine', dose: '' }]);
export const useSuppLog = sharedStored<Record<string, string[]>>('supp-log', {});
export const usePlan = sharedStored<PlanItem[]>('plan', STARTER_PLAN);
export const usePrices = sharedStored<Record<string, Price>>('prices', {});
export const useGroceryChecked = sharedStored<string[]>('grocery-checked', []);
export const useCheckIns = sharedStored<CheckIn[]>('checkins', []);
/** `sound` is missing in older saves; missing means on. */
export const useSettings = sharedStored<{ budget: number; sound?: boolean; theme?: 'auto' | 'dark' | 'light' }>('settings', { budget: 50 });

/** My starter pantry is added once per device; `open` keeps its Undo note showing until I close it. */
export interface PantrySeed {
  added: string[];
  open: boolean;
}

// Runs before the pantry store loads: upgrade ids saved by older versions, then add my starter pantry the first time.
const pantrySeed = ((): PantrySeed => {
  const saved = load<string[] | null>('pantry', null);
  const ids = upgradePantry(saved ?? []);
  let seed = load<PantrySeed | null>('pantry-seed', null);
  if (!seed) {
    const added = STARTER_PANTRY_IDS.filter((id) => !ids.includes(id));
    ids.push(...added);
    seed = { added, open: added.length > 0 };
    save('pantry-seed', seed);
  }
  if (!saved || ids.length !== saved.length || ids.some((id, i) => id !== saved[i])) save('pantry', ids);
  return seed;
})();

/** Pantry ingredient ids I have at home (see data/pantry.ts); my own items are "c:<name>". */
export const usePantry = sharedStored<string[]>('pantry', []);
export const usePantrySeed = sharedStored<PantrySeed>('pantry-seed', pantrySeed);

export interface GroceryExtra {
  /** A pantry ingredient id, or "x:<uid>" for something typed in. */
  id: string;
  name: string;
  done?: boolean;
}
/** Loose items on the grocery list, apart from what the prep plan needs. */
export const useGroceryExtras = sharedStored<GroceryExtra[]>('grocery-extras', []);
/** Servings last used per food, so the picker starts there. */
export const useLastServings = sharedStored<Record<string, number>>('last-servings', {});

/** Phrases from the "What did you eat?" box -> the food I picked for them by hand. */
export const useMealWords = sharedStored<Record<string, string>>('meal-words', {});

/** My normal day for the tick list. Null until I say "That's my day". */
export const useNormalDay = sharedStored<NormalDay | null>('normal-day', null);
export const useSkips = sharedStored<Skips>('skips', {});
/** The last empty yesterday I answered "Not really" to, so it isn't asked twice. */
export const useMissedSeen = sharedStored<string>('missed-seen', '');

/** The daily routine. Null until I start it or say no. */
export const useRoutine = sharedStored<Routine | null>('routine', null);
/** Per day: lifting or not, and meals I couldn't have. */
export const useRoutineDays = sharedStored<RoutineDays>('routine-days', {});

export interface DayPlanMeal extends PlannedMeal {
  id: string;
  logged: boolean;
}
export interface DayPlan {
  date: string;
  pantryOnly: boolean;
  meals: DayPlanMeal[];
}
export const useDayPlan = sharedStored<DayPlan | null>('day-plan', null);

export const libraryFoodId = (id: string) => `b:${id}`;

/** Every food the app knows: staples, my foods, saved online foods, and recipes. Keyed by id. */
export function useAllFoods(): { list: Food[]; byId: Map<string, Food> } {
  const [custom] = useCustomFoods();
  const [recipes] = useRecipes();
  return useMemo(() => {
    const byId = new Map<string, Food>();
    for (const f of [...STAPLES, ...DISHES]) byId.set(f.id, f);
    for (const f of custom) byId.set(f.id, f);
    // Recipes are computed from the foods above (recipes inside recipes are not allowed).
    const base = new Map(byId);
    for (const r of recipes) {
      const f = recipeToFood(r, base);
      byId.set(f.id, f);
    }
    // Built-in recipe ideas are loggable like any food.
    for (const r of LIBRARY) {
      const f = recipeToFood(r, base, libraryFoodId(r.id), 'recipe ideas');
      byId.set(f.id, f);
    }
    return { list: [...byId.values()], byId };
  }, [custom, recipes]);
}

/** Targets from the profile and the latest 7-day average weight (or the start weight). */
export function useTargets() {
  const [profile] = useProfile();
  const [weights] = useWeights();
  return useMemo(() => {
    const today = dayKey();
    const current = weekAvg(weights, today, 1) ?? latestWeight(weights)?.lb ?? profile.startLb;
    return { ...computeTargets(profile, current), currentLb: current };
  }, [profile, weights]);
}
