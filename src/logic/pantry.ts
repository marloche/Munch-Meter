// "What can I make?" Matches recipes against the pantry, Supercook-style.
import { GROUP_BY_ID, GROUP_OF } from '../data/pantry';
import type { LibraryRecipe } from '../data/library';

export interface Match {
  /** Required ingredient groups the recipe needs. */
  need: number;
  have: number;
  /** Names of required groups not in the pantry. */
  missing: string[];
}

/** Optional ingredients never count against a recipe. Foods outside any group count as missing. */
export function matchRecipe(r: Pick<LibraryRecipe, 'items'>, pantry: Set<string>): Match {
  const groups = new Set<string>();
  const ungrouped: string[] = [];
  for (const it of r.items) {
    if ('optional' in it && it.optional) continue;
    const g = GROUP_OF.get(it.foodId);
    if (g) groups.add(g);
    else ungrouped.push(it.foodId);
  }
  const missing = [...groups].filter((g) => !pantry.has(g)).map((g) => GROUP_BY_ID.get(g)!.name);
  return { need: groups.size + ungrouped.length, have: groups.size - missing.length, missing: [...missing, ...ungrouped.map(() => 'another item')] };
}

/** Ready to cook first, then fewest missing, then the most of my pantry used. */
export function rankByPantry<T extends { match: Match }>(list: T[]): T[] {
  return [...list].sort((a, b) => a.match.missing.length - b.match.missing.length || b.match.have - a.match.have);
}
