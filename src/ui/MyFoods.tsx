// My foods: edit or delete foods I created or scanned. Past log entries keep their own copy, so nothing old changes.
import { useState } from 'react';
import type { Food } from '../logic/foods';
import { useCustomFoods, useFavorites, useLastServings } from '../state';
import { fmt, fmt1, Sheet } from './bits';
import { FoodForm } from './FoodForm';

export function MyFoods() {
  const [custom, setCustom] = useCustomFoods();
  const [, setFavs] = useFavorites();
  const [, setLast] = useLastServings();
  const [editing, setEditing] = useState<Food | null>(null);
  const sorted = [...custom].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <section className="card form">
      <h2>My foods</h2>
      <p className="hint">Foods you made or scanned. Edits apply from now on; days already logged stay as they were.</p>
      {sorted.length === 0 ? (
        <p className="empty">Nothing yet. Scan a barcode or make a new food from Add.</p>
      ) : (
        <ul className="food-list">
          {sorted.map((f) => (
            <li key={f.id}>
              <button className="food-row" onClick={() => setEditing(f)}>
                <span className="food-main">
                  <span className="food-name">{f.name}</span>
                  <span className="food-sub">
                    {f.brand ? `${f.brand} · ` : ''}
                    {f.serving}
                    {f.source === 'off' ? ' · scanned' : ''}
                  </span>
                </span>
                <span className="food-nums">
                  <span><b>{fmt(f.kcal)}</b> kcal</span>
                  <span>{fmt1(f.protein)} g P</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <Sheet title={`Edit ${editing.name}`} onClose={() => setEditing(null)}>
          <FoodForm
            initial={editing}
            onSave={(f) => {
              // Keep the id so favorites, recipes and the remembered serving still point at it.
              const next = { ...f, id: editing.id, source: editing.source };
              setCustom((prev) => prev.map((x) => (x.id === editing.id ? next : x)));
              setEditing(null);
            }}
            onDelete={() => {
              if (!confirm(`Delete ${editing.name}? Days you already logged keep it.`)) return;
              const id = editing.id;
              setCustom((prev) => prev.filter((x) => x.id !== id));
              setFavs((prev) => prev.filter((x) => x !== id));
              setLast((prev) => {
                const { [id]: _, ...rest } = prev;
                return rest;
              });
              setEditing(null);
            }}
          />
        </Sheet>
      )}
    </section>
  );
}
