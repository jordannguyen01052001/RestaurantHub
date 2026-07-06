# Real VietQR Payment Code Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the fake `momo://pay?amount=X` QR code with a real VietQR bank-transfer QR code, configured per-restaurant via a new Settings page section.

**Architecture:** Add a `bankAccount` field to `Restaurant.settings`, backed by a new Firestore read/subscribe/write path for the top-level `restaurants/{restaurantId}` doc (currently untouched by any code), a new `useRestaurantSettings()` hook, a Settings-page form to configure it, and a rewritten `QRCodeDisplay` that builds a real `img.vietqr.io` QR image URL from it. Payment confirmation stays fully manual — no gateway/webhook integration.

**Tech Stack:** Next.js (App Router), TypeScript, Firebase Firestore (client SDK), Tailwind CSS. No new dependencies.

## Global Constraints

- No test framework is configured in this repo (no test script, no `*.test.*` files) — verification for every task is `npx tsc --noEmit`, `npm run lint` on touched files, and reading the code/manual reasoning. Do not introduce a test framework.
- New interactive UI text introduced by this plan is in Vietnamese; do not translate existing English UI copy elsewhere on the same pages.
- No new npm dependencies — the VietQR image API is a plain `<img src>` URL, no SDK needed.
- Firestore rules already permit `restaurants/{restaurantId}` read (any authenticated user of that restaurant) and write (admin only) — do not modify `firestore.rules` as part of this plan.

---

### Task 1: Data model + static bank list

**Files:**
- Modify: `src/lib/types/restaurant.ts`
- Create: `src/lib/vietqr-banks.ts`

