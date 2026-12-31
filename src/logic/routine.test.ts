import { describe, expect, it } from 'vitest';
import { BUY_DRY, dishesOf, FAMILIES, ITEMS, PREP, ROUTINE_KCAL, ROUTINE_PROTEIN, STEPS, SWAPS, type Step, type StepId } from '../data/routine';
import { INGREDIENT_BY_ID, STARTER_PANTRY_IDS } from '../data/pantry';
import { DISHES } from '../data/dishes';
import { STAPLES } from '../data/staples';
import { cloneEntries, entryFrom, totals, type Food } from './foods';
import { groceryList } from './recipes';
import {
  allowAgain,
  amount,
  asStep,
  avoidWith,
  boxOf,
  canMake,
  clock,
  contents,
  dayTotals,
  dishEntries,
  dishFor,
  dishTotals,
  easierFor,
  easierOnly,
  emptyYesterday,
  fraction,
  lineFood,
  listed,
  missingParts,
  partNames,
  prepSteps,
  routineCovers,
  routineRows,
  showMorning,
  stepsFor,
  stock,
  turnedOff,
  versionsFor,
  weekPlan,
  weekView,
  without,
  type Routine,
} from './routine';

const foods = new Map([...STAPLES, ...DISHES].map((f) => [f.id, f]));
const step = (id: StepId): Step => STEPS.find((s) => s.id === id)!;
const at = (h: number, m = 0) => h * 60 + m;
// Sunday to Saturday.
const WEEK = ['2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09'];
const MON = WEEK[1];
const TUE = WEEK[2];
const everything = new Set(Object.values(ITEMS).map((i) => i.pantry[0]));
const minus = (...ids: string[]) => new Set([...everything].filter((x) => !ids.includes(x)));
const off = (n: number) => Math.abs(n / ROUTINE_KCAL - 1);

