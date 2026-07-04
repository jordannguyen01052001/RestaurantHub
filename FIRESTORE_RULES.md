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

This is a known, deliberate MVP-scope limitation: a Cloud Function trigger that automatically
sets custom claims on signup (e.g. on user-document creation, or via a callable function) is
planned for **Phase 2** and is intentionally out of scope for the current app. Building that
Cloud Function is not part of this fix.

### Manual workaround (local development / bootstrapping)

Until the Phase 2 Cloud Function exists, after any user signs up (or a staff account is
created) you must manually set their custom claims out-of-band using the Firebase Admin
SDK — this must run in a trusted server environment (a local Node script, a one-off admin
script, or Cloud Shell), **never** in the client app, since the Admin SDK requires a service
account key (`*firebase-adminsdk*.json`, gitignored — see Project Settings → Service accounts
→ Generate new private key).

- **New restaurant + founding admin** (via the Sign Up page): `node scripts/bootstrap-admin.js
  <email> <restaurantName> <displayName>` — creates the restaurant + admin user Firestore
  docs and sets custom claims in one step.
- **New staff account** (via Settings → Team → Add Staff, username/password only — see
  `src/lib/username-auth.ts`): the account and its Firestore user doc are already created by
  the in-app flow; you only need `node scripts/set-staff-claims.js <uid> <restaurantId> <role>`
  to activate it. The exact command is shown on-screen right after adding the staff member.

After running either script, the user must sign out and back in (or force-refresh their ID
token) so the new claims are reflected in `request.auth.token`.

### Editing or removing a staff account

The same token-vs-Firestore-document gap applies in reverse: **deleting or editing a staff
member's Firestore document in Settings → Team does not, by itself, change what that account
can actually do** — permissions are still driven entirely by the custom claims already on
their token, independent of whether the Firestore document exists or what it says.

- **Changing a staff member's role**: updating the Firestore document alone has no effect on
  their real permissions until you re-run `node scripts/set-staff-claims.js <uid>
  <restaurantId> <newRole>` (shown on-screen after saving the edit) and the staff member
  signs in again.
- **Removing a staff member**: deleting their Firestore document does **not** revoke access —
  their existing token keeps working under the old claims until you run `node
  scripts/deactivate-staff.js <uid>` (shown on-screen after deleting), which disables the
  Firebase Auth account and clears its custom claims.
