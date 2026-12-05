import { useCallback, useEffect, useState } from 'react';
import {
  APP_PATHS,
  canAccessApp,
  getAppLaunchParams,
  getCentralSession,
  queueDemoLaunch,
  readPlatformPrefs,
  resetPlatformDB,
  signOutCentral,
  subscribeCentralSession,
  subscribePlatformPrefs,
  writePlatformPrefs,
  type CentralSession,
  type DemoPersona,
  type PlatformAppId,
  type PlatformLang,
  type PlatformPrefs,
} from '@medguard/shared';
import { translate } from './i18n';
import { PortalHeader } from './components/PortalHeader';
import { Hero } from './components/Hero';
import { Manifesto } from './components/Manifesto';
import { CareLoop } from './components/CareLoop';
import { Numbers } from './components/Numbers';
import { AppsRow } from './components/AppsRow';
import { Statement } from './components/Statement';
import { InteractiveProofs } from './components/InteractiveProofs';
import { DemoSwitcher } from './components/DemoSwitcher';
import { Closing } from './components/Closing';
import { CentralAuthModal } from './components/CentralAuthModal';

export default function App() {
  const [prefs, setPrefs] = useState<PlatformPrefs>(readPlatformPrefs);
  const [session, setSession] = useState<CentralSession | null>(getCentralSession);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingApp, setPendingApp] = useState<PlatformAppId | null>(null);
  const [resetNotice, setResetNotice] = useState(false);

  const largeText = prefs.textSize >= 1.5;

  useEffect(() => {
    document.documentElement.lang = prefs.lang;
    document.documentElement.style.setProperty('--ts', String(prefs.textSize));
  }, [prefs.lang, prefs.textSize]);

  useEffect(() => {
    const unsubPrefs = subscribePlatformPrefs(setPrefs);
    const unsubAuth = subscribeCentralSession(setSession);
    return () => {
      unsubPrefs();
      unsubAuth();
    };
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(prefs.lang, key, vars),
    [prefs.lang],
  );

  const setLang = (lang: PlatformLang) => {
    setPrefs(writePlatformPrefs({ lang }));
  };

  const toggleTextSize = () => {
    setPrefs(writePlatformPrefs({ textSize: largeText ? 1 : 1.5 }));
  };

  const handleOpenApp = (app: PlatformAppId) => {
    if (session) {
      queueDemoLaunch(getAppLaunchParams(session.user, app));
    }
    setPrefs(writePlatformPrefs({ lastApp: app }));
  };

  const handleRequireAuth = (app: PlatformAppId) => {
    setPendingApp(app);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (nextSession: CentralSession) => {
    setSession(nextSession);
    setAuthModalOpen(false);
    if (pendingApp && canAccessApp(nextSession.user.role, pendingApp)) {
      const target = pendingApp;
      setPendingApp(null);
      queueDemoLaunch(getAppLaunchParams(nextSession.user, target));
      setPrefs(writePlatformPrefs({ lastApp: target }));
      window.location.href = APP_PATHS[target];
      return;
    }
    setPendingApp(null);
    setPrefs(writePlatformPrefs({ lastApp: undefined }));
  };

  const handleSignOut = () => {
    signOutCentral();
    setPrefs(writePlatformPrefs({ lastApp: undefined, lastPersonaId: undefined, lastPersonaName: undefined }));
  };

  const handleLaunchPersona = (persona: DemoPersona) => {
    queueDemoLaunch({
      app: persona.launchState.app,
      userId: persona.launchState.userId,
      role: persona.launchState.role,
      area: persona.launchState.area,
      profileId: persona.launchState.profileId,
    });
    setPrefs(
      writePlatformPrefs({
        lastApp: persona.app,
        lastPersonaId: persona.id,
        lastPersonaName: persona.name,
      }),
    );
    window.location.href = persona.path || APP_PATHS[persona.app];
  };

  const openAuth = () => {
    setPendingApp(null);
    setAuthModalOpen(true);
  };
  const ctas = { prefs, session, onOpenApp: handleOpenApp, onOpenAuth: openAuth, t };

  const handleResetShared = () => {
    resetPlatformDB();
    setResetNotice(true);
    window.setTimeout(() => setResetNotice(false), 2500);
  };

  return (
    <div className="min-h-dvh bg-white">
      <PortalHeader
        lang={prefs.lang}
        largeText={largeText}
        session={session}
        onLang={setLang}
        onToggleText={toggleTextSize}
        onOpenAuth={openAuth}
        onSignOut={handleSignOut}
        t={t}
      />
      {/* Navy and white sections alternate; each carries data-tone so the header can match it. */}
      <main>
        <Hero {...ctas} />
        <Manifesto t={t} />
        <CareLoop t={t} />
        <Numbers t={t} />
        <AppsRow session={session} onOpenApp={handleOpenApp} onRequireAuth={handleRequireAuth} t={t} />
        <Statement t={t} />
        <InteractiveProofs t={t} />
        <DemoSwitcher
          lang={prefs.lang}
          onLaunchPersona={handleLaunchPersona}
          onResetShared={handleResetShared}
          resetNotice={resetNotice}
          t={t}
        />
      </main>
      <Closing {...ctas} />
      <CentralAuthModal
        open={authModalOpen}
        lang={prefs.lang}
        pendingApp={pendingApp}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingApp(null);
        }}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
