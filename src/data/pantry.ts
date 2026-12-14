// Pantry ingredients, the way you'd say them at home ("Chicken", "Rice"), each mapped to the built-in foods it covers.
// Recipes match on these groups, so having chicken breast also counts for a recipe written with chicken thigh.

export interface PantryGroup {
  id: string;
  name: string;
  cat: string;
  foods: string[];
}

const G = (cat: string, rows: [string, string, string[]][]): PantryGroup[] =>
  rows.map(([id, name, foods]) => ({ id, name, cat, foods: foods.map((f) => `s:${f}`) }));

export const PANTRY_GROUPS: PantryGroup[] = [
  ...G('Protein', [
    ['chicken', 'Chicken', ['chicken-breast-cooked', 'chicken-thigh-cooked-skinless', 'rotisserie-chicken-meat']],
    ['ground-beef', 'Ground beef', ['ground-beef-80-20-cooked', 'ground-beef-90-10-cooked']],
    ['ground-turkey', 'Ground turkey', ['ground-turkey-93-7-cooked']],
    ['steak', 'Steak', ['steak-sirloin-cooked']],
    ['pork-chops', 'Pork chops', ['pork-chop-cooked']],
    ['salmon', 'Salmon', ['salmon-cooked']],
    ['white-fish', 'White fish', ['tilapia-cooked']],
    ['shrimp', 'Shrimp', ['shrimp-cooked']],
    ['tuna', 'Canned tuna', ['tuna-canned-in-water-drained']],
    ['eggs', 'Eggs', ['egg-large', 'egg-whites']],
    ['bacon', 'Bacon', ['bacon-cooked']],
    ['sausage', 'Sausage', ['pork-sausage-links']],
    ['deli', 'Deli meat', ['deli-turkey', 'deli-ham']],
    ['hot-dogs', 'Hot dogs', ['hot-dog-beef']],
    ['tofu', 'Tofu', ['tofu-firm']],
    ['whey', 'Protein powder', ['whey-protein-powder']],
  ]),
  ...G('Dairy', [
    ['milk', 'Milk', ['whole-milk', '2-milk', 'skim-milk', 'chocolate-milk-whole']],
    ['greek-yogurt', 'Greek yogurt', ['greek-yogurt-plain-nonfat', 'greek-yogurt-plain-whole']],
    ['cottage-cheese', 'Cottage cheese', ['cottage-cheese-4']],
    ['cheese', 'Cheese', ['cheddar-cheese', 'mozzarella-part-skim', 'string-cheese', 'american-cheese']],
    ['cream-cheese', 'Cream cheese', ['cream-cheese']],
    ['sour-cream', 'Sour cream', ['sour-cream']],
    ['butter', 'Butter', ['butter']],
    ['ice-cream', 'Ice cream', ['ice-cream-vanilla']],
  ]),
  ...G('Grains', [
    ['rice', 'Rice', ['white-rice-cooked', 'white-rice-dry', 'brown-rice-cooked']],
    ['oats', 'Oats', ['oats-old-fashioned-dry', 'instant-oatmeal-packet-flavored']],
    ['pasta', 'Pasta', ['pasta-dry', 'pasta-cooked']],
    ['bread', 'Bread', ['bread-white', 'bread-whole-wheat']],
    ['bagels', 'Bagels', ['bagel-plain']],
    ['english-muffins', 'English muffins', ['english-muffin']],
    ['tortillas', 'Tortillas', ['flour-tortilla-10', 'corn-tortilla']],
    ['potatoes', 'Potatoes', ['potato-baked']],
    ['sweet-potatoes', 'Sweet potatoes', ['sweet-potato-baked']],
    ['quinoa', 'Quinoa', ['quinoa-cooked']],
    ['granola', 'Granola', ['granola']],
    ['cereal', 'Cereal', ['toasted-oat-cereal', 'frosted-corn-flakes']],
    ['pancake-mix', 'Pancake mix', ['pancakes-from-mix-4']],
    ['ramen', 'Instant ramen', ['ramen-instant']],
    ['mac-cheese', 'Boxed mac & cheese', ['mac-and-cheese-boxed-made']],
    ['crackers', 'Crackers', ['saltine-crackers', 'rice-cakes']],
  ]),
  ...G('Beans & nuts', [
    ['black-beans', 'Black beans', ['black-beans-canned']],
    ['pinto-beans', 'Pinto / refried beans', ['pinto-beans-canned', 'refried-beans']],
    ['chickpeas', 'Chickpeas', ['chickpeas-canned']],
    ['lentils', 'Lentils', ['lentils-cooked']],
    ['hummus', 'Hummus', ['hummus']],
    ['peanut-butter', 'Peanut butter', ['peanut-butter', 'almond-butter']],
    ['nuts', 'Nuts / trail mix', ['almonds', 'peanuts-roasted', 'cashews', 'walnuts', 'trail-mix']],
  ]),
  ...G('Fruit & veg', [
    ['bananas', 'Bananas', ['banana']],
    ['apples', 'Apples', ['apple']],
    ['berries', 'Berries', ['strawberries', 'blueberries', 'frozen-mixed-berries']],
    ['pineapple', 'Pineapple', ['pineapple']],
    ['avocado', 'Avocado', ['avocado']],
    ['broccoli', 'Broccoli', ['broccoli-cooked']],
    ['greens', 'Spinach / greens', ['spinach-raw', 'salad-greens']],
    ['carrots', 'Carrots', ['carrot', 'baby-carrots']],
    ['frozen-veg', 'Frozen veg', ['frozen-mixed-vegetables-cooked', 'peas-cooked', 'sweet-corn-cooked']],
    ['green-beans', 'Green beans', ['green-beans-cooked']],
    ['peppers', 'Bell peppers', ['bell-pepper']],
    ['onions', 'Onions', ['onion-chopped']],
    ['tomatoes', 'Tomatoes', ['tomato']],
    ['cucumber', 'Cucumber', ['cucumber-sliced']],
  ]),
  ...G('Pantry', [
    ['oil', 'Cooking oil', ['olive-oil', 'vegetable-oil']],
    ['soy-sauce', 'Soy sauce', ['soy-sauce']],
    ['salsa', 'Salsa', ['salsa']],
    ['marinara', 'Pasta sauce', ['marinara-sauce']],
    ['honey', 'Honey / syrup', ['honey', 'maple-syrup']],
    ['jam', 'Jam', ['jam-jelly']],
    ['mayo', 'Mayo', ['mayonnaise']],
    ['ranch', 'Ranch', ['ranch-dressing']],
    ['bbq', 'BBQ sauce', ['bbq-sauce']],
    ['chocolate', 'Dark chocolate', ['dark-chocolate-70']],
  ]),
];

/** Built-in food id -> pantry group id. */
export const GROUP_OF = new Map(PANTRY_GROUPS.flatMap((g) => g.foods.map((f) => [f, g.id] as const)));
export const GROUP_BY_ID = new Map(PANTRY_GROUPS.map((g) => [g.id, g]));
