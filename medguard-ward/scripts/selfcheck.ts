// Self-check for the safety-critical logic. Run: npm run check (Node 24 runs TypeScript directly).
import assert from 'node:assert/strict'
import { parseCommand } from '../src/lib/parse.ts'
import { allergyConflict, groupDoses } from '../src/lib/clinical.ts'
import { can } from '../src/lib/perms.ts'
import { STAFF } from '../src/mock/seed.ts'
import { initial } from '../src/state/init.ts'
import { approveOrder, escalateFalls, giveDose, iAmGoing, raiseFall, rejectOrder, replayQueue } from '../src/state/actions.ts'
import { activeFall, approvalRequests } from '../src/state/select.ts'

const who = (id: string) => STAFF.find((s) => s.id === id)!

// Command parser, English and Bangla
assert.deepEqual(parseCommand('Bed 7 BP 120 by 80'), { kind: 'vitals', bed: 7, values: { bpSys: 120, bpDia: 80 } })
assert.deepEqual(parseCommand('bed 7 bp 120/80 pulse 88'), { kind: 'vitals', bed: 7, values: { bpSys: 120, bpDia: 80, pulse: 88 } })
assert.deepEqual(parseCommand('বেড ৭ বিপি ১২০ বাই ৮০'), { kind: 'vitals', bed: 7, values: { bpSys: 120, bpDia: 80 } })
assert.deepEqual(parseCommand('Bed 7 insulin given'), { kind: 'dose', bed: 7, drug: 'insulin' })
assert.deepEqual(parseCommand('বেড ৭ ইনসুলিন দেওয়া হয়েছে'), { kind: 'dose', bed: 7, drug: 'insulin' })
assert.deepEqual(parseCommand('Show bed 2'), { kind: 'show', bed: 2 })
assert.deepEqual(parseCommand('temp 101 bed 3'), { kind: 'vitals', bed: 3, values: { temp: 38.3 } })
assert.equal(parseCommand('insulin given').kind, 'unknown')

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
