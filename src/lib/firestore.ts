import {
  collection, query, where, getDocs, getDoc, addDoc, updateDoc, deleteDoc, doc,
  onSnapshot, Timestamp, orderBy, limit, writeBatch, deleteField,
} from 'firebase/firestore';
import { firestore } from './firebase';
import { Order, MenuItem, RestaurantTable, RestaurantUser, AppNotification, NotificationType, Restaurant } from './types';

function toOrder(id: string, data: any): Order {
  return {
    id,
    ...data,
    createdAt: data.createdAt?.toDate?.() || new Date(),
    updatedAt: data.updatedAt?.toDate?.() || new Date(),
    paidAt: data.paidAt?.toDate?.() || null,
  } as Order;
}

// --- Notifications ---

export async function createNotification(
  restaurantId: string,
  type: NotificationType,
  message: string,
  createdBy: string,
  orderId: string | null = null
): Promise<void> {
  await addDoc(collection(firestore, 'restaurants', restaurantId, 'notifications'), {
    restaurantId,
    type,
    message,
    orderId,
    createdAt: Timestamp.now(),
    createdBy,
    read: false,
  });
}

export function subscribeToNotifications(
  restaurantId: string,
  callback: (notifications: AppNotification[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(
    collection(firestore, 'restaurants', restaurantId, 'notifications'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      callback(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
          createdAt: d.data().createdAt?.toDate?.() || new Date(),
        })) as AppNotification[]
      );
    },
    (error) => {
      console.error('subscribeToNotifications failed:', error);
      onError?.(error);
    }
  );
}

export async function markNotificationRead(restaurantId: string, notificationId: string): Promise<void> {
  await updateDoc(doc(firestore, 'restaurants', restaurantId, 'notifications', notificationId), {
    read: true,
  });
}

// --- Orders ---

export async function createOrder(
  restaurantId: string,
  userId: string,
  items: Order['items'],
  totalAmount: number,
  orderType: Order['orderType'],
  tableId: string | null,
  tableLabel: string | null,
  tableIds: string[] | null,
  notes?: string,
  guestCount?: number,
  subtotal?: number,
  taxAmount?: number
): Promise<string> {
  const docRef = await addDoc(collection(firestore, 'restaurants', restaurantId, 'orders'), {
    restaurantId,
    tableId,
    tableLabel,
    tableIds,
    orderType,
    createdBy: userId,
    createdAt: Timestamp.now(),
    items,
    status: 'pending',
    totalAmount,
    paymentMethod: null,
    paidAt: null,
    paidBy: null,
    notes: notes || null,
    guestCount: guestCount ?? null,
    subtotal: subtotal ?? null,
    taxAmount: taxAmount ?? null,
    updatedAt: Timestamp.now(),
    updatedBy: userId,
  });

  const idsToOccupy = tableIds ?? (tableId ? [tableId] : []);
  for (const id of idsToOccupy) {
    const tableRef = doc(firestore, 'restaurants', restaurantId, 'tables', id);
    const tableSnap = await getDoc(tableRef);
    const wasAlreadyOccupied = tableSnap.data()?.status === 'occupied';
    await updateDoc(tableRef, {
      status: 'occupied',
      currentOrderId: docRef.id,
      updatedAt: Timestamp.now(),
      ...(wasAlreadyOccupied ? {} : { occupiedSince: Timestamp.now() }),
    });
  }

  await createNotification(
    restaurantId,
    'new_order',
    `New order${tableLabel ? ` for ${tableLabel}` : ' (takeout)'} — ${totalAmount.toLocaleString()}đ`,
    userId,
    docRef.id
  );

  return docRef.id;
}

export async function updateOrderStatus(
  restaurantId: string,
  orderId: string,
  status: Order['status'],
  userId: string
): Promise<void> {
  await updateDoc(doc(firestore, 'restaurants', restaurantId, 'orders', orderId), {
    status,
    updatedAt: Timestamp.now(),
    updatedBy: userId,
  });

  if (status === 'ready') {
    await createNotification(
      restaurantId,
      'order_ready',
      `Order #${orderId.slice(-6).toUpperCase()} is ready for payment`,
      userId,
      orderId
    );
  }
}

