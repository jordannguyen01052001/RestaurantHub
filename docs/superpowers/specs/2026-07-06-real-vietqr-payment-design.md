# Real VietQR Payment Code — Design

## Purpose

Part of a broader "make RestaurantHub sellable" effort (agency-style: the developer manually
onboards each paying restaurant customer; no in-app billing/subscription needed). This is
sub-project 1 of 4, prioritized first because it's the most severe defect: it directly
touches money.

Today, `src/components/payment/qr-code-display.tsx` generates a QR code from
`momo://pay?amount=${amount}` — not a real MoMo deep link (no merchant ID, not a documented
MoMo URI scheme). A customer scanning it cannot actually pay anything. Staff currently
complete payment by manually clicking "Customer Paid" after seeing money arrive through some
other, out-of-band channel — that manual-confirm UX is fine and stays unchanged. Only the QR
code itself needs to become real.

## Approach

Use VietQR — Napas's (Vietnam's national payment switch) standard for bank-transfer QR
codes — via the free, no-signup `img.vietqr.io` image API. This produces a real,
EMVCo-compliant QR code that any Vietnamese banking app can scan to pre-fill a transfer to a
specific bank account, with a specific amount and transfer message. No payment gateway,
merchant account, or webhook integration — the customer's bank app still just does a normal
person-to-person/business bank transfer, and staff still manually confirm. This matches the
user's explicit choice to keep confirmation manual.

Alternative considered and rejected: integrating a real payment gateway (VNPay, MoMo Business
API, Casso, SePay) for automatic payment confirmation. Rejected because the user explicitly
chose to keep manual confirmation — that scope is a distinctly bigger, costlier project
(merchant registration, approval wait times, transaction fees, webhook infrastructure) and is
out of scope here.

## Data model

`Restaurant.settings` (`src/lib/types/restaurant.ts`) gains a new optional field:

```ts
export interface BankAccount {
  bin: string;           // VietQR bank BIN code, e.g. "970436" for Vietcombank
  bankShortName: string; // e.g. "Vietcombank" — for display only
  accountNumber: string;
  accountName: string;   // account holder name, as registered with the bank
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
    bankAccount: BankAccount | null; // new
  };
}
```

`bankAccount` defaults to `null` (no QR shown) until an admin configures it in Settings.

## Static bank list

`src/lib/vietqr-banks.ts` — a new file exporting `VIETQR_BANKS: Array<{ bin: string; shortName: string; name: string }>`.

This is generated once from VietQR's free public directory endpoint
`https://api.vietqr.io/v2/banks` (confirmed working, no API key required, returns 65 banks
with `bin`/`shortName`/`name` fields) and baked into the file as a static array — **not**
fetched at runtime. Static because: (a) the bank-selection dropdown in Settings is
infrequently used (once per restaurant, at setup time) so freshness isn't time-critical, and
(b) it removes a network dependency and possible failure point from the Settings page. Add a
one-line comment noting the data's source and the date it was generated, so a future
maintainer knows how to refresh it if a bank is ever missing.

## Firestore access layer

No document currently reads or writes the top-level `restaurants/{restaurantId}` doc itself
(only its subcollections — orders, menus, tables, users — are touched anywhere in
`firestore.ts`). `Restaurant.settings` exists as a type but nothing populates or reads it
today. Firestore rules already permit this without changes: `restaurants/{restaurantId}`
allows `read` for any authenticated user of that restaurant and `write` for admins only
(`firestore.rules`, already deployed).

Add two new functions to `src/lib/firestore.ts`:

- `subscribeToRestaurant(restaurantId: string, callback: (restaurant: Restaurant) => void): Unsubscribe` — `onSnapshot` on the single `restaurants/{restaurantId}` doc, converting Firestore Timestamps the same way other subscribe functions in this file do.
- `updateRestaurantSettings(restaurantId: string, updates: Partial<Restaurant['settings']>): Promise<void>` — `updateDoc` merging into the `settings` map (dot-notation field paths, e.g. `settings.bankAccount`), plus `updatedAt: Timestamp.now()`.

## Hook

New `src/lib/hooks/use-restaurant-settings.ts`, following the existing one-hook-per-Firestore-concern
pattern (`use-orders.ts`, `use-menus.ts`, `use-tables.ts`, `use-team.ts`):

