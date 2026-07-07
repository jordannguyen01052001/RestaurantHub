# VIE/EN Language Toggle — Design

## Purpose

Let each user (not each restaurant) pick their own display language for the app UI, defaulting
to Vietnamese. Persisted per-browser (localStorage), switchable at any time via a toggle
visible on every screen. Covers the entire app in one pass — all user-facing UI text across
~50 files, including Vietnamese-only text added in prior work (order-type toggle, VietQR
Settings form, Terms/Privacy pages) — gets both a `vi` and an `en` version so the toggle is
uniform everywhere, not partial.

## Non-goals

- Currency/number/date formatting does not change with language — VND amounts keep their
  `đ` suffix and `toLocaleString()` formatting regardless of selected language. This is a UI
  text toggle, not a full locale switch.
- No URL-based locale routing (`/en/dashboard`, `/vi/dashboard`) — the request is explicitly
  a per-user, non-URL toggle.
- No restaurant-wide language setting. `Restaurant.settings.language` (an existing, currently
  unused field) is not touched by this plan — it was never wired to anything, and the chosen
  scope (per-user) makes it irrelevant here, not a prerequisite to fix.

## Approach

A hand-written dictionary + React Context, not an i18n library (next-intl/next-i18next).
Rejected library approach because:
- Those libraries are built around App Router's `[locale]` dynamic-segment routing, which
  would require moving every route under `src/app/[locale]/...` — a much larger, more invasive
  restructuring than translating string literals in place, and not needed since the requirement
  is per-user/localStorage, not per-URL.
- This codebase has no state-management library anywhere — every cross-cutting concern
  (auth, restaurant settings, orders, tables) is a hand-written Context/hook following the same
  shape (`useX()` returning plain state + setters). A hand-written `useLanguage()` hook matches
  this convention exactly and adds zero new dependencies.

## Data model

`src/lib/i18n/dictionaries.ts` exports two flat-per-namespace objects:

```ts
export type Language = 'vi' | 'en';

export const dictionaries: Record<Language, Dictionary> = {
  vi: { common: { ... }, nav: { ... }, auth: { ... }, dashboard: { ... }, orders: { ... },
        menu: { ... }, tables: { ... }, inventory: { ... }, team: { ... }, reports: { ... },
        settings: { ... }, payment: { ... }, legal: { ... } },
  en: { /* same shape */ },
};
```

Namespaces mirror the app's existing folder structure (`src/app/dashboard/<namespace>`,
`src/components/<namespace>`) so a translator can find where a string is used without
cross-referencing. Both `vi` and `en` objects must have identical key shapes — a missing key
in one language is a bug, not a valid state, enforced by defining one `Dictionary` type from
the `vi` object's literal shape and requiring `en` to satisfy it exactly:

```ts
const vi = {
  common: { save: 'Lưu', cancel: 'Hủy', loading: 'Đang tải...' },
  nav: { dashboard: 'Bảng điều khiển', orders: 'Đơn hàng' /* ... */ },
  // ...
} as const;

type Dictionary = typeof vi;

const en: Dictionary = {
  common: { save: 'Save', cancel: 'Cancel', loading: 'Loading...' },
  nav: { dashboard: 'Dashboard', orders: 'Orders' /* ... */ },
  // ...
};

export const dictionaries: Record<Language, Dictionary> = { vi, en };
```

If `en` omits a key `vi` has, or adds one `vi` doesn't, TypeScript's excess/missing-property
checking on the `Dictionary`-typed `en` object catches it at compile time — this is the
concrete mechanism behind "a missing key in one language is a bug," not just a stated intent.

Keys with dynamic content use `{{paramName}}` placeholders, e.g.
`"unitsSold": "{{count}} units sold"` / `"unitsSold": "Đã bán {{count}}"`, resolved by `t()`'s
second argument.

## `useLanguage()` hook and provider

`src/lib/hooks/use-language.tsx`:

```ts
export function LanguageProvider({ children }: { children: React.ReactNode }) { ... }
export function useLanguage(): {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}
```

- On mount, reads `localStorage.getItem('rh_language')`; defaults to `'vi'` if absent or
  invalid.
- `setLanguage` updates state and writes to `localStorage`.
- `t(key, params?)` splits `key` on `.` (e.g. `'orders.placeOrder'`), walks the active
  dictionary, and interpolates any `{{param}}` tokens from `params`. If a key is missing at
  runtime (shouldn't happen given the shared-type guarantee, but defensively), it returns the
  key itself rather than throwing, so a translation gap degrades to a visible-but-harmless
  string instead of crashing the page.
- Wraps `<AuthProvider>` in `src/app/layout.tsx` (outermost, since it has no dependency on
  auth state and everything else — including public pages like `/login` — needs it).

**SSR/hydration:** the server always renders with the default `'vi'` (no access to
`localStorage`); the client reads the real stored preference in a `useEffect` after mount and
re-renders if different. This is the same pattern this codebase already uses for anything
that depends on browser-only state — a brief flash of the default language on first paint for
returning EN users, not a hydration-mismatch error.

## Language toggle component

`src/components/common/language-toggle.tsx` — a small "VIE | EN" two-button switch (not a
dropdown, since there are only two options), calling `setLanguage`. Placed in:
- `Topbar` (`src/components/layout/topbar.tsx`) — covers every authenticated `/dashboard/*`
  page, since `DashboardLayout` wraps them all in one `Topbar` instance.
- Individually on each page that doesn't use `DashboardLayout`: `/login`, `/signup`,
  `/terms`, `/privacy`, and the root `/` page.

## Rollout: translating existing components

Every file listed in the Data model's namespaces gets its hardcoded string literals replaced
with `t('namespace.key')` calls, calling `useLanguage()` at the top of the component. This
includes the Vietnamese-only strings added in prior sessions (e.g. `cart-drawer.tsx`'s "Ăn tại
quán"/"Mang về", the Settings bank-account form, `terms/page.tsx`/`privacy/page.tsx`'s full
legal text) — each becomes a `vi` dictionary entry (using the exact existing Vietnamese
wording) paired with a new `en` translation.

Given the size (~50 files), the implementation plan breaks this into one task per
namespace/screen-group (auth pages, dashboard home + layout chrome, orders, menu, tables +
inventory, team, reports, settings + payment, legal pages) plus the two infrastructure tasks
(dictionary + hook, toggle component) — each task independently testable (that screen group
renders correctly in both languages) without needing every other task done first, since the
Context/hook is added once, up front, and each translation task only touches its own files.

## Error handling

- Missing translation key at runtime: `t()` returns the key itself (visible but non-fatal),
  as described above.
- Invalid/corrupted `localStorage` value (e.g. manually edited to something other than `'vi'`/
  `'en'`): treated the same as absent — falls back to `'vi'`.

## Testing

No test framework is configured in this repo (consistent with every prior plan in this
codebase) — verification is `npx tsc --noEmit` (the shared `Dictionary` type across both
language objects means a missing translation key is a compile error, which is the primary
correctness net here), `npm run lint`, and manual toggling through the app in both languages.

## Out of scope

- Restaurant-wide language setting (`Restaurant.settings.language`) — not wired up, per the
  per-user scope decision.
- Currency/date/number locale formatting.
- Pluralization rules beyond simple `{{count}}` interpolation (no language in scope has
  complex plural forms requiring more than that).
- Automatic browser-language detection (e.g. `navigator.language`) as the initial default —
  the default is always `'vi'` regardless of browser locale, per the explicit requirement.
