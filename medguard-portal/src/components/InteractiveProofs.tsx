import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CheckCircle2, CloudOff, FileText, Mic, Plus, RefreshCw, ShieldAlert, Sparkles, Wifi, type LucideIcon } from 'lucide-react';

type T = (k: string, v?: Record<string, string | number>) => string;

interface VoicePhrase {
  id: string;
  say: string;
  bed: number;
  summaryKey: string;
  tokens: string[];
}

const PHRASES: VoicePhrase[] = [
  { id: 'v1', say: 'বেড ৭ বিপি ১২০ বাই ৮০', bed: 7, summaryKey: 'Bed 7 · BP 120/80 mmHg · Pulse 88', tokens: ['Bed 7', 'BP 120/80 mmHg', 'Pulse 88'] },
  { id: 'v2', say: 'বেড ৭ ইনসুলিন দেওয়া হয়েছে', bed: 7, summaryKey: 'Bed 7 · Insulin 10 units SC · Given', tokens: ['Bed 7', 'Insulin 10u SC', 'Status: Given'] },
  { id: 'v3', say: 'Show bed 2', bed: 2, summaryKey: 'Open Patient Card · Bed 2 (Abdul Malek)', tokens: ['Open Chart', 'Bed 2', 'Abdul Malek'] },
];

const INITIAL_QUEUE = ['Bed 7 · Insulin 10u SC (Rina)', 'Bed 2 · BP 128/84 mmHg (Rina)'];

type TabId = 'voice' | 'rx' | 'offline';
const TABS: { id: TabId; icon: LucideIcon; labelKey: string }[] = [
  { id: 'voice', icon: Mic, labelKey: 'Say it in Bangla or English' },
  { id: 'rx', icon: FileText, labelKey: 'Handwritten prescription → safe dose list' },
  { id: 'offline', icon: Wifi, labelKey: 'Works when Wi-Fi drops' },
];

