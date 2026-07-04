import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth, firestore, getSecondaryAuth } from './firebase';
import { setDoc, doc, Timestamp } from 'firebase/firestore';
import { usernameToEmail } from './username-auth';
import { UserRole } from './types';

export async function registerUser(
  email: string,
  password: string,
  displayName: string,
  restaurantName: string
): Promise<{ uid: string; restaurantId: string }> {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;
  const restaurantId = `rest_${Date.now()}`;

  await setDoc(doc(firestore, 'restaurants', restaurantId), {
    id: restaurantId,
    name: restaurantName,
    owner: user.uid,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    settings: { currency: 'VND', timezone: 'Asia/Ho_Chi_Minh', language: 'vi' },
  });

  await setDoc(doc(firestore, 'restaurants', restaurantId, 'users', user.uid), {
    id: user.uid,
    restaurantId,
    email: user.email,
    displayName,
    role: 'admin',
    createdAt: Timestamp.now(),
    status: 'active',
  });

  return { uid: user.uid, restaurantId };
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

// Calls /api/activate-staff (a Next.js Route Handler running server-side, e.g. on Vercel)
// to set custom claims automatically — the same operation `scripts/set-staff-claims.js`
// performs manually via the Admin SDK, just triggered by the app instead of a human
// running a command. Returns false (rather than throwing) if the call fails for any
// reason — e.g. the API route isn't deployed yet (a static-export-only deployment, or
// local dev without the FIREBASE_ADMIN_* env vars configured) — so callers can fall back
// to showing the manual activation command.
export async function activateStaff(uid: string, restaurantId: string, role: UserRole): Promise<boolean> {
  try {
    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) return false;

    const response = await fetch('/api/activate-staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ uid, restaurantId, role }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

// Creates a staff account (username/password, no email) without disturbing the
// calling admin's own session — uses a second, isolated Firebase app instance so the
// browser doesn't get signed into the newly created account instead of the admin.
// The new user's Firestore doc is written via the ADMIN's session (primary `firestore`
// client, authenticated as the calling admin, permitted by the `users` collection rule).
// Attempts to activate the account immediately via activateStaff(); if that fails
// (API route not available), the caller should fall back to showing the manual
// `scripts/set-staff-claims.js` command (same bootstrap limitation documented in
// FIRESTORE_RULES.md).
export async function createStaffAccount(
  username: string,
  password: string,
  displayName: string,
  role: UserRole,
  restaurantId: string
): Promise<{ uid: string; activated: boolean }> {
  const secondaryAuth = getSecondaryAuth();
  const email = usernameToEmail(username);

  const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
  const uid = userCredential.user.uid;

  // Sign the secondary app's session out immediately — we only needed it to mint the
  // account; nothing else in the app uses this secondary auth instance.
  await signOut(secondaryAuth);

  await setDoc(doc(firestore, 'restaurants', restaurantId, 'users', uid), {
    id: uid,
    restaurantId,
    email,
    displayName,
    role,
    createdAt: Timestamp.now(),
    status: 'active',
  });

  const activated = await activateStaff(uid, restaurantId, role);

  return { uid, activated };
}

// Calls /api/delete-staff to fully delete a staff member: both their Firestore document
// AND their Firebase Auth account (not just disable it), via the Admin SDK server-side.
// Returns false (rather than throwing) if the call fails — e.g. the API route isn't
// deployed/configured yet — so callers can fall back to deleting only the Firestore
// document client-side and showing the manual `scripts/deactivate-staff.js` command.
export async function deleteStaffAccount(uid: string, restaurantId: string): Promise<boolean> {
  try {
    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) return false;

    const response = await fetch('/api/delete-staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ uid, restaurantId }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
