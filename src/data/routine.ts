// The daily routine: a fixed shake and lunch, a snack, dinner and night drink that change by weekday, an easier version of each,
// and the weekly prep session.
// Amounts are servings of built-in foods, so the calories always come from the app's own food list.
import type { Meal } from '../logic/foods';

/** What the routine is built to reach in a day. Starting it moves my target here. */
export const ROUTINE_KCAL = 2800;
export const ROUTINE_PROTEIN = 120;

export type StepId = 'pre' | 'shake' | 'bowl' | 'bagel' | 'pasta' | 'milk';

export interface Part {
  foodId: string;
  servings: number;
}

export interface Dish {
  name: string;
  /** Set on the versions of a meal that changes, so a pick survives a rename. */
  id?: string;
  parts: Part[];
  /** The one thing to do with it. */
  how: string;
  drink?: boolean;
  /** Starts from a prepped box of meat and pasta or rice. */
  boxed?: boolean;
}

export interface Step {
  id: StepId;
  /** Where it goes in the log. */
  meal: Meal;
  /** Only on rest days or only on lifting days. */
  only?: 'rest' | 'lift';
  /** Minutes after midnight. */
  time: { rest: number; lift: number };
  dish: Dish;
  /** Same idea on another weekday (0 = Sunday). */
  weekday?: Record<number, Dish>;
  /** What I can choose between on the day. The first one is `dish`. */
  versions?: Dish[];
  /** The version for each weekday, Sunday first. */
  week?: string[];
  easier: Dish;
  /** For when the easier version needs something I'm out of too. */
  backup?: Dish;
}

const p = (food: string, servings: number): Part => ({ foodId: `s:${food}`, servings });
const at = (h: number, m = 0) => h * 60 + m;

const riceBowl = (name: string, meat: Part): Dish => ({
  name,
  parts: [meat, p('white-rice-cooked', 1.5), p('broccoli-cooked', 0.5), p('olive-oil', 0.5), p('soy-sauce', 1)],
  how: 'Microwave 3 min',
});

const BAGEL = p('bagel-plain', 1);
const EGGS = p('egg-large', 2);
const SNACKS: Dish[] = [
  { id: 'pb', name: 'PB Bagel', parts: [BAGEL, p('peanut-butter', 1)], how: 'Toast it' },
  { id: 'egg-cheese', name: 'Egg & Cheese Bagel', parts: [BAGEL, EGGS, p('cheddar-cheese', 0.5)], how: 'Microwave the eggs in a mug until set' },
  { id: 'egg-cream', name: 'Egg & Cream Cheese Bagel', parts: [BAGEL, EGGS, p('cream-cheese', 0.5)], how: 'Microwave the eggs in a mug until set' },
  { id: 'yogurt', name: 'Yogurt Crunch', parts: [p('greek-yogurt-plain-nonfat', 1), p('granola', 1), p('frozen-mixed-berries', 1), p('honey', 1)], how: 'Mix it in a bowl' },
];

const CHICKEN = p('chicken-breast-cooked', 1);
const PASTA = p('pasta-cooked', 1.5);
const RICE = p('white-rice-cooked', 1.25);
const DINNERS: Dish[] = [
  { id: 'marinara', boxed: true, name: 'Chicken Pasta', parts: [CHICKEN, PASTA, p('marinara-sauce', 1), p('olive-oil', 1)], how: 'Microwave 3 min with the sauce' },
  { id: 'alfredo', boxed: true, name: 'Chicken Alfredo', parts: [CHICKEN, PASTA, p('alfredo-sauce', 2)], how: 'Microwave 3 min with the sauce' },
  { id: 'noodles', boxed: true, name: 'Garlic Soy Noodles', parts: [CHICKEN, PASTA, EGGS, p('soy-sauce', 2), p('honey', 0.5)], how: 'Microwave 3 min with garlic, stir in the eggs, 1 more min until set' },
  { id: 'fried-rice', boxed: true, name: 'Egg Fried Rice', parts: [CHICKEN, RICE, EGGS, p('soy-sauce', 2), p('olive-oil', 1)], how: 'Microwave 3 min, stir in the eggs, 1 more min until set' },
  { id: 'burrito', boxed: true, name: 'Burrito Bowl', parts: [CHICKEN, RICE, p('black-beans-canned', 1), p('cheddar-cheese', 1), p('salsa', 1)], how: 'Microwave 3 min, salsa on top' },
];

