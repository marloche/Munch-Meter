// Photo food guess: snap the plate, get the closest built-in foods and recipes, pick one, then the amount.
// It names the food; it can't see how much is on the plate.
import { useEffect, useState } from 'react';
import type { Food } from '../logic/foods';
import { FoodRow } from './AddFood';
import { Icon } from './pixel';
import { DOWNLOAD_MB, loadGuesser, modelSaved, type Step } from './photoModel';

type State = { at: 'idle' } | { at: 'working'; step: Step } | { at: 'done'; foods: Food[] } | { at: 'error'; msg: string };

interface Props {
  byId: Map<string, Food>;
  /** Pick mode can rule out recipes. */
  allowed: (f: Food) => boolean;
  onChoose: (f: Food) => void;
  onSearch: () => void;
}

export function PhotoGuess({ byId, allowed, onChoose, onSearch }: Props) {
  const [state, setState] = useState<State>({ at: 'idle' });
  const [photo, setPhoto] = useState<string | null>(null);
  const [firstTime, setFirstTime] = useState(false);

  useEffect(() => {
    modelSaved().then((s) => setFirstTime(!s));
  }, []);
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo)), [photo]);

  const busy = state.at === 'working';

  const onFile = async (file: File | undefined) => {
    if (!file || busy) return;
    setPhoto(URL.createObjectURL(file));
    setState({ at: 'working', step: { label: 'Getting ready…' } });
    try {
      const guess = await loadGuesser((step) => setState({ at: 'working', step }));
      setFirstTime(false);
      setState({ at: 'working', step: { label: 'Looking at your food…' } });
      const ranked = await guess(file);
      const foods = ranked.map((g) => byId.get(g.id)).filter((f): f is Food => !!f && allowed(f)).slice(0, 5);
      setState({ at: 'done', foods });
    } catch (e) {
      const msg = navigator.onLine
        ? (e as Error).message || 'Something went wrong. Try again.'
        : 'You are offline. The first guess needs the internet once, to get the food model.';
      setState({ at: 'error', msg });
    }
  };

  const picker = (camera: boolean) => (
    <input
      type="file"
      accept="image/*"
      capture={camera ? 'environment' : undefined}
      disabled={busy}
      aria-label={camera ? 'Take a photo of your food' : 'Choose a food photo'}
      onChange={(e) => {
        onFile(e.target.files?.[0]);
        e.target.value = ''; // the same photo again still counts as a change
      }}
    />
  );

  return (
    <div className="photo-guess">
      <div className="photo-shot">{photo ? <img src={photo} alt="Your food photo" /> : <Icon name="camera" size={56} />}</div>

      {state.at === 'idle' && <p className="hint">Snap your plate. The app names the food from its built-in foods and recipes; you set the amount.</p>}
      {firstTime && state.at !== 'done' && (
        <p className="hint">
          First time only: this downloads the food model, up to {DOWNLOAD_MB} MB, so use Wi-Fi. After that it works offline. Your photos never leave your
          phone.
        </p>
      )}
      {state.at === 'working' && <Progress step={state.step} />}
      {state.at === 'error' && (
        <p className="hint warn" role="alert">
          {state.msg}
        </p>
      )}
      {state.at === 'done' && (
        <>
          <h3 className="list-head">Looks like…</h3>
          <ul className="food-list">
            {state.foods.map((f) => (
              <FoodRow key={f.id} food={f} onClick={() => onChoose(f)} />
            ))}
          </ul>
          <p className="hint">Closest first. It can't see how much is on the plate: tap the right one, then set the amount.</p>
        </>
      )}

      <div className="photo-btns">
        <label className={`btn primary file-btn ${busy ? 'off' : ''}`}>
          {picker(true)}
          {photo ? 'Take another' : 'Take a photo'}
        </label>
        <label className={`btn file-btn ${busy ? 'off' : ''}`}>
          {picker(false)}
          From Photos
        </label>
      </div>
      {state.at === 'done' && (
        <button className="btn ghost wide" onClick={onSearch}>
          None of these: search instead
        </button>
      )}
    </div>
  );
}

function Progress({ step }: { step: Step }) {
  const pct = step.total && step.done !== undefined ? Math.min(100, Math.round((step.done / step.total) * 100)) : null;
  return (
    <div className="guess-progress" role="status" aria-live="polite">
      <span>
        {step.label}
        {step.total && step.done !== undefined ? ` ${Math.round(step.done / 1e6)} of ${Math.round(step.total / 1e6)} MB` : ''}
      </span>
      {pct !== null && (
        <div className="guess-bar" aria-hidden="true">
          <i style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}
