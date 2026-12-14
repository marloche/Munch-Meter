// Runs the photo food guess on the phone. The engine and the model download once, on first use, into this
// app's own cache (sw.js keeps it across updates); after that it all works offline. The photo never leaves the phone.
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { centerSquare, MODEL, parseVectors, pixelValues, rankFoods, SIZE, type Vectors } from '../logic/foodGuess';

export const MODEL_CACHE = 'munch-meter-model';
/** Upper bound: the engine is about 15 MB (4 MB zipped), the model 64 MB. */
export const DOWNLOAD_MB = 78;

export type Step = { label: string; done?: number; total?: number };
export type Guess = { id: string; score: number };
export type Guesser = (photo: Blob) => Promise<Guess[]>;

let loading: Promise<Guesser> | null = null;

/** True once the model is saved, so the first-use download note can go. */
export async function modelSaved(): Promise<boolean> {
  try {
    return !!(await (await caches.open(MODEL_CACHE)).match(MODEL.url));
  } catch {
    return false;
  }
}

/** Loads everything once per app session; later calls get the same guesser. */
export function loadGuesser(onStep: (s: Step) => void): Promise<Guesser> {
  loading ??= load(onStep).catch((e) => {
    loading = null; // let the next tap try again (e.g. back online)
    throw e;
  });
  return loading;
}

async function load(onStep: (s: Step) => void): Promise<Guesser> {
  const wasmHref = new URL(wasmUrl, location.href).href;
  const cache = await caches.open(MODEL_CACHE).catch(() => null);

  onStep({ label: 'Getting the engine ready…' });
  const wasm = await saved(cache, wasmHref, (done) => onStep({ label: 'Downloading the engine…', done, total: 14_900_000 }));
  const model = await saved(cache, MODEL.url, (done) => onStep({ label: 'Downloading the food model…', done, total: MODEL.bytes }), MODEL.sha256);
  // Engine updates leave the old copy behind: keep only what this build uses.
  if (cache) for (const req of await cache.keys()) if (req.url !== wasmHref && req.url !== MODEL.url) await cache.delete(req);

  onStep({ label: 'Starting the model…' });
  const base = import.meta.env.BASE_URL;
  const [meta, bin] = await Promise.all([
    fetch(`${base}food-vectors.json`).then((r) => r.json() as Promise<{ dim: number; ids: string[] }>),
    fetch(`${base}food-vectors.bin`).then((r) => r.arrayBuffer()),
  ]);
  const vectors: Vectors = parseVectors(bin, meta.ids, meta.dim);

  const ort = await import('onnxruntime-web/wasm');
  ort.env.wasm.numThreads = 1; // GitHub Pages can't turn on the headers threads need
  ort.env.wasm.wasmBinary = wasm;
  const session = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'] });

  return async (photo) => {
    const pixels = await toPixels(photo);
    const out = await session.run({ pixel_values: new ort.Tensor('float32', pixels, [1, 3, SIZE, SIZE]) });
    return rankFoods(out.image_embeds.data as Float32Array, vectors, 6);
  };
}

/** A file from the app's cache, or downloaded (and hash-checked when a hash is given) and then saved. */
async function saved(cache: Cache | null, url: string, onBytes: (done: number) => void, sha256?: string): Promise<ArrayBuffer> {
  const hit = await cache?.match(url);
  if (hit) return hit.arrayBuffer();
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Download failed (${res.status}).`);
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    if (Math.floor(got / 1e6) !== Math.floor((got - value.length) / 1e6)) onBytes(got); // once per MB, not per chunk
  }
  const bytes = new Uint8Array(got);
  let at = 0;
  for (const p of parts) {
    bytes.set(p, at);
    at += p.length;
  }
  if (sha256) {
    const hex = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (hex !== sha256) throw new Error('The downloaded model failed its safety check. Try again later.');
  }
  // A full phone can refuse to save it: the guess still works this time, it just downloads again next time.
  await cache?.put(url, new Response(bytes, { headers: { 'Content-Type': 'application/octet-stream' } })).catch(() => {});
  return bytes.buffer;
}

/** The photo's middle square at 224×224 pixels. Uses <img>, which turns phone photos upright and reads HEIC on iPhone. */
async function toPixels(photo: Blob): Promise<Float32Array> {
  const url = URL.createObjectURL(photo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const { sx, sy, s } = centerSquare(img.naturalWidth, img.naturalHeight);
    // Shrink in two steps: one big jump from 12 megapixels to 224 looks grainy, and the model notices.
    const mid = Math.min(s, SIZE * 4);
    const a = canvas(mid);
    a.drawImage(img, sx, sy, s, s, 0, 0, mid, mid);
    const b = canvas(SIZE);
    b.drawImage(a.canvas, 0, 0, mid, mid, 0, 0, SIZE, SIZE);
    return pixelValues(b.getImageData(0, 0, SIZE, SIZE).data);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canvas(size: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  return ctx;
}
