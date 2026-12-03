# Contributing to Open Blook

Thank you for helping improve **Open Blook**!

## Getting Started

1. Clone the repository and install dependencies:
   ```sh
   npm install
   ```
2. Start the development server:
   ```sh
   npm run dev
   ```

## Before Submitting a Pull Request

- Read [`AGENTS.md`](./AGENTS.md) for architecture notes and project invariants (especially GitHub Pages relative asset paths, locked Title/In-Game audio rules, and local browser persistence).
- Run the full verification gate and make sure it exits `0`:
  ```sh
  npm run check
  ```
- Test UI or audio changes in the browser with DevTools open (`0` console errors, `0` failed network requests).
- Keep pull requests focused and include unit tests under `src/engine/__tests__/` for any changes to mastery scheduling, grading, or importers.