describe('routine numbers', () => {
  it('only uses built-in foods, and knows how to show and buy each one', () => {
    const used = [...STEPS.flatMap((s) => [...dishesOf(s), s.easier, ...(s.backup ? [s.backup] : [])]).flatMap((d) => d.parts.map((x) => x.foodId)), ...Object.values(SWAPS).map(([id]) => id)];
    for (const id of used) {
      expect(foods.has(id), id).toBe(true);
      expect(ITEMS[id], id).toBeDefined();
    }
    for (const it of Object.values(ITEMS)) for (const id of it.pantry) expect(INGREDIENT_BY_ID.has(id), id).toBe(true);
    for (const id of [...Object.values(BUY_DRY), ...FAMILIES.flatMap((f) => [...f.foods, ...(f.also ?? [])])]) expect(foods.has(id), id).toBe(true);
  });

  it('lands within 5% of the calories and reaches the protein, every weekday, resting or lifting', () => {
    for (const date of WEEK)
      for (const lift of [false, true]) {
        const t = dayTotals(date, lift, [], foods);
        expect(off(t.kcal), `${date} ${lift} ${t.kcal}`).toBeLessThan(0.05);
        expect(t.protein).toBeGreaterThanOrEqual(ROUTINE_PROTEIN);
      }
    expect(WEEK.map((d) => Math.round(dayTotals(d, false, [], foods).kcal))).toEqual([2751, 2773, 2850, 2782, 2781, 2734, 2831]);
    expect(Math.round(dayTotals(MON, true, [], foods).kcal)).toBe(2804);
  });

  it('stays in range whatever I pick: every snack, dinner and night drink, on every day', () => {
    let days = 0;
    for (const date of WEEK)
      for (const lift of [false, true]) {
        const lists = stepsFor(lift).map((s) => (s.versions ?? [dishFor(s, date)]).map((d) => dishTotals(d, foods)));
        const sums = lists.reduce((all, list) => all.flatMap((a) => list.map((b) => ({ kcal: a.kcal + b.kcal, protein: a.protein + b.protein }))), [{ kcal: 0, protein: 0 }]);
        for (const t of sums) {
          expect(off(t.kcal)).toBeLessThan(0.05);
          expect(t.protein).toBeGreaterThanOrEqual(ROUTINE_PROTEIN);
        }
        days += sums.length;
      }
    expect(days).toBe(700);
  });

  it('a whole day of easier versions still gets there', () => {
    for (const lift of [false, true]) {
      const t = stepsFor(lift).map((s) => dishTotals(s.easier, foods));
      expect(off(t.reduce((n, x) => n + x.kcal, 0))).toBeLessThan(0.05);
      expect(t.reduce((n, x) => n + x.protein, 0)).toBeGreaterThanOrEqual(ROUTINE_PROTEIN);
    }
  });

  it('each easier version is close to the meal it replaces', () => {
    for (const s of STEPS) {
      const [a, b] = [dishTotals(s.dish, foods), dishTotals(s.easier, foods)];
      expect(Math.abs(b.kcal / a.kcal - 1), s.id).toBeLessThan(0.15);
      expect(b.protein, s.id).toBeGreaterThan(a.protein - 5);
    }
  });

  it('before lifting it is only juice, dates or fruit', () => {
    const ok = ['s:orange-juice', 's:medjool-date', 's:banana'];
    for (const d of [step('pre').dish, step('pre').easier, step('pre').backup!]) for (const x of d.parts) expect(ok).toContain(x.foodId);
    expect(stepsFor(true)[0].id).toBe('pre');
    expect(stepsFor(false)[0].id).toBe('shake');
  });

  it('reads amounts the way I would measure them', () => {
    expect(step('shake').dish.parts.map((x) => amount(x).join(' '))).toEqual(['1½ cups whole milk', '½ cup oats', '1 banana', '2 tbsp peanut butter', '1 scoop protein powder']);
    expect(amount(step('bowl').dish.parts[0])).toEqual(['3 oz', 'cooked lean beef']);
    expect(amount(step('pre').dish.parts[1])).toEqual(['2', 'medjool dates']);
    expect([0.25, 0.5, 1, 1.75, 2.1].map(fraction)).toEqual(['¼', '½', '1', '1¾', '2.1']);
    expect([at(7, 30), at(12, 30), at(21, 30)].map(clock)).toEqual(['7:30', '12:30', '9:30']);
  });

  it('has steak on Saturday and fish on Sunday', () => {
    expect(WEEK.map((d) => dishFor(step('bowl'), d).name)).toEqual(['Fish & Rice', ...Array(5).fill('Beef & Rice'), 'Steak & Rice']);
  });
});

