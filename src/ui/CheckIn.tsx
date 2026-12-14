// Weekly check-in: suggests a calorie change from the weight trend. Nothing changes until I tap Apply.
import { dayKey } from '../logic/dates';
import { checkInDue, suggest } from '../logic/trend';
import { useCheckIns, useProfile, useWeights } from '../state';
import { Mascot } from './bits';

export function CheckInCard({ always = false }: { always?: boolean }) {
  const [weights] = useWeights();
  const [profile, setProfile] = useProfile();
  const [checkIns, setCheckIns] = useCheckIns();
  const today = dayKey();
  const last = checkIns.length ? checkIns[checkIns.length - 1].date : null;
  const s = suggest(weights, today, profile.pace);
  const due = checkInDue(last, today) && s.kind !== 'wait';
  if (!due && !always) return null;

  const record = (accepted: boolean) => {
    if (accepted && s.kcal) setProfile((p) => ({ ...p, kcalOffset: p.kcalOffset + s.kcal }));
    setCheckIns((prev) => [...prev, { date: today, kcal: s.kcal, accepted }]);
  };

  return (
    <section className={`card checkin kind-${s.kind}`} aria-label="Weekly check-in">
      <div className="checkin-head">
        <Mascot mood={s.kind === 'down' ? 'stuffed' : s.kind === 'up' ? 'hungry' : 'happy'} size={44} />
        <div>
          <h3>Weekly check-in</h3>
          <p>{s.message}</p>
        </div>
      </div>
      {due &&
        (s.kcal ? (
          <div className="row end">
            <button className="btn ghost" onClick={() => record(false)}>
              Not now
            </button>
            <button className="btn primary" onClick={() => record(true)}>
              Apply {s.kcal > 0 ? '+' : ''}
              {s.kcal} kcal/day
            </button>
          </div>
        ) : (
          <div className="row end">
            <button className="btn" onClick={() => record(false)}>
              Got it
            </button>
          </div>
        ))}
      {!due && last && <p className="hint">Last check-in: {last}. Next one 7 days after.</p>}
    </section>
  );
}
