// The pantry, Supercook-style: ingredients sorted into aisles, the way you'd shop for them.
// Recipes match on coarser groups (any chicken counts as chicken), so an ingredient can stand in for one group.

/** A recipe match group: the built-in foods it covers. Recipes list foods; the pantry covers groups. */
export interface MatchGroup {
  id: string;
  name: string;
  foods: string[];
}

const G = (rows: [string, string, string[]][]): MatchGroup[] => rows.map(([id, name, foods]) => ({ id, name, foods: foods.map((f) => `s:${f}`) }));

export const MATCH_GROUPS: MatchGroup[] = G([
  // Protein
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
  // Dairy
  ['milk', 'Milk', ['whole-milk', '2-milk', 'skim-milk', 'chocolate-milk-whole']],
  ['greek-yogurt', 'Greek yogurt', ['greek-yogurt-plain-nonfat', 'greek-yogurt-plain-whole']],
  ['cottage-cheese', 'Cottage cheese', ['cottage-cheese-4']],
  ['cheese', 'Cheese', ['cheddar-cheese', 'mozzarella-part-skim', 'string-cheese', 'american-cheese']],
  ['cream-cheese', 'Cream cheese', ['cream-cheese']],
  ['sour-cream', 'Sour cream', ['sour-cream']],
  ['butter', 'Butter', ['butter']],
  ['ice-cream', 'Ice cream', ['ice-cream-vanilla']],
  // Grains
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
  // Beans & nuts
  ['black-beans', 'Black beans', ['black-beans-canned']],
  ['pinto-beans', 'Pinto / refried beans', ['pinto-beans-canned', 'refried-beans']],
  ['chickpeas', 'Chickpeas', ['chickpeas-canned']],
  ['lentils', 'Lentils', ['lentils-cooked']],
  ['hummus', 'Hummus', ['hummus']],
  ['peanut-butter', 'Peanut butter', ['peanut-butter', 'almond-butter']],
  ['nuts', 'Nuts / trail mix', ['almonds', 'peanuts-roasted', 'cashews', 'walnuts', 'trail-mix']],
  // Fruit & veg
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
  // Pantry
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
]);

/** One pantry item, named in lower case the way Supercook writes it ("chicken breast"). */
export interface Ingredient {
  id: string;
  name: string;
  aisle: string;
  /** The recipe match group this ingredient counts for, if any. */
  covers?: string;
}

