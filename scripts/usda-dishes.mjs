// Builds src/data/dishes.ts: everyday dishes for the "What did you eat?" box, with USDA numbers.
// Source: USDA FoodData Central, FNDDS 2021-2023 (public domain, CC0).
// Download "Survey Foods (FNDDS)" as JSON from https://fdc.nal.usda.gov/download-datasets/, unzip it, then run:
//   node scripts/usda-dishes.mjs path/to/surveyDownload.json
// The list below is hand-picked, so one everyday word always means one dish.
import { readFileSync, writeFileSync } from 'node:fs';

// Name | USDA code:grams (+ more parts) | serving | other everyday words
// Grams come from USDA's own portion table. The name itself always works as a word.
const LIST = `
Omelet (2 eggs) | 32129990:110 | 1 omelet | omelette, egg omelet
Omelet with cheese and meat | 32130290:170 | 1 omelet | cheese omelet, ham and cheese omelet, cheese omelette, western omelet, meat omelet
Waffle | 55200010:75 | 1 waffle |
French toast | 55300010:65 | 1 slice |
Crepe | 55400010:80 | 1 crepe |
Biscuit | 52101000:45 | 1 biscuit |
Biscuit and gravy | 58128000:220 | 1 biscuit | biscuit with gravy
Cinnamon roll | 51160110:90 | 1 roll | cinnamon bun
Croissant | 51166000:57 | 1 croissant |
Hash brown | 71404000:55 | 1 patty | hashbrown
Home fries | 71403020:200 | 1 cup | breakfast potato
Bacon, egg and cheese biscuit | 34001540:160 | 1 sandwich | bacon egg and cheese, bacon egg cheese, breakfast sandwich, egg sandwich, egg and cheese sandwich, bacon egg and cheese sandwich
Sausage, egg and cheese biscuit | 34001520:190 | 1 sandwich | sausage egg and cheese, sausage egg cheese, sausage egg and cheese sandwich
Egg muffin with ham | 34001330:145 | 1 sandwich | egg mcmuffin
Sausage biscuit | 34002130:110 | 1 sandwich |
Breakfast burrito (egg and bacon) | 34003130:190 | 1 burrito | breakfast burrito, breakfast taco, bacon egg burrito
Egg burrito | 34003100:180 | 1 burrito |
Grits | 56200990:240 | 1 cup |
Cream of wheat | 56206990:240 | 1 cup |
Yogurt parfait | 11446000:150 | 1 parfait | parfait
Fruit smoothie | 11553100:432 | 16 fl oz | smoothie
Banana bread | 52405010:41 | 1 slice |
Scone | 52105100:70 | 1 scone |
Avocado toast | 51300120:33 + 63105010:75 | 1 slice |
Turkey bacon | 24208500:22 | 2 slices |
Fried chicken sandwich | 27540146:140 | 1 sandwich | chicken sandwich, crispy chicken sandwich, spicy chicken sandwich
Grilled chicken sandwich | 27540152:140 | 1 sandwich |
Crispy chicken wrap | 27540210:161 | 1 wrap | chicken wrap, snack wrap
Grilled chicken wrap | 27540300:161 | 1 wrap |
Turkey sandwich | 27540010:115 | 1 sandwich |
Turkey and cheese sandwich | 27540020:135 | 1 sandwich | turkey and cheese, turkey cheese sandwich
Turkey sub (6 inch) | 27540060:240 | 1 sub | turkey sub, turkey hoagie
Ham sandwich | 27520210:115 | 1 sandwich |
Ham and cheese sandwich | 27520220:135 | 1 sandwich | ham and cheese, ham cheese sandwich
BLT sandwich | 27520610:105 | 1 sandwich | blt, bacon lettuce tomato sandwich
Philly cheesesteak (6 inch) | 27514030:220 | 1 sub | philly cheesesteak, cheesesteak, cheese steak, philly cheese steak, steak sandwich, steak and cheese, steak and cheese sub
Italian sub (6 inch) | 27560610:250 | 1 sub | italian sub, italian sandwich, sub, sub sandwich, hoagie
Meatball sub (6 inch) | 27510700:270 | 1 sub | meatball sub, meatball sandwich
Club sandwich | 27540127:145 | 1 sandwich | turkey club, club
Cuban sandwich | 27520410:190 | 1 sandwich | cubano
Reuben sandwich | 27510950:215 | 1 sandwich | reuben
Gyro | 27516010:200 | 1 gyro |
Tuna sandwich | 27550720:180 | 1 sandwich | tuna salad sandwich
Egg salad sandwich | 32203010:180 | 1 sandwich |
Roast beef sandwich | 27513010:115 | 1 sandwich |
Grilled cheese sandwich | 14640100:116 | 1 sandwich | grilled cheese
Cheese sandwich | 14640000:102 | 1 sandwich |
PB&J sandwich | 42302010:112 | 1 sandwich | pbj, pb and j, pb j, peanut butter and jelly sandwich, peanut butter jelly sandwich, pbj sandwich
Peanut butter sandwich | 42301010:92 | 1 sandwich | pb sandwich
Pulled pork sandwich | 27500400:180 | 1 sandwich | bbq sandwich, barbecue sandwich, bbq pork sandwich
Sloppy joe | 27510100:185 | 1 sandwich |
Fish sandwich | 27550300:151 | 1 sandwich | filet o fish
Veggie burger | 41901010:160 | 1 burger |
Turkey burger | 27545100:145 | 1 burger | chicken burger
Hamburger | 27510521:145 | 1 burger |
Cheeseburger (restaurant) | 27510155:165 | 1 burger | cheeseburger, burger
Bacon cheeseburger | 27510155:165 + 22600100:16 | 1 burger | bacon burger
Double cheeseburger | 27510254:205 | 1 burger | double burger
Big Mac | 27510389:205 | 1 burger |
Quarter Pounder with cheese | 27510232:200 | 1 burger | quarter pounder
Whopper | 27510615:270 | 1 burger |
Hot dog on a bun | 27564000:102 | 1 hot dog | hot dog, hotdog
Chili dog | 27564440:166 | 1 hot dog | chili cheese dog
Corn dog | 27560300:88 | 1 corn dog |
Hot pocket | 58126100:105 | 1 pocket | pizza pocket
Beef taco | 58102010:105 | 1 taco | taco, hard taco, crunchy taco
Soft beef taco | 58102110:105 | 1 taco | soft taco
Chicken taco | 58102150:105 | 1 taco |
Pork taco | 58102130:105 | 1 taco | carnitas taco, taco al pastor
Fish taco | 58102210:100 | 1 taco |
Burrito | 58102300:220 | 1 burrito |
Beef burrito | 58102320:220 | 1 burrito |
Chicken burrito | 58102510:220 | 1 burrito |
Bean burrito | 58102610:190 | 1 burrito | bean and cheese burrito
Burrito bowl | 58102700:270 | 1 bowl |
Chicken burrito bowl | 58102760:270 | 1 bowl |
Beef burrito bowl | 58102710:225 | 1 bowl | steak burrito bowl
Cheese quesadilla | 58104700:140 | 1 quesadilla | quesadilla
Chicken quesadilla | 58104740:140 | 1 quesadilla |
Nachos | 58104105:250 | 1 plate |
Enchilada | 58102800:150 | 1 enchilada |
Chicken enchilada | 58102830:150 | 1 enchilada |
Tamale | 58103100:140 | 1 tamale |
Fajita | 58104990:95 | 1 fajita |
Chicken fajita | 58105000:95 | 1 fajita |
Empanada | 58116100:130 | 1 empanada |
Taco salad | 58101930:225 | 1 salad |
Guacamole | 63409010:60 | 1/4 cup | guac
Queso dip | 14620150:60 | 1/4 cup | queso, nacho cheese, cheese dip
Churro | 53520200:45 | 1 churro |
Spaghetti with meat sauce | 58146322:250 | 1 cup | spaghetti and meat sauce, pasta with meat sauce, pasta and meat sauce, spaghetti bolognese, pasta bolognese, bolognese
Spaghetti and meatballs | 58146210:250 + 27160100:129 | 1 plate (1 cup pasta and 3 meatballs) | spaghetti with meatballs, pasta and meatballs, pasta with meatballs
Pasta with tomato sauce | 58146210:250 | 1 cup | pasta with sauce, pasta and sauce, spaghetti with sauce, spaghetti and sauce
Lasagna | 58130011:206 | 1 piece |
Fettuccine alfredo | 58146381:250 | 1 cup | alfredo, alfredo pasta, pasta alfredo
Chicken alfredo | 58146421:250 | 1 cup | chicken fettuccine alfredo, chicken alfredo pasta, fettuccine alfredo with chicken
Shrimp alfredo | 58146441:250 | 1 cup | shrimp fettuccine alfredo
Ravioli with sauce | 58131110:250 | 1 cup | ravioli, cheese ravioli
Baked ziti | 58146120:250 | 1 cup | ziti
Chicken parmesan | 27146300:182 | 1 piece | chicken parm, chicken parmigiana
Meatballs | 27160100:129 | 3 meatballs |
Garlic bread | 51121015:79 | 1 slice |
Breadstick | 51184200:43 | 1 breadstick |
Calzone | 58108010:212 | 1/2 calzone | stromboli
Meat pizza (14") | 58106655:150 | 1 slice | meat lover pizza, sausage pizza, supreme pizza
Mozzarella sticks | 14660200:132 | 3 sticks | mozz stick
Fried rice | 58150310:198 | 1 cup |
Chicken fried rice | 58150320:198 | 1 cup |
Shrimp fried rice | 58150510:198 | 1 cup |
Pork fried rice | 58150330:198 | 1 cup |
Lo mein | 58136110:200 | 1 cup | chow mein
Chicken lo mein | 58136160:200 | 1 cup | chicken chow mein
Orange chicken | 27146350:189 | 3/4 cup |
General Tso chicken | 27445150:146 | 1 cup | general tso
Sesame chicken | 27146360:189 | 3/4 cup |
Sweet and sour chicken | 27146100:189 | 3/4 cup |
Teriyaki chicken | 27145000:183 | 3/4 cup | chicken teriyaki
Beef and broccoli | 27415110:217 | 1 cup | beef broccoli, beef with broccoli
Beef stir fry | 27416400:162 | 1 cup |
Pad thai | 58137210:200 | 1 cup |
Sushi roll | 58151100:180 | 1 roll (6 pieces) | sushi
California roll | 58151180:180 | 1 roll (6 pieces) |
Salmon roll | 58151200:180 | 1 roll (6 pieces) |
Tuna roll | 58151220:180 | 1 roll (6 pieces) | spicy tuna roll
Fried dumplings | 58111110:125 | 5 dumplings | dumpling, potsticker, pot sticker, gyoza
Steamed dumplings | 58112510:125 | 5 dumplings |
Egg roll | 58110130:64 | 1 egg roll |
Spring roll | 58110110:64 | 1 roll |
Crab rangoon | 58111200:92 | 4 pieces |
Chicken curry | 27146150:240 | 1 cup | curry, curry chicken
Chicken curry with rice | 27146155:200 | 1 cup | chicken curry and rice, curry with rice
Pho | 28310330:490 | 1 bowl (2 cups) | beef pho
Ramen bowl | 58407034:490 | 1 bowl (2 cups) | tonkotsu ramen, tonkotsu
Miso soup | 41601070:245 | 1 cup |
Wonton soup | 58408010:245 | 1 cup |
Egg drop soup | 32300100:245 | 1 cup |
Hot and sour soup | 28340750:245 | 1 cup |
Samosa | 58124500:100 | 1 samosa |
Naan | 51108100:89 | 1/2 naan |
Pita bread | 51109100:57 | 1 pita | pita
Falafel | 41209000:51 | 3 patties |
Falafel sandwich | 41901030:215 | 1 sandwich | falafel wrap, falafel pita
Chicken wings | 24168000:210 | 6 wings | wing, hot wing, buffalo wing, boneless wing
Chicken tenders | 24198739:150 | 3 tenders | tender, chicken strip, chicken finger
Fried chicken | 24127200:175 | 1 piece | fried chicken breast
Chicken drumstick | 24140210:60 | 1 drumstick | drumstick, chicken leg
Chicken pot pie | 27347100:250 | 1 pie | pot pie
Meatloaf | 27260010:108 | 1 slice | meat loaf
Beef stew | 27311410:255 | 1 cup | stew
Chili | 27111400:255 | 1 cup | beef chili, chili con carne
Pulled pork | 27120030:120 | 1/2 cup | bbq pork
Ribs | 22700000:140 | 4 ribs | bbq rib, pork rib, spare rib, baby back rib
Carnitas | 22002050:68 | 1/2 cup |
Corned beef hash | 27211400:220 | 1 cup |
Shepherd's pie | 27311510:200 | 1 cup |
Beef stroganoff | 27113100:256 | 1 cup | stroganoff
Jambalaya | 27363100:244 | 1 cup |
Fried shrimp | 26319140:90 | 6 shrimp |
Fried fish | 26100140:90 | 1 fillet |
Fish sticks | 26100270:85 | 3 sticks |
Crab cake | 27250040:85 | 1 cake |
Sardines | 26139180:75 | 1 can |
Bratwurst | 25220350:75 | 1 link | brat
Chorizo | 25220710:75 | 1 link |
Mashed potatoes | 71501000:125 | 1/2 cup | mashed potato
Tater tots | 71505000:72 | 9 tots | tot, tater tot
Onion rings | 75415022:120 | 12 rings |
Sweet potato fries | 73410200:90 | 1 order |
Cheese fries | 71402500:130 | 1 order |
Chili cheese fries | 71402510:227 | 1 order |
Coleslaw | 75141000:110 | 1/2 cup | slaw
Potato salad | 71603010:138 | 1/2 cup |
Macaroni salad | 58148120:102 | 1/2 cup | pasta salad
Cornbread | 52201000:60 | 1 piece |
Stuffing | 51182010:100 | 1/2 cup |
Baked beans | 41201010:130 | 1/2 cup |
Plantains, fried | 71900200:85 | 1/2 cup | plantain, fried plantain, maduro, sweet plantain
Caesar salad | 72116150:158 + 83102000:29.4 | 1 bowl (2 cups with 2 tbsp dressing) | caesar
Chicken caesar salad | 27446360:311 + 83102000:29.4 | 1 salad | chicken caesar, caesar salad with chicken
Side salad (no dressing) | 75143000:94 | 1 salad | side salad, garden salad, house salad, green salad
Chicken salad (with mayo) | 27446200:113 | 1/2 cup | chicken salad
Tuna salad | 27450060:119 | 1/2 cup |
Egg salad | 32103000:111 | 1/2 cup |
Chicken noodle soup | 58403040:245 | 1 cup | chicken soup
Tomato soup | 74602010:245 | 1 cup |
Clam chowder | 28355110:255 | 1 cup |
Broccoli cheddar soup | 72302100:255 | 1 cup | broccoli cheese soup, broccoli cheddar
Minestrone | 75651000:245 | 1 cup | minestrone soup
Lentil soup | 41603010:255 | 1 cup |
Vegetable soup | 75649110:245 | 1 cup | veggie soup
French onion soup | 75608100:245 | 1 cup | onion soup
Potato soup | 71801000:255 | 1 cup |
Brownie | 53204000:50 | 1 brownie |
Cake | 53100100:175 | 1 slice | chocolate cake, birthday cake, vanilla cake
Cupcake | 53100100:90 | 1 cupcake |
Cheesecake | 53104500:175 | 1 slice |
Apple pie | 53301000:150 | 1 slice |
Pumpkin pie | 53347000:150 | 1 slice |
Pie | 53300100:150 | 1 slice |
Tiramisu | 13252600:175 | 1 piece |
Flan | 13210350:130 | 1/2 cup |
Snickers bar | 91705520:55 | 1 bar | snickers, candy bar, chocolate bar
Kit Kat or Twix | 91705080:45 | 1 bar | kit kat, twix, kitkat
Reese's cups | 91705530:45 | 2 pieces | reese, peanut butter cup, reese cup
M&Ms | 91746100:45 | 1 bag | m and m, m and ms, mnm
Gummy candy | 91745010:60 | 1 bag | gummy, gummies, gummy bear, gummy worm, sour patch kid
Skittles | 91745110:60 | 1 bag | starburst
Fruit snacks | 91746300:30 | 1 bag | fruit snack
Rice Krispies treat | 53714400:28 | 1 bar | rice krispy treat, rice krispie treat, rice crispy treat
Milkshake | 11542100:405 | 14 fl oz | milk shake, chocolate shake, vanilla shake, chocolate milkshake, vanilla milkshake
Frozen yogurt | 11459990:175 | 1 cup | froyo
Ice cream sundae | 13121000:180 | 1 sundae | sundae
Ice cream cone | 13120740:125 | 1 cone |
Ice cream sandwich | 13120500:75 | 1 sandwich |
Popsicle | 91610900:50 | 1 popsicle |
Pudding | 13200110:130 | 1/2 cup | chocolate pudding
Jello | 91501010:120 | 1/2 cup | jell o
Cheese crackers | 54304000:28 | 1 oz | cheez it, cheese it
Goldfish crackers | 54304020:28 | 1 oz | goldfish
Doritos | 54401110:28 | 1 oz | nacho chip, dorito
Cheetos | 54401055:28 | 1 oz | cheeto, cheese puff
Pita chips | 54402700:28 | 1 oz |
Buttered popcorn | 54403056:42 | 3 cups | butter popcorn, microwave popcorn
Soft pretzel | 54408400:120 | 1 pretzel |
Oreos | 53209015:33 | 3 cookies | oreo, sandwich cookie
Almond milk | 11350040:244 | 1 cup |
Oat milk | 11360200:244 | 1 cup |
Soy milk | 11320000:244 | 1 cup |
Energy drink | 95311000:496 | 16 fl oz | monster, monster energy
Red Bull | 95310600:260 | 8.4 fl oz | redbull
Energy drink, sugar-free | 95312600:360 | 12 fl oz | sugar free energy drink, sugar free red bull, sugar free monster, zero sugar energy drink, white monster, celsius
Sweet iced tea | 92308000:372 | 12 fl oz | sweet tea, iced tea, ice tea, sweetened iced tea
Lemonade | 92510955:372 | 12 fl oz |
Diet soda | 92400100:360 | 12 fl oz | diet coke, coke zero, diet pepsi, zero sugar soda, zero sugar coke
Coffee with cream | 92101000:360 + 12100100:30 | 12 fl oz | coffee and cream
Coffee with cream and sugar | 92101000:360 + 12100100:30 + 91101000:8 | 12 fl oz | coffee with sugar and cream, coffee with creamer, coffee and creamer
Cappuccino | 92161000:360 | 12 fl oz |
Mocha | 92101950:372 | 12 fl oz | mocha latte
Iced latte | 92102500:360 | 12 fl oz |
Frappuccino | 92101925:496 | 16 fl oz | frappe
Hot chocolate | 11512005:248 | 8 fl oz | hot cocoa
Cranberry juice | 64100200:248 | 8 fl oz |
Kombucha | 92306920:372 | 12 fl oz |
Protein shake, bottled | 95120010:341 | 11 fl oz | bottled protein shake, premier protein, premier protein shake, ready to drink protein shake
Light beer | 93102000:360 | 12 fl oz | bud light, coors light, miller lite
Hard seltzer | 93106600:360 | 12 fl oz | white claw
Wine | 93401010:150 | 1 glass (5 fl oz) | red wine, white wine
Margarita | 93301100:225 | 1 drink |
Liquor | 93505000:42 | 1 shot | vodka, tequila, whiskey, rum, vodka shot, tequila shot
Pear | 63137010:180 | 1 pear |
Peach | 63135010:150 | 1 peach |
Plum | 63143010:75 | 1 plum |
Kiwi | 63126500:75 | 1 kiwi |
Watermelon | 63149010:155 | 1 cup |
Cantaloupe | 63109010:155 | 1 cup | melon
Cherries | 63115010:150 | 1 cup |
Raspberries | 63219000:150 | 1 cup |
Grapefruit | 61101010:154 | 1/2 grapefruit |
Asparagus | 75202020:96 | 6 spears |
Cauliflower | 75214020:160 | 1 cup |
Brussels sprouts | 75209020:160 | 1 cup | brussel sprout
Kale, cooked | 72119220:135 | 1 cup | kale
Celery | 75109000:40 | 1 stalk |
Lettuce | 75113000:35 | 1 cup |
`;

