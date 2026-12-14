// Writes the app icons as PNGs (Munch the rice ball on a persimmon square), using only Node built-ins.
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [0xc2, 0x49, 0x1f]; // persimmon accent
const RICE = [0xff, 0xfd, 0xf7];
const NORI = [0x24, 0x1d, 0x18];
const INK = [0x24, 0x1d, 0x18];
const BLUSH = [0xf2, 0xb8, 0xa2];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};

// Rice ball: a triangle (point up) grown by R, so the corners come out round.
const TRI = [[0, -0.2], [0.26, 0.24], [-0.26, 0.24]];
const R = 0.13;
function segDist(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function inRice(x, y) {
  const side = (a, b) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
  const s = [side(TRI[0], TRI[1]), side(TRI[1], TRI[2]), side(TRI[2], TRI[0])];
  if (s.every((v) => v >= 0) || s.every((v) => v <= 0)) return true;
  return [0, 1, 2].some((i) => segDist(x, y, TRI[i], TRI[(i + 1) % 3]) <= R);
}

function colorAt(x, y) {
  if (!inRice(x, y)) return BG;
  if (y > 0.2 && Math.abs(x) < 0.15) return NORI;
  if (Math.hypot(x + 0.1, y - 0.05) < 0.032 || Math.hypot(x - 0.1, y - 0.05) < 0.032) return INK;
  // Smile: a thin arc under the eyes.
  const d = Math.hypot(x, y - 0.075);
  if (y > 0.09 && d > 0.042 && d < 0.062) return INK;
  if (((x + 0.2) / 0.05) ** 2 + ((y - 0.1) / 0.028) ** 2 < 1 || ((x - 0.2) / 0.05) ** 2 + ((y - 0.1) / 0.028) ** 2 < 1) return BLUSH;
  return RICE;
}

function png(size) {
  const raw = Buffer.alloc(size * (size * 3 + 1));
  const S = 4; // supersampling per axis
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < S; sy++)
        for (let sx = 0; sx < S; sx++) {
          // Scale 0.95 keeps Munch inside the maskable safe zone.
          const u = ((x + (sx + 0.5) / S) / size - 0.5) / 0.95;
          const v = ((y + (sy + 0.5) / S) / size - 0.5) / 0.95;
          const c = colorAt(u, v);
          for (let i = 0; i < 3; i++) acc[i] += c[i];
        }
      const o = y * (size * 3 + 1) + 1 + x * 3;
      for (let i = 0; i < 3; i++) raw[o + i] = Math.round(acc[i] / (S * S));
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', png(192));
writeFileSync('public/icons/icon-512.png', png(512));
writeFileSync('public/icons/apple-touch-icon.png', png(180));
