// Dates "25 Nov 2026", times "8:00 AM". Doses, vitals and times always use English digits (PLAN.md section 10).
const EN_M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const BN_M = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে']
const EN_D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const BN_D = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি']

let lang: 'en' | 'bn' = 'en'
export const setFormatLang = (l: 'en' | 'bn') => (lang = l)

export function fmtDate(iso: string | Date) {
  const d = new Date(iso)
  return `${d.getDate()} ${(lang === 'bn' ? BN_M : EN_M)[d.getMonth()]} ${d.getFullYear()}`
}
export const weekday = (iso: string | Date) => (lang === 'bn' ? BN_D : EN_D)[new Date(iso).getDay()]
/** "November 2026" */
export const monthName = (d: Date) => d.toLocaleDateString(lang === 'bn' ? 'bn-BD-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric' })
export function fmtTime(iso: string | Date) {
  const d = new Date(iso)
  return hm12(d.getHours(), d.getMinutes())
}
export function hm12(h: number, m: number) {
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}
/** "08:00" -> "8:00 AM" */
export function fmtHHMM(t: string) {
  const [h, m] = t.split(':').map(Number)
  return hm12(h, m)
}
export const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
export function fmtDateTime(iso: string) {
  const d = new Date(iso)
  const today = new Date()
  return d.toDateString() === today.toDateString() ? fmtTime(d) : `${fmtDate(d)}, ${fmtTime(d)}`
}
/** "35 min", "2h 10m" */
export function dur(ms: number) {
  const m = Math.max(0, Math.round(ms / 60000))
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`
}
export function countdown(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const initials = (name: string) =>
  name.replace(/^(Dr\.|Nurse|Sister)\s*/, '').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()

// English only: a count of 1 takes the singular ("1 doses" → "1 dose"). Bangla nouns after a numeral do not change.
// `{}` stands for the count's placeholder. Longer phrases first, so "actions have" wins over "actions".
const ONE: [string, string][] = [
  ['There are {} gaps', 'There is {} gap'],
  ['{} actions have', '{} action has'],
  ['{} medicine lists need', '{} medicine list needs'],
  ['{} people can', '{} person can'],
  ...['pending doses', 'next doses', 'doses', 'new admissions', 'open alerts', 'beds', 'actions', 'patients', 'take-home medicines', 'medicines', 'medicine lists', 'swap requests', 'urgency requests', 'days', 'pages', 'gaps'].map(
    (w) => [`{} ${w}`, `{} ${w.slice(0, -1)}`] as [string, string],
  ),
]
export function singularEn(key: string, vars: Record<string, string | number>) {
  for (const [k, v] of Object.entries(vars)) if (v === 1) for (const [pl, sg] of ONE) key = key.replace(pl.replace('{}', `{${k}}`), sg.replace('{}', `{${k}}`))
  return key
}