// Aisles in shop order. Inside each, the most common items come first: cards show those before "+N more".
const AISLE_ROWS: [string, string[]][] = [
  ['Vegetables & Greens', ['garlic', 'onion', 'carrot', 'tomato', 'potato', 'bell pepper', 'broccoli', 'spinach', 'sweet potato', 'celery', 'scallion', 'red onion', 'avocado', 'mixed greens', 'lettuce', 'cucumber', 'corn', 'peas', 'green beans', 'frozen mixed vegetables', 'hash browns', 'zucchini', 'baby carrots', 'cabbage', 'cauliflower', 'kale', 'romaine', 'cherry tomatoes', 'red potato', 'jalapeño', 'ginger', 'shallot', 'asparagus', 'brussels sprouts', 'butternut squash', 'eggplant', 'radish', 'arugula', 'coleslaw mix', 'beet']],
  ['Mushrooms', ['mushroom', 'baby bella mushroom', 'portobello mushroom', 'shiitake mushroom', 'oyster mushroom', 'enoki mushroom']],
  ['Fruits', ['banana', 'apple', 'lemon', 'lime', 'orange', 'pineapple', 'mango', 'grapes', 'peach', 'pear', 'watermelon', 'kiwi', 'cantaloupe', 'grapefruit', 'plum', 'clementine', 'coconut', 'pomegranate', 'dates', 'raisins', 'applesauce']],
  ['Berries', ['strawberry', 'blueberry', 'raspberry', 'blackberry', 'cranberry', 'cherry', 'acai berry', 'frozen mixed berries', 'dried cranberries']],
  ['Nuts & Seeds', ['peanut butter', 'almonds', 'peanuts', 'cashews', 'walnuts', 'trail mix', 'mixed nuts', 'pecans', 'pistachios', 'almond butter', 'sunflower seeds', 'chia seeds', 'flax seeds', 'pumpkin seeds', 'sesame seeds', 'hazelnuts', 'macadamia nuts']],
  ['Cheeses', ['cheddar', 'mozzarella', 'parmesan', 'cream cheese', 'sharp cheddar', 'mexican cheese blend', 'american cheese', 'string cheese', 'cottage cheese', 'ricotta', 'feta', 'swiss cheese', 'provolone', 'pepper jack', 'monterey jack', 'colby jack', 'goat cheese', 'blue cheese', 'gouda', 'brie', 'queso fresco']],
  ['Dairy & Eggs', ['egg', 'milk', 'butter', 'greek yogurt', 'sour cream', 'heavy cream', 'yogurt', 'half and half', 'buttermilk', 'egg whites', 'chocolate milk', 'ice cream', 'whipped cream', 'sweetened condensed milk', 'evaporated milk', 'milk powder', 'ghee', 'kefir']],
  ['Dairy-Free & Meat Substitutes', ['tofu', 'almond milk', 'oat milk', 'soy milk', 'coconut milk', 'coconut cream', 'veggie burger', 'tempeh', 'vegan butter', 'vegan cheese', 'seitan']],
  ['Meats', ['ground beef', 'bacon', 'steak', 'sausage', 'ham', 'pork chops', 'beef stew meat', 'burger patty', 'deli turkey', 'deli ham', 'hot dogs', 'pepperoni', 'salami', 'italian sausage', 'ground pork', 'pork tenderloin', 'pork shoulder', 'ribs', 'chorizo', 'meatballs', 'beef jerky', 'roast beef', 'lamb']],
  ['Poultry', ['chicken breast', 'chicken thighs', 'ground turkey', 'rotisserie chicken', 'chicken wings', 'chicken drumsticks', 'chicken tenders', 'whole chicken', 'ground chicken', 'turkey breast', 'chicken sausage', 'chicken nuggets', 'turkey bacon']],
  ['Fish', ['salmon', 'canned tuna', 'fish fillets', 'tilapia', 'cod', 'canned salmon', 'tuna steak', 'catfish', 'mahi mahi', 'trout', 'halibut', 'sardines', 'anchovies', 'fish sticks']],
  ['Seafood & Seaweed', ['shrimp', 'imitation crab', 'crab', 'scallops', 'mussels', 'clams', 'lobster', 'squid', 'nori', 'seaweed snacks']],
  ['Herbs & Spices', ['garlic powder', 'onion powder', 'chili powder', 'paprika', 'cinnamon', 'cumin', 'oregano', 'parsley', 'basil', 'red pepper flakes', 'thyme', 'rosemary', 'cilantro', 'smoked paprika', 'cayenne', 'ground ginger', 'turmeric', 'nutmeg', 'dill', 'bay leaf', 'chives', 'mint', 'sage', 'coriander']],
  ['Seasonings & Spice Blends', ['italian seasoning', 'taco seasoning', 'cajun seasoning', 'seasoned salt', 'garlic salt', 'lemon pepper', 'curry powder', 'everything bagel seasoning', 'seafood seasoning', 'ranch seasoning', 'adobo seasoning', 'steak seasoning', 'garam masala', 'chinese five spice', 'pumpkin pie spice', 'chicken bouillon', 'beef bouillon']],
  ['Sugar & Sweeteners', ['sugar', 'brown sugar', 'honey', 'maple syrup', 'powdered sugar', 'dark brown sugar', 'molasses', 'agave', 'corn syrup', 'chocolate syrup', 'stevia']],
  ['Baking', ['flour', 'baking soda', 'baking powder', 'chocolate chips', 'cocoa powder', 'cornstarch', 'pancake mix', 'yeast', 'dark chocolate', 'whole wheat flour', 'cornmeal', 'cake mix', 'brownie mix', 'baking mix', 'almond flour', 'shortening', 'marshmallows', 'sprinkles', 'gelatin', 'cream of tartar', 'pie crust']],
  ['Grains & Cereals', ['white rice', 'oats', 'brown rice', 'jasmine rice', 'basmati rice', 'instant rice', 'quinoa', 'cereal', 'granola', 'instant oatmeal', 'steel cut oats', 'couscous', 'grits', 'cream of wheat', 'barley', 'farro', 'wild rice']],
  ['Legumes', ['black beans', 'pinto beans', 'chickpeas', 'refried beans', 'kidney beans', 'lentils', 'baked beans', 'cannellini beans', 'navy beans', 'great northern beans', 'edamame', 'black-eyed peas', 'lima beans', 'split peas']],
  ['Pasta', ['spaghetti', 'macaroni', 'penne', 'spiral pasta', 'egg noodle', 'instant ramen', 'boxed mac & cheese', 'fettuccine', 'linguine', 'angel hair', 'rigatoni', 'bow tie pasta', 'lasagna noodles', 'orzo', 'ravioli', 'tortellini', 'gnocchi', 'rice noodles', 'udon noodles', 'lo mein noodles', 'whole wheat pasta']],
  ['Bread & Salty Snacks', ['bread', 'flour tortillas', 'whole wheat bread', 'bagels', 'english muffins', 'hamburger buns', 'corn tortillas', 'bread crumbs', 'panko', 'tortilla chips', 'crackers', 'saltines', 'rice cakes', 'potato chips', 'pretzels', 'cookies', 'popcorn', 'hot dog buns', 'pita', 'naan', 'sourdough', 'dinner rolls', 'croutons', 'graham crackers']],
  ['Oils & Fats', ['olive oil', 'vegetable oil', 'avocado oil', 'canola oil', 'cooking spray', 'coconut oil', 'sesame oil', 'peanut oil', 'lard']],
  ['Dressings & Vinegars', ['mayonnaise', 'ranch', 'italian dressing', 'caesar dressing', 'balsamic vinegar', 'apple cider vinegar', 'white vinegar', 'rice vinegar', 'red wine vinegar', 'blue cheese dressing', 'thousand island', 'honey mustard']],
  ['Condiments', ['ketchup', 'mustard', 'soy sauce', 'hot sauce', 'bbq sauce', 'sriracha', 'worcestershire sauce', 'teriyaki sauce', 'dijon mustard', 'pickles', 'relish', 'buffalo sauce', 'hoisin sauce', 'ponzu', 'oyster sauce', 'fish sauce', 'steak sauce', 'horseradish', 'capers', 'olives']],
  ['Canned Food', ['diced tomatoes', 'chicken broth', 'tomato paste', 'tomato sauce', 'crushed tomatoes', 'beef broth', 'vegetable broth', 'canned corn', 'canned chicken', 'diced green chiles', 'cream of mushroom soup', 'cream of chicken soup', 'chicken noodle soup', 'canned chili', 'canned green beans', 'canned pumpkin', 'canned peaches']],
  ['Sauces, Spreads & Dips', ['marinara sauce', 'salsa', 'hummus', 'jam', 'alfredo sauce', 'pesto', 'guacamole', 'pizza sauce', 'enchilada sauce', 'queso dip', 'chocolate hazelnut spread', 'garlic butter', 'tzatziki', 'french onion dip', 'gravy']],
  ['Beverages', ['coffee', 'orange juice', 'tea', 'apple juice', 'coconut water', 'sparkling water', 'soda', 'lemonade', 'cranberry juice', 'pineapple juice', 'sports drink', 'espresso', 'cream of coconut', 'club soda']],
  ['Supplements & Extracts', ['whey protein powder', 'vanilla extract', 'protein bars', 'mass gainer', 'vegan protein powder', 'nutritional yeast', 'almond extract', 'peppermint extract', 'lemon extract', 'coconut extract', 'food coloring', 'collagen powder']],
];

