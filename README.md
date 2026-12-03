# Open Blook

**Open Blook** is a free, open-source, third-party study web application inspired by Blooket's Study Mode. It runs entirely in the browser with no account required, allowing students to create, import, and practice flashcard and multiple-choice sets with automatic local progress saving.

**Live Site:** https://thelincolnmosley.github.io/open-blook/

## Features
- **5-Tier Adaptive Mastery:** Tracks every question across *Unknown*, *Needs Review*, *Familiar*, *Proficient*, and *Mastered*, prioritizing missed questions until mastered.
- **Rich Question Types:** Multiple choice (single and multi-select), typed answers (exact and contains matching), images, KaTeX math (`$...$`), and Read-Aloud speech synthesis.
- **Easy Set Creation & Import:** Built-in Set Creator plus Quizlet paste, CSV/TSV (2-column, 7-column, and 8-column spreadsheet formats), JSON (including markdown code blocks), a copyable ChatGPT prompt importer, and file upload importers.
- **Local Browser Persistence:** Sets, mastery progress, tokens, equipped Blook, and settings save automatically in IndexedDB and `localStorage` across visits.
- **Cross-Browser Web Audio:** Preloaded Web Audio playback designed for low-latency SFX and music in both Chrome and Safari.

## Local Development

```bash
npm install
npm run dev
npm test
npm run build
```

## Disclaimer

Open Blook is an independent, unofficial, third-party project created for educational and personal study purposes. It is **not affiliated with, endorsed by, sponsored by, or officially connected with Blooket** in any way. All Blooket names, trademarks, artwork, and audio assets remain the property of their respective owners.