**Interfaces:**
- Produces: `BankAccount` interface, `Restaurant.settings.bankAccount: BankAccount | null` (both from `src/lib/types/restaurant.ts`, re-exported via `src/lib/types/index.ts`'s existing `export * from './restaurant'`), `VIETQR_BANKS: Array<{ bin: string; shortName: string; name: string }>` (from `src/lib/vietqr-banks.ts`) — consumed by Tasks 2, 4.

- [ ] **Step 1: Add the type and field**

In `src/lib/types/restaurant.ts`, replace the full file contents:

```ts
export interface BankAccount {
  bin: string; // VietQR bank BIN code, e.g. "970436" for Vietcombank
  bankShortName: string; // e.g. "Vietcombank" — display only
  accountNumber: string;
  accountName: string; // account holder name, as registered with the bank
}

export interface Restaurant {
  id: string;
  name: string;
  owner: string;
  createdAt: Date;
  updatedAt: Date;
  settings: {
    currency: 'VND' | 'USD';
    timezone: string;
    language: 'vi' | 'en';
    bankAccount: BankAccount | null;
  };
}
```

- [ ] **Step 2: Create the static bank list**

Create `src/lib/vietqr-banks.ts`. This data is generated from the free, public
`https://api.vietqr.io/v2/banks` endpoint (confirmed working, no API key required, 65 banks
as of 2026-07-06) and baked in as a static array — refresh by re-fetching that endpoint if a
bank is ever missing:

```ts
// Generated from https://api.vietqr.io/v2/banks on 2026-07-06. Static (not fetched at
// runtime) since this list only changes at Settings-page setup time, not per-request.
export interface VietQrBank {
  bin: string;
  shortName: string;
  name: string;
}

export const VIETQR_BANKS: VietQrBank[] = [
  { bin: "970425", shortName: "ABBANK", name: "Ngân hàng TMCP An Bình" },
  { bin: "970416", shortName: "ACB", name: "Ngân hàng TMCP Á Châu" },
  { bin: "970405", shortName: "Agribank", name: "Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam" },
  { bin: "970418", shortName: "BIDV", name: "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam" },
  { bin: "970409", shortName: "BacABank", name: "Ngân hàng TMCP Bắc Á" },
  { bin: "970438", shortName: "BaoVietBank", name: "Ngân hàng TMCP Bảo Việt" },
  { bin: "546034", shortName: "CAKE", name: "TMCP Việt Nam Thịnh Vượng - Ngân hàng số CAKE by VPBank" },
  { bin: "970444", shortName: "CBBank", name: "Ngân hàng Thương mại TNHH MTV Xây dựng Việt Nam" },
  { bin: "422589", shortName: "CIMB", name: "Ngân hàng TNHH MTV CIMB Việt Nam" },
  { bin: "970446", shortName: "COOPBANK", name: "Ngân hàng Hợp tác xã Việt Nam" },
  { bin: "533948", shortName: "Citibank", name: "Ngân hàng Citibank, N.A. - Chi nhánh Hà Nội" },
  { bin: "796500", shortName: "DBSBank", name: "DBS Bank Ltd - Chi nhánh Thành phố Hồ Chí Minh" },
  { bin: "970431", shortName: "Eximbank", name: "Ngân hàng TMCP Xuất Nhập khẩu Việt Nam" },
  { bin: "970408", shortName: "GPBank", name: "Ngân hàng Thương mại TNHH MTV Dầu Khí Toàn Cầu" },
  { bin: "970437", shortName: "HDBank", name: "Ngân hàng TMCP Phát triển Thành phố Hồ Chí Minh" },
  { bin: "458761", shortName: "HSBC", name: "Ngân hàng TNHH MTV HSBC (Việt Nam)" },
  { bin: "970442", shortName: "HongLeong", name: "Ngân hàng TNHH MTV Hong Leong Việt Nam" },
  { bin: "970456", shortName: "IBKHCM", name: "Ngân hàng Công nghiệp Hàn Quốc - Chi nhánh TP. Hồ Chí Minh" },
  { bin: "970455", shortName: "IBKHN", name: "Ngân hàng Công nghiệp Hàn Quốc - Chi nhánh Hà Nội" },
  { bin: "970434", shortName: "IndovinaBank", name: "Ngân hàng TNHH Indovina" },
  { bin: "668888", shortName: "KBank", name: "Ngân hàng Đại chúng TNHH Kasikornbank" },
  { bin: "970467", shortName: "KEBHANAHN", name: "Ngân hàng KEB Hana – Chi nhánh Hà Nội" },
  { bin: "970466", shortName: "KEBHanaHCM", name: "Ngân hàng KEB Hana – Chi nhánh Thành phố Hồ Chí Minh" },
  { bin: "970452", shortName: "KienLongBank", name: "Ngân hàng TMCP Kiên Long" },
  { bin: "970463", shortName: "KookminHCM", name: "Ngân hàng Kookmin - Chi nhánh Thành phố Hồ Chí Minh" },
  { bin: "970462", shortName: "KookminHN", name: "Ngân hàng Kookmin - Chi nhánh Hà Nội" },
  { bin: "970449", shortName: "LPBank", name: "Ngân hàng TMCP Lộc Phát Việt Nam" },
  { bin: "977777", shortName: "MAFC", name: "Công ty Tài chính TNHH MTV Mirae Asset (Việt Nam) " },
  { bin: "970422", shortName: "MBBank", name: "Ngân hàng TMCP Quân đội" },
  { bin: "970414", shortName: "MBV", name: "Ngân hàng TNHH MTV Việt Nam Hiện Đại" },
  { bin: "970426", shortName: "MSB", name: "Ngân hàng TMCP Hàng Hải Việt Nam" },
  { bin: "971025", shortName: "MoMo", name: "CTCP Dịch Vụ Di Động Trực Tuyến" },
  { bin: "970419", shortName: "NCB", name: "Ngân hàng TMCP Quốc Dân" },
  { bin: "970428", shortName: "NamABank", name: "Ngân hàng TMCP Nam Á" },
  { bin: "801011", shortName: "Nonghyup", name: "Ngân hàng Nonghyup - Chi nhánh Hà Nội" },
  { bin: "970448", shortName: "OCB", name: "Ngân hàng TMCP Phương Đông" },
  { bin: "970430", shortName: "PGBank", name: "Ngân hàng TMCP Thịnh vượng và Phát triển" },
  { bin: "970412", shortName: "PVcomBank", name: "Ngân hàng TMCP Đại Chúng Việt Nam" },
  { bin: "971133", shortName: "PVcomBank Pay", name: "Ngân hàng TMCP Đại Chúng Việt Nam Ngân hàng số" },
  { bin: "970439", shortName: "PublicBank", name: "Ngân hàng TNHH MTV Public Việt Nam" },
  { bin: "970429", shortName: "SCB", name: "Ngân hàng TMCP Sài Gòn" },
  { bin: "970443", shortName: "SHB", name: "Ngân hàng TMCP Sài Gòn - Hà Nội" },
  { bin: "970403", shortName: "Sacombank", name: "Ngân hàng TMCP Sài Gòn Thương Tín" },
  { bin: "970400", shortName: "SaigonBank", name: "Ngân hàng TMCP Sài Gòn Công Thương" },
  { bin: "970440", shortName: "SeABank", name: "Ngân hàng TMCP Đông Nam Á" },
  { bin: "970424", shortName: "ShinhanBank", name: "Ngân hàng TNHH MTV Shinhan Việt Nam" },
  { bin: "970410", shortName: "StandardChartered", name: "Ngân hàng TNHH MTV Standard Chartered Bank Việt Nam" },
  { bin: "970423", shortName: "TPBank", name: "Ngân hàng TMCP Tiên Phong" },
  { bin: "970407", shortName: "Techcombank", name: "Ngân hàng TMCP Kỹ thương Việt Nam" },
  { bin: "963388", shortName: "Timo", name: "Ngân hàng số Timo by Ban Viet Bank (Timo by Ban Viet Bank)" },
  { bin: "546035", shortName: "Ubank", name: "TMCP Việt Nam Thịnh Vượng - Ngân hàng số Ubank by VPBank" },
  { bin: "970458", shortName: "UnitedOverseas", name: "Ngân hàng United Overseas - Chi nhánh TP. Hồ Chí Minh" },
  { bin: "999888", shortName: "VBSP", name: "Ngân hàng Chính sách Xã hội" },
  { bin: "970441", shortName: "VIB", name: "Ngân hàng TMCP Quốc tế Việt Nam" },
  { bin: "971011", shortName: "VNPTMoney", name: "VNPT Money" },
  { bin: "970432", shortName: "VPBank", name: "Ngân hàng TMCP Việt Nam Thịnh Vượng" },
  { bin: "970421", shortName: "VRB", name: "Ngân hàng Liên doanh Việt - Nga" },
  { bin: "970427", shortName: "VietABank", name: "Ngân hàng TMCP Việt Á" },
  { bin: "970433", shortName: "VietBank", name: "Ngân hàng TMCP Việt Nam Thương Tín" },
  { bin: "970454", shortName: "VietCapitalBank", name: "Ngân hàng TMCP Bản Việt" },
  { bin: "970436", shortName: "Vietcombank", name: "Ngân hàng TMCP Ngoại Thương Việt Nam" },
  { bin: "970415", shortName: "VietinBank", name: "Ngân hàng TMCP Công thương Việt Nam" },
  { bin: "971005", shortName: "ViettelMoney", name: "Tổng Công ty Dịch vụ số Viettel - Chi nhánh tập đoàn công nghiệp viễn thông Quân Đội" },
  { bin: "970406", shortName: "Vikki", name: "Ngân hàng TNHH MTV Số Vikki" },
  { bin: "970457", shortName: "Woori", name: "Ngân hàng TNHH MTV Woori Việt Nam" },
];
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors. Nothing yet reads/writes `bankAccount`, so no downstream type errors are
expected from this task alone.

- [ ] **Step 4: Commit**

```bash
git add src/lib/types/restaurant.ts src/lib/vietqr-banks.ts
git commit -m "feat: add BankAccount type and static VietQR bank list"
```

---

### Task 2: Firestore read/write for the restaurant doc

**Files:**
- Modify: `src/lib/firestore.ts`

**Interfaces:**
- Consumes: `Restaurant` type (Task 1).
- Produces: `subscribeToRestaurant(restaurantId: string, callback: (restaurant: Restaurant) => void): () => void`, `updateRestaurantSettings(restaurantId: string, updates: Partial<Restaurant['settings']>): Promise<void>` — consumed by Task 3.

- [ ] **Step 1: Add the import for `Restaurant`**

In `src/lib/firestore.ts`, find the existing import line:

```ts
import { Order, MenuItem, RestaurantTable, RestaurantUser, AppNotification, NotificationType } from './types';
```

Replace it with:

```ts
import { Order, MenuItem, RestaurantTable, RestaurantUser, AppNotification, NotificationType, Restaurant } from './types';
```

- [ ] **Step 2: Add `subscribeToRestaurant` and `updateRestaurantSettings`**

Add these two functions at the end of `src/lib/firestore.ts`, following the same
Timestamp-conversion pattern used by `subscribeToTables` (`d.data().<field>?.toDate?.() ||
<fallback>`):

```ts
export function subscribeToRestaurant(
  restaurantId: string,
  callback: (restaurant: Restaurant) => void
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
    }
  );
}

