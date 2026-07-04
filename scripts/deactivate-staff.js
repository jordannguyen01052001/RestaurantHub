// One-off script: run manually with `node scripts/deactivate-staff.js <uid>`
// Not part of the app. Requires a Firebase Admin SDK service account key in the project root.
//
// Deleting a staff member's Firestore document in Settings → Team does NOT revoke their
// actual access — Firestore security rules read restaurantId/role from the Auth token's
// CUSTOM CLAIMS, which persist independently of the Firestore document until explicitly
// cleared. This script fully deactivates the account: disables it in Firebase Auth (blocks
// any future sign-in) and clears its custom claims (so even an already-issued, unexpired ID
// token loses restaurantId/role on its next refresh). Run this immediately after removing a
// staff member from the Team list.

const admin = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const fs = require('fs');
const path = require('path');

const [, , uid] = process.argv;

if (!uid) {
  console.error('Usage: node scripts/deactivate-staff.js <uid>');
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
  await auth.setCustomUserClaims(uid, null);
  await auth.updateUser(uid, { disabled: true });
  console.log(`Deactivated ${uid}: custom claims cleared, account disabled.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
