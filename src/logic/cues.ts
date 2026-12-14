// Which sound a change should make. Kept apart from the audio code so it can be tested.
export type Cue = 'log' | 'full' | 'undo' | 'tick' | 'untick';

/** What the sounds watch: food entries across all days, today's calories, supplement ticks across all days. */
export interface CueState {
  entries: number;
  kcal: number;
  ticks: number;
}

/** Hitting today's calorie target plays the fanfare instead of the plain log blip. */
export function cuesFor(prev: CueState, next: CueState, target: number): Cue[] {
  const out: Cue[] = [];
  if (target > 0 && prev.kcal < target && next.kcal >= target) out.push('full');
  else if (next.entries > prev.entries) out.push('log');
  else if (next.entries < prev.entries) out.push('undo');
  if (next.ticks > prev.ticks) out.push('tick');
  else if (next.ticks < prev.ticks) out.push('untick');
  return out;
}
