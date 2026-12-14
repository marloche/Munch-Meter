// Photo food guess, the parts without browser APIs (so they can be tested).
// A model turns the photo into 512 numbers that describe what it shows. Each built-in food and recipe
// has 512 numbers made from its name by the same model's text half (scripts/food-vectors.mjs).
// The names whose numbers point the same way as the photo's are the guesses.

/** CLIP ViT-B/32 by OpenAI (MIT license), converted to ONNX by Xenova. One revision, checked by hash. */
export const CLIP = { id: 'Xenova/clip-vit-base-patch32', revision: '6b7c523703ae26e39be4b03774966f8571c7f523' };

/** The image half, 4-bit weights: about as accurate as 8-bit in tests, 64 MB instead of 89 MB. */
export const MODEL = {
  url: `https://huggingface.co/${CLIP.id}/resolve/${CLIP.revision}/onnx/vision_model_q4.onnx`,
  sha256: '0769eb1d2f6f68927bbfa6e5330df4c4c3c112f89cd43eae28baafa9e6bd34b4',
  bytes: 63_642_858,
};

export const SIZE = 224;
const MEAN = [0.48145466, 0.4578275, 0.40821073];
const STD = [0.26862954, 0.26130258, 0.27577711];

/** The sentence each food name goes into. Text in brackets ("(drained)", "(14\")") only confuses the model. */
export function promptFor(name: string): string {
  return `a photo of ${name.replace(/\s*\([^)]*\)/g, '').toLowerCase()}, a type of food.`;
}

/** The middle square of a w×h photo: the model looks at a square, like its own "shortest side, then center crop". */
export function centerSquare(w: number, h: number): { sx: number; sy: number; s: number } {
  const s = Math.min(w, h);
  return { sx: (w - s) / 2, sy: (h - s) / 2, s };
}

/** RGBA pixels of a size×size square, as the model wants them: 3 planes (R, G, B), scaled and normalized. */
export function pixelValues(rgba: ArrayLike<number>, size = SIZE): Float32Array {
  const n = size * size;
  const out = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) out[c * n + i] = (rgba[i * 4 + c] / 255 - MEAN[c]) / STD[c];
  }
  return out;
}

export interface Vectors {
  ids: string[];
  dim: number;
  rows: Int8Array;
  scales: Float32Array;
}

/**
 * food-vectors.bin: count×dim whole numbers from -127 to 127 (one row per food, in the order of the ids
 * in food-vectors.json), then one scale per row. Row × scale ≈ the food's unit vector. 4× smaller than floats.
 */
export function packVectors(vecs: number[][]): ArrayBuffer {
  const count = vecs.length;
  const dim = vecs[0]?.length ?? 0;
  const buf = new ArrayBuffer(count * dim + count * 4);
  const rows = new Int8Array(buf, 0, count * dim);
  const scales = new Float32Array(buf, count * dim, count);
  vecs.forEach((v, i) => {
    const norm = Math.hypot(...v) || 1;
    const max = Math.max(...v.map((x) => Math.abs(x / norm))) || 1;
    v.forEach((x, j) => (rows[i * dim + j] = Math.round(((x / norm) * 127) / max)));
    scales[i] = max / 127;
  });
  return buf;
}

export function parseVectors(buf: ArrayBuffer, ids: string[], dim: number): Vectors {
  const count = ids.length;
  if (buf.byteLength !== count * dim + count * 4) throw new Error('food-vectors.bin does not match food-vectors.json');
  return { ids, dim, rows: new Int8Array(buf, 0, count * dim), scales: new Float32Array(buf, count * dim, count) };
}

/** The k foods closest to an image's numbers, best first. Score = cosine similarity (CLIP photos score about 0.2 to 0.35). */
export function rankFoods(image: ArrayLike<number>, v: Vectors, k = 5): { id: string; score: number }[] {
  let norm = 0;
  for (let j = 0; j < v.dim; j++) norm += image[j] * image[j];
  norm = Math.sqrt(norm) || 1;
  const scored = v.ids.map((id, i) => {
    let dot = 0;
    const o = i * v.dim;
    for (let j = 0; j < v.dim; j++) dot += image[j] * v.rows[o + j];
    return { id, score: (dot * v.scales[i]) / norm };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, k);
}
