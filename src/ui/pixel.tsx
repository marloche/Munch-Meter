// Pixel art drawn from text grids: one character = one pixel, '.' = empty.
// Colors live in the SVG (not CSS) so sprites look the same in light and dark.
import type { ReactElement } from 'react';

export const PAL: Record<string, string> = {
  k: '#120b18', // outline
  w: '#f4ecdb', // white: rice, egg white, glass
  s: '#d8cbb3', // shade on white
  y: '#f0b43c', // gold
  Y: '#ffe08a', // light gold
  r: '#d63a3f', // red
  R: '#ff8a7a', // light red
  o: '#e8896a', // blush
  g: '#4cc47a', // green
  G: '#a6f0be', // light green
  v: '#9a6bff', // violet
  u: '#4aa8ff', // blue
  m: '#8b8fa8', // metal
  h: '#d6d9ea', // metal highlight
  x: '#3b3550', // iron
  b: '#8a5a2b', // wood, cork
  t: '#d9a35b', // bread
  d: '#9c6a33', // bread crust
  n: '#1d2b25', // nori
  N: '#2f4a3d', // nori highlight
  M: '#b5652b', // meat
  H: '#e09a5a', // meat highlight
  p: '#f1e3c2', // parchment
  l: '#a0815a', // ink line on parchment
  O: '#f28c28', // orange: carrot, spice
  D: '#2b7a4b', // dark green: leaf shade, pods
  P: '#f2a0b5', // pink: shells
  B: '#5e3b1d', // dark brown: acorn cap, coffee
  U: '#a8dcff', // pale blue: fish belly
  c: 'currentColor', // follows the text color (light and dark)
};

/** Draw a grid. Horizontal runs of one color become one rect, so even a 16×16 sprite stays small. */
export function Pix({ rows, size, pal, className, label }: { rows: string[]; size: number; pal?: Record<string, string>; className?: string; label?: string }) {
  const colors = pal ? { ...PAL, ...pal } : PAL;
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const rects: ReactElement[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === c) end++;
      if (c !== '.' && c !== ' ' && colors[c]) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={end - x} height={1} fill={colors[c]} />);
      x = end;
    }
  });
  const scale = size / Math.max(w, h);
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w * scale}
      height={h * scale}
      shapeRendering="crispEdges"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {rects}
    </svg>
  );
}

// ---------- Item icons ----------

