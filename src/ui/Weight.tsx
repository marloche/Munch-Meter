// Weigh-ins, the 7-day trend chart and progress to the goal.
import { useMemo, useState } from 'react';
import { addDays, dayKey, diffDays, niceDay, parseDay } from '../logic/dates';
import { suggest, trendLine, weekAvg, weeksToGoal, type Weigh } from '../logic/trend';
import { useProfile, useWeights } from '../state';
import { CheckInCard } from './CheckIn';
import { fmt1, NumField, Seg } from './bits';

export function Weight() {
  const [weights, setWeights] = useWeights();
  const [profile] = useProfile();
  const today = dayKey();
  const todays = weights.find((w) => w.date === today);
  const [lb, setLb] = useState<number | ''>(todays?.lb ?? '');
  const [range, setRange] = useState<'8w' | 'all'>('8w');

  const sorted = useMemo(() => [...weights].sort((a, b) => a.date.localeCompare(b.date)), [weights]);
  const avg = weekAvg(weights, today, 1);
  const s = suggest(weights, today, profile.pace);
  const eta = avg !== null ? weeksToGoal(avg, profile.goalLb, s.thisWeek) : null;
  const gained = avg !== null ? avg - profile.startLb : null;

  const save = () => {
    if (lb === '' || lb < 50 || lb > 600) return;
    setWeights((prev) => [...prev.filter((w) => w.date !== today), { date: today, lb: Math.round(lb * 10) / 10 }]);
  };

  const shown = range === '8w' ? sorted.filter((w) => w.date >= addDays(today, -56)) : sorted;

  return (
    <div className="page">
      <h1 className="page-title">Weight</h1>
      <form
        className="card row weigh"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <NumField label={todays ? "Today's weight (saved)" : "Today's weight"} value={lb} onChange={setLb} suffix="lb" step="0.1" />
        <button className="btn primary" disabled={lb === ''}>
          {todays ? 'Update' : 'Save'}
        </button>
      </form>
      <p className="hint center">Same time each morning, after the bathroom, before eating. Daily swings are water: watch the trend.</p>

      <section className="stats">
        <Stat label="7-day average" value={avg !== null ? `${fmt1(avg)} lb` : '—'} />
        <Stat label="This week" value={s.thisWeek !== null ? `${s.thisWeek >= 0 ? '+' : ''}${s.thisWeek.toFixed(2)} lb` : '—'} />
        <Stat label="Gained so far" value={gained !== null ? `${gained >= 0 ? '+' : ''}${fmt1(gained)} lb` : '—'} />
        <Stat label={`To ${profile.goalLb} lb`} value={avg !== null ? (eta === 0 ? 'Done!' : eta ? `~${eta} weeks` : `${fmt1(profile.goalLb - avg)} lb`) : '—'} />
      </section>

      <section className="card">
        <div className="row between">
          <h2>Trend</h2>
          <Seg label="Chart range" value={range} onChange={setRange} options={[{ id: '8w', label: '8 weeks' }, { id: 'all', label: 'All' }]} />
        </div>
        {shown.length >= 2 ? <Chart weights={shown} goal={profile.goalLb} /> : <p className="empty">Log a few weigh-ins to see the trend line.</p>}
      </section>

      <CheckInCard always />

      {sorted.length > 0 && (
        <section className="card">
          <h2>History</h2>
          <ul className="history">
            {[...sorted].reverse().slice(0, 60).map((w) => (
              <li key={w.date}>
                <span>{niceDay(w.date, today)}</span>
                <b>{fmt1(w.lb)} lb</b>
                <button
                  className="icon-btn small"
                  aria-label={`Delete weigh-in from ${w.date}`}
                  onClick={() => setWeights((prev) => prev.filter((x) => x.date !== w.date))}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

/** Dots for weigh-ins, a smooth line for the 7-day average. */
function Chart({ weights, goal }: { weights: Weigh[]; goal: number }) {
  const W = 320;
  const H = 160;
  const pad = { l: 34, r: 8, t: 10, b: 20 };
  const trend = trendLine(weights);
  const first = weights[0].date;
  const span = Math.max(1, diffDays(first, weights[weights.length - 1].date));
  const vals = weights.map((w) => w.lb);
  let lo = Math.floor(Math.min(...vals) - 1);
  let hi = Math.ceil(Math.max(...vals) + 1);
  const showGoal = goal >= lo - 2 && goal <= hi + 2;
  if (showGoal) {
    lo = Math.min(lo, Math.floor(goal - 0.5));
    hi = Math.max(hi, Math.ceil(goal + 0.5));
  }
  const x = (d: string) => pad.l + (diffDays(first, d) / span) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
  const ticks = [lo, (lo + hi) / 2, hi];
  const path = trend.map((w, i) => `${i ? 'L' : 'M'}${x(w.date).toFixed(1)} ${y(w.lb).toFixed(1)}`).join(' ');
  const label = (d: string) => parseDay(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Weight from ${weights[0].lb} to ${weights[weights.length - 1].lb} lb`}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="grid" />
          <text x={pad.l - 4} y={y(v) + 3} textAnchor="end">
            {Math.round(v)}
          </text>
        </g>
      ))}
      {showGoal && <line x1={pad.l} x2={W - pad.r} y1={y(goal)} y2={y(goal)} className="goal" />}
      {weights.map((w) => (
        <circle key={w.date} cx={x(w.date)} cy={y(w.lb)} r="2.6" className="dot" />
      ))}
      <path d={path} className="trend" />
      <text x={pad.l} y={H - 4}>
        {label(first)}
      </text>
      <text x={W - pad.r} y={H - 4} textAnchor="end">
        {label(weights[weights.length - 1].date)}
      </text>
    </svg>
  );
}