describe('meals that change', () => {
  const names = (id: StepId, avoid: string[] = []) => WEEK.map((d) => dishFor(step(id), d, avoid).name);

  it('never changes the shake or the beef and rice', () => {
    expect(STEPS.filter((s) => s.versions).map((s) => s.id)).toEqual(['bagel', 'pasta', 'milk']);
    expect(new Set(names('shake'))).toEqual(new Set(['The Shake']));
    expect(dishFor(step('bowl'), MON, [], 'burrito').name).toBe('Beef & Rice');
  });

  it('follows the week, and uses every version in it', () => {
    expect(names('bagel')).toEqual(['Yogurt Crunch', 'PB Bagel', 'Yogurt Crunch', 'Egg & Cheese Bagel', 'PB Bagel', 'Egg & Cream Cheese Bagel', 'Egg & Cheese Bagel']);
    expect(names('pasta')).toEqual(['Chicken Alfredo', 'Egg Fried Rice', 'Chicken Pasta', 'Chicken Alfredo', 'Garlic Soy Noodles', 'Burrito Bowl', 'Chicken Pasta']);
    expect(names('milk')).toEqual(['Chocolate Milk', 'Honey Milk', 'Cookies & Milk', 'Chocolate Milk', 'Dark Chocolate & Milk', 'Honey Milk', 'Cookies & Milk']);
    for (const s of STEPS.filter((x) => x.versions)) {
      expect(s.week).toHaveLength(7);
      expect(new Set(s.week)).toEqual(new Set(s.versions!.map((d) => d.id)));
    }
  });

  it('has 10 eggs a week, never more than 2 a day', () => {
    const eggs = WEEK.map((d) => stepsFor(false).flatMap((s) => dishFor(s, d).parts).filter((x) => x.foodId === 's:egg-large').reduce((n, x) => n + x.servings, 0));
    expect(eggs).toEqual([0, 2, 0, 2, 2, 2, 2]);
  });

  it('takes my pick for the day, and ignores one that is gone or turned off', () => {
    expect(dishFor(step('bagel'), MON, [], 'yogurt').name).toBe('Yogurt Crunch');
    expect(dishFor(step('bagel'), MON, [], 'waffle').name).toBe('PB Bagel');
    expect(dishFor(step('bagel'), MON, avoidWith([], 's:whole-milk'), 'yogurt').name).toBe('PB Bagel');
    const logged = dishEntries(step('pasta'), dishFor(step('pasta'), MON, [], 'burrito'), foods);
    expect(logged[0].step).toEqual({ id: 'pasta', as: 'Burrito Bowl' });
    expect(routineRows(logged, { pick: { pasta: 'burrito' } }, at(19))[3].state).toBe('eaten');
  });

  it('moves to a version without the food I turned off, before using a stand-in', () => {
    const eggs = avoidWith([], 's:egg-large');
    expect(versionsFor(step('bagel'), eggs).map((d) => d.id)).toEqual(['pb', 'yogurt']);
    expect(names('bagel', eggs).every((n) => ['PB Bagel', 'Yogurt Crunch'].includes(n))).toBe(true);
    expect(names('pasta', eggs)[1]).not.toContain('Egg');
    // Every night drink has milk, so soy milk steps in. Cookies have dairy too, so they go.
    expect(versionsFor(step('milk'), avoidWith([], 's:whole-milk')).map((d) => d.name)).toEqual(['Soy Milk', 'Honey Soy Milk', 'Dark Chocolate & Soy Milk']);
    expect(versionsFor(step('pasta'), ['s:chicken-breast-cooked']).map((d) => d.name)).toContain('Beef Alfredo');
    expect(versionsFor(step('bowl'))).toEqual([]);
  });

  it('says what goes in, and on a prepped dinner what goes on the box', () => {
    const read = (id: StepId) => step(id).versions!.map((d) => contents(d, true));
    expect(contents(step('pasta').dish)).toBe('4 oz cooked chicken, 1½ cups cooked pasta, ½ cup marinara, 1 tbsp olive oil');
    expect(read('bagel')).toEqual(['1 bagel, 2 tbsp peanut butter', '1 bagel, 2 eggs, ½ oz cheddar', '1 bagel, 2 eggs, 1 tbsp cream cheese', '1 container Greek yogurt, ½ cup granola, 1 cup frozen berries, 1 tbsp honey']);
    expect(read('pasta')).toEqual([
      'Pasta box, ½ cup marinara, 1 tbsp olive oil',
      'Pasta box, ½ cup alfredo sauce',
      'Pasta box, 2 eggs, 2 tbsp soy sauce, ½ tbsp honey',
      'Rice box, 2 eggs, 2 tbsp soy sauce, 1 tbsp olive oil',
      'Rice box, ½ cup black beans, 1 oz cheddar, 2 tbsp salsa',
    ]);
    expect(read('milk')[2]).toBe('2 cookies, 1 cup whole milk');
  });

  it('packs the boxes the week needs', () => {
    expect(WEEK.slice(1).map((d) => boxOf(dishFor(step('pasta'), d)))).toEqual(['rice', 'pasta', 'pasta', 'pasta', 'rice', 'pasta']);
    const how = (avoid: string[] = []) => prepSteps(avoid, foods).map((s) => s.how);
    expect(how()[0]).toBe('Oven to 425°F. Cook 4 cups of dry rice, and boil water for 1 lb of pasta.');
    expect(how()[6]).toBe('Each: 4 oz chicken. 4 get 1½ cups pasta, 2 get 1¼ cups rice. No sauce: it goes on when you heat them. The fish bowl and the Chicken Alfredo are for today.');
    expect(how()[8]).toBe('Fridge, for Mon to Wed: 3 beef, 2 chicken pasta, 1 chicken rice. Freezer, for Thu to Sat: 2 beef, the steak, 2 chicken pasta, 1 chicken rice.');
    // Without wheat every dinner is on rice, and without eggs there is no fried rice.
    const wheat = how(avoidWith([], 's:pasta-cooked'));
    expect(wheat[0]).not.toContain('pasta');
    expect(wheat[6]).toContain('All get 1¼ cups rice.');
    expect(how(avoidWith([], 's:egg-large'))[6]).toContain('5 get 1½ cups pasta, 1 gets 1¼ cups rice.');
    for (const id of Object.keys(ITEMS)) for (const t of how(avoidWith([], id))) expect(t).not.toMatch(/[{}]|undefined|NaN/);
  });

  it('shows the week at a glance', () => {
    const w = weekView([]);
    expect(w.always).toBe('The Shake, Beef & Rice');
    expect(w.days[0]).toEqual({ day: 'Sun', dinner: 'Chicken Alfredo', rest: 'Fish & Rice · Yogurt Crunch · Chocolate Milk' });
    expect(w.days[1]).toEqual({ day: 'Mon', dinner: 'Egg Fried Rice', rest: 'PB Bagel · Honey Milk' });
    expect(w.days[6].rest).toContain('Steak & Rice');
  });
});

