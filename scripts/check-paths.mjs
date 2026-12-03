import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const FORBIDDEN_RE = /['"]\/(assets|fonts)\//g;

async function collectFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(full)));
    } else if (/\.(ts|tsx|css|html)$/i.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

async function main() {
  const targets = [
    path.join(ROOT, 'index.html'),
    ...(await collectFiles(path.join(ROOT, 'src'))),
  ];

  const violations = [];
  for (const file of targets) {
    const content = await fs.readFile(file, 'utf8');
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (FORBIDDEN_RE.test(line)) {
        violations.push(`${path.relative(ROOT, file)}:${idx + 1}: ${line.trim()}`);
      }
      FORBIDDEN_RE.lastIndex = 0;
    });
  }

  if (violations.length > 0) {
    console.error('Root-absolute /assets/ or /fonts/ paths break GitHub Pages subpaths:');
    for (const v of violations) console.error('  ' + v);
    process.exit(1);
  }
  console.log('Path check passed: 0 root-absolute /assets/ or /fonts/ references.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
