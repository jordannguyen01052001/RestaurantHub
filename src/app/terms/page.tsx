'use client';

import { LanguageToggle } from '@/components/common/language-toggle';
import { useLanguage } from '@/lib/hooks/use-language';

export default function TermsPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background px-gutter-mobile md:px-gutter-desktop py-12">
      <div className="max-w-2xl mx-auto space-y-6 text-on-background">
        <div className="flex justify-between items-center">
          <a href="/" className="text-primary underline text-sm">{t('common.backToHome')}</a>
          <LanguageToggle />
        </div>
        <h1 className="font-headline-lg text-headline-lg">{t('terms.title')}</h1>

        <div className="bg-status-pending/10 border border-status-pending/30 rounded-lg p-4 text-sm">
          <strong>{t('common.noticeLabel')}</strong> {t('terms.noticeBody')}
        </div>

        <p className="text-sm text-text-muted">{t('common.effectiveDateLabel')}</p>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section1Title')}</h2>
          <p>{t('terms.section1Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section2Title')}</h2>
          <p>{t('terms.section2Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section3Title')}</h2>
          <p>{t('terms.section3Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section4Title')}</h2>
          <p>{t('terms.section4Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section5Title')}</h2>
          <p>{t('terms.section5Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section6Title')}</h2>
          <p>
            {t('terms.section6BodyPrefix')}{' '}
            <a href="/privacy" className="text-primary underline">{t('terms.privacyPolicyLink')}</a>{' '}
            {t('terms.section6BodySuffix')}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section7Title')}</h2>
          <p>{t('terms.section7Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('terms.section8Title')}</h2>
          <p>{t('terms.section8Body')}</p>
        </section>
      </div>
    </div>
  );
}
