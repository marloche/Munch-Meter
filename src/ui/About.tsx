// "About you", asked once on a phone with no saved profile. The app ships with made-up numbers,
// and a calorie target built on those would be wrong without anyone noticing.
import { useState } from 'react';
import { DEFAULT_PROFILE, profileFrom, type Profile, type Sex } from '../logic/targets';
import { useWeights } from '../state';
import { NumField, Seg } from './bits';

export const SEXES: { id: Sex; label: string }[] = [
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
];

const BLANK = <option value="" disabled>–</option>;

/** Feet and inches as two pickers. `''` means not picked yet. */
export function HeightPicker({ ft, inch, onFt, onInch }: { ft: number | ''; inch: number | ''; onFt: (n: number) => void; onInch: (n: number) => void }) {
  return (
    <span className="row tight">
      <select aria-label="Feet" value={ft} onChange={(e) => onFt(Number(e.target.value))}>
        {ft === '' && BLANK}
        {[4, 5, 6, 7].map((n) => (
          <option key={n} value={n}>
            {n} ft
          </option>
        ))}
      </select>
      <select aria-label="Inches" value={inch} onChange={(e) => onInch(Number(e.target.value))}>
        {inch === '' && BLANK}
        {Array.from({ length: 12 }, (_, n) => (
          <option key={n} value={n}>
            {n} in
          </option>
        ))}
      </select>
    </span>
  );
}

export function About({ onSave }: { onSave: (p: Profile) => void }) {
  const [weights] = useWeights();
  const first = weights.reduce<{ date: string; lb: number } | null>((a, w) => (!a || w.date < a.date ? w : a), null);
  const [sex, setSex] = useState<Sex>(DEFAULT_PROFILE.sex);
  const [age, setAge] = useState<number | ''>('');
  const [ft, setFt] = useState<number | ''>('');
  const [inch, setInch] = useState<number | ''>('');
  const [startLb, setStartLb] = useState<number | ''>(first?.lb ?? '');
  const [goalLb, setGoalLb] = useState<number | ''>('');
  const profile = profileFrom({ sex, age, heightIn: ft === '' || inch === '' ? '' : ft * 12 + inch, startLb, goalLb });
  return (
    <main className="page">
      <h1 className="page-title">About you</h1>
      <p className="muted">Your calorie target comes from these. They stay on this phone.</p>
      <section className="card form">
        <Seg<Sex> label="Sex" value={sex} onChange={setSex} options={SEXES} />
        <div className="grid2">
          <NumField label="Age" value={age} onChange={setAge} />
          <label className="field">
            <span>Height</span>
            <HeightPicker ft={ft} inch={inch} onFt={setFt} onInch={setInch} />
          </label>
          <NumField label="Starting weight" value={startLb} suffix="lb" onChange={setStartLb} />
          <NumField label="Goal weight" value={goalLb} suffix="lb" onChange={setGoalLb} />
        </div>
      </section>
      <button className="btn primary wide big-go" disabled={!profile} onClick={() => profile && onSave(profile)}>
        Save
      </button>
      <p className="hint center">Asked once. You can change them any time in Me.</p>
    </main>
  );
}
