import fs from 'node:fs/promises';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BLOOKS_DIR = path.join(ROOT, 'public', 'assets', 'blooks');
const SCENES_DIR = path.join(ROOT, 'public', 'assets', 'scenes');
const FONTS_DIR = path.join(ROOT, 'src', 'assets', 'fonts');
const FONTS_CSS_PATH = path.join(ROOT, 'src', 'styles', 'fonts.css');
const CHECKERS_PNG_SRC_PATH = path.join(ROOT, 'src', 'assets', 'blook-checkers.png');
const COG_SVG_PATH = path.join(ROOT, 'public', 'assets', 'icons', 'cog.svg');
const AUDIO_DIR = path.join(ROOT, 'public', 'assets', 'audio');

const BLOOK_IDS = [
  'chick',
  'dog',
  'cat',
  'frog',
  'duck',
  'cow',
  'pig',
  'rabbit',
  'bee',
  'owl',
  'fox',
  'panda',
  'raccoon',
  'koala',
  'sloth',
  'penguin',
  'turtle',
  'lion',
  'tiger',
  'dolphin',
  'astronaut',
  'rainbowastronaut',
  'alien',
  'megabot',
  'king',
  'queen',
  'kingofhearts',
  'wizard',
  'elf',
  'dragon',
  'unicorn',
  'ghost',
  'megalodon',
  'babyshark',
  'santaclaus',
];

const SCENE_URLS = {
  space:
    'https://ac.blooket.com/@codeblooket/blooket-frontend-components/v0.2.115/assets/setBackgrounds/SpaceBg-b6ed4011.svg',
  medieval:
    'https://ac.blooket.com/@codeblooket/blooket-frontend-components/v0.2.115/assets/setBackgrounds/MedievalBg-063b4e13.svg',
  wonderland:
    'https://ac.blooket.com/@codeblooket/blooket-frontend-components/v0.2.115/assets/setBackgrounds/WonderlandBg-fdd564cf.svg',
};

const CHROME_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';

async function downloadBlooks() {
  await fs.mkdir(BLOOKS_DIR, { recursive: true });
  const results = await Promise.all(
    BLOOK_IDS.map(async (id) => {
      const url = `https://ac.blooket.com/marketassets/blooks/${id}.svg`;
      const res = await fetch(url, { headers: { 'User-Agent': CHROME_UA } });
      if (!res.ok) {
        throw new Error(`Failed to fetch Blook ${id} (${url}): HTTP ${res.status}`);
      }
      const text = await res.text();
      const trimmed = text.trim();
      if (!trimmed.startsWith('<svg') && !trimmed.startsWith('<?xml')) {
        throw new Error(`Unexpected non-SVG content for Blook ${id}`);
      }
      await fs.writeFile(path.join(BLOOKS_DIR, `${id}.svg`), text, 'utf8');
      return { id, svg: text };
    })
  );
  console.log(`Downloaded ${results.length} official Blook SVGs`);
  return results;
}

async function downloadScenes() {
  await fs.mkdir(SCENES_DIR, { recursive: true });
  await Promise.all(
    Object.entries(SCENE_URLS).map(async ([name, url]) => {
      const res = await fetch(url, { headers: { 'User-Agent': CHROME_UA } });
      if (!res.ok) {
        throw new Error(`Failed to fetch scene ${name} (${url}): HTTP ${res.status}`);
      }
      const svg = await res.text();
      if (!svg.trim().startsWith('<svg') && !svg.trim().startsWith('<?xml')) {
        throw new Error(`Unexpected non-SVG content for scene ${name}`);
      }
      await fs.writeFile(path.join(SCENES_DIR, `${name}.svg`), svg, 'utf8');
    })
  );
  console.log('Downloaded 3 official Blooket scene SVGs (space, medieval, wonderland)');
}