export async function updateRestaurantSettings(
  restaurantId: string,
  updates: Partial<Restaurant['settings']>
): Promise<void> {
  const settingsUpdate: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(updates)) {
    settingsUpdate[`settings.${key}`] = value;
  }
  await updateDoc(doc(firestore, 'restaurants', restaurantId), {
    ...settingsUpdate,
    updatedAt: Timestamp.now(),
  });
}
```

- [ ] **Step 3: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/lib/firestore.ts
git commit -m "feat: add subscribeToRestaurant and updateRestaurantSettings"
```

---

### Task 3: `useRestaurantSettings` hook

**Files:**
- Create: `src/lib/hooks/use-restaurant-settings.ts`

**Interfaces:**
- Consumes: `subscribeToRestaurant`, `updateRestaurantSettings` (Task 2), `useAuth()` (existing, `src/lib/hooks/use-auth.ts`, exposes `user.restaurantId`).
- Produces: `useRestaurantSettings(): { restaurant: Restaurant | null; loading: boolean; error: string | null; updateSettings: (updates: Partial<Restaurant['settings']>) => Promise<void> }` — consumed by Tasks 4, 5.

- [ ] **Step 1: Write the hook**

Create `src/lib/hooks/use-restaurant-settings.ts`, following the existing
one-hook-per-Firestore-concern pattern used by `use-tables.ts`/`use-menus.ts`:

