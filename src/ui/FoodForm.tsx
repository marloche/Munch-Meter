// Create or edit one of my foods. Nutrition is entered per serving, as on a label.
import { useState } from 'react';
import { uid, type Food } from '../logic/foods';
import { G_PER_OZ } from '../logic/units';
import { NumField, num, Seg } from './bits';

export function FoodForm({ initial, onSave, onDelete }: { initial?: Partial<Food>; onSave: (f: Food) => void; onDelete?: () => void }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [brand, setBrand] = useState(initial?.brand ?? '');
  const [serving, setServing] = useState(initial?.serving ?? '1 serving');
  const [unit, setUnit] = useState<'g' | 'oz'>('g');
  const [weight, setWeight] = useState<number | ''>(initial?.grams ? Math.round(initial.grams * 10) / 10 : '');
  const [kcal, setKcal] = useState<number | ''>(initial?.kcal ?? '');
  const [protein, setProtein] = useState<number | ''>(initial?.protein ?? '');
  const [carbs, setCarbs] = useState<number | ''>(initial?.carbs ?? '');
  const [fat, setFat] = useState<number | ''>(initial?.fat ?? '');
  const [barcode, setBarcode] = useState(initial?.barcode ?? '');

  const ok = name.trim() !== '' && kcal !== '';
  const save = () => {
    if (!ok) return;
    const grams = unit === 'oz' ? num(weight) * G_PER_OZ : num(weight);
    onSave({
      id: initial?.id && initial.source === 'custom' ? initial.id : `c:${uid()}`,
      name: name.trim(),
      brand: brand.trim() || undefined,
      serving: serving.trim() || '1 serving',
      grams,
      kcal: num(kcal),
      protein: num(protein),
      carbs: num(carbs),
      fat: num(fat),
      source: 'custom',
      cat: 'my foods',
      barcode: barcode.trim() || undefined,
    });
  };

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <label className="field">
        <span>Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Grandma's lasagna" />
      </label>
      <label className="field">
        <span>Brand (optional)</span>
        <input value={brand} onChange={(e) => setBrand(e.target.value)} />
      </label>
      <label className="field">
        <span>Serving</span>
        <input value={serving} onChange={(e) => setServing(e.target.value)} placeholder="e.g. 1 cup, 2 pieces" />
      </label>
      <div className="row">
        <NumField label="Serving weight (optional)" value={weight} onChange={setWeight} suffix={unit} />
        <Seg label="Weight unit" value={unit} onChange={setUnit} options={[{ id: 'g', label: 'g' }, { id: 'oz', label: 'oz' }]} />
      </div>
      <p className="hint">Per serving, straight from the label:</p>
      <div className="grid2">
        <NumField label="Calories" value={kcal} onChange={setKcal} suffix="kcal" />
        <NumField label="Protein" value={protein} onChange={setProtein} suffix="g" />
        <NumField label="Carbs" value={carbs} onChange={setCarbs} suffix="g" />
        <NumField label="Fat" value={fat} onChange={setFat} suffix="g" />
      </div>
      <label className="field">
        <span>Barcode (optional)</span>
        <input inputMode="numeric" value={barcode} onChange={(e) => setBarcode(e.target.value.replace(/\D/g, ''))} />
      </label>
      <div className="row end">
        {onDelete && (
          <button type="button" className="btn ghost danger" onClick={onDelete}>
            Delete food
          </button>
        )}
        <button className="btn primary" disabled={!ok}>
          Save food
        </button>
      </div>
    </form>
  );
}
