// Unit helpers. Food is stored in grams, body weight in pounds; the app shows lb/oz.
export const G_PER_OZ = 28.349523125;
export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;

export const round = (n: number, step = 1) => Math.round(n / step) * step;
export const round1 = (n: number) => Math.round(n * 10) / 10;

/** 85 -> "3 oz", 500 -> "1 lb 2 oz", 454 -> "1 lb". */
export function lbOz(grams: number): string {
  const oz = grams / G_PER_OZ;
  if (oz < 15.95) return `${oz < 10 ? round1(oz) : Math.round(oz)} oz`;
  let lb = Math.floor(oz / 16);
  let rest = Math.round(oz - lb * 16);
  if (rest === 16) {
    lb += 1;
    rest = 0;
  }
  return rest ? `${lb} lb ${rest} oz` : `${lb} lb`;
}

/** 71 -> "5'11\"". */
export function feetIn(inches: number): string {
  const ft = Math.floor(inches / 12);
  return `${ft}'${Math.round(inches - ft * 12)}"`;
}

/** Servings like 0.5, 1.25, 2 shown without trailing zeros. */
export function fmtServings(n: number): string {
  return String(Math.round(n * 100) / 100);
}
