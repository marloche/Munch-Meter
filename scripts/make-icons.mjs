// Writes the app icons as PNGs, using only Node built-ins: Munch, the pixel rice ball, filling up with gold
// inside a gold calorie ring, on Pixel Grimoire obsidian. Drawn on a 27×27 pixel grid; every grid pixel becomes
// a whole square of real pixels, so the art stays sharp at every size.
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

// Colors from the app (src/style.css and PAL in src/ui/pixel.tsx).
const HEX = {
  bg: '#0d0a14', // obsidian
  disc: '#181227', // panel
  k: '#120b18', // outline
  w: '#f4ecdb', // rice
  s: '#d8cbb3', // rice shade
  y: '#f0b43c', // gold
  Y: '#ffe08a', // light gold
  d: '#9c6a33', // gold shade
  o: '#e8896a', // blush
  n: '#1d2b25', // nori
  N: '#2f4a3d', // nori highlight
  x: '#3b3550', // ring track
};
const RGB = Object.fromEntries(Object.entries(HEX).map(([k, h]) => [k, [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))]));

// Munch as the app draws it: munchRows('munching', 0.3) in src/ui/pixel.tsx (copied: this script runs before TypeScript).
const MUNCH = [
  '......kkk......',
  '.....kwwsk.....',
  '....kwwwwsk....',
  '....kwwwwsk....',
  '...kwwwwwwsk...',
  '...kwwwwwwsk...',
  '..kwwwwwwwwsk..',
  '..kwkwwwwkwsk..',
  '.kwwkkwwwkkwsk.',
  '.koowwkwkwwook.',
  'kYyyyyykyyyyydk',
  'kYyyynNnnnyyydk',
  'kYyyynNnnnyyydk',
  '.kYyynnnnnyydk.',
  '..kkkkkkkkkkk..',
];
const STAR = ['.Y.', 'YwY', '.Y.'];

const G = 27;
const C = G / 2; // center of the grid
const RING = 10; // ring radius in grid pixels: the ring ends at 10.5/27 of the width, inside Android's 40% safe circle
const FILLED = 0.75; // how much of the ring is gold, like the calorie ring on Today

/** The 27×27 picture as palette keys. */
function grid() {
  const g = [];
  for (let y = 0; y < G; y++) {
    const row = [];
    for (let x = 0; x < G; x++) {
      const dx = x + 0.5 - C;
      const dy = y + 0.5 - C;
      const r = Math.hypot(dx, dy);
      if (r < RING - 0.5) row.push('disc');
      else if (r < RING + 0.5) {
        const turn = ((Math.atan2(dx, -dy) / (2 * Math.PI)) + 1) % 1; // 0 at 12 o'clock, going clockwise
        row.push(turn < FILLED ? 'y' : 'x');
      } else row.push('bg');
    }
    g.push(row);
  }
  const stamp = (rows, x0, y0) => rows.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && (g[y0 + y][x0 + x] = c)));
  stamp(MUNCH, 6, 6);
  stamp(STAR, 18, 8);
  g[8][7] = 'Y'; // a one-pixel twinkle
  return g;
}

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

/** Opaque RGB PNG (iOS fills see-through icons with black). Leftover edge pixels are obsidian, like the grid's border. */
function png(size, g) {
  const cell = Math.floor(size / G);
  const margin = Math.floor((size - cell * G) / 2);
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let py = 0; py < size; py++) {
    raw[py * (size * 3 + 1)] = 0;
    const gy = Math.floor((py - margin) / cell);
    for (let px = 0; px < size; px++) {
      const gx = Math.floor((px - margin) / cell);
      const key = gx >= 0 && gx < G && gy >= 0 && gy < G ? g[gy][gx] : 'bg';
      RGB[key].forEach((v, i) => (raw[py * (size * 3 + 1) + 1 + px * 3 + i] = v));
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

const g = grid();
mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', png(192, g));
writeFileSync('public/icons/icon-512.png', png(512, g));
writeFileSync('public/icons/apple-touch-icon.png', png(180, g));