describe('morning page', () => {
  const r: Routine = { on: true, since: MON, avoid: [], seen: '', bump: 0 };
  it('opens once a day, from 4 AM', () => {
    expect(showMorning(r, MON, 7)).toBe(true);
    expect(showMorning({ ...r, seen: MON }, MON, 7)).toBe(false);
    expect(showMorning({ ...r, seen: MON }, WEEK[2], 7)).toBe(true);
    expect(showMorning(r, MON, 1)).toBe(false);
  });
  it('stays away when I never started, switched back or am sick', () => {
    expect(showMorning(null, MON, 7)).toBe(false);
    expect(showMorning({ ...r, on: false }, MON, 7)).toBe(false);
    expect(showMorning({ ...r, paused: true }, MON, 7)).toBe(false);
  });
  it('leaves days before I started alone', () => {
    expect(routineCovers(r, WEEK[0])).toBe(false);
    expect(routineCovers(r, MON)).toBe(true);
    expect(routineCovers({ ...r, on: false }, MON)).toBe(false);
  });
});

describe('an empty yesterday', () => {
  const r: Routine = { on: true, since: MON, avoid: [], seen: '', bump: 0 };
  it('is asked about once, and never for sick days or days before I started', () => {
    expect(emptyYesterday(r, {}, WEEK[2], '')).toBe(true);
    expect(emptyYesterday(r, {}, WEEK[2], MON)).toBe(false);
    expect(emptyYesterday(r, {}, MON, '')).toBe(false);
    expect(emptyYesterday({ ...r, paused: true }, {}, WEEK[2], '')).toBe(false);
    expect(emptyYesterday(r, { [MON]: dishEntries(step('milk'), step('milk').dish, foods) }, WEEK[2], '')).toBe(false);
  });
});

