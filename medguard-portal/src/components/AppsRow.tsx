import { ArrowRight, Lock } from 'lucide-react';
import { canAccessApp, type CentralSession, type PlatformAppId } from '@medguard/shared';
import { APP_LINKS, type T } from '../lib/apps';
import { useAppearAll } from '../lib/scroll';

interface Props {
  session: CentralSession | null;
  onOpenApp: (app: PlatformAppId) => void;
  onRequireAuth: (app: PlatformAppId) => void;
  t: T;
}

/** The four apps as tall screenshot cards with a caption, the way a patient meets them. */
export function AppsRow({ session, onOpenApp, onRequireAuth, t }: Props) {
  useAppearAll();
  return (
    <section id="apps" data-tone="light" className="bg-white">
      <div className="mx-auto w-full max-w-[1320px] px-5 py-28 md:px-10 md:py-40">
        <span className="chip-mono text-primary-700">{t('Four apps')}</span>
        <h2 className="display-2 mt-6 max-w-[22ch] font-normal text-ink-900">
          {t('Four apps, one shared patient record.')}{' '}
          <span className="font-serif font-light text-primary-600">{t('Each person sees only what their role needs.')}</span>
        </h2>

        {/* Phones: a swipeable row. Desktop: four columns. */}
        <ul className="-mx-5 mt-14 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-14 md:overflow-visible md:px-0 lg:grid-cols-4">
          {APP_LINKS.map((link, i) => {
            const allowed = !session || canAccessApp(session.user.role, link.id);
            return (
              <li key={link.id} className="shot appear w-[80%] shrink-0 snap-start sm:w-[46%] md:w-auto" style={{ ['--d' as string]: i }}>
                {/* No fixed aspect: a fixed box plus side padding is narrower than the 4:5 shot, so object-cover cropped its sides. */}
                <div className="overflow-hidden rounded-[6px] bg-primary-50 px-[9%] pt-[11%]">
                  <img
                    src={`/shots/${link.id}.webp`}
                    width={1440}
                    height={1800}
                    loading="lazy"
                    decoding="async"
                    alt={t(link.shotAltKey)}
                    className="block h-auto w-full rounded-t-[6px] shadow-[0_18px_50px_-12px_rgba(23,76,153,0.35)]"
                  />
                </div>
                <h3 className="mt-5 text-[calc(18px*var(--ts))] leading-snug font-medium text-ink-900">{t(link.titleKey)}</h3>
                <p className="mt-1 font-mono text-[calc(12px*var(--ts))] text-primary-700">{t(link.audienceKey)}</p>
                <p className="mt-3 text-[calc(15px*var(--ts))] leading-relaxed text-ink-700">{t(link.bodyKey)}</p>
                {allowed ? (
                  <a
                    href={link.href}
                    onClick={(e) => {
                      if (!session) {
                        e.preventDefault();
                        onRequireAuth(link.id);
                        return;
                      }
                      onOpenApp(link.id);
                    }}
                    className="group mt-4 inline-flex min-h-11 items-center gap-2 text-[calc(15px*var(--ts))] font-medium text-primary-700 underline decoration-primary-600/30 underline-offset-[6px] transition-colors hover:decoration-primary-600"
                  >
                    {t(link.openKey)}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </a>
                ) : (
                  <p className="mt-4 inline-flex min-h-11 items-center gap-2 font-mono text-[calc(12px*var(--ts))] text-ink-500">
                    <Lock className="size-3.5" aria-hidden />
                    {t('Not available for your role')}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
