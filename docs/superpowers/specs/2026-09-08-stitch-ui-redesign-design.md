# Stitch-driven UI Redesign & Nav/Header Sync Fix

**Date:** 2026-09-08
**Status:** Design Phase
**Version:** 1.0

## Problem

RestaurantHub's UI predates the "Warm Culinary Hub" design system now defined in
Stitch project `Restaurant App Login Redesign`
(`projects/8186295730265434671`, design system asset
`assets/833a5183e7894844a2874544ad63a12d`). Two concrete problems motivate this
work:

1. **Nav desync bug.** `Sidebar` (`src/components/layout/sidebar.tsx`) and
   `BottomNav` (`src/components/layout/bottom-nav.tsx`) each hardcode their own
   `NAV_ITEMS` array. The arrays have drifted: different ordering (menu/tables
   swapped) and different i18n keys for the same route (`nav.dashboard` vs
   `nav.home`, `nav.inventory` vs `nav.stock`). `Topbar`
   (`src/components/layout/topbar.tsx:27`) hardcodes the title
   `"Culinary Central"` and no dashboard page ever passes a `title` prop, so
   the header never reflects the active section. Team/Settings are reachable
   from the desktop sidebar's bottom block but have no equivalent on
   `BottomNav`, so mobile admins can't reach them at all.
2. **Visual drift from the Stitch design system.** `tailwind.config.js` has an
   older, partially-matching palette (e.g. `primary: #a43700` vs the Stitch
   system's `#a73400`/`#d9531e` override), a different border-radius scale
   (0.25/0.5/0.75rem vs the system's 0.5/1/1.5rem), and no Plus Jakarta Sans
   headline font — so pages built against the two token sets look
   inconsistent.

## Goal

Bring the whole dashboard shell and every dashboard page in line with the
Warm Culinary Hub design system, fixing the nav/header desync as part of the
same pass, using the Stitch project as the single source of visual truth.

## Existing Stitch coverage

Project `8186295730265434671` already has generated screens (desktop +
mobile, `Culinary Central` branding) for:

- Login (`RestaurantHub - Đăng nhập`) — desktop + mobile
- Dashboard (`Bảng điều khiển`) — desktop + mobile
- Orders/POS (`Đơn hàng & POS`) — desktop + mobile
- Menu (`Quản lý thực đơn`) — desktop + mobile
- Tables/floorplan (`Sơ đồ bàn`) — desktop + mobile
- Reports (`Phân tích & Báo cáo`) — desktop + mobile

Missing from Stitch: **Settings, Inventory, Team**. Stitch's
`generate_screen_from_text` timed out repeatedly during scoping (4 attempts,
0 successes) — treat this as a known flaky dependency. Retry it opportunistically
while implementing those 3 pages; if it keeps failing, build them directly from
the design-system tokens/component spec below (already detailed enough to do
so) rather than blocking on it.

Login already has in-flight uncommitted changes (`src/app/login/page.tsx`,
`src/components/auth/login-form.tsx`, new `src/components/auth/login-hero.tsx`)
that already target the Stitch login screen (hero panel, welcome copy,
language toggle, support footer — all present in the new i18n keys). Treat
that work as the starting point for Login, not something to redo — verify it
against the actual Stitch screen and finish/fix gaps rather than rewriting.

## Design system → code mapping

Source of truth: the `designMd` on `assets/833a5183e7894844a2874544ad63a12d`
("Warm Culinary Hub").

- **Colors**: replace `tailwind.config.js` `colors` block with the system's
  `namedColors` (primary `#a73400`/accent `#d9531e`, secondary `#2b6a46`,
  tertiary `#7f5300`, surface tiers, `on-*` pairs) plus the semantic table/status
  tints documented in the style guidelines (Available/Occupied/Reserved/Pending).
  Keep existing status-* keys (`status-pending`, `status-preparing`, etc.) but
  re-derive their values from the same palette instead of the old ad-hoc ones.
- **Typography**: add `Plus Jakarta Sans` as the headline font family
  alongside the existing `Inter` body font; add the `metric-stat` type scale
  for KPI figures with `font-variant-numeric: tabular-nums`.
- **Radius**: update `borderRadius` scale to match (`DEFAULT 0.5rem`,
  `lg 1rem`, `xl 1.5rem`, `full 9999px`).
- **Spacing**: add `sidebar-width: 240px`, `gutter-menu-grid: 1.25rem`,
  `table-card-min-size: 140px` tokens used by the layout shell and menu/table
  grids.

## Nav/header fix

- Extract a single shared nav config (e.g.
  `src/lib/nav-config.ts`) — one array of `{ href, i18nKey, icon, roles }`,
  ordered per the Stitch sidebar spec (dashboard, orders, tables, menu,
  inventory, reports), consumed by both `Sidebar` and `BottomNav`. This
  removes the possibility of the two lists drifting again.
- Add a route → i18n title-key map (or derive it from the same nav config)
  and pass the resolved title into `Topbar` from `DashboardLayout` based on
  `usePathname()`, so the header always reflects the active section.
- Team/Settings: since Stitch's sidebar spec only documents a desktop nav
  rail, keep them out of `BottomNav`'s primary 5 slots (mobile bottom nav
  real estate is tight) but make them reachable on mobile via the existing
  admin-only block already in `Sidebar`'s markup, surfaced through the
  Topbar's avatar/profile control on small screens (tap avatar → sheet with
  Team/Settings/Logout). This avoids overcrowding the bottom nav while
  fixing the "unreachable on mobile" gap.

## Implementation order

1. Design tokens: update `tailwind.config.js` + `globals.css` from the Stitch
   design system. No visual regressions expected yet since components still
   reference the same token names.
2. Shared nav config + fixed `Sidebar`/`BottomNav`/`Topbar`/`DashboardLayout`
   per above. This alone fixes the reported desync bug.
3. Rebuild each dashboard page's markup against its Stitch screen, one
   section at a time: Dashboard, Orders/POS, Menu, Tables, Reports, then
   Settings/Inventory/Team (design-system-derived, no bespoke mockup yet).
4. Finish/reconcile the in-flight Login page against the Stitch login screen.

## Testing

- No existing visual regression tooling in this repo — verification is
  manual: run the dev server, walk each dashboard route on desktop and mobile
  viewport, confirm Sidebar/BottomNav highlight the same active item with
  matching labels, and Topbar title matches the section.
- Existing unit/integration tests (if any touch these components) must keep
  passing; nav config extraction should not change route behavior, only
  where the item list is defined.
