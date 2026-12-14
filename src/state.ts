// App state: one shared, persisted store per kind of data (see store.ts for the key prefix).
import { useMemo } from 'react';
import { sharedStored } from './store';
import { STAPLES } from './data/staples';
import { STARTER_PLAN, STARTER_RECIPES } from './data/starters';
import { LIBRARY } from './data/library';
import { DEFAULT_PROFILE, computeTargets, type Profile } from './logic/targets';
import { latestWeight, weekAvg, type Weigh } from './logic/trend';
import { dayKey } from './logic/dates';
import type { Entry, Food } from './logic/foods';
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
export const useSettings = sharedStored<{ budget: number }>('settings', { budget: 50 });
/** Pantry group ids I have at home. */
export const usePantry = sharedStored<string[]>('pantry', []);
/** Servings last used per food, so the picker starts there. */
export const useLastServings = sharedStored<Record<string, number>>('last-servings', {});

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
    for (const f of STAPLES) byId.set(f.id, f);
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
