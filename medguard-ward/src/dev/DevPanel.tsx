// Dev panel (PLAN.md section 9): drives the mock so every state and flow can be clicked through.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Wrench } from 'lucide-react'
import { useApp } from '../state/store'
import { assignedNurse, raiseFall } from '../state/actions'
import { uid } from '../mock/seed'
import { ROLE_LABEL, roleKey } from '../lib/perms'
import { hhmm } from '../lib/format'
import { Sheet } from '../components/overlays'
import { Button, Select, Toggle } from '../components/ui'
import type { Dev } from '../state/init'

// Always in dev builds. A deployed demo turns it on once with ?dev in the URL (remembered on this device).
if (new URLSearchParams(location.search).has('dev')) localStorage.setItem('medguard-dev', '1')
const SHOW = import.meta.env.DEV || localStorage.getItem('medguard-dev') === '1'
/** The sidebar shows a Dev button when this is on; it opens the panel with this window event. */
export const DEV_ON = SHOW
export const openDevPanel = () => window.dispatchEvent(new Event('medguard:open-dev'))

export function DevPanel() {
  return SHOW ? <Panel /> : null
}

function Panel() {
  const [open, setOpen] = useState(false)
  const [bed, setBed] = useState('nb-7')
  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener('medguard:open-dev', show)
    return () => window.removeEventListener('medguard:open-dev', show)
  }, [])
  const nav = useNavigate()
  const { s, me, mutate, write, reset, toast } = useApp()
  const flag = (k: keyof Dev) => <Toggle key={k} label={LABEL[k]} checked={!!s.dev[k]} onChange={(v) => mutate((d) => void (d.dev[k] = v))} />
  const occupied = s.beds.filter((b) => b.wardId === s.session.wardId && b.patientId)
  const act = (label: string, fn: () => void) => {
    fn()
    toast(`Dev: ${label}`)
    setOpen(false)
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Dev panel"
        className="fixed top-1/2 left-0 z-[110] flex min-h-10 -translate-y-1/2 items-center gap-1 rounded-r-full border border-l-0 border-border-input bg-surface/90 px-2 text-caption font-semibold text-ink-700 shadow-float md:hidden"
      >
        <Wrench className="size-4" aria-hidden /> Dev
      </button>
      {/* above the fall alarm so "Fast-forward 60 s" works during it */}
      <Sheet open={open} onClose={() => setOpen(false)} title="Dev panel (mock only)" layer="z-[120]">
        <div className="flex flex-col gap-4">
          <section>
            <h3 className="text-small font-semibold text-ink-700">Network and server</h3>
            {(['offline', 'serverDown', 'forceErrors', 'denyPermission', 'forcedUpdate', 'maintenance'] as const).map(flag)}
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-small font-semibold text-ink-700">Fall alarm</h3>
            <Select label="Bed" value={bed} onChange={(e) => setBed(e.target.value)}>
              {occupied.map((b) => (
                <option key={b.id} value={b.id}>
                  Bed {b.number} (assigned: {assignedNurse(s, b.number)?.short ?? '—'})
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="destructive" onClick={() => act('fall raised', () => write('Camera detected a fall', (d) => void raiseFall(d, bed, Date.now()), { target: bed }))}>
                Simulate fall
              </Button>
              <Button variant="secondary" onClick={() => act('+60 s', () => mutate((d) => d.alerts.forEach((a) => a.kind === 'fall' && !a.closedAt && (a.at = new Date(new Date(a.at).getTime() - 60000).toISOString()))))}>
                Fast-forward 60 s
              </Button>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-2">
            <h3 className="col-span-2 text-small font-semibold text-ink-700">Events</h3>
            <Button
              variant="secondary"
              onClick={() =>
                act('overdue dose', () =>
                  mutate((d) => {
                    const p = d.patients.find((x) => x.bedId === bed && x.status === 'admitted')
                    const dose = d.doses.filter((x) => x.patientId === p?.id && x.status === 'due').sort((a, b) => a.due.localeCompare(b.due))[0]
                    const o = d.orders.find((x) => x.id === dose?.orderId)
                    if (!dose || !o || !p) return
                    dose.due = new Date(Date.now() - 40 * 60000).toISOString()
                    const no = d.beds.find((b) => b.id === bed)!.number
                    d.alerts.unshift({ id: uid('a'), tier: 'high', kind: 'overdue', title: 'Dose overdue: Bed {bed}', body: '{drug} was due at {time}.', vars: { bed: no, drug: `${o.drug} ${o.dose} ${o.unit} ${o.route}`, time: hhmm(new Date(dose.due)) }, patientId: p.id, bedId: bed, doseId: dose.id, at: new Date().toISOString(), to: [assignedNurse(d, no)?.id ?? 'staffNurse', 'seniorNurse'] })
                  }),
                )
              }
            >
              Overdue dose
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                act('critical result', () =>
                  mutate((d) => {
                    const p = d.patients.find((x) => x.bedId === bed)
                    if (!p) return
                    const no = d.beds.find((b) => b.id === bed)!.number
                    p.newResults = true
                    d.docs.unshift({ id: uid('doc'), patientId: p.id, kind: 'test', title: 'Blood sugar (lab)', pages: 1, createdBy: 's-poly', createdAt: new Date().toISOString(), lines: ['Random blood sugar', '22.4 mmol/L  (H)'], fields: [{ key: 'v', label: 'Blood sugar', value: '22.4 mmol/L (critical)', confidence: 0.97, confirmedBy: 's-poly', confirmedAt: new Date().toISOString() }] })
                    d.alerts.unshift({ id: uid('a'), tier: 'high', kind: 'result', title: 'Critical result: Bed {bed}', body: 'Blood sugar {value} (critical).', vars: { bed: no, value: '22.4 mmol/L' }, patientId: p.id, bedId: bed, at: new Date().toISOString(), to: [p.attending, assignedNurse(d, no)?.id ?? 'staffNurse'] })
                  }),
                )
              }
            >
              Critical result
            </Button>
            <Button variant="secondary" onClick={() => act('conflict armed: happens on next sync', () => mutate((d) => void (d.dev.conflictArmed = true)))}>
              {s.dev.conflictArmed ? 'Conflict armed ✓' : 'Sync conflict'}
            </Button>
            <Button variant="secondary" onClick={() => act('end shift', () => nav('/shift/handover'))}>
              End shift
            </Button>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-small font-semibold text-ink-700">User and device</h3>
            <Select
              label="Switch user"
              value={me?.id ?? ''}
              onChange={(e) => {
                const id = e.target.value
                mutate((d) => {
                  const st = d.staff.find((x) => x.id === id)!
                  Object.assign(d.session, { userId: id, locked: false, recent: [id, ...d.session.recent.filter((x) => x !== id)] })
                  if (!st.wards.includes(d.session.wardId)) d.session.wardId = st.wards[0]
                  d.device.connected = true
                  d.settings.langChosen = true
                })
                setOpen(false)
                nav('/home')
              }}
            >
              <option value="" disabled>
                Choose…
              </option>
              {s.staff.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.short}: {ROLE_LABEL[roleKey(x)]}
                </option>
              ))}
            </Select>
            {me?.role === 'manager' && <Toggle label="Manager has senior-nurse flag" checked={!!me.isSenior} onChange={(v) => mutate((d) => void (d.staff.find((x) => x.id === me.id)!.isSenior = v))} />}
            <Toggle label="Shared device (off = personal phone)" checked={s.device.kind === 'shared'} onChange={(v) => mutate((d) => void (d.device.kind = v ? 'shared' : 'personal'))} />
            <Button variant="secondary" onClick={() => act('locked', () => mutate((d) => void (d.session.locked = true)))}>
              Lock now
            </Button>
            <Button variant="destructive" onClick={() => act('data reset', reset)}>
              Reset data
            </Button>
          </section>
        </div>
      </Sheet>
    </>
  )
}

const LABEL: Record<keyof Dev, string> = {
  offline: 'Offline (no network)',
  serverDown: 'Hospital server unreachable',
  forceErrors: 'Force load errors',
  denyPermission: 'Camera / mic permission denied',
  forcedUpdate: 'Forced update',
  maintenance: 'Maintenance',
  conflictArmed: 'Sync conflict armed',
}
