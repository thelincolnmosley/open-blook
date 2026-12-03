# AGENTS.md

Guidelines and invariants for AI agents and contributors working in **Open Blook**.

- **Repository:** https://github.com/thelincolnmosley/open-blook
- **Live Site (GitHub Pages):** https://thelincolnmosley.github.io/open-blook/
- **Disclaimer:** Open Blook is a free, open-source, third-party study app inspired by Blooket's Study Mode and is not affiliated with Blooket.

## Commands

Run from the repository root:

- `npm run dev` — Start local Vite dev server.
- `npm run check` — **Required gate** before committing/pushing (`check:paths` + `tsc --noEmit` + `vitest run` + `vite build`).
- `npm test` — Run unit tests (`vitest run`).
- `npm run typecheck` — Run TypeScript type check (`tsc --noEmit`).
- `npm run build` — Build production static bundle into `dist/` (`base: './'` for GitHub Pages).
- `npm run preview` — Preview the production `dist/` build locally.
- `npm run pull-assets` — Re-pull official bundled SVG/font/audio assets from public CDN sources.

## Architecture Map

- `src/views/`
  - `TitleScreenView.tsx` — Animated video-game Title Screen (`PLAY`, `Music: On/Off`, floating Blooks & scene cards).
  - `SetLibraryView.tsx` — Home set picker, search, Blook Locker & Settings triggers, safe Delete confirmation.
  - `StudySessionView.tsx` — Study Mode HUD, 40%/55% white question & 2-layer 3D answer stage, typing input, feedback banner, keyboard shortcuts.
  - `StudySummaryView.tsx` — End-of-session stats, animated Tokens reward, and question review.
  - `SetEditorView.tsx` — Set Creator / Editor with Multiple Choice, Type Answer, KaTeX preview, image upload, and JSON export.
- `src/components/` — `ModalDialog.tsx` (native `<dialog>`), `BlookLockerDialog.tsx`, `StudySetupDialog.tsx`, `MasteryDrawer.tsx`, `SettingsDialog.tsx`, `ImportDialog.tsx` (Quizlet, CSV/Sheets, JSON, ChatGPT copy-prompt, file upload), `MathText.tsx`, `icons/BlooketIcons.tsx`.
- `src/engine/` — Pure deterministic logic + unit tests in `src/engine/__tests__/`:
  - `mastery.ts` — 5-tier Adaptive Mastery FSM (`unknown` → `needs_review` → `familiar` → `proficient` → `mastered`) and weighted queue scheduler.
  - `grading.ts` — Single/multi-correct MC grading, normalized `exact`/`contains` typing grading, and Token/XP reward calculation.
  - `importers.ts` — Quizlet paste (auto-delimiter), CSV/TSV (2-col, 7-col, 8-col template), and forgiving JSON parsers (handles markdown code fences and surrounding prose) + exporter.
- `src/audio/soundEngine.ts` — Preloaded Web Audio API (`AudioContext` + `AudioBuffer` + `GainNode`) engine with Safari silent-buffer gesture unlock.
- `src/storage/db.ts` — IndexedDB (`open-blook-db`) with synchronous `localStorage` mirror (`open_blook_storage_v1`).
- `src/styles/` — `fonts.css`, `tokens.css`, `blooket-3d.css`, plus `src/index.css`.
- `src/utils/assetUrl.ts` — Subpath-safe public asset URL resolver using `import.meta.env.BASE_URL`.

## Hard Invariants

1. **GitHub Pages Relative Paths (`base: './'`):**
   - Never hardcode root-absolute `/assets/...` or `/fonts/...` strings in `src/` or `index.html`.
   - Always resolve files from `public/` using `assetUrl('assets/...')`, and reference CSS assets via relative imports from `src/assets/` (enforced by `npm run check:paths`).
2. **Locked Music Policy:**
   - **Title Screen:** Classic theme (`assets/audio/theme-classic.mp3`) only.
   - **Active Study Session:** Medieval theme (`assets/audio/theme-medieval.mp3`) only.
   - **All other screens:** No background music.
   - Keep **Music On/Off** controls only—do not reintroduce track selector menus or extra music tracks.
3. **Cross-Browser Audio (Chrome + Safari):**
   - Use MP3 files played via decoded `AudioBuffer`s in `src/audio/soundEngine.ts` (never `.ogg` or `HTMLAudioElement.cloneNode()` for SFX, which causes Safari latency and `206` probe issues).
   - Call `soundEngine.unlock()` inside user gesture handlers (`PLAY`, `Start Studying`, `Music: On/Off`).
4. **Study UI Fidelity & Simplicity:**
   - Keep the Study stage pure `#ffffff` with the `55px` inset-shadowed header (`#9a49aa` default, `#4bc22e` `CORRECT`, `#c43a35` `INCORRECT`), 2-layer 3D answer tiles (`#ffa31e`, `#3378ff`, `#00cf77`, `#ff462b`), and centered `"Press Anywhere to Continue"` banner.
   - Keep only the single starter example set (`starter_quick_tour` in `src/data/starterSets.ts`). Never overwrite user-created sets or mastery progress on startup (`src/storage/db.ts`).
5. **Accessibility & Input Safety:**
   - Use `ModalDialog` (`<dialog closedby="any">`) for modals—do not add redundant `role="dialog"` or `aria-modal`.
   - Keep IME-safe `Enter` handling (`isComposing || keyCode === 229`) on typing inputs and guard global shortcuts (`1`–`4`, `Enter`, `Space`, `R`) when a `<dialog>` is open or a text input is focused.

## Definition of Done

1. **Follow the `verify-and-deploy` skill:** Before any `git commit`, `git push`, or release to `main`, read `.agents/skills/verify-and-deploy/SKILL.md` in full and execute its workflow.
2. **Sync documentation:** Check `git diff --stat` against `README.md`, `AGENTS.md`, and `CONTRIBUTING.md`; update them whenever user-facing features, workflows, architecture, or commands change (or explicitly confirm none are affected).
3. **Run quality gate:** Run `npm run check` and verify exit code `0`.
4. **Browser smoke test:** When modifying UI, audio, storage, or importers, smoke-test the running app in a browser (`npm run dev` or `npm run preview`) with zero console errors and zero failed network requests.
5. **Repo hygiene, clean push & deploy watch:** Check `git status --short` and diffs to ensure no secrets, `.env` files, private keys, local paths, `node_modules/`, `dist/`, or `.DS_Store` are committed; after pushing to `main`, watch the GitHub Pages `deploy.yml` run and verify the live site returns `HTTP 200`.