const MILK = p('whole-milk', 1);
const NIGHTS: Dish[] = [
  { id: 'chocolate', name: 'Chocolate Milk', parts: [p('chocolate-milk-whole', 1)], how: 'Pour it', drink: true },
  { id: 'honey', name: 'Honey Milk', parts: [MILK, p('honey', 1)], how: 'Warm it up', drink: true },
  { id: 'cookies', name: 'Cookies & Milk', parts: [p('chocolate-chip-cookies', 1), MILK], how: 'Dunk them' },
  { id: 'dark', name: 'Dark Chocolate & Milk', parts: [p('dark-chocolate-70', 0.5), MILK], how: 'Eat one, drink the other' },
];

export const STEPS: Step[] = [
  {
    id: 'pre',
    meal: 'snacks',
    only: 'lift',
    time: { rest: at(7, 10), lift: at(7, 10) },
    dish: { name: 'Juice & Dates', parts: [p('orange-juice', 1), p('medjool-date', 2)], how: 'Then go lift' },
    easier: { name: 'Juice & Banana', parts: [p('orange-juice', 1), p('banana', 1)], how: 'Then go lift' },
    backup: { name: 'Two Bananas', parts: [p('banana', 2)], how: 'Then go lift' },
  },
  {
    id: 'shake',
    meal: 'breakfast',
    time: { rest: at(7, 30), lift: at(9) },
    dish: {
      name: 'The Shake',
      parts: [p('whole-milk', 1.5), p('oats-old-fashioned-dry', 1), p('banana', 1), p('peanut-butter', 1), p('whey-protein-powder', 1)],
      how: 'Blend it',
      drink: true,
    },
    easier: {
      name: 'No-Blender Shake',
      parts: [p('chocolate-milk-whole', 2), p('whey-protein-powder', 1), p('banana', 1), p('peanut-butter', 1)],
      how: 'Shake the milk and powder in a bottle. Banana and peanut butter on the side.',
      drink: true,
    },
  },
  {
    id: 'bowl',
    meal: 'lunch',
    time: { rest: at(12, 30), lift: at(12, 30) },
    dish: riceBowl('Beef & Rice', p('ground-beef-90-10-cooked', 0.75)),
    weekday: { 0: riceBowl('Fish & Rice', p('tilapia-cooked', 1)), 6: riceBowl('Steak & Rice', p('steak-sirloin-cooked', 0.75)) },
    easier: {
      name: 'Lunch Shake',
      parts: [p('whole-milk', 2), p('whey-protein-powder', 1), p('banana', 1), p('peanut-butter', 0.5)],
      how: 'Blend it. Sip it over an hour if you need to.',
      drink: true,
    },
  },
  {
    id: 'bagel',
    meal: 'snacks',
    time: { rest: at(16), lift: at(16) },
    dish: SNACKS[0],
    versions: SNACKS,
    week: ['yogurt', 'pb', 'yogurt', 'egg-cheese', 'pb', 'egg-cream', 'egg-cheese'],
    easier: { name: 'Big Chocolate Milk', parts: [p('chocolate-milk-whole', 2)], how: 'Pour it. Done.', drink: true },
  },
  {
    id: 'pasta',
    meal: 'dinner',
    time: { rest: at(19), lift: at(19) },
    dish: DINNERS[0],
    versions: DINNERS,
    week: ['alfredo', 'fried-rice', 'marinara', 'alfredo', 'noodles', 'burrito', 'marinara'],
    easier: {
      name: 'Fruit Smoothie',
      parts: [p('greek-yogurt-plain-nonfat', 1), p('whole-milk', 1), p('frozen-mixed-berries', 1), p('banana', 1), p('oats-old-fashioned-dry', 1), p('whey-protein-powder', 1)],
      how: 'Blend it. Sip it over an hour if you need to.',
      drink: true,
    },
  },
  {
    id: 'milk',
    meal: 'snacks',
    only: 'rest',
    time: { rest: at(21, 30), lift: at(21, 30) },
    dish: NIGHTS[0],
    versions: NIGHTS,
    week: ['chocolate', 'honey', 'cookies', 'chocolate', 'dark', 'honey', 'cookies'],
    easier: { name: 'Two Spoons of PB', parts: [p('peanut-butter', 1)], how: 'Two big spoons, straight from the jar.' },
  },
];

/** Every dish a meal can be, not counting its easier version. */
export const dishesOf = (s: Step): Dish[] => [...new Set([s.dish, ...Object.values(s.weekday ?? {}), ...(s.versions ?? [])])];

/** How each food reads on a routine page, and which pantry items count as having it. */
export interface Item {
  name: string;
  /** Name when there is more than one, for things without a unit. */
  many?: string;
  unit: string;
  /** Units in one serving. */
  per: number;
  /** The word for it in a meal's name, so a swapped meal gets the right name. */
  word?: string;
  /** Pantry ids that count. The first one goes on the grocery list. */
  pantry: string[];
}

