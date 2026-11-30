// Self-check for the safety-critical logic. Run: npm run check (Node 24 runs TypeScript directly).
import assert from 'node:assert/strict'
import { parseCommand } from '../src/lib/parse.ts'
import { allergyConflict, dayParts, doseGroup, groupDoses, shiftDate, shiftKey, shiftProgress } from '../src/lib/clinical.ts'
import { can } from '../src/lib/perms.ts'
import { singularEn } from '../src/lib/format.ts'
import { aiDraft, STAFF } from '../src/mock/seed.ts'
import { initial } from '../src/state/init.ts'
import { ackHandover, approveOrder, closeApprovalAlertIfDone, escalateFalls, giveDose, iAmGoing, notifyApprovers, raiseFall, rejectOrder, replayQueue } from '../src/state/actions.ts'
import { activeFall, approvalRequests, byUrgency, wardPatients } from '../src/state/select.ts'

const who = (id: string) => STAFF.find((s) => s.id === id)!

// English singular for a count of 1; other counts and "Bed {n}" stay as written
assert.equal(singularEn('{n} doses overdue', { n: 1 }), '{n} dose overdue')
assert.equal(singularEn('{n} doses overdue', { n: 2 }), '{n} doses overdue')
assert.equal(singularEn('{a} pending doses · {b} new admissions · {c} open alerts', { a: 1, b: 0, c: 1 }), '{a} pending dose · {b} new admissions · {c} open alert')
assert.equal(singularEn('{n} medicine lists need your approval', { n: 1 }), '{n} medicine list needs your approval')
assert.equal(singularEn('Bed {n} turns', { n: 1 }), 'Bed {n} turns')

// Command parser, English and Bangla
assert.deepEqual(parseCommand('Bed 7 BP 120 by 80'), { kind: 'vitals', bed: 7, values: { bpSys: 120, bpDia: 80 } })
assert.deepEqual(parseCommand('bed 7 bp 120/80 pulse 88'), { kind: 'vitals', bed: 7, values: { bpSys: 120, bpDia: 80, pulse: 88 } })
assert.deepEqual(parseCommand('বেড ৭ বিপি ১২০ বাই ৮০'), { kind: 'vitals', bed: 7, values: { bpSys: 120, bpDia: 80 } })
assert.deepEqual(parseCommand('Bed 7 insulin given'), { kind: 'dose', bed: 7, drug: 'insulin' })
assert.deepEqual(parseCommand('বেড ৭ ইনসুলিন দেওয়া হয়েছে'), { kind: 'dose', bed: 7, drug: 'insulin' })
assert.deepEqual(parseCommand('Show bed 2'), { kind: 'show', bed: 2 })
assert.deepEqual(parseCommand('temp 101 bed 3'), { kind: 'vitals', bed: 3, values: { temp: 38.3 } })
assert.equal(parseCommand('insulin given').kind, 'unknown')
// "bed no 7": "no" is not a drug (it used to match inside Enoxaparin)
assert.deepEqual(parseCommand('bed no 7 insulin given'), { kind: 'dose', bed: 7, drug: 'insulin' })
assert.deepEqual(parseCommand('I gave insulin to bed 7'), { kind: 'dose', bed: 7, drug: 'insulin' })
// precomposed য় (U+09DF) from some keyboards and voice input reads the same as the decomposed form
assert.deepEqual(parseCommand('বেড ৭ ইনসুলিন দেয়া হয়েছে'), { kind: 'dose', bed: 7, drug: 'insulin' })

// Shift dates: 2 AM still belongs to last night's shift, which is half way at 2 AM
assert.equal(shiftDate(new Date(2026, 10, 29, 2, 0)).getDate(), 28)
assert.equal(shiftDate(new Date(2026, 10, 29, 9, 0)).getDate(), 29)
assert.equal(shiftProgress(new Date(2026, 10, 29, 2, 0)).pct, 50)
// "Shift started" holds for the whole shift and expires at the next one
assert.equal(shiftKey(new Date(2026, 10, 29, 2, 0)), shiftKey(new Date(2026, 10, 29, 3, 0)))
assert.notEqual(shiftKey(new Date(2026, 10, 29, 2, 0)), shiftKey(new Date(2026, 10, 29, 9, 0)))
assert.notEqual(shiftKey(new Date(2026, 10, 29, 9, 0)), shiftKey(new Date(2026, 10, 30, 9, 0)))

// A highlighted prescription line must be the one the value was read from
{
  for (const d of initial(Date.now()).docs)
    for (const f of d.fields) if (f.line != null) assert.ok(d.lines[f.line], `${d.id} ${f.key} points outside the original`)
  const rx = initial(Date.now()).docs.find((d) => d.id === 'doc-1042-1')!
  assert.match(rx.lines[rx.fields[1].line!], /Comet/)
}

{
  const draft = aiDraft()
  for (const l of draft.lines) assert.ok(draft.page[l.line].includes(l.brand), `${l.drug} is mapped to the wrong line`)
}

{
  const st = initial(Date.now())
  for (const o of st.orders.filter((x) => x.line != null)) assert.ok(st.docs.find((d) => d.id === o.docId)!.lines[o.line!].includes(o.brand!), `${o.drug} is mapped to the wrong line`)
  assert.ok(st.orders.some((x) => x.line != null))
}

// Take-home sheet: every dose time lands in exactly one part of the day; as-needed medicines are never given a time
{
  const sheet = dayParts([{ times: ['06:00', '18:00'] }, { times: ['13:00'] }, { times: ['10:59', '11:00', '15:59', '16:00', '00:00'] }, { times: [] }])
  assert.deepEqual(sheet.morning.map((x) => x.time), ['00:00', '06:00', '10:59'])
  assert.deepEqual(sheet.noon.map((x) => x.time), ['11:00', '13:00', '15:59'])
  assert.deepEqual(sheet.night.map((x) => x.time), ['16:00', '18:00'])
  assert.equal(sheet.asNeeded.length, 1)
}