const foods = new Map(JSON.parse(readFileSync(process.argv[2], 'utf8')).SurveyFoods.map((f) => [f.foodCode, f]));
// Nutrient ids: energy (kcal), protein, carbohydrate, fat. Amounts are per 100 g.
const IDS = [1008, 1003, 1005, 1004];
const round = (n, places) => Number(n.toFixed(places));

const seen = new Map();
const rows = LIST.trim().split('\n').map((line) => {
  const [name, parts, serving, words = ''] = line.split('|').map((x) => x.trim());
  let grams = 0;
  const sum = [0, 0, 0, 0];
  for (const part of parts.split('+')) {
    const [code, g] = part.trim().split(':');
    const f = foods.get(code);
    if (!f || !(Number(g) > 0)) throw new Error(`${name}: bad part ${part}`);
    grams += Number(g);
    IDS.forEach((id, i) => {
      const n = f.foodNutrients.find((x) => x.nutrient.id === id);
      if (n?.amount === undefined) throw new Error(`${name}: ${code} has no nutrient ${id}`);
      sum[i] += (n.amount * Number(g)) / 100;
    });
  }
  const list = words.split(',').map((w) => w.trim()).filter(Boolean);
  for (const w of [name.toLowerCase(), ...list]) {
    if (seen.has(w)) throw new Error(`"${w}" is both ${seen.get(w)} and ${name}`);
    seen.set(w, name);
  }
  return [name, serving, Math.round(grams), Math.round(sum[0]), round(sum[1], 1), round(sum[2], 1), round(sum[3], 1), ...(list.length ? [list.join(', ')] : [])];
});

