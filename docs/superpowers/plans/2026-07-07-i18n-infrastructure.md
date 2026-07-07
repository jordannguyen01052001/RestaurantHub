# Language Toggle Infrastructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the VIE/EN language-toggle plumbing (dictionary system, `useLanguage()` hook, toggle UI, wiring into the app) that later plans (auth/dashboard chrome, orders/menu, tables/inventory/team, reports/settings/payment, legal pages) will use to translate their own screens.

**Architecture:** A hand-written dictionary (`vi`/`en` objects sharing one TypeScript type, so a missing translation key is a compile error) + a React Context (`LanguageProvider`/`useLanguage()`) persisted to `localStorage`, defaulting to `'vi'`. A small "VIE | EN" toggle component is wired into the shared `Topbar` (covers all `/dashboard/*` pages) and individually into `/login`, `/signup`, `/terms`, `/privacy` (the public pages that don't use `Topbar`). This plan is pure infrastructure — no existing hardcoded strings are translated yet; that's the follow-up plans' job. First of 6 plans implementing the language-toggle spec.

**Tech Stack:** Next.js (App Router), TypeScript, React Context. No new dependencies.

## Global Constraints

- No test framework is configured in this repo — verification for every task is `npx tsc --noEmit`, `npm run lint`, and reading the code/manual reasoning. Do not introduce a test framework.
- Default language is always `'vi'` — never inferred from `navigator.language` or any other browser signal.
- No currency/date/number formatting changes — out of scope entirely.
- This is a per-user (localStorage), not per-restaurant, setting. Do not touch `Restaurant.settings.language` or any Firestore read/write.

---

### Task 1: Dictionary module

**Files:**
- Create: `src/lib/i18n/dictionaries.ts`

**Interfaces:**
- Produces: `Language` type (`'vi' | 'en'`), `Dictionary` type, `dictionaries: Record<Language, Dictionary>` — consumed by Task 2, and extended (new namespaces added to both `vi` and `en`) by every later translation plan.

- [ ] **Step 1: Write the dictionary module**

Create `src/lib/i18n/dictionaries.ts`:

```ts
const vi = {
  common: {
    loading: 'Đang tải...',
  },
} as const;

export type Language = 'vi' | 'en';
export type Dictionary = typeof vi;

const en: Dictionary = {
  common: {
    loading: 'Loading...',
  },
};

export const dictionaries: Record<Language, Dictionary> = { vi, en };
```

This seed only has one namespace (`common`) with one key, enough to prove the system works
end-to-end in this plan. Every later translation plan adds its own namespace (e.g. `nav`,
`auth`, `orders`) to both the `vi` and `en` objects in this same file — since `en` is typed as
`Dictionary` (derived from `vi`'s literal shape), adding a key to `vi` without adding the
matching key to `en` in the same change is a compile error, not a silent gap.

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/i18n/dictionaries.ts
git commit -m "feat: add vi/en dictionary module for language toggle"
```

---

### Task 2: `useLanguage()` hook and provider

**Files:**
- Create: `src/lib/hooks/use-language.tsx`

**Interfaces:**
- Consumes: `Language`, `dictionaries` (Task 1).
- Produces: `LanguageProvider` (component), `useLanguage(): { language: Language; setLanguage: (lang: Language) => void; t: (key: string, params?: Record<string, string | number>) => string }` — consumed by Task 3 (root layout) and Task 4 (toggle component), and by every later translation plan's components.

- [ ] **Step 1: Write the hook and provider**

Create `src/lib/hooks/use-language.tsx`:

```tsx
'use client';

import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { Language, dictionaries } from '../i18n/dictionaries';

const STORAGE_KEY = 'rh_language';

type LanguageContextValue = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function resolveKey(dict: Record<string, unknown>, key: string): unknown {
  return key.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, dict);
}

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return Object.entries(params).reduce(
    (str, [k, v]) => str.replaceAll(`{{${k}}}`, String(v)),
    template
  );
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('vi');

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'vi' || stored === 'en') setLanguageState(stored);
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem(STORAGE_KEY, lang);
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      const value = resolveKey(dictionaries[language], key);
      if (typeof value !== 'string') return key;
      return interpolate(value, params);
    },
    [language]
  );

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
}
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/hooks/use-language.tsx
git commit -m "feat: add useLanguage hook and LanguageProvider"
```

---

### Task 3: Wire `LanguageProvider` into the root layout

**Files:**
- Modify: `src/app/layout.tsx`

**Interfaces:**
- Consumes: `LanguageProvider` (Task 2).

- [ ] **Step 1: Add the provider**

In `src/app/layout.tsx`, add the import:

```tsx
import { LanguageProvider } from '@/lib/hooks/use-language';
```

Wrap `AuthProvider` with it (outermost, since public pages like `/login` need `useLanguage()`
without needing auth):

```tsx
      <body className="bg-background text-on-background font-sans">
        <LanguageProvider>
          <AuthProvider>{children}</AuthProvider>
        </LanguageProvider>
      </body>
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manually verify no crash**