async function downloadFonts() {
  await fs.mkdir(FONTS_DIR, { recursive: true });
  await fs.mkdir(path.dirname(FONTS_CSS_PATH), { recursive: true });

  const cssUrl =
    'https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800;900&family=Titan+One&display=swap';
  const cssRes = await fetch(cssUrl, { headers: { 'User-Agent': CHROME_UA } });
  if (!cssRes.ok) {
    throw new Error(`Failed to fetch Google Fonts CSS: HTTP ${cssRes.status}`);
  }
  const rawCss = await cssRes.text();

  const blockRegex = /(?:\/\*\s*([^*]+?)\s*\*\/\s*)?@font-face\s*\{([\s\S]*?)\}/g;
  const localFaces = [];
  const downloadedUrls = new Map();
  let match;
  let idx = 0;

  while ((match = blockRegex.exec(rawCss)) !== null) {
    const subset = (match[1] || 'latin').trim().replace(/[^a-z0-9_-]/gi, '-');
    const body = match[2];

    const familyMatch = body.match(/font-family:\s*['"]?([^;'"]+)['"]?/i);
    const weightMatch = body.match(/font-weight:\s*([^;]+)/i);
    const styleMatch = body.match(/font-style:\s*([^;]+)/i);
    const urlMatch = body.match(/url\((https:[^)]+\.woff2)\)/i);
    const unicodeMatch = body.match(/unicode-range:\s*([^;]+)/i);

    if (!familyMatch || !urlMatch) continue;

    const family = familyMatch[1].trim();
    const familySlug = family.toLowerCase().replace(/\s+/g, '-');
    const weight = (weightMatch?.[1] || '400').trim().replace(/\s+/g, '-');
    const style = (styleMatch?.[1] || 'normal').trim();
    const remoteUrl = urlMatch[1].trim();
    const unicodeRange = unicodeMatch?.[1]?.trim();

    let fileName = downloadedUrls.get(remoteUrl);
    if (!fileName) {
      idx += 1;
      fileName = `${familySlug}-${weight}-${subset}-${idx}.woff2`;
      const fontRes = await fetch(remoteUrl, { headers: { 'User-Agent': CHROME_UA } });
      if (!fontRes.ok) {
        throw new Error(`Failed to download font ${remoteUrl}: HTTP ${fontRes.status}`);
      }
      const buf = Buffer.from(await fontRes.arrayBuffer());
      if (buf.byteLength === 0) {
        throw new Error(`Empty woff2 file for ${remoteUrl}`);
      }
      await fs.writeFile(path.join(FONTS_DIR, fileName), buf);
      downloadedUrls.set(remoteUrl, fileName);
    }

    const lines = [
      `/* ${subset} */`,
      '@font-face {',
      `  font-family: '${family}';`,
      `  font-style: ${style};`,
      `  font-weight: ${weight};`,
      `  font-display: swap;`,
      `  src: url('../assets/fonts/${fileName}') format('woff2');`,
    ];
    if (unicodeRange) {
      lines.push(`  unicode-range: ${unicodeRange};`);
    }
    lines.push('}');
    localFaces.push(lines.join('\n'));
  }

  if (localFaces.length === 0) {
    throw new Error('No @font-face rules parsed from Google Fonts CSS');
  }

  await fs.writeFile(FONTS_CSS_PATH, localFaces.join('\n\n') + '\n', 'utf8');
  console.log(`Downloaded ${downloadedUrls.size} woff2 font files into src/assets/fonts/`);
}

async function downloadOfficialUiAssets() {
  await fs.mkdir(path.dirname(CHECKERS_PNG_SRC_PATH), { recursive: true });
  await fs.mkdir(path.dirname(COG_SVG_PATH), { recursive: true });

  const checkersUrl =
    'https://ac.blooket.com/@codeblooket/blooket-frontend-components/v0.2.115/assets/BlookCheckers-e975c505.png';
  const checkersRes = await fetch(checkersUrl, { headers: { 'User-Agent': CHROME_UA } });
  if (!checkersRes.ok) {
    throw new Error(`Failed to fetch BlookCheckers PNG: HTTP ${checkersRes.status}`);
  }
  const checkersBuf = Buffer.from(await checkersRes.arrayBuffer());
  if (checkersBuf.byteLength === 0) {
    throw new Error('Downloaded empty BlookCheckers PNG');
  }
  await fs.writeFile(CHECKERS_PNG_SRC_PATH, checkersBuf);

  const cogUrl =
    'https://ac.blooket.com/@codeblooket/blooket-frontend-components/v0.2.115/assets/icons/cog-aec1cf0d.svg';
  const cogRes = await fetch(cogUrl, { headers: { 'User-Agent': CHROME_UA } });
  if (!cogRes.ok) {
    throw new Error(`Failed to fetch official Cog SVG: HTTP ${cogRes.status}`);
  }
  const cogSvg = await cogRes.text();
  if (!cogSvg.trim().startsWith('<svg') && !cogSvg.trim().startsWith('<?xml')) {
    throw new Error('Unexpected non-SVG response for official Cog icon');
  }
  await fs.writeFile(COG_SVG_PATH, cogSvg, 'utf8');
  console.log('Downloaded official BlookCheckers PNG and cog.svg');
}