/** Which ingredients count for each match group. The first one stands in for the group when older saves are upgraded. */
export const COVERS: Record<string, string[]> = {
  chicken: ['chicken breast', 'chicken thighs', 'rotisserie chicken', 'chicken tenders', 'whole chicken', 'chicken drumsticks', 'canned chicken'],
  'ground-beef': ['ground beef'],
  'ground-turkey': ['ground turkey', 'ground chicken'],
  steak: ['steak'],
  'pork-chops': ['pork chops', 'pork tenderloin'],
  salmon: ['salmon'],
  'white-fish': ['fish fillets', 'tilapia', 'cod', 'catfish', 'mahi mahi', 'halibut'],
  shrimp: ['shrimp'],
  tuna: ['canned tuna'],
  eggs: ['egg', 'egg whites'],
  bacon: ['bacon', 'turkey bacon'],
  sausage: ['sausage', 'italian sausage', 'chicken sausage'],
  deli: ['deli turkey', 'deli ham'],
  'hot-dogs': ['hot dogs'],
  tofu: ['tofu'],
  whey: ['whey protein powder', 'vegan protein powder'],
  milk: ['milk', 'chocolate milk'],
  'greek-yogurt': ['greek yogurt', 'yogurt'],
  'cottage-cheese': ['cottage cheese'],
  cheese: ['cheddar', 'sharp cheddar', 'mozzarella', 'mexican cheese blend', 'american cheese', 'string cheese', 'pepper jack', 'monterey jack', 'colby jack', 'swiss cheese', 'provolone'],
  'cream-cheese': ['cream cheese'],
  'sour-cream': ['sour cream'],
  butter: ['butter', 'ghee'],
  'ice-cream': ['ice cream'],
  rice: ['white rice', 'brown rice', 'jasmine rice', 'basmati rice', 'instant rice'],
  oats: ['oats', 'instant oatmeal', 'steel cut oats'],
  pasta: ['spaghetti', 'macaroni', 'penne', 'spiral pasta', 'egg noodle', 'fettuccine', 'linguine', 'angel hair', 'rigatoni', 'bow tie pasta', 'whole wheat pasta'],
  bread: ['bread', 'whole wheat bread', 'sourdough'],
  bagels: ['bagels'],
  'english-muffins': ['english muffins'],
  tortillas: ['flour tortillas', 'corn tortillas'],
  potatoes: ['potato', 'red potato'],
  'sweet-potatoes': ['sweet potato'],
  quinoa: ['quinoa'],
  granola: ['granola'],
  cereal: ['cereal'],
  'pancake-mix': ['pancake mix', 'baking mix'],
  ramen: ['instant ramen'],
  'mac-cheese': ['boxed mac & cheese'],
  crackers: ['crackers', 'saltines', 'rice cakes'],
  'black-beans': ['black beans'],
  'pinto-beans': ['pinto beans', 'refried beans'],
  chickpeas: ['chickpeas'],
  lentils: ['lentils'],
  hummus: ['hummus'],
  'peanut-butter': ['peanut butter', 'almond butter'],
  nuts: ['almonds', 'peanuts', 'cashews', 'walnuts', 'trail mix', 'mixed nuts', 'pecans', 'pistachios', 'hazelnuts', 'macadamia nuts'],
  bananas: ['banana'],
  apples: ['apple'],
  berries: ['strawberry', 'blueberry', 'raspberry', 'blackberry', 'frozen mixed berries', 'acai berry'],
  pineapple: ['pineapple'],
  avocado: ['avocado'],
  broccoli: ['broccoli'],
  greens: ['spinach', 'mixed greens', 'lettuce', 'romaine', 'kale', 'arugula'],
  carrots: ['carrot', 'baby carrots'],
  'frozen-veg': ['frozen mixed vegetables', 'peas', 'corn', 'canned corn'],
  'green-beans': ['green beans', 'canned green beans'],
  peppers: ['bell pepper'],
  onions: ['onion', 'red onion'],
  tomatoes: ['tomato', 'cherry tomatoes'],
  cucumber: ['cucumber'],
  oil: ['olive oil', 'vegetable oil', 'avocado oil', 'canola oil', 'coconut oil', 'peanut oil'],
  'soy-sauce': ['soy sauce'],
  salsa: ['salsa'],
  marinara: ['marinara sauce'],
  honey: ['honey', 'maple syrup'],
  jam: ['jam'],
  mayo: ['mayonnaise'],
  ranch: ['ranch'],
  bbq: ['bbq sauce'],
  chocolate: ['dark chocolate', 'chocolate chips'],
};

