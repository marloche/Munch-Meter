// Small shared pieces: the Munch mascot, the calorie ring, bars, sheets, steppers.
import { useEffect, useId, useRef, type ReactNode } from 'react';

export const fmt = (n: number) => Math.round(n).toLocaleString();
export const fmt1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString();

export type Mood = 'hungry' | 'munching' | 'happy' | 'stuffed';
export function moodFor(ratio: number): Mood {
  if (ratio < 0.4) return 'hungry';
  if (ratio < 0.9) return 'munching';
  if (ratio <= 1.12) return 'happy';
  return 'stuffed';
}

/** Munch: a little rice ball. Its face follows how much of today's target is eaten. */
export function Mascot({ mood, size = 96 }: { mood: Mood; size?: number }) {
  const eyes =
    mood === 'happy' ? (
      <g className="m-line">
        <path d="M35 55 q5 -6 10 0" />
        <path d="M55 55 q5 -6 10 0" />
      </g>
    ) : mood === 'stuffed' ? (
      <g className="m-line">
        <path d="M36 51 l7 4 l-7 4" />
        <path d="M64 51 l-7 4 l7 4" />
      </g>
    ) : (
      <g className="m-ink">
        <circle cx="40" cy="55" r="3.6" />
        <circle cx="60" cy="55" r="3.6" />
        <circle cx="41.3" cy="53.7" r="1.2" className="m-shine" />
        <circle cx="61.3" cy="53.7" r="1.2" className="m-shine" />
      </g>
    );
  const mouth =
    mood === 'hungry' ? (
      <ellipse cx="50" cy="65" rx="3" ry="3.6" className="m-ink" />
    ) : mood === 'munching' ? (
      <path d="M45 63 q5 5 10 0" className="m-line" />
    ) : mood === 'happy' ? (
      <path d="M43 62 q7 9 14 0 z" className="m-ink" />
    ) : (
      <path d="M42 65 q2 -3 4 0 t4 0 t4 0 t4 0" className="m-line" />
    );
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className={`mascot mood-${mood}`}>
      <path
        className="m-rice"
        d="M50 10 C56 10 60 14 64 21 L89 69 C95 81 88 91 75 91 L25 91 C12 91 5 81 11 69 L36 21 C40 14 44 10 50 10 Z"
      />
      <rect className="m-nori" x="35" y="73" width="30" height="18" rx="2" />
      <ellipse className="m-blush" cx="31" cy="63" rx="5" ry="3" />
      <ellipse className="m-blush" cx="69" cy="63" rx="5" ry="3" />
      {eyes}
      {mouth}
    </svg>
  );
}

/** Calorie ring around the mascot. Past 100% a second, darker lap shows the overflow. */
export function Ring({ value, target, children }: { value: number; target: number; children?: ReactNode }) {
  const r = 70;
  const c = 2 * Math.PI * r;
  const ratio = target > 0 ? value / target : 0;
  const first = Math.min(1, ratio);
  const over = Math.min(1, Math.max(0, ratio - 1));
  return (
    <div className="ring" role="img" aria-label={`${fmt(value)} of ${fmt(target)} calories`}>
      <svg viewBox="0 0 160 160">
        <circle cx="80" cy="80" r={r} className="ring-track" />
        {first > 0 && <circle cx="80" cy="80" r={r} className="ring-fill" strokeDasharray={`${first * c} ${c}`} transform="rotate(-90 80 80)" />}
        {over > 0 && (
          <circle cx="80" cy="80" r={r} className="ring-over" strokeDasharray={`${over * c} ${c}`} transform="rotate(-90 80 80)" />
        )}
      </svg>
      <div className="ring-inner">{children}</div>
    </div>
  );
}

export function MacroBar({ label, value, target, kind }: { label: string; value: number; target: number; kind: string }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div className={`macro macro-${kind}`}>
      <div className="macro-head">
        <span>{label}</span>
        <span>
          <b>{fmt(value)}</b> / {fmt(target)} g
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