export const ICON = {
  heart: [
    '..kkk..kkk..',
    '.krrrkkrrrk.',
    'krwrrrrrrrrk',
    'krwrrrrrrrrk',
    'krrrrrrrrrrk',
    '.krrrrrrrrk.',
    '..krrrrrrk..',
    '...krrrrk...',
    '....krrk....',
    '.....kk.....',
  ],
  cauldron: [
    '....g...G...',
    '...G...g....',
    '.kkkkkkkkkk.',
    'kgGgggggGggk',
    'kxxxxxxxxxxk',
    'kxmxxxxxxxxk',
    'kxmxxxxxxxxk',
    '.kxxxxxxxxk.',
    '..kkkkkkkk..',
    '..kk....kk..',
  ],
  chest: [
    '..kkkkkkkk..',
    '.kbbbbbbbbk.',
    'kbtbbbbbbbbk',
    'kyyyyyyyyyyk',
    'kbbbbyybbbbk',
    'kbbbbkkbbbbk',
    'kbbbbbbbbbbk',
    'kyyyyyyyyyyk',
    'kbbbbbbbbbbk',
    'kkkkkkkkkkkk',
  ],
  kettlebell: [
    '...kkkkkk...',
    '..kkmmmmkk..',
    '..km....mk..',
    '..kk....kk..',
    '.kkkkkkkkkk.',
    'kmmmmmmmmmmk',
    'kmhmmmmmmmmk',
    'kmhmmmmmmmmk',
    'kmmmmmmmmmmk',
    '.kmmmmmmmmk.',
    '..kkkkkkkk..',
  ],
  helmet: [
    '.....rr.....',
    '....kRrk....',
    '..kkmmmmkk..',
    '.kmhmmmmmmk.',
    '.kmhmmmmmmk.',
    'kmmmmmmmmmmk',
    'kmmkkkkkkmmk',
    'kmmmmkkmmmmk',
    'kmmmmkkmmmmk',
    '.kmmmkkmmmk.',
    '..kkkkkkkk..',
  ],
  egg: [
    '...kkkk.....',
    '.kkwwwwkk...',
    'kwwwwwwwwkk.',
    'kwwwyyywwwwk',
    'kwwyyYyywwwk',
    'kwwyyyyywwk.',
    '.kwwyyywwwk.',
    'kwwwwwwwwwk.',
    '.kkwwwwwkk..',
    '...kkkkk....',
  ],
  bread: [
    '...kkkkkk...',
    '.kktttttttk.',
    'kttttttttttk',
    'ktdttdttdttk',
    'kttttttttttk',
    'kttttttttttk',
    'kddddddddddk',
    '.kkkkkkkkkk.',
  ],
  drumstick: [
    '......kkkk..',
    '.....kMMMMk.',
    '....kMMHHMMk',
    '...kMMMHMMMk',
    '...kMMMMMMMk',
    '...kMMMMMMk.',
    '....kMMMMk..',
    '...kwkkkk...',
    '..kwk.......',
    'kkwk........',
    'kwwk........',
    '.kk.........',
  ],
  apple: [
    '.....k.....',
    '.....kgg...',
    '..kkkkkkk..',
    '.krwrrrrrk.',
    'krwrrrrrrrk',
    'krrrrrrrrrk',
    'krrrrrrrrrk',
    '.krrrrrrrk.',
    '.krrrrrrrk.',
    '..kkk.kkk..',
  ],
  potion: [
    '...kkkk...',
    '...kbbk...',
    '...kwwk...',
    '..kwwwwk..',
    '.kwwwwwwk.',
    'kggggggggk',
    'kgGggggggk',
    'kgGggggggk',
    'kggggggggk',
    '.kggggggk.',
    '..kkkkkk..',
  ],
  scan: [
    'yyy....yyy',
    'y........y',
    '..c.cc.c..',
    '..c.cc.c..',
    '..c.cc.c..',
    '..c.cc.c..',
    'y........y',
    'yyy....yyy',
  ],
  glass: [
    '..yyyy....',
    '.yYwwwy...',
    'yYwwwwwy..',
    'ywwwwwwy..',
    'ywwwwwwy..',
    '.ywwwwy...',
    '..yyyyyy..',
    '......yyy.',
    '.......yyy',
    '........yy',
  ],
  scroll: [
    '.kkkkkkkkkk.',
    'kyppppppppyk',
    '.kpllllllpk.',
    '.kppppppppk.',
    '.kpllllpppk.',
    '.kppppppppk.',
    '.kplllllppk.',
    '.kppppppppk.',
    'kyppppppppyk',
    '.kkkkkkkkkk.',
  ],
  sparkle: ['..Y..', '..Y..', 'YYwYY', '..Y..', '..Y..'],
  star: ['.y.', 'yYy', '.y.'],

  // Pantry aisles
  sack: [
    '..g......kk.',
    '.gGg....kYYk',
    '.gDGg..kYyk.',
    '..gDg.kYyk..',
    '.kkkkkkkkkk.',
    '.kddddddddk.',
    '.ktttttttdk.',
    '.ktttttttdk.',
    '.ktttttttdk.',
    '.ktttttttdk.',
    '.ktttttttdk.',
    '.kkkkkkkkkk.',
  ],
  carrot: [
    '........g.g.',
    '.......gDgG.',
    '.......kkgD.',
    '......kOOkg.',
    '.....kOOOOk.',
    '....kOOOOk..',
    '...kOYOOk...',
    '...kOOOk....',
    '..kOOOk.....',
    '..kOOk......',
    '.kOk........',
    '.kk.........',
  ],
  mushroom: [
    '....kkkk....',
    '..kkbbbbkk..',
    '.kbbtbbbbbk.',
    'kbbttbbbbbbk',
    'kbbbbbbbbbbk',
    '.kkkkkkkkkk.',
    '...kwwwsk...',
    '...kwwwsk...',
    '...kwwwsk...',
    '..kwwwwwsk..',
    '..kkkkkkkk..',
  ],
  strawberry: [
    '....gDg.....',
    '..gGgggGg...',
    '.krrgDgrrk..',
    'krRrrrrYrrk.',
    'kRrYrrrrrrk.',
    'krrrrYrrYrk.',
    '.krYrrrrrk..',
    '.krrrrYrrk..',
    '..krrrrrk...',
    '...krYrk....',
    '....kkk.....',
  ],
  acorn: [
    '.....bb.....',
    '.....bk.....',
    '..kkBBBBkk..',
    '.kBbBBBBbBk.',
    'kBBBBbBBBBBk',
    'kkkkkkkkkkkk',
    '.ktwtttttdk.',
    '.kttttttddk.',
    '..kttttddk..',
    '...ktttdk...',
    '....kddk....',
    '.....kk.....',
  ],
  cheese: [
    '......kkk...',
    '....kkYYYk..',
    '..kkYYYYYYk.',
    'kkYYYYYYYYYk',
    'kyyyyyyyyyyk',
    'kydyyyyydyyk',
    'kyyyydyyyyyk',
    'kyydyyyyyyyk',
    'kyyyyyyydyyk',
    'kkkkkkkkkkkk',
  ],
  milk: [
    '...kkkk...',
    '..kwwwsk..',
    '.kwwwwssk.',
    'kkkkkkkkkk',
    'kwwwwwwssk',
    'kuuuuuuuuk',
    'kuwwuuuuuk',
    'kuuwuuuuuk',
    'kwwwwwwssk',
    'kwwwwwwssk',
    'kkkkkkkkkk',
  ],
  leaf: [
    '........kkkk',
    '......kkgggk',
    '....kkggggGk',
    '...kgggggGDk',
    '..kgggggGDDk',
    '..kggggGDDDk',
    '.kgggGDDDDk.',
    '.kggGDDDDk..',
    '.kgGDDDDk...',
    '.kGkkkkk....',
    'kGk.........',
    'kk..........',
  ],
  steak: [
    '..kkkkkkk...',
    '.kwwwwwwwkk.',
    'kwrrrrrrrwwk',
    'kwrRRrrrrrwk',
    'kwrrRrrwrrwk',
    'kwrrrrrrrrwk',
    '.kwrrrrrrwk.',
    '..kwwrrrwk..',
    '...kkwwwk...',
    '.....kkk....',
  ],
  fish: [
    '..........kk',
    '...kkkk..kuk',
    '.kkuuuukkuuk',
    'kuwkuuuuuuk.',
    'kuuuuuuuuuk.',
    '.kkUUUUkkuuk',
    '...kkkk..kuk',
    '..........kk',
  ],
  shell: [
    '...kkkkkk...',
    '.kkPRPRPRkk.',
    'kPRPRPRPRPRk',
    'kPRPRPRPRPRk',
    'kPRPRPRPRPRk',
    '.kPRPRPRPRk.',
    '..kPRPRPRk..',
    '...kkPRkk...',
    '..kPPkkPPk..',
    '..kkk..kkk..',
  ],
  mortar: [
    '.........kk.',
    '........kmmk',
    '.......kmmk.',
    '...gG.kmmk..',
    'kkkGgkmmkkkk',
    'kmmmmmmmmmmk',
    'kxmmmmmmmmxk',
    '.kxmmmmmmxk.',
    '..kxxxxxxk..',
    '...kkkkkk...',
    '..kkkkkkkk..',
  ],
  shaker: [
    '..kkkkkk..',
    '.khmkmkmk.',
    '.kmmmmmmk.',
    'kkkkkkkkkk',
    'kwwwwwwwsk',
    'kwOOrOOOsk',
    'kwOrOOrOsk',
    'kwOOOOOOsk',
    'kwrOOrOOsk',
    'kwOOOOOOsk',
    'kkkkkkkkkk',
  ],
  honey: [
    '...kkkkkk...',
    '..kbtbbbbk..',
    '..kkkkkkkk..',
    '.kYyyyyyYyk.',
    'kyYyyyyyYyyk',
    'kyYyyyyyYyyk',
    'kyyyyyyyyyyk',
    'kyyyyyyyyydk',
    'kyyyyyyyyddk',
    '.kyyyyyyddk.',
    '..kkkkkkkk..',
  ],
  flour: [
    '...k.kk.k...',
    '....kbbk....',
    '...kwwwwk...',
    '..kwwwwwwk..',
    '.kwwwwwwwsk.',
    'kwwwwwwwwssk',
    'kwwwywywwssk',
    'kwwwwyywwssk',
    'kwwwwywwwssk',
    'kwwwwywwwssk',
    '.kwwwwwwssk.',
    '..kkkkkkkk..',
  ],
  rice: [
    '....kkkk....',
    '..kkwwwwkk..',
    '.kwwwswwwwk.',
    'kwwswwwwswwk',
    'kkkkkkkkkkkk',
    'kuuuuuuuuuuk',
    'kuUuuuuuUuuk',
    '.kuuuuuuuuk.',
    '..kuuuuuuk..',
    '...kkkkkk...',
  ],
  pod: [
    'kk........kk',
    'kDk......kDk',
    'kDDkkkkkkDDk',
    'kDGGkGGkGGDk',
    'kDGgkGgkGgDk',
    '.kDDDDDDDDk.',
    '..kkkkkkkk..',
  ],
  noodles: [
    '.........b.b',
    '........b.b.',
    '...YyY.b.b..',
    '.YyYyYyYbY..',
    'kkkkkkkkkkkk',
    'krrrrrrrrrrk',
    'krRrrrrrrrrk',
    '.krrrrrrrrk.',
    '..krrrrrrk..',
    '...kkkkkk...',
  ],
  oil: [
    '...kkk...',
    '...kbk...',
    '...kwk...',
    '...kwk...',
    '..kwwwk..',
    '.kwwwwwk.',
    'kyyyyyyyk',
    'kyYyyyyyk',
    'kyYyyyyyk',
    'kyyyyyyyk',
    'kyyyyyydk',
    '.kkkkkkk.',
  ],
  dressing: [
    '...kkkk...',
    '...krrk...',
    '...kkkk...',
    '..kwwwwk..',
    '.kwwgwwwk.',
    'kwwwwwgwsk',
    'kwgwwwwwsk',
    'kwwwwgwwsk',
    'kwwgwwwwsk',
    'kwwwwwwwsk',
    '.kkkkkkkk.',
  ],
  bottles: [
    '..k......k..',
    '.kwk....kwk.',
    'kkkkk..kkkkk',
    'krrrk..kyyyk',
    'kRrrk..kYyyk',
    'kRrrk..kYyyk',
    'krwrk..kywyk',
    'krrrk..kyyyk',
    'krrrk..kyyyk',
    '.kkk....kkk.',
  ],
  can: [
    '.kkkkkkkkk.',
    'kmhmmmmmmmk',
    'kkkkkkkkkkk',
    'krrrrrrrrrk',
    'krwwwwwwwrk',
    'krwGggGwwrk',
    'krwwwwwwwrk',
    'krrrrrrrrrk',
    'kkkkkkkkkkk',
    'kmmmmmmmmmk',
    '.kkkkkkkkk.',
  ],
  cookie: [
    '...kkkkk...',
    '.kktttttkk.',
    '.ktttBtttk.',
    'kttBtttttdk',
    'ktttttBttdk',
    'ktBtttttddk',
    'kttttBtttdk',
    'ktttttttBdk',
    '.kdBttttdk.',
    '.kkdddddkk.',
    '...kkkkk...',
  ],
  chocolate: [
    'kkkkkkkkkk',
    'kbBkbBkbBk',
    'kBBkBBkBBk',
    'kkkkkkkkkk',
    'kbBkbBkbBk',
    'kBBkBBkBBk',
    'kkkkkkkkkk',
    'krRrrrrrrk',
    'krrrrrrrrk',
    'kYyyyyyyyk',
    'krrrrrrrrk',
    'kkkkkkkkkk',
  ],
  jar: [
    '.kkkkkkkkk.',
    'krwrwrwrwrk',
    'kwrwrwrwrwk',
    '.kkkkkkkkk.',
    '..kwwwwwk..',
    '.kvvvvvvvk.',
    'kvwvvvvvvvk',
    'kvwvvvvvvvk',
    'kvvvvvvvvvk',
    'kvvvvvvvvvk',
    '.kkkkkkkkk.',
  ],
  mug: [
    '...h..h.....',
    '..h..h......',
    '.kkkkkkkk...',
    '.kBBBBBBkkk.',
    '.krrrrrrk.k.',
    '.krRrrrrk.k.',
    '.krRrrrrkkk.',
    '.krrrrrrk...',
    '..kkkkkk....',
  ],

  // Small actions, drawn in the text color
  search: [
    '..cccc....',
    '.c....c...',
    'c......c..',
    'c......c..',
    'c......c..',
    'c......c..',
    '.c....c...',
    '..ccccc...',
    '......ccc.',
    '.......ccc',
  ],
  cart: [
    'cc..........',
    '.c..........',
    '.ccccccccccc',
    '..c..c..c.c.',
    '..ccccccccc.',
    '...c..c..c..',
    '...cccccccc.',
    '...c........',
    '...ccccccccc',
    '....cc...cc.',
  ],
  trash: [
    '...cccc...',
    'cccccccccc',
    '..........',
    '.cccccccc.',
    '.c.c..c.c.',
    '.c.c..c.c.',
    '.c.c..c.c.',
    '.c.c..c.c.',
    '.c.c..c.c.',
    '.cccccccc.',
  ],
  // The daily routine.
  banana: [
    '..........kk',
    '.........kbk',
    '.........kyk',
    '........kYyk',
    '.kk....kYyyk',
    '.kyk..kYyyk.',
    '.kYykkYyyyk.',
    '..kYYYyyyk..',
    '...kyyyykk..',
    '....kkkk....',
  ],
  shake: [
    '.......kkk....',
    '......krrk....',
    '......krk.....',
    '.kkkkkkrkkkkk.',
    '.kwwwwwrwwwsk.',
    '.kkkkkkkkkkkk.',
    '..kpttttttdk..',
    '..kptttYttdk..',
    '..kpttttttdk..',
    '..kkptttMdkk..',
    '...kpttttdk...',
    '...kptYttdk...',
    '...kpttttdk...',
    '...kkkkkkkk...',
  ],
  juice: [
    'kkkkkkkk......',
    'kw....sk......',
    'kOOOOOOk......',
    'kYOOOOOk......',
    'kYOOyOOk......',
    'kOOOOOOk.kkk..',
    'kOOOOOOkkMMBk.',
    'kOyOOOOkMHMMBk',
    'kOOOOOOkMMMMBk',
    '.kOOOOk.kMMBk.',
    '.kkkkkk..kkk..',
  ],
  bagel: [
    '....kkkkkk....',
    '..kkttttttkk..',
    '.kttYttttttdk.',
    '.kttttttYttdk.',
    'kttttkkkkttddk',
    'kttYk....kttdk',
    'kttttkkkkttddk',
    '.kttttttttddk.',
    '.kddttYttdddk.',
    '..kkddddddkk..',
    '....kkkkkk....',
  ],
  bowl: [
    '..............',
    '....kkkkkk....',
    '..kkMMwwwwkk..',
    '.kMHMMwwswwGk.',
    '.kMMMwwwwwgDk.',
    'kkkkkkkkkkkkkk',
    'krrrrrrrrrrrrk',
    'krrrRrrrrrrrrk',
    '.krrrrrrrrrrk.',
    '..krrrrrrrrk..',
    '...kkkkkkkk...',
  ],
} satisfies Record<string, string[]>;

