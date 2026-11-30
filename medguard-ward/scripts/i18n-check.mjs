// i18n check: collects every UI string, writes src/i18n/en.json, lists strings missing from bn.json.
// Keys are the English strings themselves (see ArKo_AI_LOG.md, decision D4).
// Sources: t('...') calls, and string values of label/title/sub/body/desc/l/text/detail props,
// plus option arrays, which are passed to t() later.
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..', 'src')
const files = []
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) && files.push(path.join(d, e.name))))
walk(root)

const keys = new Set()
const str = String.raw`'((?:[^'\\]|\\.)+)'`
const patterns = [
  new RegExp(String.raw`\bt\(\s*` + str, 'g'),
  new RegExp(String.raw`\b(?:label|title|sub|body|desc|l|text|detail|what)\s*:\s*` + str, 'g'),
]
for (const f of files) {
  if (f.includes(`${path.sep}dev${path.sep}`) || f.includes(`${path.sep}mock${path.sep}seed`)) continue
  const src = fs.readFileSync(f, 'utf8')
  for (const re of patterns) for (const m of src.matchAll(re)) keys.add(m[1].replace(/\\'/g, "'"))
  // string arrays and tuples that feed t(): ['Felt sick', 'Ran out of medicine', ...]
  for (const m of src.matchAll(/\[\s*('[^'\n]+'(?:\s*,\s*'[^'\n]+')+)\s*\]/g))
    for (const s of m[1].matchAll(/'([^'\n]+)'/g)) if (/[A-Za-z]{2}/.test(s[1]) && /^[A-Z]/.test(s[1])) keys.add(s[1])
}
// drop things that are clearly not UI copy
const ui = [...keys].filter((k) => /[A-Za-z]/.test(k) && !/^[a-z-]+$/.test(k) && !/^(\/|#|https?:|[a-z]+\.[a-z]+)/.test(k) && !/[{}]{2}|=>|className/.test(k)).sort()

const en = Object.fromEntries(ui.map((k) => [k, k]))
fs.writeFileSync(path.join(root, 'i18n', 'en.json'), JSON.stringify(en, null, 2) + '\n')
const bn = JSON.parse(fs.readFileSync(path.join(root, 'i18n', 'bn.json'), 'utf8'))
// Shown as written in both languages: route codes, sample document text, example commands (drug names never translate)
const KEEP = new Set(['PO', 'IV', 'IM', 'SC', 'Inhaled', 'Topical', 'English', 'Penicillin', 'Rash', 'Bed 7 BP 120 by 80', 'Bed 7 insulin given', 'Show bed 2', 'Tab Napa 1 g  SOS', 'Urea 32 mg/dL', 'Creatinine 1.1 mg/dL', 'Shanti Hospital Lab', 'Since 2018', 'Type 2 diabetes', 'Dr. Selim Reza', 'Chest X-ray', 'Chest X-ray PA view', 'Heart size normal', 'No consolidation', 'Admission prescription', 'Outside prescription', 'Serum creatinine', '{values}'])
const missing = ui.filter((k) => !(k in bn) && !KEEP.has(k))
// A translation must keep every {placeholder} (else a dose or count vanishes) and use English digits (PLAN.md section 10)
const vars = (x) => [...x.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join()
const bad = Object.entries(bn).filter(([k, v]) => vars(k) !== vars(v) || /[০-৯]/.test(v))
if (bad.length) console.log('Bad translations (placeholders or Bangla digits):', bad.map(([k]) => k))
console.log(`${ui.length} strings. Bangla: ${ui.length - missing.length} translated, ${missing.length} missing.`)
if (process.argv.includes('--list')) console.log(JSON.stringify(missing, null, 0))
process.exitCode = (missing.length || bad.length) && process.argv.includes('--strict') ? 1 : 0
