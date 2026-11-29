// Empty state for the shift planner, shown before the first plan of the week exists.
import type { ReactNode } from 'react';

const DAYS = 7;
const ROWS = 5;
/** Which cells "fill" in the looping draft animation, and with which shift tone. */
const CELL_TONE = ['m', 'e', 'n', 'off', 'm', 'e', 'off', 'n', 'm', 'off', 'e', 'm', 'n', 'off', 'e', 'off', 'm', 'n', 'e', 'm', 'off', 'm', 'n', 'e', 'off', 'm', 'e', 'n', 'off', 'e', 'm', 'n', 'off', 'e', 'm'];

/**
 * Empty state for the shift planner: a mini week grid whose cells light up one after another, as if the AI is
 * drafting, with twinkling sparkles; the call to action is a glossy button with a soft halo.
 * Decorative parts are hidden from screen readers; all motion stops under reduced motion.
 */
export function ShiftPlanEmpty({ eyebrow, title, body, steps, hint, action }: { eyebrow: string; title: string; body: string; steps: string[]; hint: string; action: ReactNode }) {
  return (
    <section className="card-soft relative isolate overflow-hidden">
      <div aria-hidden className="hero-aurora pointer-events-none absolute inset-0 -z-10">
        <span className="blob blob-a -right-20 -top-24 h-[320px] w-[320px]" />
        <span className="blob blob-b bottom-[-120px] left-[30%] h-[260px] w-[260px]" />
        <div className="hero-grid absolute inset-0" />
      </div>
      <div className="grid grid-cols-1 items-center gap-8 p-5 md:p-10 lg:grid-cols-[1fr_minmax(360px,460px)] lg:gap-10">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="mt-2 text-[28px] font-bold leading-9 tracking-tight">{title}</h2>
          <p className="mt-2 max-w-md text-ink-700">{body}</p>
          <ol className="mt-5 flex flex-wrap gap-2">
            {steps.map((s, i) => (
              <li key={s} className="glass inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-semibold text-ink-700">
                <span className="skeuo-icon grid h-6 w-6 place-items-center rounded-full text-xs font-bold">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          <div className="mt-6">{action}</div>
        </div>

        {/* Looping "AI drafting" grid */}
        <div aria-hidden className="glass relative rounded-[24px] p-5">
          <span className="sparkle absolute -right-2 -top-3 text-2xl text-warning-border">✦</span>
          <span className="sparkle sparkle-2 absolute -left-3 top-1/3 text-lg text-primary-600">✦</span>
          <span className="sparkle sparkle-3 absolute -bottom-3 right-1/4 text-xl text-success-border">✦</span>
          <div className="mb-3 grid grid-cols-[28px_repeat(7,1fr)] gap-1.5 text-center text-[11px] font-semibold text-ink-500">
            <span />
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}
          </div>
          <div className="space-y-1.5">
            {Array.from({ length: ROWS }, (_, r) => (
              <div key={r} className="grid grid-cols-[28px_repeat(7,1fr)] items-center gap-1.5">
                <span className={`grid h-7 w-7 place-items-center rounded-full ${r === 2 ? 'skeuo-icon' : 'bg-primary-100 text-primary-700'}`}>
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
                </span>
                {Array.from({ length: DAYS }, (_, d) => {
                  const i = r * DAYS + d;
                  return <span key={d} className={`plan-cell plan-${CELL_TONE[i]} h-7 rounded-md`} style={{ animationDelay: `${(r + d) * 0.12}s` }} />;
                })}
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-primary-700">
            <span className="ai-dots inline-flex gap-1"><i /><i /><i /></span>
            {hint}
          </div>
        </div>
      </div>
    </section>
  );
}
