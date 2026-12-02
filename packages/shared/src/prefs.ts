export type PlatformLang = 'en' | 'bn';
export type PlatformAppId = 'profile' | 'ward' | 'dashboard' | 'admin';

export interface PlatformPrefs {
  lang: PlatformLang;
  textSize: number;
  lastApp?: PlatformAppId;
  lastPersonaId?: string;
  lastPersonaName?: string;
  lastRoleLabel?: string;
  updatedAt: string;
}

const PREFS_KEY = 'medguard-prefs-v1';
const PREFS_CHANNEL = 'medguard-prefs-sync';

const DEFAULT_PREFS: PlatformPrefs = {
  lang: 'en',
  textSize: 1,
  updatedAt: new Date(0).toISOString(),
};

let prefsChannel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!prefsChannel) prefsChannel = new BroadcastChannel(PREFS_CHANNEL);
  return prefsChannel;
}

export function readPlatformPrefs(): PlatformPrefs {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<PlatformPrefs>;
    return {
      lang: parsed.lang === 'bn' ? 'bn' : 'en',
      textSize: typeof parsed.textSize === 'number' && parsed.textSize >= 0.9 && parsed.textSize <= 2 ? parsed.textSize : 1,
      lastApp: parsed.lastApp,
      lastPersonaId: parsed.lastPersonaId,
      lastPersonaName: parsed.lastPersonaName,
      lastRoleLabel: parsed.lastRoleLabel,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function writePlatformPrefs(patch: Partial<PlatformPrefs>): PlatformPrefs {
  const next: PlatformPrefs = {
    ...readPlatformPrefs(),
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  }
  getChannel()?.postMessage(next);
  return next;
}

export function subscribePlatformPrefs(onChange: (prefs: PlatformPrefs) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const ch = getChannel();
  const onMsg = (ev: MessageEvent<PlatformPrefs>) => {
    if (ev.data) onChange(ev.data);
  };
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === PREFS_KEY) onChange(readPlatformPrefs());
  };
  ch?.addEventListener('message', onMsg);
  window.addEventListener('storage', onStorage);
  return () => {
    ch?.removeEventListener('message', onMsg);
    window.removeEventListener('storage', onStorage);
  };
}
