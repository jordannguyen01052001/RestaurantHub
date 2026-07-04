# Firestore Security Rules Deployment

## Deploy

```bash
firebase deploy --only firestore:rules
```

## Custom Claims

New users default to `role: 'admin'` on their own restaurant at signup (see `src/lib/auth.ts`).
Additional staff accounts (manager/employee) require an admin to set custom claims via
Firebase Admin SDK (Cloud Function, Phase 2) — until then, create additional users manually
through the Firebase console and set claims with:

```javascript
admin.auth().setCustomUserClaims(uid, { restaurantId: 'rest_123', role: 'employee' });
```
