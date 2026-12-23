# Munch Meter

A calorie and macro tracker for a lean bulk, as an installable web app (PWA). Built for one person, on an iPhone.

- **Today:** calorie ring with Munch the rice ball, protein/carbs/fat bars, supplement checkboxes (creatine etc.), meals.
- **What did you eat?:** type or dictate a whole meal ("3 eggs, 2 toast, cup of rice"), check it, log it. Meals you repeat show up as one-tap usuals.
- **Add food:** 150+ built-in staples, recents, favorites, recipes, my foods, quick add, barcode scan, and Open Food Facts search.
- **Weight:** daily weigh-ins, 7-day trend chart, weeks to goal, and a weekly check-in that suggests a calorie change.
- **Prep:** recipes (batches), a weekly prep plan, and the grocery list it makes, with package prices against a weekly budget.
- **Me:** targets (Mifflin-St Jeor × activity + surplus), profile, supplements, export/import backup.

All data stays on the device (localStorage, keys prefixed `munch-meter:`). Only barcodes and search words go to Open Food Facts.
Targets are estimates, not medical advice.

## Develop

```
npm install
npm run dev        # http://localhost:5173 (no service worker in dev)
npm test           # Vitest
npm run build      # icons + type-check + bundle into dist/
npm run preview    # serve dist/ like production
```

## Deploy

Pushing to `main` runs `.github/workflows/pages.yml`: tests, build, GitHub Pages.
In the repo settings, set Pages → Source to "GitHub Actions" once.

## Install on iPhone

Open the Pages URL in Safari → Share → Add to Home Screen. The camera (for scanning) needs the HTTPS Pages URL, not a local address.
After an update, fully close and reopen the home-screen app to pick up the new build.

## Data sources

- Built-in foods: approximate values based on USDA FoodData Central averages.
- Online foods: [Open Food Facts](https://world.openfoodfacts.org), licensed under the Open Database License (ODbL).
