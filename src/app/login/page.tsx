'use client';

import { useLanguage } from '@/lib/hooks/use-language';
import { LanguageToggle } from '@/components/common/language-toggle';
import { LoginForm } from '@/components/auth/login-form';
import { LoginHero } from '@/components/auth/login-hero';

export default function LoginPage() {
  const { t } = useLanguage();

  return (
    <main className="min-h-screen flex flex-col lg:flex-row bg-background">
      <LoginHero />

      <section className="flex-1 flex flex-col justify-between p-gutter-mobile sm:p-10 lg:p-12 xl:p-16 bg-background overflow-y-auto">
        <div className="flex items-center justify-between w-full max-w-md mx-auto">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-on-primary shadow-md">
              <span className="material-symbols-outlined text-[20px]">restaurant</span>
            </div>
            <div>
              <span className="font-headline text-xl font-bold text-on-surface tracking-tight leading-none block">
                Restaurant<span className="text-primary">Hub</span>
              </span>
              <p className="text-[9px] uppercase tracking-widest font-semibold text-on-surface-variant mt-0.5">
                {t('auth.tagline')}
              </p>
            </div>
          </div>
          <div className="hidden lg:block" />
          <LanguageToggle />
        </div>

        <div className="w-full max-w-md mx-auto my-8">
          <div className="mb-6 lg:hidden inline-flex items-center gap-2 rounded-full bg-primary-fixed/40 border border-primary-container/30 px-3.5 py-1 text-xs font-medium text-primary">
            <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse" />
            {t('auth.cloudBadge')}
          </div>

          <div className="mb-8 text-center sm:text-left">
            <h2 className="font-headline text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight flex items-center justify-center sm:justify-start gap-2">
              {t('auth.welcomeTitle')} <span>👋</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-text-muted">{t('auth.welcomeSubtitle')}</p>
          </div>

          <LoginForm />
        </div>

        <footer className="w-full max-w-md mx-auto pt-6 text-center border-t border-border-subtle">
          <p className="text-xs text-text-muted">
            {t('auth.supportLine')}{' '}
            <a className="text-on-surface font-semibold hover:underline" href="tel:19008888">
              1900 8888
            </a>
            <span className="mx-1.5">•</span>
            <a className="hover:text-on-surface transition-colors" href="#privacy">
              {t('auth.termsAndPrivacy')}
            </a>
          </p>
        </footer>
      </section>
    </main>
  );
}
