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

Until the Phase 2 Cloud Function exists, after any user signs up you must manually set their
custom claims out-of-band using the Firebase Admin SDK — this must run in a trusted server
environment (a local Node script, a one-off admin script, or Cloud Shell), **never** in the
client app, since the Admin SDK requires a service account key.

```javascript
// scripts/set-claims.js — run manually with `node scripts/set-claims.js`, not part of the app
const admin = require('firebase-admin');
admin.initializeApp({
  credential: admin.credential.cert(require('./serviceAccountKey.json')),
});

async function setClaims(uid, restaurantId, role) {
  await admin.auth().setCustomUserClaims(uid, { restaurantId, role });
  console.log(`Set claims for ${uid}: restaurantId=${restaurantId}, role=${role}`);
}

// Run once per user immediately after they sign up (admin or staff):
setClaims('uid_from_signup', 'rest_123', 'admin');
```

After running this, the user must sign out and back in (or force-refresh their ID token) so the
new claims are reflected in `request.auth.token`.