const DAIRY = ['s:whole-milk', 's:chocolate-milk-whole', 's:greek-yogurt-plain-nonfat', 's:whey-protein-powder', 's:cheddar-cheese', 's:cream-cheese', 's:alfredo-sauce'];
// Soy sauce is brewed with wheat.
const WHEAT = ['s:bagel-plain', 's:pasta-cooked', 's:soy-sauce'];
const COOKIES = ['s:chocolate-chip-cookies'];
const BEEF = ['s:ground-beef-90-10-cooked', 's:steak-sirloin-cooked'];
/** Foods that go together when one of them made me feel bad. `also` leaves with the family, but doesn't take it along. */
export const FAMILIES: { name: string; foods: string[]; also?: string[] }[] = [
  { name: 'dairy', foods: DAIRY, also: COOKIES },
  { name: 'wheat', foods: WHEAT, also: COOKIES },
  { name: 'egg', foods: ['s:egg-large'], also: COOKIES },
  { name: 'beef', foods: BEEF },
];

export const ITEMS: Record<string, Item> = {
  's:orange-juice': { word: 'Juice', name: 'orange juice', unit: 'cup', per: 1, pantry: ['orange-juice'] },
  's:medjool-date': { word: 'Dates', name: 'medjool date', many: 'medjool dates', unit: '', per: 1, pantry: ['dates'] },
  's:banana': { word: 'Banana', name: 'banana', many: 'bananas', unit: '', per: 1, pantry: ['banana'] },
  's:whole-milk': { word: 'Milk', name: 'whole milk', unit: 'cup', per: 1, pantry: ['milk'] },
  's:chocolate-milk-whole': { word: 'Chocolate Milk', name: 'chocolate milk', unit: 'cup', per: 1, pantry: ['chocolate-milk'] },
  's:oats-old-fashioned-dry': { name: 'oats', unit: 'cup', per: 0.5, pantry: ['oats', 'steel-cut-oats'] },
  's:peanut-butter': { word: 'PB', name: 'peanut butter', unit: 'tbsp', per: 2, pantry: ['peanut-butter'] },
  's:whey-protein-powder': { name: 'protein powder', unit: 'scoop', per: 1, pantry: ['whey-protein-powder', 'vegan-protein-powder'] },
  's:ground-beef-90-10-cooked': { word: 'Beef', name: 'cooked lean beef', unit: 'oz', per: 4, pantry: ['ground-beef'] },
  's:steak-sirloin-cooked': { word: 'Steak', name: 'cooked steak', unit: 'oz', per: 4, pantry: ['steak'] },
  's:tilapia-cooked': { word: 'Fish', name: 'cooked fish', unit: 'oz', per: 4, pantry: ['fish-fillets', 'tilapia', 'cod', 'halibut', 'mahi-mahi'] },
  's:chicken-breast-cooked': { word: 'Chicken', name: 'cooked chicken', unit: 'oz', per: 4, pantry: ['chicken-breast', 'chicken-thighs', 'chicken-tenders'] },
  's:white-rice-cooked': { word: 'Rice', name: 'cooked white rice', unit: 'cup', per: 1, pantry: ['white-rice', 'jasmine-rice', 'basmati-rice', 'instant-rice'] },
  's:pasta-cooked': { word: 'Pasta', name: 'cooked pasta', unit: 'cup', per: 1, pantry: ['spaghetti', 'spiral-pasta', 'penne', 'macaroni', 'linguine', 'fettuccine', 'rigatoni', 'angel-hair', 'bow-tie-pasta'] },
  's:broccoli-cooked': { name: 'broccoli', unit: 'cup', per: 1, pantry: ['broccoli'] },
  's:olive-oil': { name: 'olive oil', unit: 'tbsp', per: 1, pantry: ['olive-oil'] },
  's:soy-sauce': { name: 'soy sauce', unit: 'tbsp', per: 1, pantry: ['soy-sauce'] },
  's:bagel-plain': { word: 'Bagel', name: 'bagel', many: 'bagels', unit: '', per: 1, pantry: ['bagels'] },
  's:marinara-sauce': { name: 'marinara', unit: 'cup', per: 0.5, pantry: ['marinara-sauce'] },
  's:greek-yogurt-plain-nonfat': { name: 'Greek yogurt', unit: 'container', per: 1, pantry: ['greek-yogurt'] },
  's:frozen-mixed-berries': { name: 'frozen berries', unit: 'cup', per: 1, pantry: ['frozen-mixed-berries', 'strawberry', 'blueberry', 'blackberry', 'raspberry'] },
  's:egg-large': { name: 'egg', many: 'eggs', unit: '', per: 1, pantry: ['egg'] },
  's:cheddar-cheese': { name: 'cheddar', unit: 'oz', per: 1, pantry: ['cheddar', 'sharp-cheddar', 'mexican-cheese-blend', 'monterey-jack', 'colby-jack'] },
  's:cream-cheese': { name: 'cream cheese', unit: 'tbsp', per: 2, pantry: ['cream-cheese'] },
  's:granola': { name: 'granola', unit: 'cup', per: 0.5, pantry: ['granola'] },
  's:honey': { name: 'honey', unit: 'tbsp', per: 1, pantry: ['honey', 'maple-syrup'] },
  's:alfredo-sauce': { name: 'alfredo sauce', unit: 'cup', per: 0.25, pantry: ['alfredo-sauce'] },
  's:black-beans-canned': { name: 'black beans', unit: 'cup', per: 0.5, pantry: ['black-beans', 'pinto-beans'] },
  's:salsa': { name: 'salsa', unit: 'tbsp', per: 2, pantry: ['salsa'] },
  's:chocolate-chip-cookies': { name: 'cookie', many: 'cookies', unit: '', per: 2, pantry: ['cookies'] },
  's:dark-chocolate-70': { name: 'dark chocolate', unit: 'oz', per: 1, pantry: ['dark-chocolate'] },
  's:avocado': { word: 'Avocado', name: 'avocado', unit: '', per: 0.5, pantry: ['avocado'] },
  'u:soy-milk': { word: 'Soy Milk', name: 'soy milk', unit: 'cup', per: 1, pantry: ['soy-milk'] },
};

