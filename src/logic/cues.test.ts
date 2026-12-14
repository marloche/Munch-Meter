import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { cuesFor } from './cues';
import { suppStreak } from './foods';

describe('sound cues', () => {
  const s = (entries: number, kcal: number, ticks = 0) => ({ entries, kcal, ticks });

  it('blips on a log and plays the fanfare when today hits the target', () => {
    expect(cuesFor(s(3, 1200), s(4, 1700), 2690)).toEqual(['log']);
    expect(cuesFor(s(4, 2500), s(5, 2750), 2690)).toEqual(['full']);
    // Already past the target: a plain blip, no second fanfare.
    expect(cuesFor(s(5, 2750), s(6, 3000), 2690)).toEqual(['log']);
  });

  it('sounds undo on removal and stays quiet when nothing counted changes', () => {
    expect(cuesFor(s(5, 2000), s(4, 1500), 2690)).toEqual(['undo']);
    expect(cuesFor(s(5, 2000), s(5, 2100), 2690)).toEqual([]);
  });

  it('ticks and unticks supplements', () => {
    expect(cuesFor(s(5, 2000, 1), s(5, 2000, 2), 2690)).toEqual(['tick']);
    expect(cuesFor(s(5, 2000, 2), s(5, 2000, 1), 2690)).toEqual(['untick']);
  });
});

describe('supplement streak', () => {
  const log = { '2026-12-11': ['creatine'], '2026-12-12': ['creatine'], '2026-12-13': ['creatine', 'fish-oil'] };

  it('counts days in a row, still alive before today is ticked', () => {
    expect(suppStreak(log, 'creatine', '2026-12-13', addDays)).toBe(3);
    expect(suppStreak(log, 'creatine', '2026-12-14', addDays)).toBe(3);
    expect(suppStreak({ ...log, '2026-12-14': ['creatine'] }, 'creatine', '2026-12-14', addDays)).toBe(4);
    expect(suppStreak(log, 'creatine', '2026-12-15', addDays)).toBe(0);
    expect(suppStreak(log, 'fish-oil', '2026-12-13', addDays)).toBe(1);
  });
});
