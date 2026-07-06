# Onboarding a New Restaurant Customer

This is the step-by-step runbook for bringing a new paying restaurant onto RestaurantHub.
This app is **agency-style**: one shared Firebase project + one Vercel deployment serves
every customer restaurant (data is isolated per restaurant via `restaurantId`), and each new
customer is onboarded manually by you, the operator — there is no self-serve signup-and-pay
flow. Budget about 15–20 minutes per new customer once you've done this a couple of times.

## Prerequisites (one-time, already done for this project)

- [ ] Firebase Admin SDK service account key JSON present in the project root (the file named
  like `restauranthub-<project>-firebase-adminsdk-<id>.json`). This is what
  `scripts/bootstrap-admin.js`, `scripts/set-staff-claims.js`, and `scripts/deactivate-staff.js`
  all use.
- [ ] `.env.local` filled in (Firebase web config + optionally Cloudinary + the
  `FIREBASE_ADMIN_*` server secrets for `/api/activate-staff`/`/api/delete-staff` — see
  `README.md`).
- [ ] Firestore security rules and composite indexes deployed:
  `npx firebase deploy --only firestore:rules,firestore:indexes`.
- [ ] `npm run dev` (or your production deployment) reachable.

## Step 1: Customer signs up

Have the customer (or you, on their behalf) go to `/signup` and fill in: restaurant name,
their name, email, password.

**Expected behavior — this looks like an error but isn't:** the Sign Up form will show an
error message after submitting. This is normal and confirmed (see "Why the error is
expected" below) — the Firebase Auth account **is** created successfully; only the
Firestore document writes that immediately follow are denied by design, because a brand-new
account has no custom claims yet (see `FIRESTORE_RULES.md`). Note the email they signed up
with — you need it for Step 2.

### Why the error is expected

`registerUser()` (`src/lib/auth.ts`) creates the Firebase Auth account, then tries to write
the `restaurants/{id}` and `restaurants/{id}/users/{uid}` documents directly from the
browser. Firestore's rules require the request's ID token to already carry
`restaurantId`/`role` custom claims for that restaurant — which don't exist yet for a
brand-new signup. This was verified directly against the live Firestore project: the writes
fail with `permission-denied`, confirming the Auth account is the only thing that gets
created at this step. This is a known, accepted limitation (see `FIRESTORE_RULES.md`'s
"Bootstrapping the founding admin" section) — not a bug to fix, just something to warn the
customer about ("you'll see an error, that's expected, I'll finish setup on my end").

## Step 2: Bootstrap the restaurant + founding admin

From the project root, run:

```bash
node scripts/bootstrap-admin.js <email> "<restaurant-name>" "<owner-display-name>"
```

Example:

```bash
node scripts/bootstrap-admin.js chu.nha.hang@example.com "Nhà Hàng ABC" "Nguyễn Văn A"
```

This creates the `restaurants/{id}` and `restaurants/{id}/users/{uid}` Firestore documents and
sets the Auth custom claims (`restaurantId`, `role: 'admin'`) in one step. It prints the new
`restaurantId` — note it down for your own records (not needed by the customer).

**If it fails with "Expected exactly one *firebase-adminsdk*.json file":** there's more than
one (or zero) service-account JSON in the project root — clean that up first.

**If it fails with a Firebase Auth "user not found" error:** the customer's Step 1 signup
didn't actually complete (the Auth account creation itself failed, not just the expected
Firestore write). Ask them to retry Sign Up, or create the Auth user directly via the
Firebase Console → Authentication → Add user.

## Step 3: Have the customer log back in

Tell the customer to log out and back in (or hard-refresh if still on the error page) at
`/login`. Their new ID token will now include the custom claims from Step 2, and the app will
load normally with their restaurant's (currently empty) dashboard.

## Step 4: Configure payment (VietQR bank account)

