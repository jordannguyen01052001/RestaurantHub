# RestaurantHub

Multi-tenant restaurant management platform — order management, menu management, payments (QR/cash), and reporting.

**Tech Stack:** Next.js (App Router, static export) + Firebase (Firestore, Auth, Hosting)

## Status

All 15 planned tasks are complete: authentication, table/order/menu data models, order
creation and cart, checkout/payments, dashboard, menu management, inventory (availability
toggle stub), reports, and Firebase Hosting deployment wiring.

Design spec: `docs/superpowers/specs/2026-07-04-restauranthub-design.md`

## Getting Started

```bash
npm install
cp .env.example .env.local   # fill in your Firebase project credentials
npm run dev
```

### Optional: dish image uploads via Cloudinary

Dish forms (Menu Management) have an "Image URL" field that works standalone — paste a link
to any publicly hosted image. Additionally, an "Upload" button appears when Cloudinary is
configured, letting you upload a file directly from your device (free tier, no backend/API
secret required):

1. Sign up at [cloudinary.com](https://cloudinary.com) (free tier).
2. Dashboard → copy your **Cloud Name**.
3. Settings → Upload → Upload presets → **Add upload preset** → set **Signing Mode** to
   **Unsigned** → save, and copy the preset name.
4. Add both to `.env.local`:
   ```
   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your-cloud-name
   NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=your-preset-name
   ```
5. Restart `npm run dev`. The "Upload" button appears next to the Image URL field; uploading
   a file fills the URL field with the resulting Cloudinary-hosted image link.

Leave these two vars blank to skip Cloudinary entirely — the URL field still works on its own.

## Scripts

- `npm run dev` — start the Next.js dev server
- `npm run build` — build a static export into `out/` (see "Deployment" below)
- `npm run start` — run `next start` (server mode; not used for the static-export deploy path)
- `npm run lint` — run ESLint
- `npm run deploy` — build and deploy the static site to Firebase Hosting
- `npm run firebase:rules` — deploy only Firestore security rules

## Deployment

This app builds as a fully static export (`output: 'export'` in `next.config.ts`) served by
Firebase Hosting from the `out/` directory (`firebase.json`). The app is 100% client-side —
all data comes from the Firebase client SDK (Auth + Firestore) — so no Next.js server is
required at runtime.

Prerequisites:

```bash
npm install -g firebase-tools
firebase login
firebase use --add   # select/link your Firebase project
```

Then:

```bash
npm run deploy
```

**Known limitation — dynamic routes:** `dashboard/menu/[id]` and `dashboard/orders/[id]` fetch
their data client-side by id at runtime, so their id is not known at build time.
`generateStaticParams` returns a single placeholder entry (`{ id: 'placeholder' }`) for both routes
(a static export requires at least one entry per dynamic segment), and Firebase Hosting's catch-all
rewrite (`** -> /index.html`) serves the app shell for any URL without a pre-rendered file.
Client-side navigation to these routes (the normal in-app flow) works fully. A hard refresh or
direct link to a specific `/dashboard/menu/<id>` or `/dashboard/orders/<id>` URL will load the
app shell rather than a pre-rendered page for that id; the Next.js client router then takes over
and renders the correct route from the current URL. This is a standard tradeoff for statically
exported Next.js apps with fully dynamic, client-fetched detail routes.

See `FIRESTORE_RULES.md` for a critical note on Firebase custom claims required before
Firestore rules will permit any reads/writes.

## Folders

- `src/app/` — Next.js App Router routes
- `src/components/` — UI components
- `src/lib/` — Firebase client setup, hooks, auth, and Firestore data access
- `ui-designs/` — UI mockups/exports from Stitch
