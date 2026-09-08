'use client';

import { useLanguage } from '@/lib/hooks/use-language';

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="inline-flex rounded-full border border-border-subtle overflow-hidden text-label-sm font-label-sm">
      <button
        type="button"
        onClick={() => setLanguage('vi')}
        className={`flex items-center gap-1.5 px-3 py-1 transition-colors ${
          language === 'vi' ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant'
        }`}
      >
        <span>🇻🇳</span> VIE
      </button>
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`flex items-center gap-1.5 px-3 py-1 transition-colors ${
          language === 'en' ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant'
        }`}
      >
        <span>🇬🇧</span> EN
      </button>
    </div>
  );
}