/** Other ways people type or say an item -> its name here. Plurals and "&" are handled without these. */
export const ALIASES: Record<string, string> = {
  rice: 'white rice',
  cheese: 'cheddar',
  'cheddar cheese': 'cheddar',
  'shredded cheese': 'cheddar',
  'mozzarella cheese': 'mozzarella',
  'parmesan cheese': 'parmesan',
  parm: 'parmesan',
  'ricotta cheese': 'ricotta',
  'feta cheese': 'feta',
  mayo: 'mayonnaise',
  chicken: 'chicken breast',
  'chicken legs': 'chicken drumsticks',
  beef: 'ground beef',
  'hamburger meat': 'ground beef',
  'stew meat': 'beef stew meat',
  'hamburger patty': 'burger patty',
  'beef patty': 'burger patty',
  turkey: 'ground turkey',
  tuna: 'canned tuna',
  fish: 'fish fillets',
  pasta: 'spaghetti',
  rotini: 'spiral pasta',
  fusilli: 'spiral pasta',
  'elbow macaroni': 'macaroni',
  farfalle: 'bow tie pasta',
  ramen: 'instant ramen',
  'mac and cheese': 'boxed mac & cheese',
  'mac n cheese': 'boxed mac & cheese',
  'macaroni and cheese': 'boxed mac & cheese',
  oatmeal: 'oats',
  'rolled oats': 'oats',
  'old fashioned oats': 'oats',
  hashbrowns: 'hash browns',
  'green onion': 'scallion',
  'spring onion': 'scallion',
  'garlic clove': 'garlic',
  'russet potato': 'potato',
  yam: 'sweet potato',
  'baby spinach': 'spinach',
  'romaine lettuce': 'romaine',
  salad: 'mixed greens',
  'spring mix': 'mixed greens',
  'salad greens': 'mixed greens',
  'frozen vegetables': 'frozen mixed vegetables',
  'frozen veggies': 'frozen mixed vegetables',
  'mixed vegetables': 'frozen mixed vegetables',
  'lemon juice': 'lemon',
  'lime juice': 'lime',
  acai: 'acai berry',
  berries: 'frozen mixed berries',
  'mixed berries': 'frozen mixed berries',
  beans: 'black beans',
  'garbanzo beans': 'chickpeas',
  'liquid egg whites': 'egg whites',
  'whole milk': 'milk',
  'skim milk': 'milk',
  'greek yoghurt': 'greek yogurt',
  yoghurt: 'yogurt',
  'heavy whipping cream': 'heavy cream',
  'whipping cream': 'heavy cream',
  'half n half': 'half and half',
  'powdered milk': 'milk powder',
  'white sugar': 'sugar',
  'granulated sugar': 'sugar',
  'confectioners sugar': 'powdered sugar',
  'icing sugar': 'powdered sugar',
  'all purpose flour': 'flour',
  'ap flour': 'flour',
  bisquick: 'baking mix',
  jello: 'gelatin',
  vanilla: 'vanilla extract',
  'protein powder': 'whey protein powder',
  whey: 'whey protein powder',
  pb: 'peanut butter',
  nutella: 'chocolate hazelnut spread',
  evoo: 'olive oil',
  'extra virgin olive oil': 'olive oil',
  'barbecue sauce': 'bbq sauce',
  marinara: 'marinara sauce',
  'pasta sauce': 'marinara sauce',
  'spaghetti sauce': 'marinara sauce',
  alfredo: 'alfredo sauce',
  'ponzu sauce': 'ponzu',
  dijon: 'dijon mustard',
  'yellow mustard': 'mustard',
  catsup: 'ketchup',
  tabasco: 'hot sauce',
  'ranch dressing': 'ranch',
  'thousand island dressing': 'thousand island',
  balsamic: 'balsamic vinegar',
  vinegar: 'white vinegar',
  acv: 'apple cider vinegar',
  'chicken stock': 'chicken broth',
  'beef stock': 'beef broth',
  'vegetable stock': 'vegetable broth',
  'canned tomatoes': 'diced tomatoes',
  'green chiles': 'diced green chiles',
  'green chilies': 'diced green chiles',
  'diced green chilies': 'diced green chiles',
  'bay leaves': 'bay leaf',
  'chili flakes': 'red pepper flakes',
  'crushed red pepper': 'red pepper flakes',
  'cayenne pepper': 'cayenne',
  'ground cumin': 'cumin',
  'ground cinnamon': 'cinnamon',
  'old bay': 'seafood seasoning',
  breadcrumbs: 'bread crumbs',
  'panko bread crumbs': 'panko',
  'panko breadcrumbs': 'panko',
  chips: 'potato chips',
  'saltine crackers': 'saltines',
  'pita bread': 'pita',
  'naan bread': 'naan',
  buns: 'hamburger buns',
  oj: 'orange juice',
  seltzer: 'sparkling water',
};

