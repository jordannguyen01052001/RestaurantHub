// One-off script: run manually with `node scripts/set-staff-claims.js <uid> <restaurantId> <role>`
// Not part of the app. Requires a Firebase Admin SDK service account key in the project root.
//
// The "Add Staff" flow in Settings → Team creates the Auth account and the Firestore
// restaurants/{restaurantId}/users/{uid} document client-side, but cannot set Firebase Auth
// custom claims (restaurantId/role) — that requires the Admin SDK. Until the account has
// these claims, the Firestore security rules deny it access to its own restaurant's data
// (same bootstrap limitation documented in FIRESTORE_RULES.md). Run this once per new staff
// account — the exact command (with uid/restaurantId/role filled in) is shown on-screen
// right after creating the account in Settings → Team.

const admin = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const fs = require('fs');
const path = require('path');

const [, , uid, restaurantId, role] = process.argv;

if (!uid || !restaurantId || !role) {
  console.error('Usage: node scripts/set-staff-claims.js <uid> <restaurantId> <role>');
  process.exit(1);
}

if (!['admin', 'manager', 'employee'].includes(role)) {
  console.error(`Invalid role "${role}" — must be one of: admin, manager, employee`);
  process.exit(1);
}

const keyFiles = fs
  .readdirSync(path.join(__dirname, '..'))
  .filter((f) => f.endsWith('.json') && f.includes('firebase-adminsdk'));

if (keyFiles.length !== 1) {
  console.error(
    `Expected exactly one *firebase-adminsdk*.json file in the project root, found ${keyFiles.length}: ${keyFiles.join(', ')}`
  );
  process.exit(1);
}

const serviceAccount = require(path.join(__dirname, '..', keyFiles[0]));

admin.initializeApp({
  credential: admin.cert(serviceAccount),
});

async function main() {
  const auth = getAuth();
  await auth.setCustomUserClaims(uid, { restaurantId, role });
  console.log(`Set custom claims on ${uid}: restaurantId=${restaurantId}, role=${role}`);
  console.log('\nDone. The staff member can now log in with their username and password.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
