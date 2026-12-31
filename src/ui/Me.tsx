// Me: targets, profile, supplements, budget, and backup.
import { useRef, useState } from 'react';
import { ACTIVITY, PACE, type Pace, type Sex } from '../logic/targets';
import { uid } from '../logic/foods';
import { feetIn } from '../logic/units';
import { useProfile, useSettings, useSupplements, useTargets } from '../state';
import { fmt, Mascot, NumField, num, Seg } from './bits';
import { MyFoods } from './MyFoods';
import { foodsLine } from '../logic/ticks';
import { RoutineSettings } from './Routine';
import { NormalDaySetup, useNormalMeals } from './Ticks';

const PREFIX = 'munch-meter:';

export function Me() {
  const [p, setP] = useProfile();
  const t = useTargets();
  const [supps, setSupps] = useSupplements();
  const [settings, setSettings] = useSettings();
  const [msg, setMsg] = useState('');
  const normal = useNormalMeals();
  const [editNormal, setEditNormal] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const ft = Math.floor(p.heightIn / 12);
  const inch = Math.round(p.heightIn - ft * 12);

  const exportData = () => {
    const data: Record<string, unknown> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (k.startsWith(PREFIX)) data[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k)!);
    }
    const blob = new Blob([JSON.stringify({ app: 'munch-meter', exported: new Date().toISOString(), data }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `munch-meter-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const importData = async (f: File) => {
    try {
      const json = JSON.parse(await f.text());
      if (json.app !== 'munch-meter' || typeof json.data !== 'object') throw new Error('bad');
      if (!confirm('Replace everything in Munch Meter with this backup?')) return;
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i)!;
        if (k.startsWith(PREFIX)) localStorage.removeItem(k);
      }
      for (const [k, v] of Object.entries(json.data)) localStorage.setItem(PREFIX + k, JSON.stringify(v));
      // A backup from before the starter pantry existed: keep it exactly as saved, don't add the starter items on reload.
      if (!('pantry-seed' in json.data)) localStorage.setItem(`${PREFIX}pantry-seed`, JSON.stringify({ added: [], open: false }));
      location.reload();
    } catch {
      setMsg("That file isn't a Munch Meter backup.");
    }
  };

  if (editNormal) return <NormalDaySetup onDone={() => setEditNormal(false)} />;
  return (
    <div className="page">
      <h1 className="page-title">Me</h1>

      <section className="card targets">
        <div className="row">
          <Mascot mood="full" size={56} />
          <div>
            <div className="big">
              {fmt(t.kcal)} <span>kcal a day</span>
            </div>
            <p className="muted">
              {t.protein} g protein · {t.carbs} g carbs · {t.fat} g fat
            </p>
          </div>
        </div>
        <table className="math">
          <tbody>
            <tr>
              <td>Resting burn (Mifflin-St Jeor)</td>
              <td>{fmt(t.bmr)}</td>
            </tr>
            <tr>
              <td>× activity {p.activity}</td>
              <td>{fmt(t.tdee)}</td>
            </tr>
            <tr>
              <td>+ surplus ({p.pace})</td>
              <td>+{PACE[p.pace].surplus}</td>
            </tr>
            <tr>
              <td>+ check-in adjustments</td>
              <td>
                {p.kcalOffset >= 0 ? '+' : ''}
                {p.kcalOffset}
              </td>
            </tr>
          </tbody>
        </table>
        <div className="row center">
          <button className="btn" onClick={() => setP((x) => ({ ...x, kcalOffset: x.kcalOffset - 50 }))}>
            −50 kcal
          </button>
          <button className="btn" onClick={() => setP((x) => ({ ...x, kcalOffset: x.kcalOffset + 50 }))}>
            +50 kcal
          </button>
        </div>
        <p className="hint">
          Estimates, not medical advice. Your weigh-in trend is the real judge: the weekly check-in nudges this for you. Protein uses your current
          weight ({Math.round(t.currentLb)} lb).
        </p>
      </section>

      <RoutineSettings />

      <section className="card form">
        <h2>Your normal day</h2>
        <p className="hint">{normal ? Object.values(normal).filter((m) => m.length).map(foodsLine).join(' · ') : 'Not set yet.'}</p>
        <button className="btn" onClick={() => setEditNormal(true)}>
          Change it
        </button>
      </section>

      <section className="card form">
        <h2>About you</h2>
        <Seg<Sex> label="Sex" value={p.sex} onChange={(sex) => setP((x) => ({ ...x, sex }))} options={[{ id: 'male', label: 'Male' }, { id: 'female', label: 'Female' }]} />
        <div className="grid2">
          <NumField label="Age" value={p.age} onChange={(v) => setP((x) => ({ ...x, age: num(v) || x.age }))} />
          <label className="field">
            <span>Height ({feetIn(p.heightIn)})</span>
            <span className="row tight">
              <select aria-label="Feet" value={ft} onChange={(e) => setP((x) => ({ ...x, heightIn: Number(e.target.value) * 12 + inch }))}>
                {[4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n} ft
                  </option>
                ))}
              </select>
              <select aria-label="Inches" value={inch} onChange={(e) => setP((x) => ({ ...x, heightIn: ft * 12 + Number(e.target.value) }))}>
                {Array.from({ length: 12 }, (_, n) => (
                  <option key={n} value={n}>
                    {n} in
                  </option>
                ))}
              </select>
            </span>
          </label>
          <NumField label="Starting weight" value={p.startLb} suffix="lb" onChange={(v) => setP((x) => ({ ...x, startLb: num(v) || x.startLb }))} />
          <NumField label="Goal weight" value={p.goalLb} suffix="lb" onChange={(v) => setP((x) => ({ ...x, goalLb: num(v) || x.goalLb }))} />
        </div>
        <label className="field">
          <span>Activity</span>
          <select value={p.activity} onChange={(e) => setP((x) => ({ ...x, activity: Number(e.target.value) }))}>
            {ACTIVITY.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Pace</span>
          <select value={p.pace} onChange={(e) => setP((x) => ({ ...x, pace: e.target.value as Pace }))}>
            {(Object.keys(PACE) as Pace[]).map((k) => (
              <option key={k} value={k}>
                {PACE[k].label}
              </option>
            ))}
          </select>
        </label>
        <div className="grid2">
          <NumField label="Protein per lb" value={p.proteinPerLb} suffix="g" step="0.05" onChange={(v) => setP((x) => ({ ...x, proteinPerLb: num(v) || x.proteinPerLb }))} />
          <NumField label="Fat share" value={p.fatPct} suffix="%" onChange={(v) => setP((x) => ({ ...x, fatPct: num(v) || x.fatPct }))} />
        </div>
      </section>

      <section className="card form">
        <h2>Supplements</h2>
        <p className="hint">Each one is a checkbox on Today. Amounts are yours to set.</p>
        {supps.map((s) => (
          <div key={s.id} className="row supp-edit">
            <input aria-label="Supplement name" value={s.name} onChange={(e) => setSupps((prev) => prev.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)))} />
            <input
              aria-label={`${s.name} amount`}
              placeholder="amount, e.g. 5 g"
              value={s.dose}
              onChange={(e) => setSupps((prev) => prev.map((x) => (x.id === s.id ? { ...x, dose: e.target.value } : x)))}
            />
            <button className="icon-btn small" aria-label={`Remove ${s.name}`} onClick={() => setSupps((prev) => prev.filter((x) => x.id !== s.id))}>
              ✕
            </button>
          </div>
        ))}
        <button className="btn" onClick={() => setSupps((prev) => [...prev, { id: uid(), name: 'New supplement', dose: '' }])}>
          Add supplement
        </button>
      </section>

      <MyFoods />

      <section className="card form">
        <h2>Groceries</h2>
        <NumField label="Weekly budget" value={settings.budget} suffix="$" onChange={(v) => setSettings((s) => ({ ...s, budget: num(v) || s.budget }))} />
      </section>

      <section className="card form">
        <h2>Theme</h2>
        <Seg
          label="Theme"
          value={settings.theme ?? 'auto'}
          onChange={(theme) => setSettings((s) => ({ ...s, theme }))}
          options={[
            { id: 'auto', label: 'Auto' },
            { id: 'dark', label: 'Grimoire' },
            { id: 'light', label: 'Parchment' },
          ]}
        />
        <p className="hint">Auto follows your phone's light or dark mode. Grimoire is the dark obsidian look; Parchment is the light one.</p>
      </section>

      <section className="card form">
        <h2>Sound</h2>
        <label className="switch">
          <input type="checkbox" checked={settings.sound !== false} onChange={(e) => setSettings((s) => ({ ...s, sound: e.target.checked }))} />
          <span>8-bit sound effects when you log food, tick a supplement or hit your target. The iPhone's silent switch mutes them.</span>
        </label>
      </section>

      <section className="card form">
        <h2>Backup</h2>
        <p className="hint">Everything lives on this phone only. Export now and then, and before clearing Safari data.</p>
        <div className="row">
          <button className="btn" onClick={exportData}>
            Export backup
          </button>
          <button className="btn" onClick={() => file.current?.click()}>
            Import backup
          </button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
        </div>
        {msg && <p className="hint">{msg}</p>}
      </section>

      <p className="about">
        Munch Meter · build {__BUILD__}
        <br />
        Built-in foods ≈ USDA FoodData Central averages. Online foods from{' '}
        <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">
          Open Food Facts
        </a>{' '}
        (ODbL).
      </p>
    </div>
  );
}
