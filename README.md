# RestaurantHub

Multi-tenant restaurant management platform — order management, menu management, payments (QR/cash), and reporting.

**Tech Stack:** Next.js (App Router) + Firebase (Firestore, Auth) + Vercel (hosting + serverless API)

## Status

All 15 planned tasks are complete: authentication, table/order/menu data models, order
creation and cart, checkout/payments, dashboard, menu management, inventory (availability
toggle stub), reports, Team/staff management with automated activation, and Vercel deployment.

Design spec: `docs/superpowers/specs/2026-07-04-restauranthub-design.md`

Onboarding a new restaurant customer? See `docs/onboarding-runbook.md`.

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

### Automated staff activation (`/api/activate-staff`)

Adding a staff account (Team page) or changing someone's role requires setting Firebase Auth
custom claims — an operation only the Admin SDK can perform (see "Custom Claims" in
`FIRESTORE_RULES.md`). Rather than requiring a human to run a CLI script every time, the app
calls a server-side API route (`src/app/api/activate-staff/route.ts`) that does this
automatically, using Admin SDK credentials supplied as environment variables (never exposed
to the client, never committed to git):

```
FIREBASE_ADMIN_PROJECT_ID=restauranthub-ac604
FIREBASE_ADMIN_CLIENT_EMAIL=firebase-adminsdk-xxxxx@restauranthub-ac604.iam.gserviceaccount.com
FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

These three values come from the same service account JSON you download via **Firebase
Console → Project Settings → Service accounts → Generate new private key** (the file used by
`scripts/*.js`). Copy `project_id` → `FIREBASE_ADMIN_PROJECT_ID`, `client_email` →
`FIREBASE_ADMIN_CLIENT_EMAIL`, and `private_key` → `FIREBASE_ADMIN_PRIVATE_KEY` (keep the
`\n` sequences literal — most env var UIs, including Vercel's, handle a pasted multi-line
value fine, but if yours doesn't, keep the escaped `\n` form; the app un-escapes it at runtime).

Add these to `.env.local` for local testing and to your Vercel project's Environment
Variables for production (see Deployment below). If they're missing or wrong, the API route
fails gracefully — the app falls back to showing the manual
`node scripts/set-staff-claims.js ...` / `node scripts/deactivate-staff.js ...` command
instead of silently doing nothing.

## Scripts

- `npm run dev` — start the Next.js dev server
- `npm run build` — production build (`next build`)
- `npm run start` — run the production server locally (`next start`)
- `npm run lint` — run ESLint
- `npm run firebase:rules` — deploy only Firestore security rules

## Deployment

The app deploys to **Vercel** as a normal Next.js app (server-rendered where needed, static
where possible) — this is what allows `/api/activate-staff` to run at all; a static-export
deployment (e.g. Firebase Hosting) cannot serve API routes.

1. Push this repo to GitHub (already done — `github.com/nhan01052001/RestaurantHub`).
2. In the [Vercel dashboard](https://vercel.com), **Add New Project** → import this repo.
3. Add environment variables in the Vercel project settings (Settings → Environment
   Variables) — all of `.env.local`'s keys:
   - `NEXT_PUBLIC_FIREBASE_*` (6 keys, from Firebase Console → Project Settings → General)
   - `NEXT_PUBLIC_CLOUDINARY_*` (2 keys, optional — see above)
   - `FIREBASE_ADMIN_*` (3 keys, see "Automated staff activation" above) — **do not** prefix
     these with `NEXT_PUBLIC_`, that would expose the service account key to every visitor's
     browser.
4. Deploy. Vercel rebuilds automatically on every push to `main`.

Firestore security rules are deployed separately (they're not part of the Next.js app):

```bash
npm install -g firebase-tools
firebase login
firebase use --add   # select/link your Firebase project
npm run firebase:rules
```

See `FIRESTORE_RULES.md` for a critical note on Firebase custom claims required before
Firestore rules will permit any reads/writes, and how `/api/activate-staff` automates that
step.

## Folders

- `src/app/` — Next.js App Router routes
- `src/components/` — UI components
- `src/lib/` — Firebase client setup, hooks, auth, and Firestore data access
- `ui-designs/` — UI mockups/exports from Stitch
