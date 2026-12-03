---
name: verify-and-deploy
description: MANDATORY before any git commit, git push, release, or publish in Open Blook. Trigger immediately whenever the user asks to commit, push, ship, deploy, verify, or finish work — checks README/AGENTS/CONTRIBUTING doc sync, scans for secrets and local paths, runs npm run check, performs a browser smoke check, pushes to main, and watches the GitHub Pages deployment.
---

# Verify and Deploy Open Blook

Run this workflow before finishing any feature, bugfix, commit, or release to `main`.

## 1. Sync Documentation & Repo Hygiene

Before running checks or committing:

1. Always inspect `git diff --stat` against `README.md`, `AGENTS.md`, and `CONTRIBUTING.md`:
   - Update `README.md` for any new or changed user-facing features, importers, modes, or setup steps.
   - Update `AGENTS.md` for any new or changed views, components, engine modules, invariants, or commands.
   - If no documentation update is required (for example, pure styling refinements or an explicit user scope constraint), state that explicitly after checking.
2. Check `git status --short` and scan diffs for accidental secrets, API keys, `.env` files, private keys, or local machine paths (`/Users/...`, `/home/...`); keep private/ephemeral files excluded via `.gitignore`.

## 2. Local Quality Gate

Run the full check suite from the repository root:

```sh
npm run check
```

This runs:
1. `npm run check:paths` — Ensures zero root-absolute `/assets/` or `/fonts/` paths exist in `src/` or `index.html`.
2. `npm run typecheck` — Runs `tsc --noEmit`.
3. `npm test` — Runs all Vitest suites under `src/engine/__tests__/`.
4. `npm run build` — Produces the relative-path production bundle in `dist/`.

Fix any failure before moving on.

## 3. Browser Smoke Verification (When UI, Audio, or Storage Changed)

Start the production preview or dev server:

```sh
npm run preview -- --host 127.0.0.1 --port 4173
```

Verify in a real browser with DevTools open (0 console errors, 0 failed network requests):
1. **Title Screen:** Confirm `open blook`, `STUDY MODE`, floating Blooks/scenes, and `theme-classic.mp3` load (`HTTP 200`). Click `PLAY`.
2. **Library & Persistence:** Confirm `Quick Tour: Try Open Blook!` renders cleanly, then launch Study Mode.
3. **Study Session & Audio:** Confirm `theme-medieval.mp3` loads (`HTTP 200`), answer one question right (`correct.mp3` `HTTP 200`, `CORRECT` header) and one wrong (`incorrect.mp3` `HTTP 200`, `INCORRECT` header), and finish via Checkered Flag.
4. **Reload Check:** Reload the page and confirm Tokens and Mastery % persisted.

## 4. Commit, Push & Watch GitHub Pages Deploy

```sh
git status --short
git add -A
git commit -m "<concise summary>"
git push origin main
```

Watch the GitHub Actions deployment workflow to confirm green deployment:

```sh
RUN_ID=$(gh run list -R thelincolnmosley/open-blook --workflow deploy.yml --limit 1 --json databaseId --jq '.[0].databaseId')
gh run watch "$RUN_ID" -R thelincolnmosley/open-blook --exit-status
```

Once complete, verify `https://thelincolnmosley.github.io/open-blook/` returns `HTTP/2 200`.