Run `npm run dev`, visit any page (e.g. `/login`). Confirm the page loads normally with no
console errors (this only proves the provider mounts without crashing — nothing consumes
`useLanguage()` yet outside this plan's own components).

- [ ] **Step 4: Commit**

```bash
git add src/app/layout.tsx
git commit -m "feat: wrap app in LanguageProvider"
```

---

### Task 4: Language toggle component

**Files:**
- Create: `src/components/common/language-toggle.tsx`

**Interfaces:**
- Consumes: `useLanguage()` (Task 2).
- Produces: `<LanguageToggle />` — consumed by Task 5.

- [ ] **Step 1: Write the component**

Create `src/components/common/language-toggle.tsx`:

```tsx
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
```

The "VIE"/"EN" labels are language names, not translated content — they stay the same
regardless of the active language (a French speaker still needs to recognize which button is
which), so this component does not use `t()`.

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/common/language-toggle.tsx
git commit -m "feat: add LanguageToggle component"
```

---

### Task 5: Wire the toggle into Topbar and public pages

**Files:**
- Modify: `src/components/layout/topbar.tsx`
- Modify: `src/app/login/page.tsx`
- Modify: `src/app/signup/page.tsx`
- Modify: `src/app/terms/page.tsx`
- Modify: `src/app/privacy/page.tsx`

**Interfaces:**
- Consumes: `<LanguageToggle />` (Task 4).

- [ ] **Step 1: Add it to Topbar**

In `src/components/layout/topbar.tsx`, add the import:

```tsx
import { LanguageToggle } from '@/components/common/language-toggle';
```

In the returned JSX, inside the `<div className="flex items-center gap-4">` wrapper (the
right-hand cluster containing the notifications bell and user info), add `<LanguageToggle />`
as the first child:

```tsx
      <div className="flex items-center gap-4">
        <LanguageToggle />
        {canManage && (
```

- [ ] **Step 2: Add it to the Login page**

Replace the full contents of `src/app/login/page.tsx`:

```tsx
import { LoginForm } from '@/components/auth/login-form';
import { LanguageToggle } from '@/components/common/language-toggle';

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-gutter-mobile">
      <div className="w-full max-w-md mx-auto">
        <div className="flex justify-end mb-4">
          <LanguageToggle />
        </div>
        <h1 className="font-headline-lg text-headline-lg text-primary text-center mb-8">RestaurantHub</h1>
        <LoginForm />
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Add it to the Sign Up page**

Replace the full contents of `src/app/signup/page.tsx`:

```tsx
import { SignUpForm } from '@/components/auth/signup-form';
import { LanguageToggle } from '@/components/common/language-toggle';

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-gutter-mobile">
      <div className="w-full max-w-md mx-auto">
        <div className="flex justify-end mb-4">
          <LanguageToggle />
        </div>
        <h1 className="font-headline-lg text-headline-lg text-primary text-center mb-8">RestaurantHub</h1>
        <SignUpForm />
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Add it to the Terms page**

In `src/app/terms/page.tsx`, add the import:

```tsx
import { LanguageToggle } from '@/components/common/language-toggle';
```

Find the top of the rendered content:

```tsx
      <div className="max-w-2xl mx-auto space-y-6 text-on-background">
        <a href="/" className="text-primary underline text-sm">← Về trang chủ</a>
        <h1 className="font-headline-lg text-headline-lg">Điều khoản dịch vụ</h1>
```

Replace it with:

```tsx
      <div className="max-w-2xl mx-auto space-y-6 text-on-background">
        <div className="flex justify-between items-center">
          <a href="/" className="text-primary underline text-sm">← Về trang chủ</a>
          <LanguageToggle />
        </div>
        <h1 className="font-headline-lg text-headline-lg">Điều khoản dịch vụ</h1>
```

- [ ] **Step 5: Add it to the Privacy page**

In `src/app/privacy/page.tsx`, add the same import and apply the same change — find:

```tsx
      <div className="max-w-2xl mx-auto space-y-6 text-on-background">
        <a href="/" className="text-primary underline text-sm">← Về trang chủ</a>
        <h1 className="font-headline-lg text-headline-lg">Chính sách bảo mật</h1>
```

Replace it with:

```tsx
      <div className="max-w-2xl mx-auto space-y-6 text-on-background">
        <div className="flex justify-between items-center">
          <a href="/" className="text-primary underline text-sm">← Về trang chủ</a>
          <LanguageToggle />
        </div>
        <h1 className="font-headline-lg text-headline-lg">Chính sách bảo mật</h1>
```

(The root `/` redirect page is intentionally skipped — it only ever shows a momentary
"Loading..." spinner before redirecting to `/login` or `/dashboard`, so a toggle there would
flash and vanish with nothing to switch language for.)

- [ ] **Step 6: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Manually verify the toggle**

Run `npm run dev`. Visit `/login`, `/signup`, `/terms`, `/privacy`, and (after logging in) any
`/dashboard/*` page. Confirm the "VIE | EN" toggle renders on all of them, clicking EN then
reloading the page keeps EN selected (localStorage persistence), and clicking VIE reverts it.
Nothing else on the page changes yet (no strings retranslate) — that's expected, since no
existing UI text has been wired to `t()` yet.

- [ ] **Step 8: Commit**

```bash
git add src/components/layout/topbar.tsx src/app/login/page.tsx src/app/signup/page.tsx src/app/terms/page.tsx src/app/privacy/page.tsx
git commit -m "feat: wire LanguageToggle into Topbar and public pages"
```

---

## Post-plan verification

- [ ] Run `npx tsc --noEmit` one final time across the whole repo — expect zero errors.
- [ ] Run `npm run lint` — expect zero new warnings/errors in files touched by this plan.
- [ ] Manually confirm the toggle appears and persists across a reload on every page listed
  in Task 5, Step 7.