writeFileSync(
  new URL('../src/data/dishes.ts', import.meta.url),
  `// Made by scripts/usda-dishes.mjs. Don't edit by hand: change the list there and run it again.
// Everyday dishes with USDA FoodData Central numbers (FNDDS 2021-2023, public domain). Averages, not brands.
import type { Food } from '../logic/foods';

// [name, serving, grams, kcal, protein, carbs, fat, other words for it]
type Row = [string, string, number, number, number, number, number, string?];

const DATA: Row[] = [
${rows.map((r) => `  ${JSON.stringify(r).replace(/","/g, '", "').replace(/,(?=[\d"])/g, ', ').replace(/ {2,}/g, ' ')},`).join('\n')}
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const DISHES: Food[] = DATA.map(([name, serving, grams, kcal, protein, carbs, fat]) => ({
  id: \`u:\${slug(name)}\`,
  name,
  serving,
  grams,
  kcal,
  protein,
  carbs,
  fat,
  source: 'staple' as const,
  cat: 'dishes',
}));

/** Everyday words -> dish name, for the "What did you eat?" box. */
export const DISH_WORDS: Record<string, string> = Object.fromEntries(DATA.flatMap(([name, , , , , , , words]) => (words ? words.split(', ').map((w) => [w, name]) : [])));
`,
);
console.log(`${rows.length} dishes, ${seen.size} words`);
for (const r of rows) {
  const macros = r[4] * 4 + r[5] * 4 + r[6] * 9;
  // Alcohol has calories that aren't protein, carbs or fat.
  if (Math.abs(macros - r[3]) > Math.max(25, r[3] * 0.12)) console.log(`check: ${r[0]} ${r[3]} kcal, macros say ${Math.round(macros)}`);
}