export type IconName = keyof typeof ICON;

export function Icon({ name, size = 24, label, className }: { name: IconName; size?: number; label?: string; className?: string }) {
  return <Pix rows={ICON[name]} size={size} label={label} className={className ? `px-icon ${className}` : 'px-icon'} />;
}

export const MEAL_ICON: Record<string, IconName> = { breakfast: 'egg', lunch: 'bread', dinner: 'drumstick', snacks: 'apple' };

// ---------- Recipe photos ----------

/** A built-in recipe's photo: 48 px, shown big with sharp pixels so it reads as item art. Hidden if missing. */
export function Photo({ id, size, className }: { id: string; size: number; className?: string }) {
  return (
    <span className={className ? `photo ${className}` : 'photo'} style={{ width: size, height: size }} aria-hidden="true">
      <img src={`photos/${id}.jpg`} alt="" width={size} height={size} loading="lazy" onError={(e) => ((e.currentTarget.parentElement as HTMLElement).style.display = 'none')} />
    </span>
  );
}

// ---------- Munch, the rice-ball sprite ----------

// 15×15. '.' rice inside, k outline, n/N nori. Faces are drawn on top.
const MUNCH_BODY = [
  '......kkk......',
  '.....k...k.....',
  '....k.....k....',
  '....k.....k....',
  '...k.......k...',
  '...k.......k...',
  '..k.........k..',
  '..k.........k..',
  '.k...........k.',
  '.k...........k.',
  'k.............k',
  'k....nNnnn....k',
  'k....nNnnn....k',
  '.k...nnnnn...k.',
  '..kkkkkkkkkkk..',
];
// Which columns are inside the rice on each row (for the fill level).
const INSIDE = MUNCH_BODY.map((row) => {
  const a = row.indexOf('k');
  const b = row.lastIndexOf('k');
  return a === b ? null : [a + 1, b - 1];
});

