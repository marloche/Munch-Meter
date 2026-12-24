// Small shared pieces: the Munch mascot, the calorie ring, bars, sheets, steppers.
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { ICON, munchRows, Pix } from './pixel';

export const fmt = (n: number) => Math.round(n).toLocaleString();
export const fmt1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString();

export type Mood = 'starving' | 'hungry' | 'munching' | 'full' | 'stuffed';
export function moodFor(ratio: number): Mood {
  if (ratio < 0.2) return 'starving';
  if (ratio < 0.55) return 'hungry';
  if (ratio < 0.9) return 'munching';
  if (ratio <= 1.12) return 'full';
  return 'stuffed';
}
export const MOOD_LABEL: Record<Mood, string> = {
  starving: 'Munch is starving. Feed it!',
  hungry: 'Munch is hungry',
  munching: 'Munch is munching',
  full: 'Quest complete: Munch is full!',
  stuffed: 'Munch is stuffed. Rest, hero.',
};

/**
 * Munch: a pixel rice ball that fills up with gold as you eat.
 * The face goes starving, hungry, munching, full, stuffed. When full, sparkles blink around it.
 */
export function Mascot({ mood, size = 96, ratio }: { mood: Mood; size?: number; ratio?: number }) {
  return (
    <span className={`mascot mood-${mood}`} style={{ width: size, height: size }} aria-hidden="true">
      <Pix rows={munchRows(mood, ratio)} size={size} />
      {(mood === 'full' || mood === 'stuffed') && (
        <>
          <Pix rows={ICON.sparkle} size={Math.round(size / 5)} className="spark s1" />
          <Pix rows={ICON.star} size={Math.round(size / 8)} className="spark s2" />
          <Pix rows={ICON.sparkle} size={Math.round(size / 6)} className="spark s3" />
        </>
      )}
    </span>
  );
}

const TICKS = 40;

/** Calorie circle: 40 rune ticks light up red as you eat; past 100% they turn gold, one lap more. */
export function Ring({ value, target, children }: { value: number; target: number; children?: ReactNode }) {
  const ratio = target > 0 ? value / target : 0;
  const lit = Math.round(Math.min(1, ratio) * TICKS);
  const over = Math.round(Math.min(1, Math.max(0, ratio - 1)) * TICKS);
  return (
    <div className="ring" role="img" aria-label={`${fmt(value)} of ${fmt(target)} calories`}>
      <svg viewBox="0 0 160 160">
        <circle cx="80" cy="80" r="58" className="ring-rune" />
        <circle cx="80" cy="80" r="76" className="ring-rune" />
        {Array.from({ length: TICKS }, (_, i) => (
          <rect
            key={i}
            x="77"
            y="7"
            width="6"
            height="11"
            className={i < over ? 'pip over' : i < lit ? 'pip on' : 'pip'}
            transform={`rotate(${(i * 360) / TICKS} 80 80)`}
          />
        ))}
      </svg>
      <div className="ring-inner">{children}</div>
    </div>
  );
}

export function MacroBar({ label, value, target, kind, unit = 'g' }: { label: string; value: number; target: number; kind: string; unit?: string }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div className={`macro macro-${kind}`}>
      <div className="macro-head">
        <span>{label}</span>
        <span>
          <b>{fmt(value)}</b> / {fmt(target)} {unit}
        </span>
      </div>
      <div className="bar" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={target}>
        <div style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

let openSheets = 0;

/** Bottom sheet dialog. Closes on Escape or a tap on the backdrop. */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  // Parents pass a fresh onClose each render; keep the latest in a ref so this runs once (else focus jumps while typing).
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', onKey);
    openSheets++;
    document.body.classList.add('locked');
    panel.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      if (--openSheets === 0) document.body.classList.remove('locked');
    };
  }, []);
  return (
    <div className="backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={id} ref={panel} tabIndex={-1}>
        <div className="sheet-head">
          <h2 id={id}>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Stepper({ value, onChange, step = 0.25, min = 0.25, label }: { value: number; onChange: (n: number) => void; step?: number; min?: number; label: string }) {
  const set = (n: number) => onChange(Math.max(min, Math.round(n / step) * step));
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button onClick={() => set(value - step)} aria-label={`Less ${label}`} disabled={value <= min}>
        −
      </button>
      <input
        inputMode="decimal"
        aria-label={label}
        value={String(Math.round(value * 100) / 100)}
        onChange={(e) => {
          const n = parseFloat(e.target.value);
          if (Number.isFinite(n) && n > 0) onChange(n);
        }}
      />
      <button onClick={() => set(value + step)} aria-label={`More ${label}`}>
        +
      </button>
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={value === o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Number input that keeps what you type (so "1." and "" work) and reports numbers. */
export function NumField({ label, value, onChange, suffix, step }: { label: string; value: number | ''; onChange: (n: number | '') => void; suffix?: string; step?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="field-input">
        <input
          type="number"
          inputMode="decimal"
          step={step ?? 'any'}
          value={value}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        />
        {suffix && <em>{suffix}</em>}
      </span>
    </label>
  );
}

export const num = (v: number | '') => (v === '' ? 0 : v);