/** "Pantry Essentials": the staples most kitchens have, shown first as a quick pick. */
export const ESSENTIALS = [
  'butter', 'egg', 'garlic', 'milk', 'onion', 'sugar', 'flour', 'olive oil', 'garlic powder', 'white rice',
  'cinnamon', 'ketchup', 'soy sauce', 'mayonnaise', 'vegetable oil', 'bread', 'baking powder', 'brown sugar', 'oregano', 'potato',
  'honey', 'paprika', 'baking soda', 'spaghetti', 'peanut butter', 'chicken breast', 'onion powder', 'parsley', 'chili powder', 'mustard',
  'parmesan', 'tomato', 'carrot', 'cheddar', 'lemon', 'cumin', 'vanilla extract', 'oats', 'ground beef', 'banana',
];

/** My pantry on 2026-12-14, read from my Supercook list (73 items). Added once per device; Undo takes them back out. */
export const STARTER_PANTRY = [
  'broccoli', 'carrot', 'celery', 'garlic', 'hash browns', 'mixed greens', 'onion', 'potato', 'spinach', 'sweet potato', 'tomato',
  'apple', 'banana', 'lemon', 'lime', 'mango', 'orange', 'pineapple', 'acai berry', 'blackberry', 'strawberry',
  'cream cheese', 'mexican cheese blend', 'mozzarella', 'parmesan', 'ricotta', 'sharp cheddar',
  'butter', 'buttermilk', 'egg', 'milk', 'milk powder', 'sour cream', 'coconut cream', 'coconut milk',
  'bacon', 'beef stew meat', 'burger patty', 'ground beef', 'chicken breast', 'chicken thighs', 'fish fillets',
  'chili powder', 'garlic powder', 'onion powder', 'oregano', 'parsley',
  'brown sugar', 'dark brown sugar', 'honey', 'sugar', 'baking soda', 'flour',
  'white rice', 'black beans', 'egg noodle', 'gnocchi', 'macaroni', 'ravioli', 'spaghetti', 'spiral pasta', 'bread crumbs', 'panko',
  'avocado oil', 'olive oil', 'mayonnaise', 'mustard', 'ponzu', 'soy sauce', 'diced green chiles', 'alfredo sauce', 'garlic butter', 'cream of coconut',
];