// Patient list: an overdue patient is always first
{
  const t0 = Date.now()
  const st = initial(t0)
  const first = byUrgency(st, who('s-rina'), wardPatients(st), t0)[0]
  assert.ok(st.doses.some((d) => d.patientId === first.id && d.status === 'due' && doseGroup(d, t0) === 'overdue'))
}

// Allergy check
assert.equal(allergyConflict('Amoxicillin', [{ name: 'Penicillin' }])?.name, 'Penicillin')
assert.equal(allergyConflict('Metformin', [{ name: 'Penicillin' }]), undefined)
assert.equal(allergyConflict('Ibuprofen', [{ name: 'Aspirin' }])?.name, 'Aspirin')

// Roles (PLAN.md section 8)
assert.equal(can(who('s-rina'), 'approve'), false)
assert.equal(can(who('s-shahana'), 'approve'), true)
assert.equal(can(who('s-tanvir'), 'order'), false)
assert.equal(can(who('s-tanvir'), 'orderDraft'), true)
assert.equal(can(who('s-karim'), 'camera'), false)
assert.equal(can(who('s-habib'), 'giveDose'), false)
assert.equal(can({ ...who('s-habib'), isSenior: true }, 'approve'), true)
assert.equal(can(who('s-habib'), 'approve'), false)

const now = Date.now()
const s = initial(now)

// Seed: all three dose groups show, 2 approval requests, 8 occupied + 1 ready + 1 cleaning
const g = groupDoses(s.doses, now)
assert.ok(g.overdue.length >= 1 && g.now.length >= 1 && g.next.length >= 1, 'all three dose groups present')
assert.equal(approvalRequests(s).length, 2)
const nb = s.beds.filter((b) => b.wardId === 'nb')
assert.deepEqual([nb.filter((b) => b.status === 'occupied').length, nb.filter((b) => b.status === 'ready').length, nb.filter((b) => b.status === 'cleaning').length], [8, 1, 1])

// No AI-read medicine reaches a dose list without approval
const ai = s.orders.find((o) => o.status === 'awaiting' && o.source === 'ai')!
assert.equal(s.doses.some((d) => d.orderId === ai.id), false)
approveOrder(s, ai.id, 's-karim', now)
assert.ok(s.doses.some((d) => d.orderId === ai.id), 'approved order gets doses')
const nurseLine = s.orders.find((o) => o.status === 'awaiting')!
rejectOrder(s, nurseLine.id, 's-karim', now, 'Not needed')
assert.equal(s.doses.some((d) => d.orderId === nurseLine.id), false)

// The approval alert's count follows the queue, and closes when it is empty
{
  const st = initial(now)
  const open = () => st.alerts.find((a) => a.kind === 'approval' && !a.closedAt)
  notifyApprovers(st, now)
  const [first, second] = approvalRequests(st)
  for (const o of first.lines) approveOrder(st, o.id, 's-karim', now)
  assert.equal(open()?.vars?.n, 1)
  for (const o of second.lines) o.status = 'stopped' // as discharge does
  closeApprovalAlertIfDone(st, now)
  assert.equal(open(), undefined)
}

// Acknowledging a handover closes its alert
{
  const st = initial(now)
  st.handovers.push({ id: 'h-x', from: 's-poly', to: 's-rina', at: new Date(now).toISOString(), note: '', pendingDoses: 0, admissions: 0, openAlerts: 0 })
  st.alerts.unshift({ id: 'a-x', tier: 'normal', kind: 'handover', title: 'Handover to acknowledge', at: new Date(now).toISOString(), to: ['s-rina'] })
  ackHandover(st, 'h-x', now)
  assert.ok(st.handovers.find((h) => h.id === 'h-x')!.ackAt && st.alerts.find((a) => a.id === 'a-x')!.closedAt)
}

// Give dose never overwrites a recorded dose
const due = g.now[0]
assert.equal(giveDose(s, due.id, 'given', 's-rina', now), true)
assert.equal(giveDose(s, due.id, 'notGiven', 's-poly', now, 'Refused'), false)
assert.equal(s.doses.find((d) => d.id === due.id)!.by, 's-rina')

// Fall alarm: assigned nurse first, everyone at 60 s, one responder
const fall = raiseFall(s, 'nb-7', now)
assert.ok(activeFall(s, who('s-rina')), 'Rina (beds 1–5, 7) gets it')
assert.equal(activeFall(s, who('s-habib')), undefined, 'manager not before 60 s')
escalateFalls(s, now + 59000)
assert.equal(activeFall(s, who('s-habib')), undefined)
escalateFalls(s, now + 60000)
assert.ok(activeFall(s, who('s-habib')) && activeFall(s, who('s-nusrat')), 'manager and duty doctor after 60 s')
assert.equal(iAmGoing(s, fall.id, 's-rina', now), true)
assert.equal(iAmGoing(s, fall.id, 's-poly', now), false, 'second responder sees who is going')
assert.equal(activeFall(s, who('s-habib')), undefined)

// Offline replay with a conflict: conflict created, local record not overwritten
const d2 = g.next[0]
giveDose(s, d2.id, 'given', 's-rina', now)
s.pending.push({ id: 'p1', label: 'Dose given', at: new Date(now).toISOString(), by: 's-rina', kind: 'dose', target: d2.id })
s.dev.conflictArmed = true
replayQueue(s, now)
assert.equal(s.pending.length, 0)
assert.equal(s.conflicts.length, 1)
assert.equal(s.doses.find((d) => d.id === d2.id)!.by, 's-rina')

console.log('selfcheck: all assertions passed')
