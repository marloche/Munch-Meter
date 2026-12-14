# Munch-Meter (repo)

This project's notes, decisions, and rules live in my Obsidian vault. Read these before working. Claude Code loads them automatically; other tools should open them.

@C:/ObsidianVault/CLAUDE.md
@C:/ObsidianVault/10-Projects/Apps/CLAUDE.md
@C:/ObsidianVault/10-Projects/Apps/Munch-Meter/CLAUDE.md

Inside this repo, the vault's folder and naming rules don't apply, but its safety rules and my preferences do. Record decisions in `C:/ObsidianVault/10-Projects/Apps/Munch-Meter/Munch-Meter-Log.md`.

## Repo specifics
- Language / framework: React + TypeScript + Vite. Installable PWA (hand-written `sw.js`, filled in at build by `vite.config.ts`).
- Install: `npm install`
- Run: `npm run dev` (no service worker in dev); `npm run build && npm run preview` for the real thing
- Test: `npm test` (Vitest; everything in `src/logic/` is pure and unit-tested)
- Lint / format: none yet; `tsc --noEmit` runs as part of `npm run build`
- Release / deploy: push to `main` triggers `.github/workflows/pages.yml` (always needs my OK)

## Conventions
- Code style: rules and math are pure functions in `src/logic/`; food data in `src/data/`; UI in `src/ui/`.
- localStorage keys go through `src/store.ts` (prefix `munch-meter:`); app state hooks live in `src/state.ts`.
- Log entries copy a food's nutrition when logged, so editing a food never rewrites history.
- Only barcodes and search words go to Open Food Facts; nothing else leaves the phone.
- `@zxing/*` is loaded lazily, only when the scanner opens.
- Icons are drawn by `scripts/make-icons.mjs`. No downloaded assets.
- Branches and commits: `main` only for now.

<!-- Setup: this assumes the vault is at C:/ObsidianVault. If it moves,
     update the paths above to match.
     The first time Claude Code sees these imports, it asks you to approve them. -->
