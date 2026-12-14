// 8-bit sound effects made with the Web Audio API: no sound files. The iPhone's silent switch mutes them.
import { useEffect, useRef } from 'react';
import { dayKey } from '../logic/dates';
import { totals } from '../logic/foods';
import { cuesFor, type Cue, type CueState } from '../logic/cues';
import { useLog, useSettings, useSuppLog, useTargets } from '../state';

let ctx: AudioContext | null = null;
let soundOn = true;

/** iOS only starts audio from a tap, so every tap makes sure the audio is running (iOS can pause it in the background). */
function unlock() {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx ??= new AC();
  if (ctx.state === 'suspended') void ctx.resume();
}

/** Each cue is a few notes: [frequency in Hz, length in seconds]. */
const NOTES: Record<Cue, [number, number][]> = {
  log: [
    [784, 0.06],
    [1175, 0.1],
  ],
  tick: [
    [988, 0.05],
    [1319, 0.14],
  ],
  untick: [
    [659, 0.05],
    [494, 0.09],
  ],
  undo: [
    [523, 0.06],
    [392, 0.11],
  ],
  full: [
    [523, 0.09],
    [659, 0.09],
    [784, 0.09],
    [1047, 0.3],
  ],
};

export function play(cue: Cue) {
  if (!soundOn || !ctx || ctx.state !== 'running') return;
  const square = cue === 'tick' || cue === 'full';
  let t = ctx.currentTime + 0.01;
  for (const [freq, len] of NOTES[cue]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = square ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(square ? 0.045 : 0.09, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + len + 0.02);
    t += len;
  }
}

/** Plays a sound when food is logged or removed, today's target is hit, or a supplement is ticked. Mounted once, in App. */
export function useSoundCues() {
  const [log] = useLog();
  const [suppLog] = useSuppLog();
  const [settings] = useSettings();
  const target = useTargets().kcal;
  const prev = useRef<CueState | null>(null);

  useEffect(() => {
    soundOn = settings.sound !== false;
  }, [settings.sound]);

  useEffect(() => {
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    return () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }, []);

  useEffect(() => {
    const next: CueState = {
      entries: Object.values(log).reduce((n, day) => n + day.length, 0),
      kcal: totals(log[dayKey()] ?? []).kcal,
      ticks: Object.values(suppLog).reduce((n, day) => n + day.length, 0),
    };
    const before = prev.current;
    prev.current = next;
    if (before) for (const cue of cuesFor(before, next, target)) play(cue);
  }, [log, suppLog, target]);
}