describe('the day', () => {
  const log = (id: StepId) => dishEntries(step(id), step(id).dish, foods);
  const read = (rows: ReturnType<typeof routineRows>) => rows.map((x) => `${x.step.id}:${x.state}${x.now ? '*' : ''}`).join(' ');

  it('lights up the first meal, then the next one', () => {
    expect(read(routineRows([], undefined, at(7)))).toBe('shake:open* bowl:open bagel:open pasta:open milk:open');
    expect(read(routineRows(log('shake'), undefined, at(8)))).toBe('shake:eaten bowl:open* bagel:open pasta:open milk:open');
    expect(read(routineRows([], { lift: true }, at(7)))).toBe('pre:open* shake:open bowl:open bagel:open pasta:open');
  });

  it('moves on after a missed meal without adding it to a later one', () => {
    const rows = routineRows(log('shake'), undefined, at(16, 5));
    expect(read(rows)).toBe('shake:eaten bowl:missed bagel:open* pasta:open milk:open');
    // Eating it late still counts, and nothing is ever logged by itself.
    expect(read(routineRows([...log('shake'), ...log('bowl')], undefined, at(16, 5)))).toBe('shake:eaten bowl:eaten bagel:open* pasta:open milk:open');
    expect(rows.flatMap((x) => x.entries)).toHaveLength(5);
  });

  it('skips past a meal I could not have, and closes a day that is over', () => {
    expect(routineRows([], { out: ['shake'] }, at(7, 30))[0].out).toBe(true);
    expect(read(routineRows([], { out: ['shake'] }, at(7, 30)))).toBe('shake:missed bowl:open* bagel:open pasta:open milk:open');
    expect(read(routineRows(log('shake'), undefined, null))).toBe('shake:eaten bowl:missed bagel:missed pasta:missed milk:missed');
    // The last meal of the day has all night.
    expect(routineRows([], undefined, at(23, 59)).at(-1)!.state).toBe('open');
  });

  it('counts lunch logged another way, but not extras, quick adds or a loose snack', () => {
    const lunch = entryFrom(foods.get('s:hot-dog-beef')!, 2, 'lunch');
    expect(routineRows([lunch], undefined, at(12, 40))[1].state).toBe('eaten');
    const loose = entryFrom(foods.get('s:banana')!, 1, 'snacks');
    const rows = routineRows([{ ...lunch, extra: true }, { ...lunch, foodId: null, serving: 'quick add', extra: true }, loose], undefined, at(12, 40));
    expect(rows.every((x) => x.state !== 'eaten')).toBe(true);
  });

  it('keeps the three snack meals apart', () => {
    expect(read(routineRows(log('bagel'), undefined, at(16)))).toContain('bagel:eaten pasta:open* milk:open');
    const other = asStep([{ ...entryFrom(foods.get('s:banana')!, 1, 'snacks'), extra: true }], step('milk'));
    expect(other[0].extra).toBeUndefined();
    expect(routineRows(other, undefined, at(16)).at(-1)!.state).toBe('eaten');
  });

  it('copying a meal to another day ticks it there too', () => {
    expect(routineRows(cloneEntries(log('milk'), 'snacks'), undefined, at(8)).at(-1)!.state).toBe('eaten');
  });
});

