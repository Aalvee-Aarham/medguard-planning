import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', 'src');
const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.tsx?$/.test(entry.name)) files.push(full);
  }
};
walk(root);

const keys = new Set();
const str = String.raw`'((?:[^'\\]|\\.)+)'`;
const patterns = [
  new RegExp(String.raw`\bt\(\s*` + str, 'g'),
  new RegExp(String.raw`\b(?:titleKey|whoKey|descKey|ctaKey|deviceKey|badgeKey|bodyKey|chipKey|appKey|safetyKey|summaryKey)\s*:\s*` + str, 'g'),
];

for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const re of patterns) {
    for (const m of src.matchAll(re)) keys.add(m[1].replace(/\\'/g, "'"));
  }
}

const i18nSrc = fs.readFileSync(path.join(root, 'i18n.ts'), 'utf8');
const bnMatches = [...i18nSrc.matchAll(/^\s*'((?:[^'\\]|\\.)+)'\s*:\s*'((?:[^'\\]|\\.)+)'/gm)];
const bn = Object.fromEntries(bnMatches.map((m) => [m[1].replace(/\\'/g, "'"), m[2].replace(/\\'/g, "'")]));

const missing = [...keys].filter((k) => !(k in bn));
const vars = (x) => [...x.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
const bad = Object.entries(bn).filter(([k, v]) => vars(k) !== vars(v) || /[০-৯]/.test(v));

if (missing.length) console.log('Missing BN keys:', missing);
if (bad.length) console.log('Bad translations (placeholders or Bangla digits):', bad.map(([k]) => k));
console.log(`Portal i18n: ${keys.size} keys, ${keys.size - missing.length} translated, ${missing.length} missing.`);
if (missing.length || bad.length) process.exit(1);