Have the admin (or you, on their behalf) go to **Settings** and fill in the "Tài khoản nhận
tiền" section: select their bank, enter their account number and account holder name, save.
This is what makes the QR code shown during checkout a real, scannable bank-transfer code —
skip this and staff will see a "chưa cấu hình tài khoản nhận tiền" message instead of a QR
when trying to collect payment via QR (Cash still works either way).

## Step 5 (optional): Cloudinary for dish image uploads

If the customer wants to upload dish photos directly from the Menu page instead of pasting
image URLs, set up a free Cloudinary account and add
`NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`/`NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` to the deployment's
environment variables (see `README.md`'s "Optional: dish image uploads via Cloudinary"
section for the exact steps). This is shared across all customers on this deployment, not
per-restaurant — set it up once, not per onboarding.

## Step 6: Add additional staff

The founding admin can add more staff themselves from **Team**, no developer involvement
needed in the common case — creating a staff account there automatically calls
`/api/activate-staff` to set their custom claims immediately.

**Fallback, if that automatic call fails** (e.g. `FIREBASE_ADMIN_*` env vars aren't
configured on this deployment): the Team page will show the exact fallback command on-screen
after creating the account. Run it yourself:

```bash
node scripts/set-staff-claims.js <uid> <restaurantId> <role>
```

`<role>` is one of `admin`, `manager`, `employee`.

## Removing a staff member

Deleting a staff member's Firestore document from the Team page does **not** revoke their
access on its own — Firestore rules check custom claims, which persist independently of the
Firestore document. The Team page's delete action calls `/api/delete-staff` (Admin SDK,
deletes both the document and the Auth account) automatically in the common case.

**Fallback, if that fails:**

```bash
node scripts/deactivate-staff.js <uid>
```

This disables the Auth account and clears its custom claims, so even an already-issued,
unexpired ID token loses access on its next refresh.

## Handoff checklist

Before telling the customer they're fully set up, confirm:

- [ ] Founding admin can log in and see an empty (not error-state) dashboard.
- [ ] Bank account is configured in Settings (Step 4), or you've explicitly told them cash-only
  for now.
- [ ] At least one table is created (Tables page) if they take dine-in orders.
- [ ] Menu has at least a few real dishes entered (or bulk-imported via the Menu page's
  "Import Excel" button — see `README.md`).
- [ ] You've told them what to expect that looks like an error but isn't (Step 1) in case
  they ever re-invite a co-owner through Sign Up instead of Team (don't do this — Sign Up is
  only for the very first admin of a brand-new restaurant; every subsequent staff member,
  including a second admin, should be added via **Team**, not Sign Up, since Sign Up always
  creates a brand-new, separate restaurant).

## Reference: what each script does

| Script | When to run it | What it does |
|---|---|---|
| `scripts/bootstrap-admin.js <email> <name> <displayName>` | Once per new restaurant, right after their founding admin signs up | Creates the restaurant + admin user Firestore docs, sets Auth custom claims |
| `scripts/set-staff-claims.js <uid> <restaurantId> <role>` | Only if `/api/activate-staff` fails when adding staff via Team | Sets Auth custom claims for one staff account |
| `scripts/deactivate-staff.js <uid>` | Only if `/api/delete-staff` fails when removing staff via Team | Disables the Auth account and clears its custom claims |
| `scripts/push-vercel-env.js` | Once, when setting up a new deployment environment | Pushes all vars from `.env.local` to Vercel's Production/Preview/Development environments |

## Troubleshooting

**"Missing or insufficient permissions" anywhere in the app after Step 3:** the customer's ID
token is stale — have them fully log out and back in (not just refresh) so a fresh token
with the custom claims is issued.

**Reports/Excel export seem to be missing older transactions:** shouldn't happen — as of
`docs/superpowers/plans/2026-07-06-fix-100-order-cap.md`, revenue reporting and export read
from a dedicated, effectively-unbounded (5000-order) paid-order history query, separate from
the 100-most-recent cap used by the live order-taking screens. If you still see this, check
that the Firestore composite index (`status` + `paidAt` on `orders`) shows "Enabled" (not
"Building" or missing) in the Firebase console → Firestore → Indexes.
