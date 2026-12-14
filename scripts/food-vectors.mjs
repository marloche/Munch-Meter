// Builds public/food-vectors.json and public/food-vectors.bin: one vector per built-in food and recipe name,
// for the photo guess (src/logic/foodGuess.ts). Run it again after adding or renaming staples or library
// recipes: a test fails until you do.
//
// It needs @huggingface/transformers, which the app itself does not use. Install it once, outside the project:
//   npm i --prefix ../munch-meter-ml @huggingface/transformers@4.3.2
// then run, from the project folder:
//   TRANSFORMERS=../munch-meter-ml/node_modules/@huggingface/transformers node scripts/food-vectors.mjs
// The first run downloads the CLIP text model (about 250 MB) into that folder.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'vite';

const tf = process.env.TRANSFORMERS;
if (!tf) throw new Error('Set TRANSFORMERS to the @huggingface/transformers folder (see the top of this file).');

// Vite reads the app's TypeScript data files as they are.
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { STAPLES } = await vite.ssrLoadModule('/src/data/staples.ts');
const { LIBRARY } = await vite.ssrLoadModule('/src/data/library.ts');
const { CLIP, packVectors, promptFor } = await vite.ssrLoadModule('/src/logic/foodGuess.ts');
await vite.close();

const foods = [...STAPLES.map((f) => ({ id: f.id, name: f.name })), ...LIBRARY.map((r) => ({ id: `b:${r.id}`, name: r.name }))];

const { AutoTokenizer, CLIPTextModelWithProjection } = await import(pathToFileURL(resolve(tf, 'dist/transformers.node.mjs')).href);
const opts = { revision: CLIP.revision };
const tokenizer = await AutoTokenizer.from_pretrained(CLIP.id, opts);
const model = await CLIPTextModelWithProjection.from_pretrained(CLIP.id, { ...opts, dtype: 'fp32' });
const { text_embeds } = await model(tokenizer(foods.map((f) => promptFor(f.name)), { padding: true, truncation: true }));

const dim = text_embeds.dims[1];
const vecs = foods.map((_, i) => Array.from(text_embeds.data.slice(i * dim, (i + 1) * dim)));
writeFileSync('public/food-vectors.bin', Buffer.from(packVectors(vecs)));
writeFileSync('public/food-vectors.json', `${JSON.stringify({ model: `${CLIP.id}@${CLIP.revision}`, dim, ids: foods.map((f) => f.id) })}\n`);
console.log(`Wrote ${foods.length} food vectors (${dim} numbers each).`);
