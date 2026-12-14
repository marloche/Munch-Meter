import { describe, expect, it } from 'vitest';
import { ALIASES, AISLES, COVERS, ESSENTIAL_IDS, INGREDIENTS, INGREDIENT_BY_ID, MATCH_GROUPS, STARTER_PANTRY, STARTER_PANTRY_IDS, slug } from '../data/pantry';
import { LIBRARY } from '../data/library';
import { coveredGroups, findIngredient, matchRecipe, norm, parseIngredients, searchIngredients, upgradePantry } from './pantry';

const names = new Set(INGREDIENTS.map((i) => i.name));
const nameOf = (ids: string[]) => ids.map((id) => INGREDIENT_BY_ID.get(id)?.name ?? id);

describe('ingredient catalog', () => {
  it('has unique ids and lookup keys', () => {
    expect(INGREDIENT_BY_ID.size).toBe(INGREDIENTS.length);
    const keys = new Set(INGREDIENTS.map((i) => norm(i.name)));
    expect(keys.size).toBe(INGREDIENTS.length);
    for (const i of INGREDIENTS) expect(i.id, i.name).toBe(slug(i.name));
  });
  it('puts every ingredient in a known aisle', () => {
    for (const i of INGREDIENTS) expect(AISLES).toContain(i.aisle);
    for (const a of AISLES) expect(INGREDIENTS.some((i) => i.aisle === a), a).toBe(true);
  });
  it('covers every match group with real ingredients', () => {
    expect(Object.keys(COVERS).sort()).toEqual(MATCH_GROUPS.map((g) => g.id).sort());
    for (const [g, list] of Object.entries(COVERS)) for (const n of list) expect(names.has(n), `${g}: ${n}`).toBe(true);
  });
  it('points aliases, essentials and my starter pantry at real ingredients', () => {
    for (const [a, n] of Object.entries(ALIASES)) {
      expect(names.has(n), `${a} -> ${n}`).toBe(true);
      expect(INGREDIENTS.some((i) => norm(i.name) === norm(a)), `alias shadows a name: ${a}`).toBe(false);
    }
    expect(ESSENTIAL_IDS.length).toBe(40);
    for (const id of ESSENTIAL_IDS) expect(INGREDIENT_BY_ID.has(id), id).toBe(true);
    for (const n of STARTER_PANTRY) expect(names.has(n), n).toBe(true);
  });
  it('holds all 73 items from my Supercook list, once each', () => {
    expect(STARTER_PANTRY_IDS.length).toBe(73);
    expect(new Set(STARTER_PANTRY_IDS).size).toBe(73);
  });
});

describe('pantry matching', () => {
  it('upgrades old group ids to stand-in ingredients that cover them', () => {
    for (const g of MATCH_GROUPS) {
      const [id] = upgradePantry([g.id]);
      expect(INGREDIENT_BY_ID.get(id)?.covers, g.id).toBe(g.id);
    }
    expect(upgradePantry(['chicken', 'eggs', 'rice', 'egg', 'c:sriracha mayo', 'gone'])).toEqual(['chicken-breast', 'egg', 'white-rice', 'c:sriracha mayo']);
  });
  it('counts thighs as chicken and gnocchi as nothing', () => {
    const bowl = LIBRARY.find((r) => r.id === 'chicken-rice-bowl')!;
    expect(matchRecipe(bowl, coveredGroups(['chicken-thighs', 'jasmine-rice'])).missing).toEqual([]);
    expect([...coveredGroups(['gnocchi', 'ponzu', 'c:dragon fruit'])]).toEqual([]);
  });
  it('makes recipes ready from my starter pantry', () => {
    const have = coveredGroups(STARTER_PANTRY_IDS);
    const ready = LIBRARY.filter((r) => matchRecipe(r, have).missing.length === 0);
    expect(ready.length).toBeGreaterThan(5);
  });
});

describe('reading lists', () => {
  it('splits on commas and "and", keeping names that contain "and"', () => {
    expect(nameOf(parseIngredients('Eggs, milk and rice').ids)).toEqual(['egg', 'milk', 'white rice']);
    expect(nameOf(parseIngredients('chicken breasts and half & half').ids)).toEqual(['chicken breast', 'half and half']);
    expect(nameOf(parseIngredients('mac and cheese').ids)).toEqual(['boxed mac & cheese']);
  });
  it('reads dictation with no commas and skips the filler', () => {
    const p = parseIngredients('a dozen eggs 2 lbs ground turkey and some sweet potatoes');
    expect(nameOf(p.ids)).toEqual(['egg', 'ground turkey', 'sweet potato']);
    expect(p.unknown).toEqual([]);
  });
  it('reads a pasted column like the one in my notes', () => {
    expect(nameOf(parseIngredients('Black beans\nDiced green chiles\nJalapeno\nCream of coconut').ids)).toEqual(['black beans', 'diced green chiles', 'jalapeño', 'cream of coconut']);
  });
  it('assumes salt, pepper and water, but "peppers" means bell pepper', () => {
    expect(parseIngredients('salt, pepper, water')).toEqual({ ids: [], guessed: [], unknown: [] });
    expect(nameOf(parseIngredients('peppers').ids)).toEqual(['bell pepper']);
    expect(nameOf(parseIngredients('lemon pepper').ids)).toEqual(['lemon pepper']);
  });
  it('guesses single words and reports what it cannot place', () => {
    const p = parseIngredients('noodles, dragon fruit and kiwi');
    expect(nameOf(p.ids)).toEqual(['egg noodle', 'kiwi']);
    expect(p.guessed).toEqual([['noodles', 'egg-noodle']]);
    expect(nameOf(parseIngredients('beans').ids)).toEqual(['black beans']);
    expect(p.unknown).toEqual(['dragon fruit']);
  });
  it('finds exact names, plurals and aliases', () => {
    expect(findIngredient('Tomatoes')).toBe('tomato');
    expect(findIngredient('blackberries')).toBe('blackberry');
    expect(findIngredient('mayo')).toBe('mayonnaise');
    expect(findIngredient('dragon fruit')).toBeUndefined();
  });
  it('suggests while typing, best matches first', () => {
    expect(nameOf(searchIngredients('chick')).slice(0, 2)).toEqual(['chicken breast', 'chicken thighs']);
    expect(nameOf(searchIngredients('mayo'))[0]).toBe('mayonnaise');
    expect(searchIngredients('powder').length).toBeGreaterThan(3);
    expect(searchIngredients('sriracha mayo', ['c:sriracha mayo'])).toEqual(['c:sriracha mayo']);
  });
});
