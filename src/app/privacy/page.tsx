'use client';

import { useLanguage } from '@/lib/hooks/use-language';
import { LanguageToggle } from '@/components/common/language-toggle';

export default function PrivacyPage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background px-gutter-mobile md:px-gutter-desktop py-12">
      <div className="max-w-2xl mx-auto space-y-6 text-on-background">
        <div className="flex justify-between items-center">
          <a href="/" className="text-primary underline text-sm">{t('common.backToHome')}</a>
          <LanguageToggle />
        </div>
        <h1 className="font-headline-lg text-headline-lg">{t('privacy.title')}</h1>

        <div className="bg-status-pending/10 border border-status-pending/30 rounded-lg p-4 text-sm">
          <strong>{t('common.noticeLabel')}</strong> {t('privacy.noticeBody')}
        </div>

        <p className="text-sm text-text-muted">{t('common.effectiveDateLabel')}</p>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('privacy.section1Title')}</h2>
          <p>{t('privacy.section1Intro')}</p>
          <ul className="list-disc list-inside space-y-1">
            <li>
              <strong>{t('privacy.section1Item1Label')}</strong> {t('privacy.section1Item1Body')}
            </li>
            <li>
              <strong>{t('privacy.section1Item2Label')}</strong> {t('privacy.section1Item2Body')}
            </li>
            <li>
              <strong>{t('privacy.section1Item3Label')}</strong> {t('privacy.section1Item3Body')}
            </li>
          </ul>
          <p>
            {t('privacy.section1OutroPrefix')} <strong>{t('privacy.section1OutroBold')}</strong> {t('privacy.section1OutroSuffix')}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('privacy.section2Title')}</h2>
          <p>{t('privacy.section2Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('privacy.section3Title')}</h2>
          <p>{t('privacy.section3Intro')}</p>
          <ul className="list-disc list-inside space-y-1">
            <li>
              <strong>{t('privacy.section3Item1Label')}</strong> {t('privacy.section3Item1Body')}
            </li>
            <li>
              <strong>{t('privacy.section3Item2Label')}</strong> {t('privacy.section3Item2Suffix')}
            </li>
          </ul>
          <p>{t('privacy.section3Outro')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('privacy.section4Title')}</h2>
          <p>{t('privacy.section4Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('privacy.section5Title')}</h2>
          <p>{t('privacy.section5Body')}</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline-md text-headline-md">{t('privacy.section6Title')}</h2>
          <p>{t('privacy.section6Body')}</p>
        </section>
      </div>
    </div>
  );
}
