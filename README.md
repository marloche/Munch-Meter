# Munch Meter

A calorie and macro tracker for a lean bulk, as an installable web app (PWA). Built for one person, on an iPhone.

- **Today:** calorie ring with Munch the rice ball, protein/carbs/fat bars, supplement checkboxes (creatine etc.), meals.
- **The routine:** a fixed shake and lunch, plus a snack, dinner and night drink that change by weekday, set for lifting and rest days (about 2,730 to 2,850 kcal). "Something else" on the next meal swaps in another version for that day. The first open each morning shows one page: "I start my day with" and the first meal. Today then lights up the next meal. "Don't feel like it" offers an easier version, not a skip; the ways out are being sick, a food that felt bad, or not having the food. A missed meal is never added to a later one. It marks what you're out of, fills the grocery list, and Prep shows the weekly cook. Data in `src/data/routine.ts`, rules in `src/logic/routine.ts`. Switch it on or off in Me.
- **Tick list (your normal day):** set your normal day once (filled in from the prep plan), then tick each meal, or all of them at once. "Ate something else" offers a size (400 / 700 / 1,000 kcal), meals you had before, typing, or a scan. An empty yesterday can be filled in with one tap. Nothing counts without a tap.
- **Anything extra?:** type or dictate food ("3 eggs, 2 toast, cup of rice"), check it, log it. Extras never tick a meal off.
- **Add food:** 400+ built-in foods and dishes, recents, favorites, recipes, my foods, quick add, barcode scan, and Open Food Facts search.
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
- Dishes (`src/data/dishes.ts`): USDA FoodData Central, FNDDS 2021-2023, public domain. Made by `scripts/usda-dishes.mjs` from a hand-picked list; the script says how to run it.
- Online foods: [Open Food Facts](https://world.openfoodfacts.org), licensed under the Open Database License (ODbL).
