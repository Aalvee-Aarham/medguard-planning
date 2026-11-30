// Command parser (W45): simple regex rules for bed, vital, value, drug, "given", "show".
// Bangla and English. The result is only ever shown on a confirm card; nothing is saved from here.
import type { VitalKey } from './clinical'

export type Command =
  | { kind: 'vitals'; bed: number; values: Partial<Record<VitalKey, number>> }
  | { kind: 'dose'; bed: number; drug: string }
  | { kind: 'show'; bed: number }
  | { kind: 'unknown'; reason: 'noBed' | 'noAction' }

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
// longest phrases first so "দেওয়া হয়েছে" wins over "দেওয়া"
const BN_WORDS: [string, string][] = [
  ['দেওয়া হয়েছে', ' given '], ['দেয়া হয়েছে', ' given '], ['দিয়েছি', ' given '], ['দেওয়া', ' given '],
  ['বেড', ' bed '], ['বিপি', ' bp '], ['প্রেসার', ' bp '], ['বাই', ' by '], ['পালস', ' pulse '], ['নাড়ি', ' pulse '],
  ['তাপমাত্রা', ' temp '], ['জ্বর', ' temp '], ['সুগার', ' sugar '], ['অক্সিজেন', ' spo2 '], ['শ্বাস', ' rr '],
  ['দেখাও', ' show '], ['খোলো', ' show '], ['ইনসুলিন', ' insulin '], ['প্যারাসিটামল', ' paracetamol '],
]

export function normalise(input: string) {
  // NFC: precomposed য় ড় ঢ় (some keyboards and voice input) become the decomposed form the word list uses
  let s = input.normalize('NFC').toLowerCase()
  for (const [bn, en] of BN_WORDS) s = s.replaceAll(bn, en)
  s = s.replace(/[০-৯]/g, (c) => String(BN_DIGITS.indexOf(c)))
  return s.replace(/[,;]/g, ' ').replace(/\s+/g, ' ').trim()
}

const num = (re: RegExp, s: string) => {
  const m = s.match(re)
  return m ? Number(m[1]) : undefined
}

// words of 1–2 letters (i, a, to, of, no, mg) are dropped separately; none is a drug name
const NOT_DRUG = new Set(['bed', 'number', 'given', 'gave', 'done', 'dose', 'the', 'was', 'has', 'have', 'been', 'just', 'already', 'units', 'unit'])
const BED = /\bbed\s*(?:no\.?|number)?\s*(\d{1,2})\b/

export function parseCommand(input: string): Command {
  const s = normalise(input)
  const bed = num(BED, s)
  if (bed == null) return { kind: 'unknown', reason: 'noBed' }

  if (/\b(show|open|go to)\b/.test(s)) return { kind: 'show', bed }

  if (/\b(given|gave|done)\b/.test(s)) {
    const words = s.replace(BED, ' ').split(' ').filter((w) => w.length > 2 && !NOT_DRUG.has(w) && !/^\d/.test(w))
    if (words.length) return { kind: 'dose', bed, drug: words[0] }
  }

  const values: Partial<Record<VitalKey, number>> = {}
  const bp = s.match(/\b(?:bp|blood pressure)\s*(\d{2,3})\s*(?:\/|by|over|on)\s*(\d{2,3})\b/)
  if (bp) {
    values.bpSys = Number(bp[1])
    values.bpDia = Number(bp[2])
  }
  values.pulse = num(/\b(?:pulse|hr|heart rate)\s*(\d{2,3})\b/, s)
  let temp = num(/\b(?:temp|temperature)\s*(\d{2,3}(?:\.\d)?)\b/, s)
  if (temp != null && temp > 50) temp = Math.round(((temp - 32) * 5) / 9 * 10) / 10 // spoken in °F
  values.temp = temp
  values.spo2 = num(/\b(?:spo2|sp o2|oxygen|sat|saturation)\s*(\d{2,3})\b/, s)
  values.rr = num(/\b(?:rr|resp|respiratory rate|respiration)\s*(\d{1,2})\b/, s)
  values.sugar = num(/\b(?:sugar|glucose|cbg|rbs)\s*(\d{1,2}(?:\.\d)?)\b/, s)
  for (const k of Object.keys(values) as VitalKey[]) if (values[k] == null) delete values[k]
  if (Object.keys(values).length) return { kind: 'vitals', bed, values }

  return { kind: 'unknown', reason: 'noAction' }
}
