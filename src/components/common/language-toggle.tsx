'use client';

import { useLanguage } from '@/lib/hooks/use-language';

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="inline-flex rounded-full border border-border-subtle overflow-hidden text-label-sm font-label-sm">
      <button
        type="button"
        onClick={() => setLanguage('vi')}
        className={`px-3 py-1 transition-colors ${
          language === 'vi' ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant'
        }`}
      >
        VIE
      </button>
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`px-3 py-1 transition-colors ${
          language === 'en' ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant'
        }`}
      >
        EN
      </button>
    </div>
  );
}