```ts
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from './use-auth';
import { subscribeToRestaurant, updateRestaurantSettings } from '../firestore';
import { Restaurant } from '../types';

export function useRestaurantSettings() {
  const { user } = useAuth();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.restaurantId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubscribe = subscribeToRestaurant(user.restaurantId, (r) => {
      setRestaurant(r);
      setLoading(false);
    });
    return unsubscribe;
  }, [user?.restaurantId]);

  const updateSettings = useCallback(
    async (updates: Partial<Restaurant['settings']>) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      try {
        await updateRestaurantSettings(user.restaurantId, updates);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update settings');
        throw err;
      }
    },
    [user?.restaurantId]
  );

  return { restaurant, loading, error, updateSettings };
}
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/hooks/use-restaurant-settings.ts
git commit -m "feat: add useRestaurantSettings hook"
```

---

### Task 4: Bank account section on the Settings page

**Files:**
- Modify: `src/app/dashboard/settings/page.tsx`

**Interfaces:**
- Consumes: `useRestaurantSettings()` (Task 3), `VIETQR_BANKS` (Task 1), `useRestaurant()` (existing, `canEdit`).

- [ ] **Step 1: Replace the page contents**

Replace the full contents of `src/app/dashboard/settings/page.tsx`:

```tsx
'use client';

import { useState, useEffect } from 'react';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { useRestaurantSettings } from '@/lib/hooks/use-restaurant-settings';
import { VIETQR_BANKS } from '@/lib/vietqr-banks';
import { AccessDenied } from '@/components/common/access-denied';

export default function SettingsPage() {
  const { canEdit } = useRestaurant();
  const { restaurant, loading, updateSettings } = useRestaurantSettings();

  const [bin, setBin] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const existing = restaurant?.settings.bankAccount;
    if (existing) {
      setBin(existing.bin);
      setAccountNumber(existing.accountNumber);
      setAccountName(existing.accountName);
    }
  }, [restaurant]);

  if (!canEdit) {
    return <AccessDenied message="Only admins can access settings." />;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bin || !accountNumber || !accountName) return;
    const bank = VIETQR_BANKS.find((b) => b.bin === bin);
    if (!bank) return;
    setSaving(true);
    setSaved(false);
    try {
      await updateSettings({
        bankAccount: { bin, bankShortName: bank.shortName, accountNumber, accountName },
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <h1 className="font-headline-lg text-headline-lg">Settings</h1>
      <p className="text-text-muted">
        Restaurant configuration options will live here. Looking to manage staff? Head to{' '}
        <a href="/dashboard/team" className="text-primary underline">Team</a>.
      </p>

      <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle max-w-md">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-4">Tài khoản nhận tiền</h2>
        {loading ? (
          <p className="text-text-muted">Đang tải...</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Ngân hàng</label>
              <select
                value={bin}
                onChange={(e) => setBin(e.target.value)}
                required
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              >
                <option value="">-- Chọn ngân hàng --</option>
                {VIETQR_BANKS.map((b) => (
                  <option key={b.bin} value={b.bin}>{b.shortName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Số tài khoản</label>
              <input
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                required
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              />
            </div>
            <div>
              <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">Tên chủ tài khoản</label>
              <input
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                required
                className="w-full px-3 py-2 border border-border-subtle rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
            {saved && <p className="text-status-ready text-label-sm">Đã lưu.</p>}
          </form>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Manually verify the form**

Run `npm run dev`, sign in as admin, go to `/dashboard/settings`. Confirm:
- Bank dropdown lists real bank names.
- Filling all 3 fields and clicking "Lưu" shows "Đã lưu." and persists (reload the page — the
  form should pre-fill with the saved values).

- [ ] **Step 4: Commit**

```bash
git add src/app/dashboard/settings/page.tsx
git commit -m "feat: add bank account configuration to Settings page"
```

---

### Task 5: Real VietQR code in the payment flow

**Files:**
- Modify: `src/components/payment/qr-code-display.tsx`
- Modify: `src/components/payment/payment-modal.tsx`
- Modify: `src/components/orders/order-detail.tsx`

**Interfaces:**
- Consumes: `BankAccount` (Task 1), `useRestaurantSettings()` (Task 3).

- [ ] **Step 1: Rewrite `QRCodeDisplay`**

Replace the full contents of `src/components/payment/qr-code-display.tsx`:

```tsx
'use client';

