// Daily targets. All of these are estimates; the weekly check-in corrects calories from the weight trend.
import { CM_PER_IN, KG_PER_LB } from './units';

export type Sex = 'male' | 'female';
export type Pace = 'slow' | 'moderate';

export interface Profile {
  sex: Sex;
  age: number;
  heightIn: number;
  /** Used until the first weigh-in. */
  startLb: number;
  goalLb: number;
  activity: number;
  pace: Pace;
  /** Sum of accepted weekly adjustments and manual nudges. */
  kcalOffset: number;
  proteinPerLb: number;
  fatPct: number;
}

/** Made-up numbers, because this repo is public. The real ones are typed in on the phone and stay there. */
export const DEFAULT_PROFILE: Profile = {
  sex: 'male',
  age: 30,
  heightIn: 68,
  startLb: 160,
  goalLb: 170,
  activity: 1.45,
  pace: 'slow',
  kcalOffset: 0,
  proteinPerLb: 0.8,
  fatPct: 25,
};

export const ACTIVITY: { value: number; label: string }[] = [
  { value: 1.2, label: 'Mostly sitting, no training' },
  { value: 1.375, label: 'Light: train 1–2x a week' },
  { value: 1.45, label: 'Lift 2–3x a week' },
  { value: 1.55, label: 'Train 3–5x a week' },
  { value: 1.725, label: 'Hard training 6–7x a week' },
];

/** Surplus and the weekly gain band (lb/week) for each pace. */
export const PACE: Record<Pace, { surplus: number; low: number; high: number; label: string }> = {
  slow: { surplus: 250, low: 0.25, high: 0.75, label: 'Slow (+250 kcal, ~0.25–0.5 lb/week)' },
  moderate: { surplus: 400, low: 0.5, high: 1.0, label: 'Moderate (+400 kcal, ~0.5–0.75 lb/week)' },
};

/** A new profile from the "About you" page, or null until every number is filled in. */
export function profileFrom(d: { sex: Sex } & Record<'age' | 'heightIn' | 'startLb' | 'goalLb', number | ''>): Profile | null {
  const { sex, age, heightIn, startLb, goalLb } = d;
  if (!(Number(age) > 0 && Number(heightIn) > 0 && Number(startLb) > 0 && Number(goalLb) > 0)) return null;
  return { ...DEFAULT_PROFILE, sex, age: Number(age), heightIn: Number(heightIn), startLb: Number(startLb), goalLb: Number(goalLb) };
}

/** Mifflin-St Jeor resting burn. */
export function bmr(sex: Sex, lb: number, heightIn: number, age: number): number {
  const base = 10 * lb * KG_PER_LB + 6.25 * heightIn * CM_PER_IN - 5 * age;
  return base + (sex === 'male' ? 5 : -161);
}

export interface Targets {
  bmr: number;
  tdee: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export function computeTargets(p: Profile, currentLb: number = p.startLb): Targets {
  const b = bmr(p.sex, currentLb, p.heightIn, p.age);
  const tdee = b * p.activity;
  const kcal = Math.max(1200, Math.round((tdee + PACE[p.pace].surplus + p.kcalOffset) / 10) * 10);
  const protein = Math.ceil((currentLb * p.proteinPerLb) / 5) * 5;
  const fat = Math.round((kcal * p.fatPct) / 100 / 9 / 5) * 5;
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4 / 5) * 5);
  return { bmr: Math.round(b), tdee: Math.round(tdee), kcal, protein, fat, carbs };
}