```ts
export function useRestaurantSettings() {
  // subscribes to subscribeToRestaurant(restaurantId, ...) via useAuth()'s restaurantId
  // returns { restaurant, loading, error, updateSettings }
}
```

`useRestaurant()` (`src/lib/hooks/use-restaurant.ts`) is intentionally left untouched — it's a
lightweight, synchronous role-derivation hook with no Firestore subscription, used broadly
across the app for permission checks. Mixing in a Firestore listener would change its
performance/re-render characteristics for every consumer. The new hook is additive and used
only where restaurant settings data is actually needed (Settings page, payment flow).

## Settings page

`src/app/dashboard/settings/page.tsx` is currently a stub. Add a new section, gated the same
way the page already is (`canEdit`, i.e. admin-only):

**"Tài khoản nhận tiền" (Payment account)**
- Bank `<select>` populated from `VIETQR_BANKS`, labeled by `shortName`.
- Account number `<input>` (text, numeric-ish, no format validation beyond non-empty — bank
  account number formats vary too much across banks to validate meaningfully).
- Account holder name `<input>` (text, non-empty).
- Save button calling `updateSettings({ bankAccount: { bin, bankShortName, accountNumber, accountName } })`.
- If `bankAccount` is already set, pre-fill the form with current values (edit, not just create).

New UI text is Vietnamese (matching the pattern already established in the Reports/Excel
plan for this codebase). Existing English copy on the page ("Settings" heading) stays
untouched — this plan only adds new copy, doesn't translate old.

## Payment flow changes

`QRCodeDisplay` (`src/components/payment/qr-code-display.tsx`) changes from a
zero-prop component to accepting the restaurant's bank account:

```ts
export function QRCodeDisplay({
  amount,
  bankAccount,
  orderId,
}: {
  amount: number;
  bankAccount: BankAccount | null;
  orderId: string;
}) { ... }
```

- If `bankAccount` is `null`: render a fallback message ("Nhà hàng chưa cấu hình tài khoản
  nhận tiền") with a link to `/dashboard/settings`, instead of any QR image. No broken/fake
  image is ever shown.
- If `bankAccount` is set: build the image URL
  `https://img.vietqr.io/image/${bin}-${accountNumber}-compact2.png?amount=${amount}&addInfo=${addInfo}&accountName=${encodeURIComponent(accountName)}`,
  where `addInfo` is a URL-encoded, **diacritic-free** transfer message
  (`Thanh toan don ${orderId.slice(-6).toUpperCase()}`) — bank transfer message fields are
  frequently ASCII-only or mangle Vietnamese diacritics, so this avoids that failure mode
  while still giving the restaurant an order reference to reconcile against.
- `compact2` is VietQR's compact QR template (amount + message pre-filled, no big bank logo
  banner) — appropriate for the existing small on-screen display size.

`PaymentModal` (`src/components/payment/payment-modal.tsx`) and its caller `OrderDetail`
(`src/components/orders/order-detail.tsx`) need to thread `bankAccount` and `order.id` down to
`QRCodeDisplay`. `OrderDetail` already renders in an admin/manager-gated context
(`canManage`), so it's a reasonable place to call `useRestaurantSettings()` and pass
`restaurant?.settings.bankAccount ?? null` through `PaymentModal` to `QRCodeDisplay`.

The "Customer Paid" confirmation button and `recordPayment`/`createTransaction` flow are
**unchanged** — this plan only replaces the QR image's data source, not the confirmation
mechanism.

## Error handling

- No bank account configured → fallback message, not a broken image (covered above).
- `img.vietqr.io` unreachable/slow → the `<img>` tag's native `alt` text and browser broken-image
  icon are the fallback; no custom retry logic needed for a payments-adjacent but
  non-critical *display* of a QR code (staff can always fall back to Cash).

## Out of scope

- Automatic payment confirmation / webhook integration (explicitly deferred per user's choice).
- Validating the bank account number against the selected bank's actual number format/checksum.
- Supporting non-VND currencies in the QR (VietQR is VND-only; `Restaurant.settings.currency`
  already supports `'USD'` as a type value, but no part of the app currently exercises that
  path, and this plan doesn't add currency-conditional QR logic).
- A "test" button to preview/validate the configured bank account before saving.
