import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth, firestore } from './firebase';
import { setDoc, doc, Timestamp } from 'firebase/firestore';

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