describe('easier versions and exits', () => {
  it('falls back to bananas when I am out of juice and dates', () => {
    expect(easierFor(step('pre'), [], everything).name).toBe('Juice & Banana');
    expect(easierFor(step('pre'), [], minus('orange-juice', 'dates')).name).toBe('Two Bananas');
    expect(easierFor(step('pre'), [], minus('orange-juice', 'dates', 'banana')).name).toBe('Juice & Banana');
  });

  it('a food I turned off never comes back in any meal', () => {
    for (const id of Object.keys(ITEMS)) {
      const avoid = avoidWith([], id);
      for (const s of STEPS)
        for (const d of [dishFor(s, WEEK[0], avoid), dishFor(s, MON, avoid), dishFor(s, WEEK[6], avoid), easierFor(s, avoid, everything), ...versionsFor(s, avoid), ...canMake(s, MON, avoid, everything, foods, undefined, 99)])
          for (const x of d.parts) expect(avoid).not.toContain(x.foodId);
    }
  });

  it('swaps in a stand-in, and turns off the whole family', () => {
    const bagel = without(step('bagel').dish, ['s:peanut-butter']);
    expect(bagel.parts.map((x) => amount(x).join(' '))).toEqual(['1 bagel', '½ avocado']);
    expect(without(step('pre').dish, ['s:medjool-date', 's:orange-juice']).parts).toEqual([{ foodId: 's:banana', servings: 2 }]);
    const dairy = avoidWith([], 's:whole-milk');
    expect(dairy).toContain('s:whey-protein-powder');
    expect(allowAgain([...dairy, 's:banana'], 's:whole-milk')).toEqual(['s:banana']);
    // Cookies go with dairy, wheat or eggs, and only come back when all three do.
    const both = avoidWith(dairy, 's:egg-large');
    expect(turnedOff(both)).toEqual(['s:whole-milk', 's:egg-large']);
    expect(allowAgain(both, 's:whole-milk')).toEqual(['s:chocolate-chip-cookies', 's:egg-large']);
    expect(allowAgain(allowAgain(both, 's:whole-milk'), 's:egg-large')).toEqual([]);
    expect(turnedOff(avoidWith([], 's:chocolate-chip-cookies'))).toEqual(['s:chocolate-chip-cookies']);
  });

  it('turning off dairy, wheat or beef still leaves a full, rightly named day', () => {
    const day = (id: string) => stepsFor(false, avoidWith([], id)).map((s) => dishFor(s, MON, avoidWith([], id)));
    expect(day('s:whole-milk').map((d) => d.name)).toEqual(['The Shake', 'Beef & Rice', 'PB Bagel', 'Egg Fried Rice', 'Honey Soy Milk']);
    expect(day('s:pasta-cooked').map((d) => d.name)).toEqual(['The Shake', 'Beef & Rice', 'Yogurt Crunch', 'Burrito Bowl', 'Honey Milk']);
    expect(day('s:ground-beef-90-10-cooked')[1].name).toBe('Chicken & Rice');
    expect(without(step('pre').dish, ['s:medjool-date', 's:orange-juice']).name).toBe('Banana');
    for (const id of Object.keys(ITEMS))
      for (const lift of [false, true])
        for (const date of WEEK) {
          const avoid = avoidWith([], id);
          for (const s of stepsFor(lift, avoid)) expect(dishTotals(dishFor(s, date, avoid), foods).kcal, `${id} ${s.id} ${date}`).toBeGreaterThan(150);
          expect(dayTotals(date, lift, avoid, foods).kcal, `${id} ${date}`).toBeGreaterThan(ROUTINE_KCAL * 0.9);
          expect(dayTotals(date, lift, avoid, foods).protein, `${id} ${date}`).toBeGreaterThan(ROUTINE_PROTEIN * 0.9);
        }
  });

  it('drops a meal only when nothing in it is left', () => {
    const avoid = [...avoidWith([], 's:whole-milk'), 'u:soy-milk'];
    expect(dishFor(step('milk'), MON, avoid).name).toBe('Two Spoons of PB');
    const more = [...avoid, 's:peanut-butter', 's:avocado'];
    expect(stepsFor(false, more).map((s) => s.id)).not.toContain('milk');
    expect(routineRows([], undefined, at(8), more).map((r) => r.step.id)).not.toContain('milk');
  });

  it('says what I can make instead, starting with the easier version', () => {
    expect(canMake(step('bowl'), MON, [], minus('ground-beef'), foods).map((d) => d.name)[0]).toBe('Lunch Shake');
    const less = canMake(step('shake'), MON, [], minus('oats', 'chocolate-milk'), foods);
    expect(less.map((d) => d.name)).toContain('The Shake, no oats');
    // Out of marinara: another dinner first. Pasta without the marinara is still dinner. Pasta without the chicken isn't.
    expect(canMake(step('pasta'), TUE, [], minus('marinara-sauce'), foods)[0].name).toBe('Chicken Alfredo');
    expect(canMake(step('pasta'), TUE, [], minus('marinara-sauce'), foods, undefined, 99).map((d) => d.name)).toContain('Chicken Pasta, no marinara');
    expect(canMake(step('pasta'), TUE, [], minus('chicken-breast'), foods)[0].name).toBe('Fruit Smoothie');
    expect(canMake(step('pasta'), TUE, [], minus('chicken-breast'), foods, undefined, 99).some((d) => d.name.startsWith('Chicken'))).toBe(false);
    expect(canMake(step('pasta'), TUE, [], everything, foods, undefined, 4, 'burrito')[0].name).toBe('Burrito Bowl');
    // Never a heavy meal right before lifting.
    expect(canMake(step('pre'), MON, [], minus('orange-juice', 'dates'), foods).map((d) => d.name)).toEqual(['Two Bananas']);
    expect(canMake(step('bowl'), MON, [], new Set(), foods)).toEqual([]);
  });
});

