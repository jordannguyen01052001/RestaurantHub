import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminFirestore } from '@/lib/firebase-admin';

// Automates the manual `node scripts/deactivate-staff.js <uid>` step: called by the client
// when an admin removes a staff member from Settings/Team. Runs server-side only, using
// the Admin SDK to fully delete both the Firestore user document AND the Firebase Auth
// account (not just disable it) — a genuinely permanent removal, unlike the Firestore-only
// delete a client can perform on its own (which never revoked custom-claims-based access).
export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const idToken = authHeader?.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;
    if (!idToken) {
      return NextResponse.json({ error: 'Missing Authorization header' }, { status: 401 });
    }

    const { uid, restaurantId } = await request.json();
    if (!uid || !restaurantId) {
      return NextResponse.json({ error: 'uid and restaurantId are required' }, { status: 400 });
    }

    const adminAuth = getAdminAuth();
    const decoded = await adminAuth.verifyIdToken(idToken);

    // Only an admin of THIS SAME restaurant may delete accounts from it.
    if (decoded.role !== 'admin' || decoded.restaurantId !== restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // An admin can't delete their own account through this endpoint (avoids a self-lockout
    // with no other admin able to fix it).
    if (decoded.uid === uid) {
      return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 });
    }

    const db = getAdminFirestore();
    const userDocRef = db.doc(`restaurants/${restaurantId}/users/${uid}`);
    const userDoc = await userDocRef.get();
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'User document not found for this restaurant' }, { status: 404 });
    }

    await userDocRef.delete();
    await adminAuth.deleteUser(uid);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('delete-staff failed:', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 });
  }
}
