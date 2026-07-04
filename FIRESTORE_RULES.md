# Firestore Security Rules Deployment

## Deploy

```bash
firebase deploy --only firestore:rules
```

## Custom Claims

**Critical: no user — including the very first/founding admin of a restaurant — can read or
write any data under these rules until custom claims are set on their Firebase Auth ID token.**

`firestore.rules`'s `getUserRole()` / `getUserRestaurantId()` helpers read
`request.auth.token.role` / `request.auth.token.restaurantId` — i.e. Firebase Auth **custom
claims** on the token — not the Firestore user document. `registerUser()` in `src/lib/auth.ts`
only writes `role` / `restaurantId` into the `restaurants/{id}/users/{uid}` Firestore document;
it runs client-side and has no access to the Firebase Admin SDK, so it never sets custom claims.

Consequence: immediately after a user signs up (admin or otherwise), their token has no
`role` / `restaurantId` claims, so `getUserRestaurantId() == restaurantId` evaluates to
`null == restaurantId` → `false`, and every rule in this file denies them — for their own
restaurant, as the founding admin, on their very first login. This affects **all** users, not
just secondary staff accounts. The rules fail closed (deny, never over-grant), so this is a
functionality/deployment gap, not a security hole.

**For staff accounts (Team page), this is automated** by `src/app/api/activate-staff/route.ts`
— a Vercel-hosted serverless API route running the Admin SDK server-side, called
automatically right after Team creates or edits a staff account (see "Automated staff
activation" in `README.md`). **For the very first founding admin** (created via the Sign Up
page, before any restaurant/API infrastructure exists yet), and as a fallback if the API
route is unreachable (missing env vars, not yet deployed), a manual script remains available.

### Bootstrapping the founding admin

`node scripts/bootstrap-admin.js <email> <restaurantName> <displayName>` — run once per new
restaurant, immediately after that restaurant's first admin signs up. Creates the restaurant
+ admin user Firestore docs and sets custom claims in one step. This step is NOT automated
by the API route (there's no restaurant/admin to authenticate the request against yet), so it
remains a manual, developer-run step — this app is intended for a small number of
platform-operator-onboarded restaurants (per the design spec), not self-serve signup at scale.

### Staff accounts (Team page) — automated, with manual fallback

- **Adding a staff member**: the Team page calls `/api/activate-staff` automatically right
  after creating the account. If that succeeds, the account can log in immediately — no
  further action needed. If the API route isn't reachable (e.g. `FIREBASE_ADMIN_*` env vars
  aren't configured, or you're testing against a deployment that predates this route), the
  UI falls back to showing `node scripts/set-staff-claims.js <uid> <restaurantId> <role>` to
  run manually.
- **Changing a staff member's role**: same automatic-with-fallback behavior — editing a
  member's role in Team re-calls the API route with the new role.
- **Removing a staff member**: automated by `src/app/api/delete-staff/route.ts`, called right
  after the admin confirms removal in Team. Unlike a client-side Firestore delete (which never
  revoked the account's actual access, since claims live on the token independently of the
  document), this route uses the Admin SDK to delete BOTH the Firestore document AND the
  Firebase Auth account outright — a genuine permanent removal, not just a deactivation. If
  the route is unreachable, the UI falls back to a Firestore-only delete client-side and shows
  `node scripts/deactivate-staff.js <uid>` to run manually (disables the Auth account and
  clears its claims, without fully deleting it).

After any claims change (automated or manual), the affected user must sign out and back in
(or force-refresh their ID token) for `request.auth.token` to reflect the new claims.