/** "Try it" section: three small interactive demos behind tabs. Preview only, nothing is saved. */
export function InteractiveProofs({ t }: { t: T }) {
  const [tab, setTab] = useState<TabId>('voice');
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({ voice: null, rx: null, offline: null });

  const [selectedPhrase, setSelectedPhrase] = useState<VoicePhrase | null>(PHRASES[0]);
  const [listening, setListening] = useState(false);
  const [confirmedBed, setConfirmedBed] = useState<number | null>(null);

  const [rxMode, setRxMode] = useState<'raw' | 'checked'>('raw');
  const [scanning, setScanning] = useState(false);

  const [netState, setNetState] = useState<'online' | 'offline' | 'synced'>('online');
  const [outbox, setOutbox] = useState<string[]>(INITIAL_QUEUE);

  useEffect(() => {
    if (!listening) return;
    const id = window.setTimeout(() => setListening(false), 700);
    return () => window.clearTimeout(id);
  }, [listening]);

  useEffect(() => {
    if (!scanning) return;
    const id = window.setTimeout(() => setScanning(false), 900);
    return () => window.clearTimeout(id);
  }, [scanning]);

  const pickPhrase = (p: VoicePhrase) => {
    setConfirmedBed(null);
    setSelectedPhrase(p);
    setListening(true);
  };

  const handleRxSwitch = (mode: 'raw' | 'checked') => {
    setRxMode(mode);
    if (mode === 'checked') setScanning(true);
  };

  const handleToggleOffline = () => {
    if (netState === 'offline') {
      setNetState('synced');
    } else {
      if (outbox.length === 0) setOutbox(INITIAL_QUEUE);
      setNetState('offline');
    }
  };

  const handleAddOfflineDose = () => {
    setNetState('offline');
    setOutbox((prev) => [`Bed ${(prev.length % 4) + 4} · Vitals recorded offline`, ...prev].slice(0, 4));
  };

  // Arrow keys move between tabs (WAI-ARIA tabs pattern).
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.findIndex((x) => x.id === tab);
    const next = e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i + TABS.length - 1) % TABS.length : -1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next].id);
    tabRefs.current[TABS[next].id]?.focus();
  };

  return (
    <section id="try-it" data-tone="light" className="bg-white">
      <div className="mx-auto w-full max-w-[1320px] px-5 py-28 md:px-10 md:py-40">
      <span className="chip-mono text-primary-700">{t('Try it')}</span>
      <h2 className="display-2 mt-6 max-w-[24ch] font-normal text-ink-900">
        {t('Try MedGuard’s core tools — no sign-in needed')}{' '}
        <span className="font-serif font-light text-primary-600">{t('Built so nurses with minimal tech experience feel confident from day one.')}</span>
      </h2>

      <div className="reveal mt-12 overflow-hidden rounded-[6px] border border-primary-100 bg-surface">
        <div role="tablist" aria-label={t('Try MedGuard’s core tools — no sign-in needed')} className="flex overflow-x-auto border-b border-border-subtle">
          {TABS.map(({ id, icon: Icon, labelKey }) => (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[id] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-controls={`panel-${id}`}
              aria-selected={tab === id}
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              onKeyDown={onTabKey}
              className={`-mb-px inline-flex min-h-14 shrink-0 items-center gap-2 border-b-2 px-5 text-small font-semibold whitespace-nowrap transition-colors ${
                tab === id ? 'border-primary-600 text-primary-700' : 'border-transparent text-ink-700 hover:bg-primary-50 hover:text-primary-700'
              }`}
            >
              <Icon className="size-4" aria-hidden />
              {t(labelKey)}
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="p-5 md:p-8">
          {tab === 'voice' && (
            <div key="voice" className="stage-enter grid gap-6 md:grid-cols-[1fr_1.2fr]">
              <div>
                <p className="text-small text-ink-700">
                  {t('Tap a phrase below to see how voice turns into a safe confirm card. Nothing is saved until the nurse taps Confirm.')}
                </p>
                <div className="mt-4 flex flex-col items-start gap-2">
                  {PHRASES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => pickPhrase(p)}
                      aria-pressed={selectedPhrase?.id === p.id}
                      className={`portal-btn-press inline-flex min-h-12 items-center gap-2 rounded-control border px-3.5 py-2 text-small font-semibold transition-colors ${
                        selectedPhrase?.id === p.id
                          ? 'border-primary-600 bg-primary-50 text-primary-700'
                          : 'border-border-subtle bg-surface text-ink-900 hover:border-primary-600'
                      }`}
                    >
                      <Mic className="size-4 text-primary-600" aria-hidden />“{p.say}”
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-card border border-border-subtle bg-page p-5" aria-live="polite">
                {listening ? (
                  <div className="flex min-h-40 flex-col items-center justify-center gap-3">
                    <div className="flex h-8 items-center gap-1.5" aria-hidden>
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <span key={i} className="voice-bar h-7 w-1.5 rounded-full bg-primary-600" style={{ animationDelay: `${i * 70}ms` }} />
                      ))}
                    </div>
                    <p className="text-small font-semibold text-primary-700">{t('Reading voice…')}</p>
                  </div>
                ) : confirmedBed !== null ? (
                  <div className="stage-enter flex min-h-40 items-center gap-3 rounded-control border border-success-border bg-success-bg p-4 text-success-text">
                    <CheckCircle2 className="size-6 shrink-0" aria-hidden />
                    <p className="font-semibold">{t('Saved to Bed {bed} (preview only)', { bed: confirmedBed })}</p>
                  </div>
                ) : selectedPhrase ? (
                  <div key={selectedPhrase.id} className="stage-enter">
                    <p className="text-caption font-semibold text-ink-700">{t('I understood:')}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedPhrase.tokens.map((tok, i) => (
                        <span
                          key={tok}
                          style={{ transitionDelay: `${i * 60}ms` }}
                          className="token-pop rounded-full border border-primary-100 bg-surface px-3 py-1 text-caption font-semibold text-primary-700"
                        >
                          {tok}
                        </span>
                      ))}
                    </div>
                    <p className="mt-3 text-h3 font-semibold text-ink-900 tabular-nums">{t(selectedPhrase.summaryKey)}</p>
                    <p className="mt-1 text-caption text-ink-500">{t('Waiting for nurse confirmation')}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmedBed(selectedPhrase.bed)}
                        className="portal-btn-press min-h-12 flex-1 rounded-control bg-primary-600 px-4 text-small font-semibold text-white hover:bg-primary-700"
                      >
                        {t('Confirm & save')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedPhrase(null)}
                        className="portal-btn-press min-h-12 rounded-control border border-border-subtle bg-surface px-4 text-small font-semibold text-ink-700 hover:bg-primary-50"
                      >
                        {t('Cancel')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="flex min-h-40 items-center justify-center text-center text-small text-ink-700">
                    {t('Tap a voice phrase above to preview the confirm card.')}
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === 'rx' && (
            <div key="rx" className="stage-enter grid gap-6 md:grid-cols-[1fr_1.2fr]">
              <div>
                <p className="text-small text-ink-700">
                  {t('97.1% of prescriptions are handwritten. See how MedGuard checks unreadable numbers and catches allergy risks before giving a dose.')}
                </p>
                <div className="mt-4 inline-flex rounded-control border border-border-subtle bg-page p-1">
                  {(['raw', 'checked'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={rxMode === mode}
                      onClick={() => handleRxSwitch(mode)}
                      className={`min-h-11 rounded-[6px] px-3 text-small font-semibold transition-colors ${
                        rxMode === mode ? 'bg-primary-600 text-white' : 'text-ink-700 hover:bg-primary-50'
                      }`}
                    >
                      {mode === 'raw' ? t('Original handwritten photo') : t('AI checked + doctor review')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative overflow-hidden rounded-card">
                {scanning && (
                  <div aria-hidden className="scan-beam pointer-events-none absolute inset-x-0 top-0 z-10 h-2 bg-linear-to-b from-primary-600/85 to-transparent" />
                )}
                {rxMode === 'raw' ? (
                  <div key="raw" className="stage-enter rx-paper rounded-card border border-border-subtle p-5 text-small text-ink-900">
                    <div className="flex items-start justify-between border-b border-primary-100 pb-2">
                      <div>
                        <p className="font-bold text-primary-700">Dr. Selim Reza · MBBS, FCPS</p>
                        <p className="text-caption text-ink-700">Pt: Rahima Begum · 62 F · Stroke / T2DM</p>
                      </div>
                      <span className="font-serif text-xl font-bold text-danger-text">Rx</span>
                    </div>
                    <div className="rx-handwriting mt-3 space-y-2 text-[15px] leading-7">
                      <p>1. Cap Moxacil 500 mg &nbsp;&nbsp; 1+1+1</p>
                      <p>2. Tab Comet 500 mg &nbsp;&nbsp;&nbsp;&nbsp; 1+0+1</p>
                      <p>
                        3. Tab Atova{' '}
                        <span className="inline-block rounded-full border-2 border-danger-text/65 px-1.5 font-semibold text-danger-text">10 (?)</span> mg &nbsp; 0+0+1
                      </p>
                    </div>
                  </div>
                ) : (
                  <div key="checked" className="stage-enter flex flex-col gap-2.5">
                    <div className="token-pop rounded-control border border-danger-border bg-danger-bg p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-ink-900">Amoxicillin (Moxacil) 500 mg PO</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-danger-text px-2 py-0.5 text-caption font-semibold text-white">
                          <ShieldAlert className="size-3.5" aria-hidden />
                          {t('Allergy conflict blocked')}
                        </span>
                      </div>
                      <p className="mt-1 text-small text-danger-text">
                        {t('Patient is allergic to Penicillin. Moxacil (Amoxicillin) flagged in red — Doctor must reject or replace.')}
                      </p>
                    </div>
                    <div style={{ transitionDelay: '80ms' }} className="token-pop flex flex-wrap items-center justify-between gap-2 rounded-control border border-success-border bg-success-bg px-3 py-2.5">
                      <span className="font-semibold text-ink-900">Metformin (Comet) 500 mg PO</span>
                      <span className="inline-flex items-center gap-1 text-caption font-semibold text-success-text">
                        <CheckCircle2 className="size-3.5" aria-hidden />
                        {t('Verified match · 500 mg twice daily')}
                      </span>
                    </div>
                    <div style={{ transitionDelay: '160ms' }} className="token-pop flex flex-wrap items-center justify-between gap-2 rounded-control border border-dashed border-warning-border bg-check-bg px-3 py-2.5">
                      <span className="font-semibold text-ink-900">Atorvastatin (Atova) 10 mg PO</span>
                      <span className="inline-flex items-center gap-1 text-caption font-semibold text-check-text">
                        <Sparkles className="size-3.5" aria-hidden />
                        {t('Low confidence · check dose (10? mg)')}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'offline' && (
            <div key="offline" className="stage-enter">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span
                    className={`grid size-12 shrink-0 place-items-center rounded-control transition-colors ${
                      netState === 'offline' ? 'bg-warning-bg text-warning-text' : netState === 'synced' ? 'bg-success-bg text-success-text' : 'bg-primary-50 text-primary-700'
                    }`}
                  >
                    {netState === 'offline' ? <CloudOff className="size-6" aria-hidden /> : netState === 'synced' ? <RefreshCw className="size-6" aria-hidden /> : <Wifi className="size-6" aria-hidden />}
                  </span>
                  <div aria-live="polite">
                    <p className="text-h3 font-semibold text-ink-900">
                      {netState === 'offline'
                        ? t('Offline · {n} actions queued safely on device', { n: outbox.length })
                        : netState === 'synced'
                          ? t('Reconnected · All {n} queued actions synced', { n: outbox.length })
                          : t('Hospital Wi-Fi online · All synced')}
                    </p>
                    <p className="text-small text-ink-700">{t('Every action queues safely offline without overwriting another nurse’s work.')}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleAddOfflineDose}
                    className="portal-btn-press inline-flex min-h-12 items-center gap-1.5 rounded-control border border-border-subtle bg-surface px-4 text-small font-semibold text-ink-900 hover:border-primary-600"
                  >
                    <Plus className="size-4 text-primary-600" aria-hidden />
                    {t('Tap dose offline')}
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleOffline}
                    className="portal-btn-press min-h-12 rounded-control border border-primary-600 bg-surface px-4 text-small font-semibold text-primary-700 hover:bg-primary-50"
                  >
                    {netState === 'offline' ? t('Reconnect & sync') : t('Simulate Wi-Fi drop')}
                  </button>
                </div>
              </div>

              {netState !== 'online' && (
                <div className="mt-5 flex flex-wrap gap-2 border-t border-border-subtle pt-4">
                  {outbox.map((item, i) => (
                    <span
                      key={item}
                      style={{ transitionDelay: `${i * 60}ms` }}
                      className={`token-pop inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-caption font-semibold ${
                        netState === 'synced' ? 'border-success-border bg-success-bg text-success-text' : 'border-warning-border bg-warning-bg text-warning-text'
                      }`}
                    >
                      {netState === 'synced' ? <CheckCircle2 className="size-3.5" aria-hidden /> : <CloudOff className="size-3.5" aria-hidden />}
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      </div>
    </section>
  );
}
