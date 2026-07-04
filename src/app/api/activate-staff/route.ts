import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminFirestore } from '@/lib/firebase-admin';

const VALID_ROLES = ['admin', 'manager', 'employee'];

// Automates the manual `node scripts/set-staff-claims.js <uid> <restaurantId> <role>` step:
// called by the client right after Settings/Team creates a staff account's Auth user +
// Firestore doc. Runs server-side only (this file never ships to the client bundle),
// using the Firebase Admin SDK to set custom claims — the same operation the CLI script
// performs, just triggered automatically instead of by a human running a command.
export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const idToken = authHeader?.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;
    if (!idToken) {
      return NextResponse.json({ error: 'Missing Authorization header' }, { status: 401 });
    }

    const { uid, restaurantId, role } = await request.json();
    if (!uid || !restaurantId || !VALID_ROLES.includes(role)) {
      return NextResponse.json({ error: 'uid, restaurantId, and a valid role are required' }, { status: 400 });
    }

    const adminAuth = getAdminAuth();
    const decoded = await adminAuth.verifyIdToken(idToken);

    // Only an admin of THIS SAME restaurant may activate accounts for it — prevents an
    // admin of one restaurant from granting claims to a user in a different restaurant.
    if (decoded.role !== 'admin' || decoded.restaurantId !== restaurantId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Defense in depth: confirm the target uid actually has a Firestore user doc under
    // this restaurant before granting it claims for that restaurant.
    const userDoc = await getAdminFirestore().doc(`restaurants/${restaurantId}/users/${uid}`).get();
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'User document not found for this restaurant' }, { status: 404 });
    }

    await adminAuth.setCustomUserClaims(uid, { restaurantId, role });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('activate-staff failed:', err);
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 });
  }
}
