import { describe, expect, it } from 'vitest';
import { LIBRARY } from '../data/library';
import { STAPLES } from '../data/staples';
import metaRaw from '../../public/food-vectors.json?raw';
import { centerSquare, CLIP, packVectors, parseVectors, pixelValues, promptFor, rankFoods } from './foodGuess';

describe('photo food guess', () => {
  it('feeds the model the middle square of the photo', () => {
    expect(centerSquare(4032, 3024)).toEqual({ sx: 504, sy: 0, s: 3024 });
    expect(centerSquare(1080, 1920)).toEqual({ sx: 0, sy: 420, s: 1080 });
  });

  it('turns RGBA pixels into 3 normalized planes', () => {
    // 2×2 image: white, black, red, white.
    const rgba = [255, 255, 255, 255, 0, 0, 0, 255, 255, 0, 0, 255, 255, 255, 255, 255];
    const px = pixelValues(rgba, 2);
    expect(px).toHaveLength(12);
    expect(px[0]).toBeCloseTo((1 - 0.48145466) / 0.26862954, 5); // R plane, white
    expect(px[1]).toBeCloseTo(-0.48145466 / 0.26862954, 5); // R plane, black
    expect(px[4 + 2]).toBeCloseTo(-0.4578275 / 0.26130258, 5); // G plane, red pixel
  });

  it('keeps the food names short and plain for the model', () => {
    expect(promptFor('Tuna, canned in water (drained)')).toBe('a photo of tuna, canned in water, a type of food.');
  });

  it('packs vectors 4× smaller and still ranks the right food first', () => {
    const vecs = [
      [1, 0, 0, 0],
      [0, 3, 1, 0],
      [0, 0, 0, -2],
    ];
    const v = parseVectors(packVectors(vecs), ['a', 'b', 'c'], 4);
    const top = rankFoods([0, 6, 2, 0], v, 2);
    expect(top.map((t) => t.id)).toEqual(['b', 'a']);
    expect(top[0].score).toBeCloseTo(1, 2);
    expect(() => parseVectors(new ArrayBuffer(10), ['a'], 4)).toThrow();
  });

  it('has a vector for every built-in food and recipe (else run scripts/food-vectors.mjs)', () => {
    const meta = JSON.parse(metaRaw) as { model: string; dim: number; ids: string[] };
    const want = [...STAPLES.map((f) => f.id), ...LIBRARY.map((r) => `b:${r.id}`)];
    expect(meta.model).toBe(`${CLIP.id}@${CLIP.revision}`);
    expect([...meta.ids].sort()).toEqual([...want].sort());
    expect(meta.dim).toBe(512);
  });
});