type Px = [number, number, string];
const eyes = (dy = 0): Px[] => [
  [4, 7 + dy, 'k'], [5, 7 + dy, 'w'], [4, 8 + dy, 'k'], [5, 8 + dy, 'k'],
  [9, 7 + dy, 'k'], [10, 7 + dy, 'w'], [9, 8 + dy, 'k'], [10, 8 + dy, 'k'],
];
const blush = (c: string): Px[] => [[2, 9, c], [3, 9, c], [11, 9, c], [12, 9, c]];

export const MUNCH_FACES: Record<string, Px[]> = {
  starving: [
    [3, 6, 'k'], [4, 6, 'k'], [10, 6, 'k'], [11, 6, 'k'],
    ...eyes(1),
    [6, 10, 'k'], [7, 10, 'k'], [8, 10, 'k'], [7, 9, 'k'],
  ],
  hungry: [...eyes(), [7, 10, 'k'], ...blush('o')],
  munching: [...eyes(), [6, 9, 'k'], [7, 10, 'k'], [8, 9, 'k'], ...blush('o')],
  full: [
    [3, 8, 'k'], [4, 7, 'k'], [5, 7, 'k'], [6, 8, 'k'],
    [8, 8, 'k'], [9, 7, 'k'], [10, 7, 'k'], [11, 8, 'k'],
    [6, 9, 'k'], [7, 9, 'k'], [8, 9, 'k'], [7, 10, 'r'],
    ...blush('R'),
  ],
  stuffed: [
    [3, 7, 'k'], [4, 8, 'k'], [3, 9, 'k'],
    [11, 7, 'k'], [10, 8, 'k'], [11, 9, 'k'],
    [5, 10, 'k'], [6, 9, 'k'], [7, 10, 'k'], [8, 9, 'k'], [9, 10, 'k'],
    [2, 10, 'R'], [12, 10, 'R'],
  ],
};

/** Rows of the sprite with today's fill: rice below the line turns gold, like a potion filling up. */
export function munchRows(mood: string, level: number | undefined): string[] {
  const grid = MUNCH_BODY.map((r) => r.split(''));
  const top = 1;
  const bottom = 13;
  const fillFrom = level === undefined ? Infinity : Math.round(bottom + 1 - Math.max(0, Math.min(1, level)) * (bottom - top + 1));
  grid.forEach((row, y) => {
    const span = INSIDE[y];
    if (!span) return;
    for (let x = span[0]; x <= span[1]; x++) {
      if (row[x] !== '.') continue;
      const filled = y >= fillFrom;
      // A one-pixel shade down the right edge gives the ball some volume.
      row[x] = filled ? (x === span[1] ? 'd' : x === span[0] ? 'Y' : 'y') : x === span[1] ? 's' : 'w';
    }
  });
  for (const [x, y, c] of MUNCH_FACES[mood] ?? []) grid[y][x] = c;
  return grid.map((r) => r.join(''));
}
