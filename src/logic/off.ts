// Open Food Facts: free, no key. Only a barcode or the search words leave the phone.
import type { Food } from './foods';

const FIELDS = 'code,product_name,generic_name,brands,nutriments,serving_size,serving_quantity';
const BASE = 'https://world.openfoodfacts.org';

export const productUrl = (code: string) => `${BASE}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`;
/** Newer search service (answers with `hits`). */
export const searchUrl = (q: string) =>
  `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=en&page_size=25&fields=${FIELDS}`;
/** Older search, used only if the newer one fails. */
export const legacySearchUrl = (q: string) =>
  `${BASE}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=25&fields=${FIELDS}`;

export const isBarcode = (s: string) => /^\d{8,14}$/.test(s.trim());

interface OffProduct {
  code?: string;
  product_name?: string;
  generic_name?: string;
  brands?: string | string[];
  serving_size?: string;
  serving_quantity?: number | string;
  nutriments?: Record<string, number | string | undefined>;
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : null;
};

/** "Acme, Acme Foods" or ["xx:Acme"] -> "Acme". */
function firstBrand(b: string | string[] | undefined): string | undefined {
  const first = Array.isArray(b) ? b[0] : b?.split(',')[0];
  return first?.replace(/^[a-z]{2}:/, '').trim() || undefined;
}

/** Turns an OFF product into a Food (per serving when OFF knows the serving weight, else per 100 g). */
export function parseProduct(p: OffProduct | undefined, fallbackCode = ''): Food | null {
  if (!p) return null;
  const n = p.nutriments ?? {};
  const kcal100 = num(n['energy-kcal_100g']) ?? (num(n['energy_100g']) !== null ? num(n['energy_100g'])! / 4.184 : null);
  if (kcal100 === null) return null;
  const name = (p.product_name || p.generic_name || '').trim();
  if (!name) return null;
  const sq = num(p.serving_quantity);
  const grams = sq && sq > 0 ? sq : 100;
  const k = grams / 100;
  const code = p.code || fallbackCode;
  const r1 = (x: number) => Math.round(x * 10) / 10;
  return {
    id: `o:${code || name}`,
    name,
    brand: firstBrand(p.brands),
    serving: sq && sq > 0 ? (p.serving_size?.trim() || `${grams} g`) : '100 g',
    grams,
    kcal: Math.round(kcal100 * k),
    protein: r1((num(n.proteins_100g) ?? 0) * k),
    carbs: r1((num(n.carbohydrates_100g) ?? 0) * k),
    fat: r1((num(n.fat_100g) ?? 0) * k),
    source: 'off',
    barcode: code || undefined,
  };
}

export async function lookupBarcode(code: string, signal?: AbortSignal): Promise<Food | null> {
  const res = await fetch(productUrl(code), { signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Open Food Facts answered ${res.status}`);
  const json = await res.json();
  return json.status === 1 || json.product ? parseProduct(json.product, code) : null;
}

export async function searchOnline(q: string, signal?: AbortSignal): Promise<Food[]> {
  let products: OffProduct[];
  try {
    const res = await fetch(searchUrl(q), { signal });
    if (!res.ok) throw new Error(`Open Food Facts answered ${res.status}`);
    products = (await res.json()).hits ?? [];
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    const res = await fetch(legacySearchUrl(q), { signal });
    if (!res.ok) throw new Error(`Open Food Facts answered ${res.status}`);
    products = (await res.json()).products ?? [];
  }
  const seen = new Set<string>();
  return products
    .map((p) => parseProduct(p))
    .filter((f): f is Food => !!f && !seen.has(f.id) && !!seen.add(f.id));
}
