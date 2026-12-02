import { useCallback, useEffect, useState } from 'react';
import {
  APP_PATHS,
  canAccessApp,
  getAppLaunchParams,
  getCentralSession,
  queueDemoLaunch,
  readPlatformDB,
  readPlatformPrefs,
  resetPlatformDB,
  signOutCentral,
  subscribeCentralSession,
  subscribePlatformDB,
  subscribePlatformPrefs,
  writePlatformPrefs,
  type CentralSession,
  type DemoPersona,
  type PlatformAppId,
  type PlatformDB,
  type PlatformLang,
  type PlatformPrefs,
} from '@medguard/shared';
import { translate } from './i18n';
import { PortalHeader } from './components/PortalHeader';
import { ParallaxBackdrop } from './components/ParallaxBackdrop';
import { ClinicalPointerTrail } from './components/ClinicalPointerTrail';
import { RoleDoorway } from './components/RoleDoorway';
import { ExplodedBedView } from './components/ExplodedBedView';
import { CareLoopScrolly } from './components/CareLoopScrolly';
import { InteractiveProofs } from './components/InteractiveProofs';
import { DemoSwitcher } from './components/DemoSwitcher';
import { CentralAuthModal } from './components/CentralAuthModal';

export default function App() {
  const [prefs, setPrefs] = useState<PlatformPrefs>(readPlatformPrefs);
  const [db, setDb] = useState<PlatformDB>(readPlatformDB);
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
    const unsubDb = subscribePlatformDB((next) => setDb(next));
    const unsubAuth = subscribeCentralSession(setSession);
    return () => {
      unsubPrefs();
      unsubDb();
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

  const handleResetShared = () => {
    setDb(resetPlatformDB());
    setResetNotice(true);
    window.setTimeout(() => setResetNotice(false), 2500);
  };

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-page">
      <ParallaxBackdrop />
      <ClinicalPointerTrail />
      <div className="portal-progress" aria-hidden="true" />
      <PortalHeader
        lang={prefs.lang}
        largeText={largeText}
        session={session}
        onLang={setLang}
        onToggleText={toggleTextSize}
        onOpenAuth={() => {
          setPendingApp(null);
          setAuthModalOpen(true);
        }}
        onSignOut={handleSignOut}
        t={t}
      />
      <main className="relative z-10">
        <RoleDoorway
          prefs={prefs}
          db={db}
          session={session}
          onOpenApp={handleOpenApp}
          onRequireAuth={handleRequireAuth}
          t={t}
        />
        <ExplodedBedView t={t} />
        <CareLoopScrolly onLaunchPersona={handleLaunchPersona} t={t} />
        <InteractiveProofs t={t} />
        <DemoSwitcher
          lang={prefs.lang}
          onLaunchPersona={handleLaunchPersona}
          onResetShared={handleResetShared}
          resetNotice={resetNotice}
          t={t}
        />
      </main>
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
