// One-off bootstrap script: run manually with `node scripts/bootstrap-admin.js <email> <restaurantName> <displayName>`
// Not part of the app. Requires a Firebase Admin SDK service account key in the project root.
// Fixes the chicken-and-egg gap documented in FIRESTORE_RULES.md: creates the Firestore
// restaurant + admin user documents (which the client can't do before custom claims exist)
// and sets custom claims on the existing Auth user, all via the Admin SDK (bypasses rules).

const admin = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const fs = require('fs');
const path = require('path');

const [, , email, restaurantName, displayName] = process.argv;

if (!email || !restaurantName || !displayName) {
  console.error('Usage: node scripts/bootstrap-admin.js <email> <restaurantName> <displayName>');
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
  const db = getFirestore();

  const userRecord = await auth.getUserByEmail(email);
  const uid = userRecord.uid;
  console.log(`Found existing Auth user: ${uid} (${email})`);

  const restaurantId = `rest_${Date.now()}`;
  const now = Timestamp.now();

  await db.doc(`restaurants/${restaurantId}`).set({
    id: restaurantId,
    name: restaurantName,
    owner: uid,
    createdAt: now,
    updatedAt: now,
    settings: { currency: 'VND', timezone: 'Asia/Ho_Chi_Minh', language: 'vi' },
  });
  console.log(`Created restaurant doc: restaurants/${restaurantId}`);

  await db.doc(`restaurants/${restaurantId}/users/${uid}`).set({
    id: uid,
    restaurantId,
    email,
    displayName,
    role: 'admin',
    createdAt: now,
    status: 'active',
  });
  console.log(`Created user doc: restaurants/${restaurantId}/users/${uid}`);

  await auth.setCustomUserClaims(uid, { restaurantId, role: 'admin' });
  console.log(`Set custom claims on ${uid}: restaurantId=${restaurantId}, role=admin`);

  console.log('\nDone. Log out and back in (or hard-refresh) in the app so the new ID token includes these claims.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
