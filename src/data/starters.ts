// Starter recipes for cheap, weekly meal prep. Editable and deletable in the app.
import type { Recipe, PlanItem } from '../logic/recipes';

export const STARTER_RECIPES: Recipe[] = [
  {
    id: 'munch-shake',
    name: 'Munch shake (PB banana oat)',
    yields: 1,
    items: [
      { foodId: 's:whole-milk', servings: 2 },
      { foodId: 's:banana', servings: 1 },
      { foodId: 's:peanut-butter', servings: 1 },
      { foodId: 's:oats-old-fashioned-dry', servings: 1 },
    ],
  },
  {
    id: 'chicken-rice-bowls',
    name: 'Chicken, rice & veg bowls',
    yields: 5,
    items: [
      { foodId: 's:chicken-thigh-cooked-skinless', servings: 5 },
      { foodId: 's:white-rice-dry', servings: 10 },
      { foodId: 's:frozen-mixed-vegetables-cooked', servings: 5 },
      { foodId: 's:olive-oil', servings: 3 },
      { foodId: 's:soy-sauce', servings: 3 },
    ],
  },
  {
    id: 'beef-bean-burritos',
    name: 'Beef & bean burritos',
    yields: 6,
    items: [
      { foodId: 's:ground-beef-80-20-cooked', servings: 4 },
      { foodId: 's:black-beans-canned', servings: 6 },
      { foodId: 's:white-rice-dry', servings: 6 },
      { foodId: 's:flour-tortilla-10', servings: 6 },
      { foodId: 's:cheddar-cheese', servings: 6 },
      { foodId: 's:salsa', servings: 6 },
    ],
  },
  {
    id: 'overnight-oats',
    name: 'Overnight oats',
    yields: 1,
    items: [
      { foodId: 's:oats-old-fashioned-dry', servings: 2 },
      { foodId: 's:whole-milk', servings: 1 },
      { foodId: 's:greek-yogurt-plain-whole', servings: 0.5 },
      { foodId: 's:peanut-butter', servings: 0.5 },
      { foodId: 's:honey', servings: 1 },
    ],
  },
];

export const STARTER_PLAN: PlanItem[] = [
  { id: 'p1', foodId: 'r:chicken-rice-bowls', amount: 1 },
  { id: 'p2', foodId: 'r:beef-bean-burritos', amount: 1 },
  { id: 'p3', foodId: 'r:munch-shake', amount: 7 },
  { id: 'p4', foodId: 's:egg-large', amount: 18 },
  { id: 'p5', foodId: 's:bread-whole-wheat', amount: 14 },
];