/** What stands in for a food I turned off, serving for serving times the number. Nothing listed = it just comes out. */
export const SWAPS: Record<string, [string, number]> = {
  's:peanut-butter': ['s:avocado', 1],
  's:whole-milk': ['u:soy-milk', 1],
  's:chocolate-milk-whole': ['u:soy-milk', 1.5],
  's:greek-yogurt-plain-nonfat': ['u:soy-milk', 1],
  's:bagel-plain': ['s:banana', 2],
  's:ground-beef-90-10-cooked': ['s:chicken-breast-cooked', 1],
  's:steak-sirloin-cooked': ['s:chicken-breast-cooked', 1],
  's:tilapia-cooked': ['s:chicken-breast-cooked', 1],
  's:chicken-breast-cooked': ['s:ground-beef-90-10-cooked', 1],
  's:white-rice-cooked': ['s:pasta-cooked', 1],
  's:pasta-cooked': ['s:white-rice-cooked', 1],
  's:medjool-date': ['s:banana', 0.5],
  's:orange-juice': ['s:banana', 1],
  's:banana': ['s:frozen-mixed-berries', 1.5],
};

/** Bought dry, eaten cooked: servings of the dry food per serving cooked, matched on calories. */
export const BUY_DRY: Record<string, string> = {
  's:white-rice-cooked': 's:white-rice-dry',
  's:pasta-cooked': 's:pasta-dry',
};

/** The weekly session. Amounts match one week of the steps above; a test keeps them in line. `prepSteps` fills in the {words}. */
export const PREP = {
  minutes: 90,
  boxes: 12,
  steps: [
    { do: 'Start the slow stuff', how: 'Oven to 425°F. {dry}' },
    { do: 'Bake the chicken', how: '2⅓ lb of breast on a tray until 165°F inside, about 20 to 25 min. Add one fish fillet for the last 12 min, until 145°F.' },
    { do: 'Cook the beef, then the steak', how: 'Brown 1¼ lb of lean ground beef in 3 tbsp of olive oil until 160°F. Sear ¼ lb of steak to 145°F, rest it 3 min, slice it.' },
    { do: 'Do the broccoli', how: 'Steam or microwave 2 bags.' },
    { do: 'Cool it fast', how: 'Spread the rice on a tray. Rice goes in the fridge within 1 hour, everything else within 2.' },
    { do: 'Fill 6 beef boxes', how: 'Each: 3 oz meat, 1½ cups rice, ½ cup broccoli, 1 tbsp soy sauce. 5 beef, 1 steak.' },
    { do: 'Fill 6 chicken boxes', how: 'Each: 4 oz chicken. {boxes}. No sauce: it goes on when you heat them. The fish bowl and the {sunday} are for today.' },
    { do: 'Bag 7 shakes', how: 'Each: ½ cup oats and 1 scoop of protein powder. Mornings are then pour, dump, blend.' },
    { do: 'Put it away', how: 'Fridge, for Mon to Wed: 3 beef, {fridge}. Freezer, for Thu to Sat: 2 beef, the steak, {freezer}.' },
  ],
  store: 'From Wednesday, move the next day\'s 2 boxes to the fridge each night. Reheat until steaming (165°F), once.',
};
