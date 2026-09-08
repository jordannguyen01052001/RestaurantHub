'use client';

import { useLanguage } from '@/lib/hooks/use-language';

export function LoginHero() {
  const { t } = useLanguage();

  return (
    <section className="relative hidden lg:flex lg:w-1/2 xl:w-7/12 flex-col justify-between p-12 xl:p-16 overflow-hidden bg-on-surface">
      <div className="absolute inset-0 bg-gradient-to-br from-on-surface via-primary-container to-primary" />
      <div className="absolute -right-24 -bottom-24 w-96 h-96 rounded-full bg-primary-fixed/20 blur-3xl pointer-events-none" />

      <header className="relative z-10 flex items-center gap-3.5">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-white/20 to-white/10 backdrop-blur-md border border-white/20 shadow-inner">
          <span className="material-symbols-outlined text-white text-[26px]">restaurant</span>
        </div>
        <div>
          <span className="font-headline text-2xl font-black tracking-tight text-white flex items-center gap-1.5">
            Restaurant<span className="text-primary-fixed">Hub</span>
          </span>
          <p className="text-xs uppercase tracking-widest text-primary-fixed/90 font-semibold">{t('auth.tagline')}</p>
        </div>
      </header>

      <div className="relative z-10 my-auto max-w-xl py-12">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1 text-xs font-medium text-primary-fixed backdrop-blur-md mb-6">
          <span className="flex h-2 w-2 rounded-full bg-primary-fixed animate-pulse" />
          {t('auth.cloudBadge')}
        </div>
        <h1 className="font-headline text-4xl xl:text-5xl font-extrabold text-white leading-tight tracking-tight">
          {t('auth.heroHeadline')}
        </h1>
        <p className="mt-5 text-lg text-white/85 leading-relaxed">{t('auth.heroSubheadline')}</p>

        <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 pt-6 border-t border-white/15">
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-lg">
            <p className="text-3xl font-extrabold text-white">10,000+</p>
            <p className="text-xs sm:text-sm text-white/80 mt-1 font-medium">{t('auth.statRestaurants')}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-lg">
            <p className="text-3xl font-extrabold text-primary-fixed">-35%</p>
            <p className="text-xs sm:text-sm text-white/80 mt-1 font-medium">{t('auth.statWaste')}</p>
          </div>
        </div>
      </div>

      <footer className="relative z-10 pt-4 flex items-center justify-between text-xs text-white/70">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-8 w-8 rounded-full ring-2 ring-on-surface bg-gradient-to-br from-primary-fixed to-primary flex items-center justify-center text-[10px] font-bold text-on-primary-fixed"
              >
                {String.fromCharCode(65 + i)}
              </div>
            ))}
          </div>
          <span className="text-xs text-white/80">{t('auth.trustedBy')}</span>
        </div>
        <span>© RestaurantHub Inc.</span>
      </footer>
    </section>
  );
}