/** "Chicken Breast" -> "chicken-breast"; accents dropped ("jalapeño" -> "jalapeno"). */
export const slug = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const COVER_OF = new Map(Object.entries(COVERS).flatMap(([group, names]) => names.map((n) => [n, group] as const)));

export const AISLES = AISLE_ROWS.map(([aisle]) => aisle);
export const INGREDIENTS: Ingredient[] = AISLE_ROWS.flatMap(([aisle, names]) =>
  names.map((name) => {
    const covers = COVER_OF.get(name);
    return covers ? { id: slug(name), name, aisle, covers } : { id: slug(name), name, aisle };
  }),
);
export const INGREDIENT_BY_ID = new Map(INGREDIENTS.map((i) => [i.id, i]));
export const ESSENTIAL_IDS = ESSENTIALS.map(slug);
export const STARTER_PANTRY_IDS = STARTER_PANTRY.map(slug);
/** Match group id -> the ingredient an older save's group id becomes. */
export const GROUP_STAND_IN = new Map(Object.entries(COVERS).map(([group, names]) => [group, slug(names[0])]));

/** Built-in food id -> match group id. */
export const GROUP_OF = new Map(MATCH_GROUPS.flatMap((g) => g.foods.map((f) => [f, g.id] as const)));
export const GROUP_BY_ID = new Map(MATCH_GROUPS.map((g) => [g.id, g]));