describe('missing food and shopping', () => {
  it('knows what the starter pantry lacks', () => {
    const pantry = new Set(STARTER_PANTRY_IDS);
    expect(partNames(missingParts(step('pre').dish, pantry))).toBe('orange juice and medjool dates');
    expect(partNames(missingParts(step('shake').dish, pantry))).toBe('oats, peanut butter and protein powder');
    expect(missingParts(step('bowl').dish, pantry)).toEqual([]);
    // Plain milk doesn't stand in for chocolate milk.
    expect(missingParts(step('milk').dish, pantry)).toHaveLength(1);
    expect(listed(['a'])).toBe('a');
  });

  it('marks food as in the house or out', () => {
    expect(stock([], 's:medjool-date', true)).toEqual(['dates']);
    expect(stock(['tilapia'], 's:tilapia-cooked', true)).toEqual(['tilapia']);
    expect(stock(['tilapia', 'fish-fillets', 'egg'], 's:tilapia-cooked', false)).toEqual(['egg']);
  });

  it('shops for one week, with rice and pasta bought dry and meat raw', () => {
    const lines = new Map(groceryList(weekPlan([], foods), new Map(), foods).map((l) => [l.foodId, l]));
    const lb = (id: string) => lines.get(id)!.buyGrams / 453.6;
    expect(lines.has('s:white-rice-cooked')).toBe(false);
    // The amounts printed in the prep steps.
    expect(Math.abs(lines.get('s:white-rice-dry')!.servings / 4 - 4)).toBeLessThan(0.1);
    expect(lb('s:pasta-dry')).toBeCloseTo(1, 1);
    expect(lb('s:chicken-breast-cooked')).toBeCloseTo(2.33, 1);
    expect(lb('s:ground-beef-90-10-cooked')).toBeCloseTo(1.25, 1);
    expect(lb('s:steak-sirloin-cooked')).toBeCloseTo(0.25, 1);
    expect(lines.get('s:whey-protein-powder')!.servings).toBe(7);
    expect(lines.get('s:egg-large')!.servings).toBe(10);
    expect(PREP.steps).toHaveLength(9);
    expect(lineFood('s:white-rice-dry')).toBe('s:white-rice-cooked');
    expect(lineFood('s:banana')).toBe('s:banana');
  });

  it('lists what only the easier versions need', () => {
    expect(easierOnly([], new Set())).toEqual([]);
    // Without dairy there is no Yogurt Crunch, so the berries are only for the easier smoothie.
    expect(easierOnly(avoidWith([], 's:whole-milk'), new Set())).toEqual(['s:frozen-mixed-berries']);
    expect(easierOnly(avoidWith([], 's:whole-milk'), everything)).toEqual([]);
  });

  it('uses my own protein powder everywhere once I set it', () => {
    const mine: Food = { ...foods.get('s:whey-protein-powder')!, id: 'off:1', name: 'My whey', kcal: 60, protein: 12 };
    const all = new Map([...foods, [mine.id, mine]]);
    const scoop = { foodId: mine.id, servings: 2 };
    const got = dishEntries(step('shake'), step('shake').dish, all, scoop);
    expect(got.at(-1)).toMatchObject({ foodId: 'off:1', servings: 2, kcal: 120, step: { id: 'shake', as: 'The Shake' } });
    expect(totals(got).kcal).toBeCloseTo(dishTotals(step('shake').dish, foods).kcal);
    expect(weekPlan([], all, scoop).find((x) => x.foodId === 'off:1')!.amount).toBe(14);
    expect(lineFood('off:1', scoop)).toBe('s:whey-protein-powder');
    // A powder I deleted falls back to the built-in one.
    expect(dishEntries(step('shake'), step('shake').dish, foods, scoop).at(-1)!.foodId).toBe('s:whey-protein-powder');
  });
});