import { BankAccount } from '@/lib/types';

export function QRCodeDisplay({
  amount,
  bankAccount,
  orderId,
}: {
  amount: number;
  bankAccount: BankAccount | null;
  orderId: string;
}) {
  if (!bankAccount) {
    return (
      <div className="flex flex-col items-center space-y-4 text-center">
        <p className="text-body-md text-text-muted">
          Nhà hàng chưa cấu hình tài khoản nhận tiền.
        </p>
        <a href="/dashboard/settings" className="text-primary underline font-label-md text-label-md">
          Đi tới Cài đặt
        </a>
      </div>
    );
  }

  const addInfo = `Thanh toan don ${orderId.slice(-6).toUpperCase()}`;
  const qrCodeUrl =
    `https://img.vietqr.io/image/${bankAccount.bin}-${bankAccount.accountNumber}-compact2.png` +
    `?amount=${amount}&addInfo=${encodeURIComponent(addInfo)}&accountName=${encodeURIComponent(bankAccount.accountName)}`;

  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="bg-white p-4 rounded-lg border-2 border-border-subtle">
        <img src={qrCodeUrl} alt="Payment QR code" className="w-56 h-56" />
      </div>
      <div className="text-center">
        <p className="text-label-sm text-text-muted">Amount to pay</p>
        <p className="font-headline-lg text-headline-lg">{amount.toLocaleString()}đ</p>
      </div>
      <p className="text-label-sm text-text-muted text-center">
        {bankAccount.bankShortName} · {bankAccount.accountNumber} · {bankAccount.accountName}
      </p>
    </div>
  );
}
```

- [ ] **Step 2: Thread `bankAccount` and `orderId` through `PaymentModal`**

In `src/components/payment/payment-modal.tsx`, update the props and the `QRCodeDisplay` call
site:

```tsx
'use client';

