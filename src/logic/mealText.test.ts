import { describe, expect, it } from 'vitest';
import { MEAL_WORDS } from '../data/mealWords';
import { DISHES, DISH_WORDS } from '../data/dishes';
import { STAPLES } from '../data/staples';
import { LIBRARY } from '../data/library';
import { recipeToFood } from './recipes';
import { mealParser } from './mealText';
import { type Food } from './foods';

const base = new Map(STAPLES.map((f) => [f.id, f]));
const ALL = [...STAPLES, ...DISHES, ...LIBRARY.map((r) => recipeToFood(r, base, `b:${r.id}`, 'recipe ideas'))];
const parse = mealParser(ALL);
/** "name xservings", "?" when the amount needs a check, "!raw" when not found. */
const read = (s: string, p = parse) => p(s).map((i) => (i.food ? `${i.food.name} x${Math.round(i.servings * 100) / 100}${i.check ? '?' : ''}` : `!${i.raw}`));

describe('meal text', () => {
  it('every everyday word points at a real staple', () => {
    for (const name of Object.values(DISH_WORDS)) expect(DISHES.some((f) => f.name === name), name).toBe(true);
    for (const name of Object.values(MEAL_WORDS)) expect(STAPLES.some((f) => f.name === name), name).toBe(true);
  });

  it('finds every staple by its own name', () => {
    for (const f of STAPLES) {
      const [hit] = parse(f.name.replace(/\(.*?\)|,/g, ' '));
      expect(hit?.food?.serving, f.name).toBeTruthy();
    }
  });

  it.each([
    ['3 eggs, 2 toast, cup of rice', ['Egg, large x3', 'Bread, white x2', 'White rice, cooked x1']],
    ['three eggs and two slices of toast and a cup of rice', ['Egg, large x3', 'Bread, white x2', 'White rice, cooked x1']],
    ['3 eggs 2 toast half a cup of rice', ['Egg, large x3', 'Bread, white x2', 'White rice, cooked x0.5']],
    ['I had scrambled eggs', ['Egg, large x1?']],
    ['a scrambled egg', ['Egg, large x1']],
    ['8oz chicken breast', ['Chicken breast, cooked x2']],
    ['200 g chicken', ['Chicken breast, cooked x1.77']],
    ['1 1/2 cups rice', ['White rice, cooked x1.5']],
    ['one and a half cups of rice', ['White rice, cooked x1.5']],
    ['½ cup oats', ['Oats, old-fashioned (dry) x1']],
    ['3/4 cup rice', ['White rice, cooked x0.75']],
    ['a dozen eggs', ['Egg, large x12']],
    ['a couple of eggs', ['Egg, large x2']],
    ['1 tbsp peanut butter', ['Peanut butter x0.5']],
    ['an avocado', ['Avocado x2']],
    ['half an avocado', ['Avocado x1']],
    ['4 cookies', ['Chocolate chip cookies x2']],
    ['1 cookie', ['Chocolate chip cookies x0.5']],
    ['3 strips of bacon', ['Bacon, cooked x1.5']],
    ['a cup of 2% milk', ['2% milk x1']],
    ['2 cups whole milk', ['Whole milk x2']],
    ['mac and cheese', ['Mac and cheese (boxed, made) x1?']],
    ['a can of coke', ['Cola x1']],
    ['12 oz coke', ['Cola x1']],
    ['can of tuna', ['Tuna, canned in water (drained) x1']],
    ['2 scoops of protein', ['Whey protein powder x2']],
    ['4 oz 90/10 ground beef', ['Ground beef 90/10, cooked x1']],
    ['2 slices pepperoni pizza', ['Pepperoni pizza (14") x2']],
    ['rice 1 cup, banana x2', ['White rice, cooked x1', 'Banana x2']],
    ['a 12 oz steak', ['Steak (sirloin), cooked x3']],
    ['two 8 oz steaks', ['Steak (sirloin), cooked x4']],
    ['2 packs of ramen', ['Ramen, instant x2']],
    ['for breakfast I had 2 eggs', ['Egg, large x2']],
    ['lunch: 2 eggs', ['Egg, large x2']],
    ['a pizza', ['Cheese pizza (14") x1?']],
    ['2 eggs. 1 banana.', ['Egg, large x2', 'Banana x1']],
  ])('%s', (text, want) => expect(read(text)).toEqual(want));

  it('keeps everyday words and dish ids unique', () => {
    for (const w of Object.keys(DISH_WORDS)) expect(MEAL_WORDS[w], w).toBeUndefined();
    expect(new Set(DISHES.map((f) => f.id)).size).toBe(DISHES.length);
  });

  it('finds every dish by its name and by its other words', () => {
    for (const [w, name] of [...Object.entries(DISH_WORDS), ...DISHES.map((f) => [f.name.replace(/\(.*?\)|,/g, ' '), f.name])]) expect(parse(w).map((i) => i.food?.name), w).toEqual([name]);
  });

  it.each([
    ['grilled chicken sandwich', ['Grilled chicken sandwich x1']],
    ['chicken sandwich', ['Fried chicken sandwich x1']],
    ['3 tacos', ['Beef taco x3']],
    ['8 wings', ['Chicken wings x1.33']],
    ['12 pieces of sushi', ['Sushi roll x2']],
    ['2 california rolls', ['California roll x2']],
    ['a glass of wine', ['Wine x1']],
    ['2 shots of vodka', ['Liquor x2']],
    ['a slice of cake', ['Cake x1']],
    ['peanut butter toast', ['!peanut butter toast']],
    ['chicken with rice', ['Chicken breast, cooked x1?', 'White rice, cooked x1?']],
    ['coffee with cream', ['Coffee with cream x1']],
    ['a burger and fries', ['Cheeseburger (restaurant) x1', 'French fries (medium) x1']],
    ['spaghetti and meatballs', ['Spaghetti and meatballs x1']],
    ['2 eggs and a breakfast burrito', ['Egg, large x2', 'Breakfast burrito (egg and bacon) x1']],
  ])('dish: %s', (text, want) => expect(read(text)).toEqual(want));

  it('marks assumed amounts', () => {
    expect(read('rice')).toEqual(['White rice, cooked x1?']);
    expect(read('10 almonds')).toEqual(['Almonds x1?']);
    expect(read('2 chicken breasts')[0]).toMatch(/^Chicken breast, cooked x3\.01\?$/);
  });

  it('uses my last amount when I say none', () => {
    const p = mealParser(ALL, { usual: { 's:white-rice-cooked': 1.5 } });
    expect(read('rice', p)).toEqual(['White rice, cooked x1.5']);
    expect(read('2 cups rice', p)).toEqual(['White rice, cooked x2']);
  });

  it('never half-guesses a food it does not know', () => {
    expect(read('2 eggs and a chipotle chicken bowl')).toEqual(['Egg, large x2', '!a chipotle chicken bowl']);
    expect(read('chicken rice')).toEqual(['!chicken rice']);
    expect(parse('2 kolaches')[0]).toMatchObject({ food: null, name: 'kolaches' });
    expect(read('')).toEqual([]);
  });

  // Each of these once came back as a different food.
  it.each(['almond milk', 'french toast', 'orange chicken', 'a slice of cake', 'grilled cheese', 'baked beans', 'egg burrito', 'breakfast burrito', 'a burrito', 'mashed potatoes'])(
    'without the dish list, %s is not found, not something else',
    (text) => expect(read(text, mealParser(ALL.filter((f) => !DISHES.includes(f))))).toEqual([`!${text}`]),
  );

  it('says when a not-found phrase may just need commas', () => {
    expect(parse('eggs bacon toast')).toMatchObject([{ food: null, joined: true }]);
    expect(parse('chipotle bowl')).toMatchObject([{ food: null, joined: false }]);
  });

  it('keeps separate foods apart from recipes', () => {
    expect(read('chicken and rice')).toEqual(['Chicken breast, cooked x1?', 'White rice, cooked x1?']);
  });

  it('remembers a food I picked and prefers my own', () => {
    const mine: Food = { id: 'c:1', name: 'Chipotle bowl', serving: '1 bowl', grams: 0, kcal: 800, protein: 50, carbs: 80, fat: 25, source: 'custom' };
    expect(read('a chipotle bowl', mealParser([...ALL, mine]))).toEqual(['Chipotle bowl x1']);
    const p = mealParser([...ALL, mine], { learned: { [parse('chipotle chicken bowl')[0].phrase]: 'c:1', milk: 's:2-milk' } });
    expect(read('chipotle chicken bowl, cup of milk', p)).toEqual(['Chipotle bowl x1', '2% milk x1']);
  });
});