export async function updateOrderItems(
  restaurantId: string,
  orderId: string,
  items: Order['items'],
  totalAmount: number,
  userId: string,
  subtotal?: number,
  taxAmount?: number
): Promise<void> {
  await updateDoc(doc(firestore, 'restaurants', restaurantId, 'orders', orderId), {
    items,
    totalAmount,
    subtotal: subtotal ?? null,
    taxAmount: taxAmount ?? null,
    updatedAt: Timestamp.now(),
    updatedBy: userId,
  });

  await createNotification(
    restaurantId,
    'order_updated',
    `Order #${orderId.slice(-6).toUpperCase()} updated — ${totalAmount.toLocaleString()}đ`,
    userId,
    orderId
  );
}

export function subscribeToOrders(
  restaurantId: string,
  callback: (orders: Order[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(
    collection(firestore, 'restaurants', restaurantId, 'orders'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      callback(snapshot.docs.map((d) => toOrder(d.id, d.data())));
    },
    (error) => {
      console.error('subscribeToOrders failed:', error);
      onError?.(error);
    }
  );
}

export function subscribeToPaidOrders(
  restaurantId: string,
  callback: (orders: Order[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(
    collection(firestore, 'restaurants', restaurantId, 'orders'),
    where('status', '==', 'paid'),
    orderBy('paidAt', 'desc'),
    limit(5000)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      callback(snapshot.docs.map((d) => toOrder(d.id, d.data())));
    },
    (error) => {
      console.error('subscribeToPaidOrders failed:', error);
      onError?.(error);
    }
  );
}

export async function createTransaction(
  restaurantId: string,
  orderId: string,
  amount: number,
  paymentMethod: string,
  userId: string,
  changeAmount?: number
): Promise<string> {
  const docRef = await addDoc(collection(firestore, 'restaurants', restaurantId, 'transactions'), {
    restaurantId,
    orderId,
    paymentMethod,
    amount,
    paidAt: Timestamp.now(),
    paidBy: userId,
    status: 'completed',
    changeAmount: changeAmount ?? null,
  });

  const orderSnap = await getDoc(doc(firestore, 'restaurants', restaurantId, 'orders', orderId));
  const orderData = orderSnap.data();
  const tableIdsToFree: string[] = orderData?.tableIds ?? (orderData?.tableId ? [orderData.tableId] : []);
  for (const id of tableIdsToFree) {
    await updateDoc(doc(firestore, 'restaurants', restaurantId, 'tables', id), {
      status: 'free',
      currentOrderId: null,
      occupiedSince: null,
      groupTableIds: null,
      updatedAt: Timestamp.now(),
    });
  }

  await updateDoc(doc(firestore, 'restaurants', restaurantId, 'orders', orderId), {
    status: 'paid',
    paymentMethod,
    paidAt: Timestamp.now(),
    paidBy: userId,
    updatedAt: Timestamp.now(),
    updatedBy: userId,
  });
  return docRef.id;
}

// --- Menus ---

export async function createMenuItem(
  restaurantId: string,
  name: string,
  category: string,
  price: number,
  description?: string,
  image?: string,
  available: boolean = true
): Promise<string> {
  const docRef = await addDoc(collection(firestore, 'restaurants', restaurantId, 'menus'), {
    restaurantId,
    name,
    category,
    description: description || null,
    price,
    image: image || null,
    available,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return docRef.id;
}

export function subscribeToMenus(
  restaurantId: string,
  callback: (menus: MenuItem[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(collection(firestore, 'restaurants', restaurantId, 'menus'));
  return onSnapshot(
    q,
    (snapshot) => {
      callback(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
          createdAt: d.data().createdAt?.toDate?.() || new Date(),
          updatedAt: d.data().updatedAt?.toDate?.() || new Date(),
        })) as MenuItem[]
      );
    },
    (error) => {
      console.error('subscribeToMenus failed:', error);
      onError?.(error);
    }
  );
}

export async function updateMenuItem(restaurantId: string, menuId: string, updates: Partial<MenuItem>): Promise<void> {
  await updateDoc(doc(firestore, 'restaurants', restaurantId, 'menus', menuId), {
    ...updates,
    updatedAt: Timestamp.now(),
  });
}

// Deletes the Firestore menu document only. Does NOT delete the image from Cloudinary —
// removing a hosted asset requires a signed Admin API call (needs the API secret, which
// can't be exposed client-side), so this is a deliberate scope decision: any Cloudinary
// image stays hosted (orphaned) after its dish is deleted. Acceptable at small scale on
// Cloudinary's free tier; revisit if a backend (e.g. a Cloud Function) is ever added.
export async function deleteMenuItem(restaurantId: string, menuId: string): Promise<void> {
  await deleteDoc(doc(firestore, 'restaurants', restaurantId, 'menus', menuId));
}

// --- Tables ---

export async function createTable(
  restaurantId: string,
  label: string,
  capacity: number,
  section?: string
): Promise<string> {
  const docRef = await addDoc(collection(firestore, 'restaurants', restaurantId, 'tables'), {
    restaurantId,
    label,
    capacity,
    status: 'free',
    currentOrderId: null,
    occupiedSince: null,
    section: section || null,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return docRef.id;
}

// Manual override for staff to fix a table stuck in the wrong state (e.g. a customer left
// without a formal checkout, or historical data from before a bug in the auto-free logic).
export async function updateTableStatus(
  restaurantId: string,
  tableId: string,
  status: RestaurantTable['status']
): Promise<void> {
  await updateDoc(doc(firestore, 'restaurants', restaurantId, 'tables', tableId), {
    status,
    ...(status === 'free' ? { currentOrderId: null, occupiedSince: null, groupTableIds: null } : {}),
    updatedAt: Timestamp.now(),
  });
}

// Merges 2+ tables into one group sharing a single order. Caller (useTables.mergeTables)
// has already validated: none of `tables` is already in another group, and at most one
// has an active order — this function trusts that and just applies the writes atomically.
export async function mergeTables(
  restaurantId: string,
  tables: RestaurantTable[],
  userId: string
): Promise<void> {
  const batch = writeBatch(firestore);
  const tableIds = tables.map((t) => t.id);
  const occupiedTable = tables.find((t) => t.currentOrderId) ?? null;
  const groupLabel = tables.map((t) => t.label).join(' + ');
  const now = Timestamp.now();

  if (occupiedTable?.currentOrderId) {
    const orderRef = doc(firestore, 'restaurants', restaurantId, 'orders', occupiedTable.currentOrderId);
    batch.update(orderRef, {
      tableIds,
      tableLabel: groupLabel,
      updatedAt: now,
      updatedBy: userId,
    });
  }

  for (const table of tables) {
    const tableRef = doc(firestore, 'restaurants', restaurantId, 'tables', table.id);
    batch.update(tableRef, {
      groupTableIds: tableIds,
      status: 'occupied',
      currentOrderId: occupiedTable?.currentOrderId ?? null,
      occupiedSince: occupiedTable?.occupiedSince ? Timestamp.fromDate(occupiedTable.occupiedSince) : now,
      updatedAt: now,
    });
  }

  await batch.commit();
}

// Transfers an active order + occupancy from one table to another. Caller (useTables.transferTable)
// validates: fromTable has no groupTableIds (a merged table must be un-merged before transfer),
// toTable is free and has no groupTableIds — this function trusts that and just applies the writes
// atomically. A transfer always resolves to a single destination table; it does not carry forward
// any merge group.
export async function transferTable(
  restaurantId: string,
  fromTable: RestaurantTable,
  toTable: RestaurantTable,
  userId: string
): Promise<void> {
  const batch = writeBatch(firestore);
  const now = Timestamp.now();

  if (fromTable.currentOrderId) {
    const orderRef = doc(firestore, 'restaurants', restaurantId, 'orders', fromTable.currentOrderId);
    batch.update(orderRef, {
      tableId: toTable.id,
      tableLabel: toTable.label,
      tableIds: [toTable.id],
      updatedAt: now,
      updatedBy: userId,
    });
  }

  const fromRef = doc(firestore, 'restaurants', restaurantId, 'tables', fromTable.id);
  batch.update(fromRef, {
    status: 'free',
    currentOrderId: null,
    occupiedSince: null,
    groupTableIds: null,
    updatedAt: now,
  });

  const toRef = doc(firestore, 'restaurants', restaurantId, 'tables', toTable.id);
  batch.update(toRef, {
    status: 'occupied',
    currentOrderId: fromTable.currentOrderId ?? null,
    occupiedSince: fromTable.occupiedSince ? Timestamp.fromDate(fromTable.occupiedSince) : now,
    groupTableIds: null,
    updatedAt: now,
  });

  await batch.commit();
}

export function subscribeToTables(
  restaurantId: string,
  callback: (tables: RestaurantTable[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(collection(firestore, 'restaurants', restaurantId, 'tables'), orderBy('label'));
  return onSnapshot(
    q,
    (snapshot) => {
      callback(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
          occupiedSince: d.data().occupiedSince?.toDate?.() || null,
          createdAt: d.data().createdAt?.toDate?.() || new Date(),
          updatedAt: d.data().updatedAt?.toDate?.() || new Date(),
        })) as RestaurantTable[]
      );
    },
    (error) => {
      console.error('subscribeToTables failed:', error);
      onError?.(error);
    }
  );
}

// --- Team ---

// Updates a staff member's Firestore profile (displayName and/or role). IMPORTANT: changing
// `role` here only updates the Firestore document — it does NOT change what that user can
// actually do, since Firestore security rules read role/restaurantId from the Auth token's
// CUSTOM CLAIMS, not from this document. A role change only takes effect once
// `scripts/set-staff-claims.js <uid> <restaurantId> <newRole>` is re-run and the staff member
// signs in again.
export async function updateTeamMember(
  restaurantId: string,
  uid: string,
  updates: Partial<Pick<RestaurantUser, 'displayName' | 'role' | 'status'>>
): Promise<void> {
  await updateDoc(doc(firestore, 'restaurants', restaurantId, 'users', uid), updates);
}

// Deletes the Firestore user document only. IMPORTANT: this does NOT revoke the account's
// actual access — Firestore rules check the Auth token's custom claims, which persist
// independently of this document until cleared. Run
// `node scripts/deactivate-staff.js <uid>` (Admin SDK) afterward to actually disable the
// account and strip its claims.
export async function deleteTeamMember(restaurantId: string, uid: string): Promise<void> {
  await deleteDoc(doc(firestore, 'restaurants', restaurantId, 'users', uid));
}

// --- Restaurant ---

export function subscribeToRestaurant(
  restaurantId: string,
  callback: (restaurant: Restaurant) => void,
  onError?: (error: Error) => void
): () => void {
  return onSnapshot(
    doc(firestore, 'restaurants', restaurantId),
    (snap) => {
      const data = snap.data();
      if (!data) return;
      callback({
        id: snap.id,
        ...data,
        createdAt: data.createdAt?.toDate?.() || new Date(),
        updatedAt: data.updatedAt?.toDate?.() || new Date(),
      } as Restaurant);
    },
    (error) => {
      console.error('subscribeToRestaurant failed:', error);
      onError?.(error);
    }
  );
}

export async function updateRestaurantSettings(
  restaurantId: string,
  updates: Partial<Restaurant['settings']>
): Promise<void> {
  const settingsUpdate: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(updates)) {
    settingsUpdate[`settings.${key}`] = value === undefined ? deleteField() : value;
  }
  await updateDoc(doc(firestore, 'restaurants', restaurantId), {
    ...settingsUpdate,
    updatedAt: Timestamp.now(),
  });
}