import { useState } from 'react';
import { QRCodeDisplay } from './qr-code-display';
import { CashPayment } from './cash-payment';
import { BankAccount } from '@/lib/types';

export function PaymentModal({
  amount,
  orderId,
  bankAccount,
  onConfirm,
  onCancel,
}: {
  amount: number;
  orderId: string;
  bankAccount: BankAccount | null;
  onConfirm: (method: 'qr_code' | 'cash', changeAmount?: number) => Promise<void>;
  onCancel: () => void;
}) {
```

(Leave the rest of the component body unchanged except the `QRCodeDisplay` call site, which
becomes:)

```tsx
          {method === 'qr_code' && (
            <div className="space-y-4">
              <button onClick={() => setMethod(null)} className="text-primary text-label-sm">← Back</button>
              <QRCodeDisplay amount={amount} bankAccount={bankAccount} orderId={orderId} />
              <button
                onClick={() => confirm()}
                disabled={busy}
                className="tap-target w-full bg-status-ready text-white rounded-lg font-label-md text-label-md disabled:opacity-50"
              >
                {busy ? 'Processing...' : 'Customer Paid'}
              </button>
            </div>
          )}
```

- [ ] **Step 3: Pass `bankAccount` from `OrderDetail`**

In `src/components/orders/order-detail.tsx`:

Add the import and hook call:

```tsx
import { useRestaurantSettings } from '@/lib/hooks/use-restaurant-settings';
```

Inside `OrderDetail`, alongside the existing `useOrders()`/`useRestaurant()` calls:

```tsx
  const { restaurant } = useRestaurantSettings();
```

Update the `PaymentModal` call site:

```tsx
      {showPayment && (
        <PaymentModal
          amount={order.totalAmount}
          orderId={order.id}
          bankAccount={restaurant?.settings.bankAccount ?? null}
          onConfirm={async (method, changeAmount) => {
            await recordPayment(order.id, order.totalAmount, method, changeAmount);
            setShowPayment(false);
          }}
          onCancel={() => setShowPayment(false)}
        />
      )}
```

- [ ] **Step 4: Verify types compile**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Manually verify the QR code**

Run `npm run dev`. With a bank account configured (Task 4), open an order in `ready` status
as admin/manager, click "Record Payment" → "QR Code". Confirm:
- A real QR image renders (not broken).
- The bank name / account number / account name display below it matches what was saved in
  Settings.
- Without a bank account configured (clear it, or test on a fresh restaurant), confirm the
  "Nhà hàng chưa cấu hình tài khoản nhận tiền" fallback message shows instead of any image.

- [ ] **Step 6: Commit**

```bash
git add src/components/payment/qr-code-display.tsx src/components/payment/payment-modal.tsx src/components/orders/order-detail.tsx
git commit -m "feat: generate real VietQR payment codes from configured bank account"
```

---

## Post-plan verification

- [ ] Run `npx tsc --noEmit` one final time across the whole repo — expect zero errors.
- [ ] Run `npm run lint` — expect zero new warnings/errors in files touched by this plan.
- [ ] Full manual walkthrough: configure a bank account in Settings → open a ready order →
  Record Payment → QR Code → confirm the QR image is a real, scannable VietQR code (scan it
  with a Vietnamese banking app if available, or at minimum visually confirm it's not a
  broken image and the amount/message are correct) → confirm "Customer Paid" still marks the
  order paid as before.
