// Built-in recipe ideas: cheap, high-calorie meals made only from the built-in foods, so every macro is computed.
// "daily" = one serving to cook now; "prep" = a batch for the week. Optional ingredients don't count against pantry matches.
import type { Meal } from '../logic/foods';

export type RecipeKind = 'daily' | 'prep';

export interface LibraryRecipe {
  id: string;
  name: string;
  kind: RecipeKind;
  /** Which meal it suits (prep batches are eaten one serving at a time). */
  slot: Meal;
  yields: number;
  minutes: number;
  items: { foodId: string; servings: number; optional?: boolean }[];
  steps: string[];
}

// [foodSlug, servings, optional?]
type I = [string, number, boolean?];
const R = (id: string, name: string, kind: RecipeKind, slot: Meal, yields: number, minutes: number, items: I[], steps: string[]): LibraryRecipe => ({
  id,
  name,
  kind,
  slot,
  yields,
  minutes,
  items: items.map(([f, servings, optional]) => ({ foodId: `s:${f}`, servings, ...(optional ? { optional } : {}) })),
  steps,
});

export const LIBRARY: LibraryRecipe[] = [
  // Breakfast
  R('egg-burrito', 'Egg & cheese breakfast burrito', 'daily', 'breakfast', 1, 10,
    [['flour-tortilla-10', 1], ['egg-large', 3], ['cheddar-cheese', 1], ['salsa', 1, true], ['butter', 0.5, true]],
    ['Scramble the eggs (in butter if you have it).', 'Fill the tortilla with eggs, cheese and salsa. Roll it up.']),
  R('pb-banana-toast', 'Peanut butter banana toast', 'daily', 'breakfast', 1, 5,
    [['bread-whole-wheat', 2], ['peanut-butter', 1], ['banana', 1], ['honey', 0.5, true]],
    ['Toast the bread.', 'Spread peanut butter, top with banana slices and a drizzle of honey.']),
  R('pb-oatmeal', 'Peanut butter oatmeal', 'daily', 'breakfast', 1, 5,
    [['oats-old-fashioned-dry', 1.5], ['whole-milk', 1], ['peanut-butter', 1], ['banana', 1, true], ['honey', 0.5, true]],
    ['Microwave oats and milk for about 2 minutes, stirring once.', 'Stir in peanut butter. Top with banana and honey.']),
  R('yogurt-bowl', 'Greek yogurt granola bowl', 'daily', 'breakfast', 1, 3,
    [['greek-yogurt-plain-whole', 1], ['granola', 1], ['blueberries', 0.5, true], ['honey', 0.5, true]],
    ['Top the yogurt with granola, berries and honey.']),
  R('bagel-egg-sandwich', 'Bagel egg sandwich', 'daily', 'breakfast', 1, 10,
    [['bagel-plain', 1], ['egg-large', 2], ['american-cheese', 1], ['bacon-cooked', 1, true]],
    ['Toast the bagel. Fry the eggs.', 'Stack eggs, cheese and bacon in the bagel.']),
  R('pancakes-eggs', 'Pancakes & eggs', 'daily', 'breakfast', 1, 15,
    [['pancakes-from-mix-4', 1], ['egg-large', 2], ['maple-syrup', 2], ['butter', 0.5, true]],
    ['Make 3 pancakes from the mix.', 'Fry or scramble 2 eggs. Syrup on top.']),
  R('sausage-muffin', 'Sausage egg muffin', 'daily', 'breakfast', 1, 10,
    [['english-muffin', 1], ['pork-sausage-links', 1], ['egg-large', 1], ['american-cheese', 1]],
    ['Cook the sausage and the egg.', 'Toast the muffin and stack it all with the cheese.']),
  R('cereal-milk', 'Big bowl of cereal', 'daily', 'breakfast', 1, 2,
    [['toasted-oat-cereal', 2], ['whole-milk', 1.5], ['banana', 1, true]],
    ['Cereal, milk, sliced banana.']),

  // Lunch
  R('chicken-wrap', 'Chicken ranch wrap', 'daily', 'lunch', 1, 5,
    [['flour-tortilla-10', 1], ['chicken-breast-cooked', 1], ['cheddar-cheese', 1], ['salad-greens', 0.5, true], ['ranch-dressing', 1, true]],
    ['Warm the tortilla.', 'Fill with chicken, cheese, greens and ranch. Roll it up.']),
  R('tuna-melt', 'Tuna melt', 'daily', 'lunch', 1, 10,
    [['bread-whole-wheat', 2], ['tuna-canned-in-water-drained', 1], ['mayonnaise', 1], ['american-cheese', 1], ['butter', 0.5, true]],
    ['Mix tuna and mayo.', 'Make a sandwich with the cheese and toast it in a pan until golden.']),
  R('turkey-sandwich', 'Turkey & cheese sandwich', 'daily', 'lunch', 1, 5,
    [['bread-whole-wheat', 2], ['deli-turkey', 2], ['cheddar-cheese', 1], ['mayonnaise', 1], ['tomato', 0.5, true]],
    ['Stack turkey, cheese, mayo and tomato between the bread.']),
  R('chicken-rice-bowl', 'Chicken rice bowl', 'daily', 'lunch', 1, 10,
    [['white-rice-cooked', 1.5], ['chicken-thigh-cooked-skinless', 1], ['broccoli-cooked', 1, true], ['soy-sauce', 1, true]],
    ['Warm the rice and chicken.', 'Add broccoli and a splash of soy sauce.']),
  R('bean-quesadilla', 'Bean & cheese quesadilla', 'daily', 'lunch', 1, 10,
    [['flour-tortilla-10', 2], ['black-beans-canned', 1], ['cheddar-cheese', 2], ['salsa', 1, true], ['sour-cream', 1, true]],
    ['Fill one tortilla with beans and cheese, top with the other.', 'Cook in a dry pan, 2–3 minutes a side. Salsa and sour cream on the side.']),
  R('ramen-upgrade', 'Upgraded ramen', 'daily', 'lunch', 1, 8,
    [['ramen-instant', 1], ['egg-large', 2], ['frozen-mixed-vegetables-cooked', 0.5, true]],
    ['Cook the ramen. Crack in the eggs for the last 2 minutes.', 'Stir in frozen veg until hot.']),
  R('rotisserie-plate', 'Rotisserie chicken & potato', 'daily', 'lunch', 1, 10,
    [['rotisserie-chicken-meat', 1.5], ['potato-baked', 1], ['butter', 1], ['green-beans-cooked', 1, true]],
    ['Microwave the potato about 6 minutes, until soft. Butter it.', 'Serve with chicken and green beans.']),
  R('pasta-meat-sauce', 'Pasta with meat sauce', 'daily', 'dinner', 1, 20,
    [['pasta-cooked', 2], ['ground-beef-90-10-cooked', 1], ['marinara-sauce', 1], ['mozzarella-part-skim', 1, true]],
    ['Boil the pasta. Brown the beef.', 'Stir sauce into the beef, pour over pasta, cheese on top.']),

  // Dinner
  R('steak-potato', 'Steak & buttered potato', 'daily', 'dinner', 1, 20,
    [['steak-sirloin-cooked', 1.5], ['potato-baked', 1], ['butter', 1], ['broccoli-cooked', 1, true]],
    ['Sear the steak 3–4 minutes a side. Rest 5 minutes.', 'Microwave the potato, add butter. Broccoli on the side.']),
  R('salmon-rice', 'Salmon rice bowl', 'daily', 'dinner', 1, 15,
    [['salmon-cooked', 1], ['white-rice-cooked', 1.5], ['broccoli-cooked', 1, true], ['soy-sauce', 1, true]],
    ['Bake the salmon at 400°F for 12 minutes (or pan-fry).', 'Serve over rice with broccoli and soy sauce.']),
  R('beef-tacos', 'Beef tacos', 'daily', 'dinner', 1, 15,
    [['corn-tortilla', 3], ['ground-beef-80-20-cooked', 1], ['cheddar-cheese', 1], ['salsa', 1, true], ['sour-cream', 1, true]],
    ['Brown the beef.', 'Warm the tortillas, fill with beef, cheese, salsa and sour cream.']),
  R('cheesy-chicken-pasta', 'Cheesy chicken pasta', 'daily', 'dinner', 1, 20,
    [['pasta-cooked', 2], ['chicken-breast-cooked', 1], ['mozzarella-part-skim', 1], ['butter', 1], ['spinach-raw', 0.5, true]],
    ['Boil the pasta.', 'Toss with butter, chicken, cheese and spinach until melted.']),
  R('shrimp-fried-rice', 'Shrimp fried rice', 'daily', 'dinner', 1, 15,
    [['white-rice-cooked', 1.5], ['shrimp-cooked', 1], ['egg-large', 2], ['peas-cooked', 1, true], ['soy-sauce', 1], ['vegetable-oil', 1]],
    ['Scramble the eggs in the oil, push aside.', 'Add rice, shrimp and peas. Fry 3–4 minutes with soy sauce.']),
  R('pork-chop-sweet-potato', 'Pork chop & sweet potato', 'daily', 'dinner', 1, 20,
    [['pork-chop-cooked', 1], ['sweet-potato-baked', 1], ['butter', 1, true], ['green-beans-cooked', 1, true]],
    ['Pan-fry the pork chop 4–5 minutes a side.', 'Microwave the sweet potato about 5 minutes. Butter and green beans on the side.']),
  R('loaded-potato', 'Loaded baked potato', 'daily', 'dinner', 1, 10,
    [['potato-baked', 1], ['cheddar-cheese', 1], ['sour-cream', 1], ['bacon-cooked', 1], ['broccoli-cooked', 0.5, true]],
    ['Microwave the potato about 6 minutes.', 'Split it and load with cheese, bacon, sour cream and broccoli.']),

  // Snacks
  R('munch-shake-daily', 'Munch shake (PB banana oat)', 'daily', 'snacks', 1, 3,
    [['whole-milk', 2], ['banana', 1], ['peanut-butter', 1], ['oats-old-fashioned-dry', 1, true]],
    ['Blend everything until smooth.']),
  R('protein-shake', 'Protein milkshake', 'daily', 'snacks', 1, 2,
    [['whey-protein-powder', 1], ['whole-milk', 2], ['banana', 1, true]],
    ['Blend or shake hard with the milk.']),
  R('pb-apple', 'Apple & peanut butter', 'daily', 'snacks', 1, 2,
    [['apple', 1], ['peanut-butter', 1]],
    ['Slice the apple and dip.']),
  R('cottage-pineapple', 'Cottage cheese & pineapple', 'daily', 'snacks', 1, 2,
    [['cottage-cheese-4', 2], ['pineapple', 0.5], ['granola', 0.5, true]],
    ['Top the cottage cheese with pineapple and granola.']),
  R('cheese-crackers', 'Cheese & crackers', 'daily', 'snacks', 1, 2,
    [['saltine-crackers', 2], ['cheddar-cheese', 1.5]],
    ['Slice the cheese, stack on crackers.']),
  R('pb-rice-cakes', 'PB honey rice cakes', 'daily', 'snacks', 1, 2,
    [['rice-cakes', 3], ['peanut-butter', 1], ['honey', 0.5, true]],
    ['Spread peanut butter on the rice cakes, drizzle honey.']),
  R('choc-milk-nuts', 'Chocolate milk & almonds', 'daily', 'snacks', 1, 1,
    [['chocolate-milk-whole', 1.5], ['almonds', 1]],
    ['Pour, grab a handful, done.']),

  // Meal prep batches
  R('prep-chicken-rice', 'Chicken, rice & veg bowls', 'prep', 'lunch', 5, 45,
    [['chicken-thigh-cooked-skinless', 5], ['white-rice-dry', 10], ['frozen-mixed-vegetables-cooked', 5], ['olive-oil', 3], ['soy-sauce', 3, true]],
    ['Cook the rice. Bake the chicken thighs at 425°F for 25 minutes.', 'Cook the frozen veg with the oil.', 'Split into 5 containers, soy sauce on top.']),
  R('prep-burritos', 'Beef & bean burritos', 'prep', 'dinner', 6, 40,
    [['ground-beef-80-20-cooked', 4], ['black-beans-canned', 6], ['white-rice-dry', 6], ['flour-tortilla-10', 6], ['cheddar-cheese', 6], ['salsa', 6, true]],
    ['Cook rice. Brown beef, stir in beans.', 'Fill tortillas with rice, beef, cheese and salsa. Roll tight.', 'Wrap in foil, freeze. Microwave 2–3 minutes to eat.']),
  R('prep-overnight-oats', 'Overnight oats (5 jars)', 'prep', 'breakfast', 5, 10,
    [['oats-old-fashioned-dry', 10], ['whole-milk', 5], ['greek-yogurt-plain-whole', 2.5], ['peanut-butter', 2.5], ['honey', 5, true]],
    ['Mix everything, split into 5 jars.', 'Fridge overnight. Good for 5 days.']),
  R('prep-turkey-chili', 'Turkey chili & rice', 'prep', 'dinner', 6, 45,
    [['ground-turkey-93-7-cooked', 4], ['black-beans-canned', 4], ['pinto-beans-canned', 3], ['marinara-sauce', 3], ['onion-chopped', 2, true], ['bell-pepper', 1, true], ['white-rice-dry', 6]],
    ['Brown turkey with onion and pepper.', 'Add beans and sauce, simmer 20 minutes. Season with chili powder if you have it.', 'Serve over rice; split into 6.']),
  R('prep-pasta-bake', 'Beef pasta bake', 'prep', 'dinner', 6, 45,
    [['pasta-dry', 8], ['ground-beef-80-20-cooked', 4], ['marinara-sauce', 4], ['mozzarella-part-skim', 4]],
    ['Boil pasta 2 minutes short. Brown beef, add sauce.', 'Mix, top with cheese, bake at 375°F for 20 minutes.', 'Cut into 6.']),
  R('prep-egg-muffins', 'Egg muffins (12)', 'prep', 'breakfast', 6, 30,
    [['egg-large', 12], ['cheddar-cheese', 3], ['bell-pepper', 1, true], ['spinach-raw', 1, true], ['deli-ham', 2, true]],
    ['Whisk eggs, stir in chopped fillings and cheese.', 'Pour into a greased muffin tin, bake at 350°F for 20 minutes.', '2 muffins a serving.']),
  R('prep-honey-soy-chicken', 'Honey soy chicken & rice', 'prep', 'lunch', 5, 40,
    [['chicken-breast-cooked', 5], ['white-rice-dry', 10], ['broccoli-cooked', 5, true], ['soy-sauce', 4], ['honey', 3]],
    ['Cook rice. Cube and pan-fry the chicken.', 'Add soy sauce and honey, simmer until sticky.', 'Split with broccoli into 5.']),
  R('prep-breakfast-burritos', 'Freezer breakfast burritos', 'prep', 'breakfast', 6, 35,
    [['flour-tortilla-10', 6], ['egg-large', 12], ['pork-sausage-links', 3], ['cheddar-cheese', 6], ['potato-baked', 2, true]],
    ['Cook sausage, scramble eggs, dice potato.', 'Fill tortillas, roll, wrap in foil and freeze.', 'Microwave 2 minutes from frozen.']),
  R('prep-lentil-rice', 'Lentils & rice', 'prep', 'lunch', 5, 40,
    [['lentils-cooked', 6], ['white-rice-dry', 6], ['olive-oil', 2], ['onion-chopped', 2, true], ['carrot', 2, true]],
    ['Fry onion and carrot in the oil.', 'Add rice, lentils and water; simmer covered 20 minutes.', 'Split into 5.']),
  R('prep-salmon-sweet-potato', 'Salmon & sweet potato trays', 'prep', 'dinner', 4, 35,
    [['salmon-cooked', 4], ['sweet-potato-baked', 4], ['green-beans-cooked', 4, true], ['olive-oil', 2]],
    ['Cube sweet potatoes, toss with oil, roast at 425°F for 15 minutes.', 'Add salmon and green beans, roast 12 more minutes.', 'Split into 4.']),
  R('prep-energy-bites', 'PB oat energy bites', 'prep', 'snacks', 8, 15,
    [['oats-old-fashioned-dry', 4], ['peanut-butter', 3], ['honey', 3], ['dark-chocolate-70', 1, true]],
    ['Mix everything, chill 20 minutes.', 'Roll into 24 balls. 3 a serving.']),
  R('prep-beefy-mac', 'Beefy mac & cheese', 'prep', 'dinner', 4, 25,
    [['mac-and-cheese-boxed-made', 4], ['ground-beef-90-10-cooked', 2], ['peas-cooked', 2, true]],
    ['Make the mac & cheese. Brown the beef.', 'Stir together with peas, split into 4.']),
  R('prep-shrimp-stir-fry', 'Shrimp stir-fry & rice', 'prep', 'dinner', 4, 30,
    [['shrimp-cooked', 4], ['white-rice-dry', 8], ['frozen-mixed-vegetables-cooked', 4], ['soy-sauce', 4], ['vegetable-oil', 2]],
    ['Cook rice. Stir-fry veg in oil 4 minutes.', 'Add shrimp and soy sauce, 2–3 minutes more.', 'Split into 4.']),
];