function isValidMp3Buffer(buf) {
  if (buf.byteLength < 512) return false;
  const isId3 = buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33;
  const isSync = buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
  return isId3 || isSync;
}

async function downloadOfficialAudio() {
  await fs.mkdir(AUDIO_DIR, { recursive: true });
  const bundleUrl =
    'https://ac.blooket.com/gold/aacbcada30f9e201ec99cb4645eb9fe714d9b392/assets/blooketColyseusClient-BKa5LZoQ.js';
  const res = await fetch(bundleUrl, { headers: { 'User-Agent': CHROME_UA } });
  if (!res.ok) {
    throw new Error(`Failed to fetch Blooket client bundle for audio: HTTP ${res.status}`);
  }
  const code = await res.text();

  const matches = [...code.matchAll(/"data:audio\/mpeg;base64,([A-Za-z0-9+/=]+)"/g)];
  if (matches.length < 5) {
    throw new Error(`Expected at least 5 embedded MP3 clips, found ${matches.length}`);
  }

  const decoded = matches
    .map((m) => Buffer.from(m[1], 'base64'))
    .filter(isValidMp3Buffer)
    .sort((a, b) => a.byteLength - b.byteLength);

  if (decoded.length < 5) {
    throw new Error(`Only ${decoded.length} valid MP3 buffers decoded from bundle`);
  }

  // Only keep pop, victory, and classic theme (no unused spooky/winter tracks)
  const targets = [
    { filename: 'pop.mp3', buf: decoded[0] },
    { filename: 'victory.mp3', buf: decoded[1] },
    { filename: 'theme-classic.mp3', buf: decoded[2] },
  ];

  for (const t of targets) {
    await fs.writeFile(path.join(AUDIO_DIR, t.filename), t.buf);
  }

  // Gold Quest Medieval theme & jackpot SFX
  const medievalUrl =
    'https://ac.blooket.com/gold/aacbcada30f9e201ec99cb4645eb9fe714d9b392/assets/MedievalSong-C-eZkO99.mp3';
  const medievalRes = await fetch(medievalUrl, { headers: { 'User-Agent': CHROME_UA } });
  if (!medievalRes.ok) {
    throw new Error(`Failed to fetch MedievalSong MP3: HTTP ${medievalRes.status}`);
  }
  const medievalBuf = Buffer.from(await medievalRes.arrayBuffer());
  if (!isValidMp3Buffer(medievalBuf)) {
    throw new Error('Invalid MP3 header for MedievalSong');
  }
  await fs.writeFile(path.join(AUDIO_DIR, 'theme-medieval.mp3'), medievalBuf);

  const jackpotUrl =
    'https://ac.blooket.com/gold/aacbcada30f9e201ec99cb4645eb9fe714d9b392/assets/gold_jackpot-DGfU95wP.ogg';
  const jackpotRes = await fetch(jackpotUrl, { headers: { 'User-Agent': CHROME_UA } });
  if (!jackpotRes.ok) {
    throw new Error(`Failed to fetch gold_jackpot OGG: HTTP ${jackpotRes.status}`);
  }
  const jackpotBuf = Buffer.from(await jackpotRes.arrayBuffer());
  if (jackpotBuf.subarray(0, 4).toString('ascii') !== 'OggS') {
    throw new Error('Invalid OGG header for gold_jackpot');
  }

  const oggPath = path.join(AUDIO_DIR, 'gold-jackpot.ogg');
  const mp3Path = path.join(AUDIO_DIR, 'gold-jackpot.mp3');
  await fs.writeFile(oggPath, jackpotBuf);

  try {
    await execFileAsync('ffmpeg', [
      '-y',
      '-i',
      oggPath,
      '-codec:a',
      'libmp3lame',
      '-qscale:a',
      '2',
      mp3Path,
    ]);
    await fs.rm(oggPath, { force: true });
  } catch {
    console.warn('ffmpeg not found; kept gold-jackpot.ogg');
  }

  console.log('Extracted official audio files (pop, victory, theme-classic, theme-medieval, gold-jackpot)');
}

async function main() {
  await downloadBlooks();
  await downloadScenes();
  await downloadFonts();
  await downloadOfficialUiAssets();
  await downloadOfficialAudio();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
