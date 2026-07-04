# RestaurantHub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a multi-tenant restaurant management platform MVP (order management with cart + table assignment, menu management, inventory-light tables, QR/cash payments, and reporting) matching the approved Stitch UI mockups.

**Architecture:** Next.js 14 (App Router) frontend with Firebase backend (Firestore, Auth, Hosting). Real-time order/table syncing via Firestore listeners. Role-based access control via Firebase custom claims. Tailwind CSS styled with the exact design tokens extracted from the Stitch mockups (colors, spacing, typography, radius).

**Tech Stack:** Next.js 14, React 18, TypeScript, Tailwind CSS, Firebase (Auth + Firestore + Hosting), Material Symbols Outlined (icons).

**UI Source of Truth:** `RestaurantHub/ui-designs/stitch_responsive_web_ui_design/` — 4 approved mockups (Dashboard desktop, Menu Management desktop, Order Creation mobile, Reports desktop). Every component task below references the exact HTML/classes from these files.

## Global Constraints

- **Timeline:** 4 weeks for MVP Phase 1
- **Team:** Single developer
- **Responsive:** Mobile (< 768px), Desktop (≥ 768px, `md:` breakpoint is the primary split per the mockups — there is no distinct tablet layout, `md:` serves both tablet and desktop)
- **Design tokens:** Use the exact Tailwind theme extension documented in `docs/superpowers/specs/2026-07-04-restauranthub-design.md` § "UI Design System" — colors, spacing, fontSize, borderRadius. Do not invent new colors.
- **Icons:** Material Symbols Outlined only (`<span class="material-symbols-outlined">icon_name</span>`), loaded via Google Fonts link tag in the root layout.
- **Navigation:** 5 top-level routes — Dashboard, Orders, Menu, Inventory, Reports. Settings/Logout are secondary (bottom of desktop sidebar only).
- **Performance:** < 2s page load, < 1s real-time sync latency
- **Database:** Firestore with multi-tenant isolation via security rules (path: `restaurants/{restaurantId}/...`)
- **Naming:** kebab-case for files, camelCase for variables/functions, PascalCase for components

---

## File Structure

```
restauranthub/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   └── dashboard/
│   │       ├── layout.tsx
│   │       ├── page.tsx                       (Dashboard home)
│   │       ├── orders/
│   │       │   ├── page.tsx                   (browse+cart, mobile-first)
│   │       │   └── [id]/page.tsx               (order detail + payment)
│   │       ├── menu/
│   │       │   ├── page.tsx                   (desktop table / mobile grid)
│   │       │   └── [id]/page.tsx
│   │       ├── inventory/page.tsx
│   │       ├── tables/page.tsx                 (floor/table management)
│   │       └── reports/page.tsx
│   ├── lib/
│   │   ├── firebase.ts
│   │   ├── auth.ts
│   │   ├── firestore.ts
│   │   ├── hooks/
│   │   │   ├── use-auth.ts
│   │   │   ├── use-orders.ts
│   │   │   ├── use-menus.ts
│   │   │   ├── use-tables.ts
│   │   │   ├── use-cart.ts
│   │   │   ├── use-reports.ts
│   │   │   └── use-restaurant.ts
│   │   ├── utils/
│   │   │   └── formatting.ts
│   │   └── types/
│   │       ├── index.ts
│   │       ├── restaurant.ts
│   │       ├── order.ts
│   │       ├── menu.ts
│   │       ├── table.ts
│   │       └── user.ts
│   ├── components/
│   │   ├── auth/
│   │   │   ├── login-form.tsx
│   │   │   ├── signup-form.tsx
│   │   │   └── protected-route.tsx
│   │   ├── layout/
│   │   │   ├── sidebar.tsx
│   │   │   ├── topbar.tsx
│   │   │   ├── bottom-nav.tsx
│   │   │   └── dashboard-layout.tsx
│   │   ├── dashboard/
│   │   │   ├── metric-card.tsx
│   │   │   ├── live-orders-panel.tsx
│   │   │   └── sales-trend-chart.tsx
│   │   ├── orders/
│   │   │   ├── menu-browse-grid.tsx
│   │   │   ├── category-tabs.tsx
│   │   │   ├── cart-summary-bar.tsx
│   │   │   ├── cart-drawer.tsx
│   │   │   ├── order-status-badge.tsx
│   │   │   └── order-detail.tsx
│   │   ├── menu/
│   │   │   ├── menu-table.tsx
│   │   │   ├── menu-card-grid.tsx
│   │   │   └── dish-form.tsx
│   │   ├── tables/
│   │   │   └── table-grid.tsx
│   │   ├── payment/
│   │   │   ├── payment-modal.tsx
│   │   │   ├── qr-code-display.tsx
│   │   │   └── cash-payment.tsx
│   │   └── reports/
│   │       ├── metric-bento-card.tsx
│   │       ├── revenue-bar-chart.tsx
│   │       ├── payment-donut-chart.tsx
│   │       └── transaction-table.tsx
│   └── styles/globals.css
├── firestore.rules
├── firebase.json
├── tailwind.config.js
├── next.config.js
├── tsconfig.json
├── package.json
└── README.md
```

---

## Task 1: Initialize Next.js Project with Stitch Design Tokens

**Files:**
- Create: `package.json`, `.env.example`, `next.config.js`, `tsconfig.json`
- Create: `tailwind.config.js`
- Create: `src/lib/firebase.ts`
- Create: `src/app/layout.tsx`
- Create: `src/styles/globals.css`

**Interfaces:**
- Produces: Firebase `app`, `auth`, `firestore` exports; Tailwind theme with Stitch tokens available project-wide.

- [ ] **Step 1: Create Next.js project**

```bash
npx create-next-app@latest restauranthub --typescript --tailwind --app --no-src-dir=false
cd restauranthub
npm install firebase
```

- [ ] **Step 2: Replace tailwind.config.js with Stitch design tokens**

Create `tailwind.config.js`:

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx}',
    './src/components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#a43700',
        'primary-container': '#cd4700',
        'primary-fixed': '#ffdbcf',
        'on-primary': '#ffffff',
        'on-primary-container': '#fffbff',
        secondary: '#4c56af',
        'secondary-container': '#959efd',
        'on-secondary': '#ffffff',
        tertiary: '#005ab7',
        background: '#f8f9fa',
        'on-background': '#191c1d',
        surface: '#f8f9fa',
        'surface-card': '#FFFFFF',
        'surface-container-low': '#f3f4f5',
        'surface-container': '#edeeef',
        'surface-container-high': '#e7e8e9',
        'surface-container-highest': '#e1e3e4',
        'on-surface': '#191c1d',
        'on-surface-variant': '#5a4138',
        'border-subtle': '#E0E0E0',
        'text-main': '#1C1C1C',
        'text-muted': '#616161',
        error: '#ba1a1a',
        'error-container': '#ffdad6',
        'status-pending': '#FFB300',
        'status-preparing': '#03A9F4',
        'status-ready': '#4CAF50',
        'status-paid': '#1A237E',
      },
      borderRadius: {
        DEFAULT: '0.25rem',
        lg: '0.5rem',
        xl: '0.75rem',
        full: '9999px',
      },
      spacing: {
        base: '8px',
        'tap-target': '48px',
        'gutter-mobile': '16px',
        'gutter-desktop': '24px',
        'margin-edge': '24px',
        'stack-tight': '4px',
        'stack-default': '12px',
        'stack-loose': '20px',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['48px', { lineHeight: '56px', fontWeight: '700', letterSpacing: '-0.02em' }],
        'headline-lg': ['32px', { lineHeight: '40px', fontWeight: '600' }],
        'headline-lg-mobile': ['24px', { lineHeight: '32px', fontWeight: '600' }],
        'headline-md': ['20px', { lineHeight: '28px', fontWeight: '600' }],
        'body-lg': ['18px', { lineHeight: '28px', fontWeight: '400' }],
        'body-md': ['16px', { lineHeight: '24px', fontWeight: '400' }],
        'label-md': ['14px', { lineHeight: '20px', fontWeight: '600', letterSpacing: '0.01em' }],
        'label-sm': ['12px', { lineHeight: '16px', fontWeight: '500', letterSpacing: '0.04em' }],
        'metric-xl': ['40px', { lineHeight: '48px', fontWeight: '700', letterSpacing: '-0.01em' }],
      },
    },
  },
  plugins: [],
};
```

- [ ] **Step 3: Add Inter + Material Symbols fonts and base styles**

Create `src/styles/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

.material-symbols-outlined {
  font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
}

::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #e3bfb2; border-radius: 10px; }

.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

.tap-target { min-height: 48px; min-width: 48px; }
```

- [ ] **Step 4: Create Firebase client config**

Create `src/lib/firebase.ts`:

```typescript
import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const firestore = getFirestore(app);
```

- [ ] **Step 5: Create .env.example**

Create `.env.example`:

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

```bash
cp .env.example .env.local
# fill in real Firebase project credentials before running dev server
```

- [ ] **Step 6: Set up root layout with fonts**

Create `src/app/layout.tsx`:

```typescript
import type { Metadata } from 'next';
import './../styles/globals.css';

export const metadata: Metadata = {
  title: 'RestaurantHub',
  description: 'Multi-tenant restaurant management platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-background text-on-background font-sans">{children}</body>
    </html>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add package.json .env.example next.config.js tsconfig.json tailwind.config.js src/lib/firebase.ts src/app/layout.tsx src/styles/globals.css
git commit -m "chore: initialize Next.js project with Stitch design tokens

- Create Next.js project with TypeScript and Tailwind
- Apply exact color/spacing/typography tokens from Stitch mockups
- Configure Firebase client initialization
- Load Inter and Material Symbols Outlined fonts

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 2: TypeScript Type Definitions (incl. Table entity)

**Files:**
- Create: `src/lib/types/index.ts`, `restaurant.ts`, `order.ts`, `menu.ts`, `table.ts`, `user.ts`

**Interfaces:**
- Produces: All shared types consumed by hooks and components in later tasks.

- [ ] **Step 1: Create barrel export**

Create `src/lib/types/index.ts`:

```typescript
export * from './restaurant';
export * from './order';
export * from './menu';
export * from './table';
export * from './user';
```

- [ ] **Step 2: Restaurant + User types**

Create `src/lib/types/restaurant.ts`:

```typescript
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
  };
}
```

Create `src/lib/types/user.ts`:

```typescript
export type UserRole = 'admin' | 'manager' | 'employee';

export interface AuthUser {
  uid: string;
  email: string;
  displayName?: string;
  restaurantId?: string;
  role?: UserRole;
}

export interface RestaurantUser {
  id: string;
  restaurantId: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: Date;
  status: 'active' | 'inactive';
}
```

- [ ] **Step 3: Table type (new entity)**

Create `src/lib/types/table.ts`:

```typescript
export type TableStatus = 'occupied' | 'free' | 'reserved';

export interface RestaurantTable {
  id: string;
  restaurantId: string;
  label: string;              // e.g. "Table #14"
  capacity: number;
  status: TableStatus;
  currentOrderId: string | null;
  section?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

- [ ] **Step 4: Order + Transaction types**

Create `src/lib/types/order.ts`:

```typescript
export interface OrderItem {
  dishId: string;
  dishName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'paid' | 'cancelled';
export type PaymentMethod = 'qr_code' | 'cash' | null;

export interface Order {
  id: string;
  restaurantId: string;
  tableId: string | null;
  tableLabel: string | null;
  createdBy: string;
  createdAt: Date;
  items: OrderItem[];
  status: OrderStatus;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paidAt: Date | null;
  paidBy: string | null;
  notes?: string;
  updatedAt: Date;
  updatedBy?: string;
}

export interface Transaction {
  id: string;
  restaurantId: string;
  orderId: string;
  paymentMethod: PaymentMethod;
  amount: number;
  paidAt: Date;
  paidBy: string;
  status: 'completed' | 'pending' | 'failed' | 'refunded';
  changeAmount?: number;
}
```

- [ ] **Step 5: Menu type**

Create `src/lib/types/menu.ts`:

```typescript
export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  category: string;
  description?: string;
  price: number;
  image?: string;
  available: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryItem {
  id: string;
  restaurantId: string;
  dishId: string;
  currentStock: number;
  minimumStock: number;
  unit: string;
  lastUpdated: Date;
  lastUpdatedBy: string;
  lowStockAlert: boolean;
}
```

- [ ] **Step 6: Commit**

```bash
git add src/lib/types/
git commit -m "feat: add TypeScript types including new Table entity

- Add RestaurantTable type discovered in Stitch mockups
- Order type now carries tableId/tableLabel
- Restaurant, User, Menu, Inventory, Transaction types

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 3: Auth Context, Login & Sign-Up

**Files:**
- Create: `src/lib/auth.ts`, `src/lib/hooks/use-auth.ts`
- Create: `src/components/auth/login-form.tsx`, `signup-form.tsx`, `protected-route.tsx`
- Create: `src/app/login/page.tsx`, `src/app/signup/page.tsx`
- Modify: `src/app/layout.tsx` (wrap with AuthProvider), `src/app/page.tsx`

**Interfaces:**
- Consumes: `auth`, `firestore` from `src/lib/firebase.ts`; `AuthUser` type
- Produces: `useAuth()` hook returning `{ user, loading, error }`; `registerUser`, `logoutUser` functions; `<ProtectedRoute>` component

- [ ] **Step 1: Auth utility functions**

Create `src/lib/auth.ts`:

```typescript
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
```

- [ ] **Step 2: useAuth hook**

Create `src/lib/hooks/use-auth.ts`:

```typescript
'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../firebase';
import { AuthUser, UserRole } from '../types';

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      try {
        if (firebaseUser) {
          const idTokenResult = await firebaseUser.getIdTokenResult();
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || undefined,
            restaurantId: (idTokenResult.claims.restaurantId as string) || undefined,
            role: (idTokenResult.claims.role as UserRole) || 'employee',
          });
        } else {
          setUser(null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Auth error');
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  return <AuthContext.Provider value={{ user, loading, error }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
```

- [ ] **Step 3: Wrap root layout with AuthProvider**

Modify `src/app/layout.tsx` body:

```typescript
import { AuthProvider } from '@/lib/hooks/use-auth';

// ... inside RootLayout, replace <body> contents:
<body className="bg-background text-on-background font-sans">
  <AuthProvider>{children}</AuthProvider>
</body>
```

- [ ] **Step 4: LoginForm component**

Create `src/components/auth/login-form.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-stack-loose w-full max-w-md mx-auto">
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      {error && <p className="text-error text-label-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md hover:opacity-90 disabled:opacity-50 transition-opacity"
      >
        {loading ? 'Logging in...' : 'Login'}
      </button>
      <p className="text-center text-body-md text-text-muted">
        Don&apos;t have an account?{' '}
        <a href="/signup" className="text-primary font-label-md hover:underline">Sign up</a>
      </p>
    </form>
  );
}
```

- [ ] **Step 5: SignUpForm component**

Create `src/components/auth/signup-form.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { registerUser } from '@/lib/auth';

export function SignUpForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await registerUser(email, password, displayName, restaurantName);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed');
    } finally {
      setLoading(false);
    }
  };

  const fields: Array<{ label: string; value: string; setter: (v: string) => void; type: string }> = [
    { label: 'Restaurant Name', value: restaurantName, setter: setRestaurantName, type: 'text' },
    { label: 'Your Name', value: displayName, setter: setDisplayName, type: 'text' },
    { label: 'Email', value: email, setter: setEmail, type: 'email' },
    { label: 'Password', value: password, setter: setPassword, type: 'password' },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-stack-loose w-full max-w-md mx-auto">
      {fields.map((f) => (
        <div key={f.label}>
          <label className="font-label-md text-label-md text-on-surface-variant">{f.label}</label>
          <input
            type={f.type}
            value={f.value}
            onChange={(e) => f.setter(e.target.value)}
            required
            minLength={f.type === 'password' ? 6 : undefined}
            className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
          />
        </div>
      ))}
      {error && <p className="text-error text-label-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md hover:opacity-90 disabled:opacity-50 transition-opacity"
      >
        {loading ? 'Creating account...' : 'Sign Up'}
      </button>
      <p className="text-center text-body-md text-text-muted">
        Already have an account?{' '}
        <a href="/login" className="text-primary font-label-md hover:underline">Log in</a>
      </p>
    </form>
  );
}
```

- [ ] **Step 6: Login/SignUp pages and home redirect**

Create `src/app/login/page.tsx`:

```typescript
import { LoginForm } from '@/components/auth/login-form';

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-gutter-mobile">
      <div className="w-full">
        <h1 className="font-headline-lg text-headline-lg text-primary text-center mb-8">RestaurantHub</h1>
        <LoginForm />
      </div>
    </div>
  );
}
```

Create `src/app/signup/page.tsx`:

```typescript
import { SignUpForm } from '@/components/auth/signup-form';

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-gutter-mobile">
      <div className="w-full">
        <h1 className="font-headline-lg text-headline-lg text-primary text-center mb-8">RestaurantHub</h1>
        <SignUpForm />
      </div>
    </div>
  );
}
```

Create `src/app/page.tsx`:

```typescript
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/use-auth';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) router.push(user ? '/dashboard' : '/login');
  }, [user, loading, router]);

  return <div className="flex items-center justify-center h-screen text-text-muted">Loading...</div>;
}
```

- [ ] **Step 7: ProtectedRoute component**

Create `src/components/auth/protected-route.tsx`:

```typescript
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/use-auth';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) return null;
  return <>{children}</>;
}
```

- [ ] **Step 8: Commit**

```bash
git add src/lib/auth.ts src/lib/hooks/use-auth.ts src/components/auth/ src/app/login/ src/app/signup/ src/app/page.tsx src/app/layout.tsx
git commit -m "feat: implement Firebase authentication

- Create auth utilities for register/login/logout
- Add useAuth context hook with custom claims support
- Add LoginForm/SignUpForm styled with Stitch tokens
- Add ProtectedRoute wrapper

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 4: Dashboard Shell — Sidebar, Topbar, Bottom Nav

**Files:**
- Create: `src/components/layout/sidebar.tsx`, `topbar.tsx`, `bottom-nav.tsx`, `dashboard-layout.tsx`
- Create: `src/app/dashboard/layout.tsx`

**Interfaces:**
- Consumes: `useAuth()`, `logoutUser()`
- Produces: `<DashboardLayout>` wrapping all `/dashboard/*` routes

**Design reference:** `dashboard_qu_n_l_desktop/code.html` lines 128-197 (sidebar + topbar), `qu_n_l_th_c_n_desktop/code.html` lines 393-419 (bottom nav + FAB pattern).

- [ ] **Step 1: Sidebar (desktop only, 5 nav items)**

Create `src/components/layout/sidebar.tsx`:

```typescript
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutUser } from '@/lib/auth';
import { useRouter } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/dashboard/orders', label: 'Orders', icon: 'receipt_long' },
  { href: '/dashboard/menu', label: 'Menu', icon: 'restaurant_menu' },
  { href: '/dashboard/inventory', label: 'Inventory', icon: 'inventory_2' },
  { href: '/dashboard/reports', label: 'Reports', icon: 'assessment' },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await logoutUser();
    router.push('/login');
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 hidden md:flex flex-col bg-surface border-r border-border-subtle z-50">
      <div className="flex flex-col h-full py-gutter-desktop">
        <div className="px-gutter-desktop mb-8">
          <h1 className="font-headline-md text-headline-md font-bold text-primary">RestaurantHub</h1>
          <p className="font-label-sm text-label-sm text-on-surface-variant">Admin Portal</p>
        </div>
        <nav className="flex-1 px-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-base px-gutter-desktop py-3 rounded-lg transition-colors ${
                  active
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined">{item.icon}</span>
                <span className="font-label-md text-label-md">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="px-4 mt-auto border-t border-border-subtle pt-4 space-y-1">
          <Link
            href="/dashboard/settings"
            className="flex items-center gap-base px-gutter-desktop py-3 text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-lg"
          >
            <span className="material-symbols-outlined">settings</span>
            <span className="font-label-md text-label-md">Settings</span>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-base px-gutter-desktop py-3 text-error hover:bg-surface-container-high transition-colors rounded-lg"
          >
            <span className="material-symbols-outlined">logout</span>
            <span className="font-label-md text-label-md">Logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Topbar (search + notifications + avatar)**

Create `src/components/layout/topbar.tsx`:

```typescript
'use client';

import { useAuth } from '@/lib/hooks/use-auth';

export function Topbar({ title = 'Culinary Central', searchPlaceholder = 'Search...' }: {
  title?: string;
  searchPlaceholder?: string;
}) {
  const { user } = useAuth();

  return (
    <header className="flex justify-between items-center w-full h-16 px-gutter-mobile md:px-gutter-desktop sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-border-subtle">
      <h2 className="font-headline-md text-headline-md font-bold text-primary">{title}</h2>
      <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
        <div className="relative w-full">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
            search
          </span>
          <input
            className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-border-subtle rounded-full text-body-md focus:ring-2 focus:ring-primary focus:outline-none"
            placeholder={searchPlaceholder}
            type="text"
          />
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button className="tap-target flex items-center justify-center text-on-surface-variant hover:bg-surface-container rounded-full relative">
          <span className="material-symbols-outlined">notifications</span>
          <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full"></span>
        </button>
        <div className="flex items-center gap-3 pl-4 border-l border-border-subtle">
          <div className="text-right hidden sm:block">
            <p className="font-label-md text-label-md text-on-surface">{user?.role === 'admin' ? 'Admin' : 'Manager'}</p>
            <p className="font-label-sm text-label-sm text-on-surface-variant">{user?.email}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary font-bold">
            {user?.displayName?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || '?'}
          </div>
        </div>
      </div>
    </header>
  );
}
```

- [ ] **Step 3: Bottom nav (mobile only, 5 icons: Home/Orders/Menu/Stock/Stats)**

Create `src/components/layout/bottom-nav.tsx`:

```typescript
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Home', icon: 'dashboard' },
  { href: '/dashboard/orders', label: 'Orders', icon: 'receipt_long' },
  { href: '/dashboard/menu', label: 'Menu', icon: 'restaurant_menu' },
  { href: '/dashboard/inventory', label: 'Stock', icon: 'inventory_2' },
  { href: '/dashboard/reports', label: 'Stats', icon: 'assessment' },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center h-16 bg-surface/90 backdrop-blur-md border-t border-border-subtle px-2 md:hidden">
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center transition-all active:scale-95 ${
              active ? 'text-primary font-bold' : 'text-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined">{item.icon}</span>
            <span className="font-label-sm text-label-sm">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
```

- [ ] **Step 4: DashboardLayout composing sidebar/topbar/bottom-nav**

Create `src/components/layout/dashboard-layout.tsx`:

```typescript
import { Sidebar } from './sidebar';
import { BottomNav } from './bottom-nav';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="md:ml-64 min-h-screen flex flex-col pb-20 md:pb-0">{children}</main>
      <BottomNav />
    </div>
  );
}
```

- [ ] **Step 5: Dashboard route layout with ProtectedRoute**

Create `src/app/dashboard/layout.tsx`:

```typescript
import { ProtectedRoute } from '@/components/auth/protected-route';
import { DashboardLayout } from '@/components/layout/dashboard-layout';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoute>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add src/components/layout/ src/app/dashboard/layout.tsx
git commit -m "feat: add dashboard shell matching Stitch navigation

- Sidebar with 5 top-level routes (Dashboard/Orders/Menu/Inventory/Reports)
- Topbar with search, notifications, avatar
- Bottom nav for mobile (Home/Orders/Menu/Stock/Stats)

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 5: Firestore Queries & Hooks (orders, menus, tables, transactions)

**Files:**
- Create: `src/lib/firestore.ts`
- Create: `src/lib/hooks/use-restaurant.ts`, `use-menus.ts`, `use-tables.ts`, `use-orders.ts`

**Interfaces:**
- Consumes: `firestore` client, `Order`/`MenuItem`/`RestaurantTable`/`Transaction` types
- Produces: `useMenus()`, `useTables()`, `useOrders()` hooks; raw Firestore CRUD/subscribe functions reused by all later feature tasks.

- [ ] **Step 1: Firestore query/mutation functions**

Create `src/lib/firestore.ts`:

```typescript
import {
  collection, query, where, getDocs, addDoc, updateDoc, doc,
  onSnapshot, Timestamp, orderBy, limit,
} from 'firebase/firestore';
import { firestore } from './firebase';
import { Order, MenuItem, RestaurantTable } from './types';

function toOrder(id: string, data: any): Order {
  return {
    id,
    ...data,
    createdAt: data.createdAt?.toDate?.() || new Date(),
    updatedAt: data.updatedAt?.toDate?.() || new Date(),
    paidAt: data.paidAt?.toDate?.() || null,
  } as Order;
}

// --- Orders ---

export async function createOrder(
  restaurantId: string,
  userId: string,
  items: Order['items'],
  totalAmount: number,
  tableId: string | null,
  tableLabel: string | null,
  notes?: string
): Promise<string> {
  const docRef = await addDoc(collection(firestore, 'restaurants', restaurantId, 'orders'), {
    restaurantId,
    tableId,
    tableLabel,
    createdBy: userId,
    createdAt: Timestamp.now(),
    items,
    status: 'pending',
    totalAmount,
    paymentMethod: null,
    paidAt: null,
    paidBy: null,
    notes: notes || null,
    updatedAt: Timestamp.now(),
    updatedBy: userId,
  });

  if (tableId) {
    await updateDoc(doc(firestore, 'restaurants', restaurantId, 'tables', tableId), {
      status: 'occupied',
      currentOrderId: docRef.id,
      updatedAt: Timestamp.now(),
    });
  }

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
}

export function subscribeToOrders(restaurantId: string, callback: (orders: Order[]) => void): () => void {
  const q = query(
    collection(firestore, 'restaurants', restaurantId, 'orders'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map((d) => toOrder(d.id, d.data())));
  });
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

  const order = await getDocs(
    query(collection(firestore, 'restaurants', restaurantId, 'orders'), where('__name__', '==', orderId))
  );
  const tableId = order.docs[0]?.data()?.tableId;
  if (tableId) {
    await updateDoc(doc(firestore, 'restaurants', restaurantId, 'tables', tableId), {
      status: 'free',
      currentOrderId: null,
      updatedAt: Timestamp.now(),
    });
  }

  await updateOrderStatus(restaurantId, orderId, 'paid', userId);
  return docRef.id;
}

// --- Menus ---

export async function createMenuItem(
  restaurantId: string,
  name: string,
  category: string,
  price: number,
  description?: string
): Promise<string> {
  const docRef = await addDoc(collection(firestore, 'restaurants', restaurantId, 'menus'), {
    restaurantId,
    name,
    category,
    description: description || null,
    price,
    image: null,
    available: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return docRef.id;
}

export function subscribeToMenus(restaurantId: string, callback: (menus: MenuItem[]) => void): () => void {
  const q = query(collection(firestore, 'restaurants', restaurantId, 'menus'));
  return onSnapshot(q, (snapshot) => {
    callback(
      snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        createdAt: d.data().createdAt?.toDate?.() || new Date(),
        updatedAt: d.data().updatedAt?.toDate?.() || new Date(),
      })) as MenuItem[]
    );
  });
}

export async function updateMenuItem(restaurantId: string, menuId: string, updates: Partial<MenuItem>): Promise<void> {
  await updateDoc(doc(firestore, 'restaurants', restaurantId, 'menus', menuId), {
    ...updates,
    updatedAt: Timestamp.now(),
  });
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
    section: section || null,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return docRef.id;
}

export function subscribeToTables(restaurantId: string, callback: (tables: RestaurantTable[]) => void): () => void {
  const q = query(collection(firestore, 'restaurants', restaurantId, 'tables'), orderBy('label'));
  return onSnapshot(q, (snapshot) => {
    callback(
      snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        createdAt: d.data().createdAt?.toDate?.() || new Date(),
        updatedAt: d.data().updatedAt?.toDate?.() || new Date(),
      })) as RestaurantTable[]
    );
  });
}
```

- [ ] **Step 2: useRestaurant hook**

Create `src/lib/hooks/use-restaurant.ts`:

```typescript
'use client';

import { useAuth } from './use-auth';

export function useRestaurant() {
  const { user } = useAuth();
  return {
    restaurantId: user?.restaurantId || null,
    role: user?.role || null,
    canManage: user?.role === 'manager' || user?.role === 'admin',
    canEdit: user?.role === 'admin',
  };
}
```

- [ ] **Step 3: useMenus hook**

Create `src/lib/hooks/use-menus.ts`:

```typescript
'use client';

import { useEffect, useState, useCallback } from 'react';
import { MenuItem } from '../types';
import { subscribeToMenus, createMenuItem, updateMenuItem } from '../firestore';
import { useAuth } from './use-auth';

export function useMenus() {
  const { user } = useAuth();
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.restaurantId) return;
    setLoading(true);
    return subscribeToMenus(user.restaurantId, (m) => {
      setMenus(m);
      setLoading(false);
    });
  }, [user?.restaurantId]);

  const addMenu = useCallback(
    (name: string, category: string, price: number, description?: string) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      return createMenuItem(user.restaurantId, name, category, price, description);
    },
    [user?.restaurantId]
  );

  const updateMenu = useCallback(
    (menuId: string, updates: Partial<MenuItem>) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      return updateMenuItem(user.restaurantId, menuId, updates);
    },
    [user?.restaurantId]
  );

  return { menus, loading, addMenu, updateMenu };
}
```

- [ ] **Step 4: useTables hook**

Create `src/lib/hooks/use-tables.ts`:

```typescript
'use client';

import { useEffect, useState, useCallback } from 'react';
import { RestaurantTable } from '../types';
import { subscribeToTables, createTable } from '../firestore';
import { useAuth } from './use-auth';

export function useTables() {
  const { user } = useAuth();
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.restaurantId) return;
    setLoading(true);
    return subscribeToTables(user.restaurantId, (t) => {
      setTables(t);
      setLoading(false);
    });
  }, [user?.restaurantId]);

  const addTable = useCallback(
    (label: string, capacity: number, section?: string) => {
      if (!user?.restaurantId) throw new Error('Not authenticated');
      return createTable(user.restaurantId, label, capacity, section);
    },
    [user?.restaurantId]
  );

  const occupiedCount = tables.filter((t) => t.status === 'occupied').length;

  return { tables, loading, addTable, occupiedCount, totalCount: tables.length };
}
```

- [ ] **Step 5: useOrders hook**

Create `src/lib/hooks/use-orders.ts`:

```typescript
'use client';

import { useEffect, useState, useCallback } from 'react';
import { Order, OrderItem } from '../types';
import { subscribeToOrders, createOrder, updateOrderStatus, createTransaction } from '../firestore';
import { useAuth } from './use-auth';

export function useOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.restaurantId) return;
    setLoading(true);
    return subscribeToOrders(user.restaurantId, (o) => {
      setOrders(o);
      setLoading(false);
    });
  }, [user?.restaurantId]);

  const createNewOrder = useCallback(
    async (items: OrderItem[], totalAmount: number, tableId: string | null, tableLabel: string | null, notes?: string) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      try {
        return await createOrder(user.restaurantId, user.uid, items, totalAmount, tableId, tableLabel, notes);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create order');
        throw err;
      }
    },
    [user?.uid, user?.restaurantId]
  );

  const updateStatus = useCallback(
    async (orderId: string, status: Order['status']) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      await updateOrderStatus(user.restaurantId, orderId, status, user.uid);
    },
    [user?.uid, user?.restaurantId]
  );

  const recordPayment = useCallback(
    async (orderId: string, amount: number, paymentMethod: string, changeAmount?: number) => {
      if (!user?.uid || !user?.restaurantId) throw new Error('Not authenticated');
      await createTransaction(user.restaurantId, orderId, amount, paymentMethod, user.uid, changeAmount);
    },
    [user?.uid, user?.restaurantId]
  );

  return { orders, loading, error, createNewOrder, updateStatus, recordPayment };
}
```

- [ ] **Step 6: Commit**

```bash
git add src/lib/firestore.ts src/lib/hooks/use-restaurant.ts src/lib/hooks/use-menus.ts src/lib/hooks/use-tables.ts src/lib/hooks/use-orders.ts
git commit -m "feat: add Firestore queries and hooks for orders/menus/tables

- Orders now carry tableId/tableLabel; paying an order frees its table
- Add useTables hook backing the Dashboard 'Active Tables' metric
- Real-time subscriptions for orders, menus, tables

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 6: Cart Context (replaces single-page order form)

**Files:**
- Create: `src/lib/hooks/use-cart.ts`

**Interfaces:**
- Consumes: `MenuItem` type
- Produces: `useCart()` hook — `{ items, addItem, removeItem, updateQuantity, total, itemCount, clear }`. Consumed by Task 7's browse grid and cart drawer.

- [ ] **Step 1: Write the cart hook**

Create `src/lib/hooks/use-cart.ts`:

```typescript
'use client';

import { useState, useCallback, useMemo } from 'react';
import { MenuItem, OrderItem } from '../types';

export function useCart() {
  const [items, setItems] = useState<OrderItem[]>([]);

  const addItem = useCallback((dish: MenuItem, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.dishId === dish.id);
      if (existing) {
        return prev.map((i) =>
          i.dishId === dish.id
            ? { ...i, quantity: i.quantity + quantity, totalPrice: (i.quantity + quantity) * i.unitPrice }
            : i
        );
      }
      return [
        ...prev,
        {
          dishId: dish.id,
          dishName: dish.name,
          quantity,
          unitPrice: dish.price,
          totalPrice: dish.price * quantity,
        },
      ];
    });
  }, []);

  const removeItem = useCallback((dishId: string) => {
    setItems((prev) => prev.filter((i) => i.dishId !== dishId));
  }, []);

  const updateQuantity = useCallback((dishId: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((i) => i.dishId !== dishId);
      return prev.map((i) => (i.dishId === dishId ? { ...i, quantity, totalPrice: quantity * i.unitPrice } : i));
    });
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const total = useMemo(() => items.reduce((sum, i) => sum + i.totalPrice, 0), [items]);
  const itemCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);

  return { items, addItem, removeItem, updateQuantity, clear, total, itemCount };
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/hooks/use-cart.ts
git commit -m "feat: add cart hook for browse-and-add order flow

Replaces the select-based order form with client-side cart state,
matching the Stitch mobile Order Creation mockup.

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 7: Order Creation Screen — Cart-Based (Stitch mobile mockup)

**Files:**
- Create: `src/components/orders/category-tabs.tsx`
- Create: `src/components/orders/menu-browse-grid.tsx`
- Create: `src/components/orders/cart-summary-bar.tsx`
- Create: `src/components/orders/cart-drawer.tsx`
- Create: `src/app/dashboard/orders/page.tsx`

**Interfaces:**
- Consumes: `useMenus()`, `useCart()`, `useTables()`, `useOrders().createNewOrder`
- Produces: The Orders page (this doubles as the order-creation screen per the mockup — there is no separate `/orders/create` route)

**Design reference:** `m_n_h_nh_g_i_m_n_mobile/code.html` lines 176-278.

- [ ] **Step 1: CategoryTabs component**

Create `src/components/orders/category-tabs.tsx`:

```typescript
'use client';

export function CategoryTabs({
  categories,
  active,
  onChange,
}: {
  categories: string[];
  active: string;
  onChange: (category: string) => void;
}) {
  return (
    <div className="flex gap-stack-default overflow-x-auto no-scrollbar py-2">
      {['All', ...categories].map((cat) => (
        <button
          key={cat}
          onClick={() => onChange(cat)}
          className={`whitespace-nowrap px-6 py-2 rounded-full font-label-md transition-all active:scale-95 ${
            active === cat
              ? 'bg-primary text-on-primary'
              : 'bg-surface-card text-on-surface-variant border border-border-subtle'
          }`}
        >
          {cat}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: MenuBrowseGrid component**

Create `src/components/orders/menu-browse-grid.tsx`:

```typescript
'use client';

import { MenuItem } from '@/lib/types';

export function MenuBrowseGrid({
  items,
  onAdd,
}: {
  items: MenuItem[];
  onAdd: (item: MenuItem) => void;
}) {
  if (items.length === 0) {
    return <p className="text-center text-text-muted py-12">No dishes in this category</p>;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-stack-default md:gap-gutter-desktop">
      {items.map((dish) => (
        <div
          key={dish.id}
          className="bg-surface-card rounded-xl border border-border-subtle overflow-hidden flex flex-col group transition-all hover:shadow-lg"
        >
          <div className="h-32 md:h-40 overflow-hidden relative bg-surface-container-low">
            {dish.image ? (
              <img
                src={dish.image}
                alt={dish.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                <span className="material-symbols-outlined text-4xl">restaurant</span>
              </div>
            )}
            <div className="absolute top-2 right-2 bg-background/90 backdrop-blur-sm px-2 py-1 rounded text-label-sm font-bold text-primary">
              {dish.price.toLocaleString()}đ
            </div>
          </div>
          <div className="p-3 flex flex-col flex-1">
            <h3 className="font-label-md text-on-surface line-clamp-1">{dish.name}</h3>
            <p className="text-label-sm text-on-surface-variant mt-1 line-clamp-2">{dish.description}</p>
            <button
              onClick={() => onAdd(dish)}
              className="mt-auto tap-target w-full bg-primary text-on-primary rounded-lg font-label-md flex items-center justify-center gap-2 active:scale-95 transition-transform mt-3"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              <span>Add</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: CartSummaryBar (floating bar)**

Create `src/components/orders/cart-summary-bar.tsx`:

```typescript
'use client';

export function CartSummaryBar({
  itemCount,
  total,
  onViewCart,
}: {
  itemCount: number;
  total: number;
  onViewCart: () => void;
}) {
  const visible = itemCount > 0;

  return (
    <div
      className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-lg z-40 transition-transform duration-300 ${
        visible ? 'translate-y-0' : 'translate-y-32'
      }`}
    >
      <div className="bg-secondary text-on-secondary p-4 rounded-2xl shadow-2xl flex justify-between items-center">
        <div className="flex flex-col">
          <span className="font-label-sm opacity-80 uppercase tracking-wider">
            {itemCount} Item{itemCount !== 1 ? 's' : ''} Selected
          </span>
          <span className="font-headline-md">{total.toLocaleString()}đ</span>
        </div>
        <button
          onClick={onViewCart}
          className="tap-target bg-on-secondary text-secondary px-8 rounded-xl font-bold flex items-center gap-2 active:scale-95 transition-transform"
        >
          <span>View Cart</span>
          <span className="material-symbols-outlined">shopping_cart_checkout</span>
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: CartDrawer (checkout: review items + assign table + submit)**

Create `src/components/orders/cart-drawer.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { OrderItem, RestaurantTable } from '@/lib/types';

export function CartDrawer({
  items,
  total,
  tables,
  onUpdateQuantity,
  onRemove,
  onClose,
  onSubmit,
  submitting,
}: {
  items: OrderItem[];
  total: number;
  tables: RestaurantTable[];
  onUpdateQuantity: (dishId: string, quantity: number) => void;
  onRemove: (dishId: string) => void;
  onClose: () => void;
  onSubmit: (tableId: string | null, notes: string) => Promise<void>;
  submitting: boolean;
}) {
  const [tableId, setTableId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const freeTables = tables.filter((t) => t.status === 'free');

  const handleSubmit = async () => {
    await onSubmit(tableId || null, notes);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end md:items-center justify-center z-50">
      <div className="bg-surface-card rounded-t-2xl md:rounded-2xl shadow-2xl w-full md:max-w-lg max-h-[85vh] overflow-y-auto">
        <div className="sticky top-0 bg-surface-card border-b border-border-subtle p-gutter-desktop flex justify-between items-center">
          <h2 className="font-headline-md text-headline-md">Your Order</h2>
          <button onClick={onClose} className="text-on-surface-variant text-2xl leading-none">×</button>
        </div>

        <div className="p-gutter-desktop space-y-stack-default">
          {items.map((item) => (
            <div key={item.dishId} className="flex justify-between items-center border-b border-border-subtle pb-3">
              <div className="flex-1">
                <p className="font-label-md">{item.dishName}</p>
                <p className="text-label-sm text-text-muted">{item.unitPrice.toLocaleString()}đ each</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onUpdateQuantity(item.dishId, item.quantity - 1)}
                  className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
                >
                  −
                </button>
                <span className="w-6 text-center font-label-md">{item.quantity}</span>
                <button
                  onClick={() => onUpdateQuantity(item.dishId, item.quantity + 1)}
                  className="tap-target w-8 h-8 rounded-full border border-border-subtle flex items-center justify-center"
                >
                  +
                </button>
                <button onClick={() => onRemove(item.dishId)} className="text-error ml-2">
                  <span className="material-symbols-outlined text-[20px]">delete</span>
                </button>
              </div>
            </div>
          ))}

          <div>
            <label className="font-label-md text-label-md text-on-surface-variant">Table (optional)</label>
            <select
              value={tableId}
              onChange={(e) => setTableId(e.target.value)}
              className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            >
              <option value="">No table (takeout)</option>
              {freeTables.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-label-md text-label-md text-on-surface-variant">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>

          <div className="flex justify-between font-headline-md pt-2">
            <span>Total</span>
            <span>{total.toLocaleString()}đ</span>
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || items.length === 0}
            className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {submitting ? 'Placing order...' : 'Place Order'}
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Orders page composing everything**

Create `src/app/dashboard/orders/page.tsx`:

```typescript
'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useMenus } from '@/lib/hooks/use-menus';
import { useTables } from '@/lib/hooks/use-tables';
import { useCart } from '@/lib/hooks/use-cart';
import { useOrders } from '@/lib/hooks/use-orders';
import { CategoryTabs } from '@/components/orders/category-tabs';
import { MenuBrowseGrid } from '@/components/orders/menu-browse-grid';
import { CartSummaryBar } from '@/components/orders/cart-summary-bar';
import { CartDrawer } from '@/components/orders/cart-drawer';

export default function OrdersPage() {
  const { menus, loading: menusLoading } = useMenus();
  const { tables } = useTables();
  const cart = useCart();
  const { createNewOrder } = useOrders();
  const router = useRouter();

  const [category, setCategory] = useState('All');
  const [cartOpen, setCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const categories = useMemo(() => Array.from(new Set(menus.map((m) => m.category))), [menus]);
  const visibleItems = useMemo(
    () => menus.filter((m) => m.available && (category === 'All' || m.category === category)),
    [menus, category]
  );

  const handleSubmit = async (tableId: string | null, notes: string) => {
    setSubmitting(true);
    try {
      const table = tables.find((t) => t.id === tableId);
      const orderId = await createNewOrder(cart.items, cart.total, tableId, table?.label || null, notes);
      cart.clear();
      setCartOpen(false);
      router.push(`/dashboard/orders/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (menusLoading) {
    return <div className="text-center py-12 text-text-muted">Loading menu...</div>;
  }

  return (
    <div className="pb-32">
      <div className="p-gutter-mobile md:p-gutter-desktop">
        <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg mb-4">
          New Order
        </h1>
        <CategoryTabs categories={categories} active={category} onChange={setCategory} />
      </div>

      <div className="px-gutter-mobile md:px-gutter-desktop">
        <MenuBrowseGrid items={visibleItems} onAdd={(item) => cart.addItem(item)} />
      </div>

      <CartSummaryBar itemCount={cart.itemCount} total={cart.total} onViewCart={() => setCartOpen(true)} />

      {cartOpen && (
        <CartDrawer
          items={cart.items}
          total={cart.total}
          tables={tables}
          onUpdateQuantity={cart.updateQuantity}
          onRemove={cart.removeItem}
          onClose={() => setCartOpen(false)}
          onSubmit={handleSubmit}
          submitting={submitting}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add src/components/orders/category-tabs.tsx src/components/orders/menu-browse-grid.tsx src/components/orders/cart-summary-bar.tsx src/components/orders/cart-drawer.tsx src/app/dashboard/orders/page.tsx
git commit -m "feat: build cart-based order creation screen

Matches the Stitch mobile mockup exactly: category tabs, menu grid
with Add buttons, floating cart summary bar, and a checkout drawer
that assigns an optional table before submitting.

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 8: Order List View, Order Detail & Status Management

**Files:**
- Create: `src/components/orders/order-status-badge.tsx`
- Create: `src/components/orders/order-detail.tsx`
- Create: `src/app/dashboard/orders/[id]/page.tsx`
- Modify: `src/app/dashboard/orders/page.tsx` (add a toggle between "Browse" and "Active Orders" list — active orders reuses the same route's state)

**Interfaces:**
- Consumes: `useOrders()`, `Order` type
- Produces: Order detail page with status progression + payment trigger (payment UI wired in Task 10)

- [ ] **Step 1: OrderStatusBadge**

Create `src/components/orders/order-status-badge.tsx`:

```typescript
import { OrderStatus } from '@/lib/types';

const STYLES: Record<OrderStatus, string> = {
  pending: 'bg-status-pending/20 text-status-pending',
  preparing: 'bg-status-preparing/20 text-status-preparing',
  ready: 'bg-status-ready/20 text-status-ready',
  paid: 'bg-status-paid/20 text-status-paid',
  cancelled: 'bg-error-container text-error',
};

const LABELS: Record<OrderStatus, string> = {
  pending: 'PENDING',
  preparing: 'PREPARING',
  ready: 'READY',
  paid: 'PAID',
  cancelled: 'CANCELLED',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`px-2 py-0.5 rounded font-label-sm text-label-sm ${STYLES[status]}`}>
      {LABELS[status]}
    </span>
  );
}
```

- [ ] **Step 2: Add an "Active Orders" list to the Orders page**

Modify `src/app/dashboard/orders/page.tsx` — add above the category tabs a simple tab switcher and an orders list branch:

```typescript
// Add these imports at the top
import Link from 'next/link';
import { useOrders } from '@/lib/hooks/use-orders';
import { OrderStatusBadge } from '@/components/orders/order-status-badge';

// Inside OrdersPage, add state and the orders hook:
const [view, setView] = useState<'browse' | 'active'>('browse');
const { orders } = useOrders();
const activeOrders = orders.filter((o) => o.status !== 'paid' && o.status !== 'cancelled');

// Replace the <h1> block with a tab header:
<div className="flex items-center justify-between mb-4">
  <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg">
    Orders
  </h1>
  <div className="flex gap-2">
    <button
      onClick={() => setView('browse')}
      className={`px-4 py-2 rounded-full font-label-md ${view === 'browse' ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant'}`}
    >
      New Order
    </button>
    <button
      onClick={() => setView('active')}
      className={`px-4 py-2 rounded-full font-label-md ${view === 'active' ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface-variant'}`}
    >
      Active ({activeOrders.length})
    </button>
  </div>
</div>

// Wrap the CategoryTabs + MenuBrowseGrid block in: {view === 'browse' && (...)}
// Add a sibling branch:
{view === 'active' && (
  <div className="px-gutter-mobile md:px-gutter-desktop grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {activeOrders.length === 0 ? (
      <p className="col-span-full text-center text-text-muted py-12">No active orders</p>
    ) : (
      activeOrders.map((order) => (
        <Link key={order.id} href={`/dashboard/orders/${order.id}`}>
          <div className="bg-surface-card border border-border-subtle rounded-lg p-4 hover:shadow-lg transition">
            <div className="flex justify-between items-start mb-2">
              <p className="font-label-md">{order.tableLabel || 'Takeout'}</p>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="text-body-md text-on-surface-variant">
              {order.items.reduce((s, i) => s + i.quantity, 0)} items
            </p>
            <p className="font-headline-md mt-2">{order.totalAmount.toLocaleString()}đ</p>
          </div>
        </Link>
      ))
    )}
  </div>
)}
```

- [ ] **Step 3: OrderDetail component**

Create `src/components/orders/order-detail.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { Order, OrderStatus } from '@/lib/types';
import { useOrders } from '@/lib/hooks/use-orders';
import { useRestaurant } from '@/lib/hooks/use-restaurant';
import { OrderStatusBadge } from './order-status-badge';
import { PaymentModal } from '@/components/payment/payment-modal';

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  pending: 'preparing',
  preparing: 'ready',
  ready: 'paid',
  paid: null,
  cancelled: null,
};

export function OrderDetail({ order }: { order: Order }) {
  const { updateStatus, recordPayment } = useOrders();
  const { canManage } = useRestaurant();
  const [showPayment, setShowPayment] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleAdvance = async () => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    setBusy(true);
    try {
      await updateStatus(order.id, next);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop max-w-2xl">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="font-headline-lg text-headline-lg">{order.tableLabel || 'Takeout Order'}</h1>
          <p className="text-label-sm text-text-muted">#{order.id.slice(-8)} · {order.createdAt.toLocaleString('vi-VN')}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="bg-surface-card border border-border-subtle rounded-xl p-gutter-desktop">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex justify-between border-b border-border-subtle py-2 last:border-0">
            <div>
              <p className="font-label-md">{item.dishName}</p>
              <p className="text-label-sm text-text-muted">x{item.quantity}</p>
            </div>
            <p className="font-label-md">{item.totalPrice.toLocaleString()}đ</p>
          </div>
        ))}
        <div className="flex justify-between font-headline-md pt-4 mt-2 border-t border-border-subtle">
          <span>Total</span>
          <span>{order.totalAmount.toLocaleString()}đ</span>
        </div>
      </div>

      {order.notes && (
        <div className="bg-status-pending/10 border border-status-pending/30 rounded-lg p-4">
          <p className="font-label-sm text-status-pending mb-1">Notes</p>
          <p className="text-body-md">{order.notes}</p>
        </div>
      )}

      {canManage && order.status !== 'paid' && order.status !== 'cancelled' && (
        <div className="space-y-3">
          {NEXT_STATUS[order.status] && (
            <button
              onClick={handleAdvance}
              disabled={busy}
              className="tap-target w-full bg-secondary text-on-secondary rounded-lg font-label-md disabled:opacity-50"
            >
              Mark as {NEXT_STATUS[order.status]}
            </button>
          )}
          {order.status === 'ready' && (
            <button
              onClick={() => setShowPayment(true)}
              className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md"
            >
              Record Payment
            </button>
          )}
        </div>
      )}

      {showPayment && (
        <PaymentModal
          amount={order.totalAmount}
          onConfirm={async (method, changeAmount) => {
            await recordPayment(order.id, order.totalAmount, method, changeAmount);
            setShowPayment(false);
          }}
          onCancel={() => setShowPayment(false)}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 4: Order detail page**

Create `src/app/dashboard/orders/[id]/page.tsx`:

```typescript
'use client';

import { useParams } from 'next/navigation';
import { useMemo } from 'react';
import { useOrders } from '@/lib/hooks/use-orders';
import { OrderDetail } from '@/components/orders/order-detail';

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = params.id as string;
  const { orders, loading } = useOrders();
  const order = useMemo(() => orders.find((o) => o.id === orderId), [orders, orderId]);

  if (loading) return <div className="text-center py-12 text-text-muted">Loading order...</div>;
  if (!order) return <div className="text-center py-12 text-error">Order not found</div>;

  return <OrderDetail order={order} />;
}
```

- [ ] **Step 5: Commit**

```bash
git add src/components/orders/order-status-badge.tsx src/components/orders/order-detail.tsx src/app/dashboard/orders/
git commit -m "feat: add order status management and detail view

- Active/New Order tab switcher on the Orders page
- OrderDetail shows itemized order, status progression, payment trigger
- Paying an order frees its assigned table (via useOrders/recordPayment)

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 9: Payment Components (QR + Cash)

**Files:**
- Create: `src/components/payment/qr-code-display.tsx`
- Create: `src/components/payment/cash-payment.tsx`
- Create: `src/components/payment/payment-modal.tsx`

**Interfaces:**
- Produces: `<PaymentModal amount onConfirm onCancel>` consumed by `OrderDetail` (Task 8)

- [ ] **Step 1: QRCodeDisplay**

Create `src/components/payment/qr-code-display.tsx`:

```typescript
'use client';

export function QRCodeDisplay({ amount }: { amount: number }) {
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=momo://pay?amount=${amount}`;

  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="bg-white p-4 rounded-lg border-2 border-border-subtle">
        <img src={qrCodeUrl} alt="Payment QR code" className="w-56 h-56" />
      </div>
      <div className="text-center">
        <p className="text-label-sm text-text-muted">Amount to pay</p>
        <p className="font-headline-lg text-headline-lg">{amount.toLocaleString()}đ</p>
      </div>
      <p className="text-label-sm text-text-muted text-center">Customer scans with MoMo, QRPAY, or bank app</p>
    </div>
  );
}
```

- [ ] **Step 2: CashPayment**

Create `src/components/payment/cash-payment.tsx`:

```typescript
'use client';

import { useState } from 'react';

export function CashPayment({
  amount,
  onConfirm,
}: {
  amount: number;
  onConfirm: (changeAmount: number) => void;
}) {
  const [received, setReceived] = useState(amount);
  const change = received - amount;

  return (
    <div className="space-y-4">
      <div className="bg-surface-container-low rounded-lg p-4">
        <p className="text-label-sm text-text-muted">Amount Due</p>
        <p className="font-headline-lg text-headline-lg">{amount.toLocaleString()}đ</p>
      </div>

      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Amount Received (đ)</label>
        <input
          type="number"
          value={received}
          onChange={(e) => setReceived(parseInt(e.target.value) || 0)}
          className="mt-1 w-full px-4 py-3 text-body-lg border-2 border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>

      <div className={`rounded-lg p-4 ${change >= 0 ? 'bg-status-ready/10' : 'bg-error-container'}`}>
        <p className={`text-label-sm ${change >= 0 ? 'text-status-ready' : 'text-error'}`}>Change</p>
        <p className="font-headline-lg text-headline-lg">{change.toLocaleString()}đ</p>
      </div>

      <button
        onClick={() => onConfirm(change)}
        disabled={change < 0}
        className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md disabled:opacity-50"
      >
        Confirm Payment
      </button>
    </div>
  );
}
```

- [ ] **Step 3: PaymentModal**

Create `src/components/payment/payment-modal.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { QRCodeDisplay } from './qr-code-display';
import { CashPayment } from './cash-payment';

export function PaymentModal({
  amount,
  onConfirm,
  onCancel,
}: {
  amount: number;
  onConfirm: (method: 'qr_code' | 'cash', changeAmount?: number) => Promise<void>;
  onCancel: () => void;
}) {
  const [method, setMethod] = useState<'qr_code' | 'cash' | null>(null);
  const [busy, setBusy] = useState(false);

  const confirm = async (changeAmount?: number) => {
    setBusy(true);
    try {
      await onConfirm(method!, changeAmount);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-surface-card rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-surface-card border-b border-border-subtle p-gutter-desktop flex justify-between items-center">
          <h2 className="font-headline-md text-headline-md">Record Payment</h2>
          <button onClick={onCancel} disabled={busy} className="text-on-surface-variant text-2xl leading-none">×</button>
        </div>

        <div className="p-gutter-desktop">
          {!method && (
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setMethod('qr_code')}
                className="p-6 border-2 border-border-subtle rounded-lg hover:border-primary transition-colors"
              >
                <p className="text-2xl mb-2">📱</p>
                <p className="font-label-md">QR Code</p>
              </button>
              <button
                onClick={() => setMethod('cash')}
                className="p-6 border-2 border-border-subtle rounded-lg hover:border-secondary transition-colors"
              >
                <p className="text-2xl mb-2">💵</p>
                <p className="font-label-md">Cash</p>
              </button>
            </div>
          )}

          {method === 'qr_code' && (
            <div className="space-y-4">
              <button onClick={() => setMethod(null)} className="text-primary text-label-sm">← Back</button>
              <QRCodeDisplay amount={amount} />
              <button
                onClick={() => confirm()}
                disabled={busy}
                className="tap-target w-full bg-status-ready text-white rounded-lg font-label-md disabled:opacity-50"
              >
                {busy ? 'Processing...' : 'Customer Paid'}
              </button>
            </div>
          )}

          {method === 'cash' && (
            <div className="space-y-4">
              <button onClick={() => setMethod(null)} className="text-primary text-label-sm">← Back</button>
              <CashPayment amount={amount} onConfirm={(changeAmount) => confirm(changeAmount)} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/payment/
git commit -m "feat: add QR code and cash payment components

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 10: Menu Management — Desktop Data Table + Mobile Card Grid

**Files:**
- Create: `src/components/menu/dish-form.tsx`
- Create: `src/components/menu/menu-table.tsx`
- Create: `src/components/menu/menu-card-grid.tsx`
- Create: `src/app/dashboard/menu/page.tsx`
- Create: `src/app/dashboard/menu/[id]/page.tsx`

**Interfaces:**
- Consumes: `useMenus()`, `MenuItem` type
- Produces: Menu management page — desktop renders `<MenuTable>`, mobile renders `<MenuCardGrid>` (both driven by the same `useMenus()` data, switched via Tailwind `hidden md:block` / `md:hidden`)

**Design reference:** `qu_n_l_th_c_n_desktop/code.html` lines 213-419 (filters, table, floating action button).

- [ ] **Step 1: DishForm**

Create `src/components/menu/dish-form.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { MenuItem } from '@/lib/types';

const CATEGORIES = ['Rice Dishes', 'Noodle Dishes', 'Soup', 'Appetizers', 'Beverages', 'Desserts'];

export function DishForm({
  onSubmit,
  initialData,
  loading,
}: {
  onSubmit: (data: { name: string; category: string; price: number; description: string }) => Promise<void>;
  initialData?: MenuItem;
  loading?: boolean;
}) {
  const [name, setName] = useState(initialData?.name || '');
  const [category, setCategory] = useState(initialData?.category || '');
  const [price, setPrice] = useState(initialData?.price || 0);
  const [description, setDescription] = useState(initialData?.description || '');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name || !category || !price) {
      setError('Please fill in all required fields');
      return;
    }
    await onSubmit({ name, category, price, description });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-stack-loose">
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Dish Name *</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Category *</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        >
          <option value="">Select category...</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Price (đ) *</label>
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(parseInt(e.target.value) || 0)}
          required
          min={0}
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      <div>
        <label className="font-label-md text-label-md text-on-surface-variant">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="mt-1 w-full px-4 py-3 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
      {error && <p className="text-error text-label-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="tap-target w-full bg-primary text-on-primary rounded-lg font-label-md disabled:opacity-50"
      >
        {loading ? 'Saving...' : initialData ? 'Update Dish' : 'Add Dish'}
      </button>
    </form>
  );
}
```

- [ ] **Step 2: MenuTable (desktop)**

Create `src/components/menu/menu-table.tsx`:

```typescript
'use client';

import Link from 'next/link';
import { MenuItem } from '@/lib/types';
import { useMenus } from '@/lib/hooks/use-menus';

export function MenuTable({ items }: { items: MenuItem[] }) {
  const { updateMenu } = useMenus();

  return (
    <div className="hidden md:block bg-surface-card border border-border-subtle rounded-xl shadow-sm overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-surface-container-low border-b border-border-subtle">
            <th className="px-6 py-4 font-label-md text-text-muted">Item Details</th>
            <th className="px-6 py-4 font-label-md text-text-muted">Category</th>
            <th className="px-6 py-4 font-label-md text-text-muted">Price</th>
            <th className="px-6 py-4 font-label-md text-text-muted text-center">Status</th>
            <th className="px-6 py-4 font-label-md text-text-muted text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-subtle">
          {items.map((item) => (
            <tr key={item.id} className={`hover:bg-surface-container-low transition-colors ${!item.available ? 'opacity-70' : ''}`}>
              <td className="px-6 py-4">
                <div className="flex items-center gap-4">
                  <div className={`w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-surface-container-low ${!item.available ? 'grayscale' : ''}`}>
                    {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
                  </div>
                  <div>
                    <p className="font-label-md text-text-main">{item.name}</p>
                    <p className="font-label-sm text-text-muted truncate max-w-[200px]">{item.description}</p>
                  </div>
                </div>
              </td>
              <td className="px-6 py-4">
                <span className="bg-surface-container-highest px-3 py-1 rounded-full font-label-sm text-on-surface-variant">
                  {item.category}
                </span>
              </td>
              <td className="px-6 py-4 font-label-md text-text-main">{item.price.toLocaleString()}đ</td>
              <td className="px-6 py-4">
                <div className="flex justify-center">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.available}
                      onChange={(e) => updateMenu(item.id, { available: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-surface-container-highest rounded-full peer-checked:bg-primary transition-colors relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5"></div>
                  </label>
                </div>
              </td>
              <td className="px-6 py-4 text-right">
                <Link href={`/dashboard/menu/${item.id}`} className="p-2 hover:bg-surface-container-high rounded-full inline-flex text-on-surface-variant">
                  <span className="material-symbols-outlined">edit</span>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 3: MenuCardGrid (mobile)**

Create `src/components/menu/menu-card-grid.tsx`:

```typescript
'use client';

import Link from 'next/link';
import { MenuItem } from '@/lib/types';

export function MenuCardGrid({ items }: { items: MenuItem[] }) {
  return (
    <div className="md:hidden grid grid-cols-2 gap-stack-default">
      {items.map((item) => (
        <Link key={item.id} href={`/dashboard/menu/${item.id}`}>
          <div className={`bg-surface-card rounded-xl border border-border-subtle overflow-hidden ${!item.available ? 'opacity-70' : ''}`}>
            <div className="h-28 bg-surface-container-low relative">
              {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
              <div className="absolute top-2 right-2 bg-background/90 px-2 py-1 rounded text-label-sm font-bold text-primary">
                {item.price.toLocaleString()}đ
              </div>
            </div>
            <div className="p-3">
              <p className="font-label-md line-clamp-1">{item.name}</p>
              <p className="text-label-sm text-text-muted">{item.category}</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Menu management page (filters + table/grid + FAB)**

Create `src/app/dashboard/menu/page.tsx`:

```typescript
'use client';

import { useState, useMemo } from 'react';
import { useMenus } from '@/lib/hooks/use-menus';
import { MenuTable } from '@/components/menu/menu-table';
import { MenuCardGrid } from '@/components/menu/menu-card-grid';
import { DishForm } from '@/components/menu/dish-form';

export default function MenuPage() {
  const { menus, loading, addMenu } = useMenus();
  const [category, setCategory] = useState('All Items');
  const [showForm, setShowForm] = useState(false);
  const [adding, setAdding] = useState(false);

  const categories = useMemo(() => Array.from(new Set(menus.map((m) => m.category))), [menus]);
  const filtered = useMemo(
    () => (category === 'All Items' ? menus : menus.filter((m) => m.category === category)),
    [menus, category]
  );

  const handleAdd = async (data: { name: string; category: string; price: number; description: string }) => {
    setAdding(true);
    try {
      await addMenu(data.name, data.category, data.price, data.description);
      setShowForm(false);
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-text-muted">Loading menu...</div>;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop pb-24 md:pb-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-mobile">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-text-main">Menu Management</h1>
          <p className="font-body-md text-text-muted">Configure and update your restaurant&apos;s digital menu items.</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="hidden md:flex bg-primary text-on-primary font-label-md px-6 py-3 rounded-lg items-center gap-base"
        >
          <span className="material-symbols-outlined">add</span>
          Add New Dish
        </button>
      </header>

      <div className="bg-surface-card border border-border-subtle rounded-xl p-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {['All Items', ...categories].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`whitespace-nowrap px-4 py-2 rounded-full font-label-md ${
              category === cat ? 'bg-primary-fixed text-on-primary-fixed' : 'bg-surface-container-low text-on-surface-variant'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {showForm && (
        <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
          <h2 className="font-headline-md text-headline-md mb-4">Add New Dish</h2>
          <DishForm onSubmit={handleAdd} loading={adding} />
          <button onClick={() => setShowForm(false)} className="mt-4 text-text-muted text-label-sm">Cancel</button>
        </div>
      )}

      <MenuTable items={filtered} />
      <MenuCardGrid items={filtered} />

      <button
        onClick={() => setShowForm(true)}
        className="md:hidden fixed bottom-20 right-6 w-14 h-14 rounded-full bg-primary text-on-primary shadow-xl flex items-center justify-center active:scale-90 transition-transform"
      >
        <span className="material-symbols-outlined">add</span>
      </button>
    </div>
  );
}
```

- [ ] **Step 5: Edit dish page**

Create `src/app/dashboard/menu/[id]/page.tsx`:

```typescript
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useMenus } from '@/lib/hooks/use-menus';
import { DishForm } from '@/components/menu/dish-form';

export default function EditDishPage() {
  const params = useParams();
  const dishId = params.id as string;
  const { menus, updateMenu } = useMenus();
  const router = useRouter();
  const [updating, setUpdating] = useState(false);

  const dish = useMemo(() => menus.find((m) => m.id === dishId), [menus, dishId]);

  const handleUpdate = async (data: { name: string; category: string; price: number; description: string }) => {
    setUpdating(true);
    try {
      await updateMenu(dishId, data);
      router.push('/dashboard/menu');
    } finally {
      setUpdating(false);
    }
  };

  if (!dish) return <div className="text-center py-12 text-error">Dish not found</div>;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop max-w-2xl space-y-gutter-desktop">
      <h1 className="font-headline-lg text-headline-lg">Edit Dish</h1>
      <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
        <DishForm initialData={dish} onSubmit={handleUpdate} loading={updating} />
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add src/components/menu/ src/app/dashboard/menu/
git commit -m "feat: build menu management matching Stitch desktop table

- Desktop: data table with thumbnail/category/price/availability toggle
- Mobile: 2-column card grid + floating action button
- Shared category filter pills and DishForm across both viewports

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 11: Table (Floor) Management Page

**Files:**
- Create: `src/components/tables/table-grid.tsx`
- Create: `src/app/dashboard/inventory/page.tsx` (placeholder inventory list — MVP-light, backed by `InventoryItem` type)
- Create: `src/app/dashboard/tables/page.tsx`

**Interfaces:**
- Consumes: `useTables()`
- Produces: A simple floor-plan grid for managers to see table status and manually free/occupy a table.

- [ ] **Step 1: TableGrid component**

Create `src/components/tables/table-grid.tsx`:

```typescript
'use client';

import Link from 'next/link';
import { RestaurantTable } from '@/lib/types';

const STATUS_STYLES: Record<RestaurantTable['status'], string> = {
  free: 'bg-status-ready/10 border-status-ready text-status-ready',
  occupied: 'bg-status-pending/10 border-status-pending text-status-pending',
  reserved: 'bg-secondary/10 border-secondary text-secondary',
};

export function TableGrid({ tables }: { tables: RestaurantTable[] }) {
  if (tables.length === 0) {
    return <p className="text-center text-text-muted py-12">No tables configured yet</p>;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {tables.map((table) => (
        <div
          key={table.id}
          className={`border-2 rounded-xl p-4 text-center ${STATUS_STYLES[table.status]}`}
        >
          <p className="font-headline-md text-headline-md">{table.label}</p>
          <p className="font-label-sm text-label-sm uppercase mt-1">{table.status}</p>
          <p className="text-label-sm mt-1">{table.capacity} seats</p>
          {table.currentOrderId && (
            <Link
              href={`/dashboard/orders/${table.currentOrderId}`}
              className="mt-2 inline-block text-label-sm underline"
            >
              View order
            </Link>
          )}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Tables page**

Create `src/app/dashboard/tables/page.tsx`:

```typescript
'use client';

import { useState } from 'react';
import { useTables } from '@/lib/hooks/use-tables';
import { TableGrid } from '@/components/tables/table-grid';

export default function TablesPage() {
  const { tables, loading, addTable } = useTables();
  const [label, setLabel] = useState('');
  const [capacity, setCapacity] = useState(4);
  const [adding, setAdding] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label) return;
    setAdding(true);
    try {
      await addTable(label, capacity);
      setLabel('');
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <div className="text-center py-12 text-text-muted">Loading tables...</div>;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <h1 className="font-headline-lg text-headline-lg">Floor Plan</h1>

      <form onSubmit={handleAdd} className="flex gap-2 flex-wrap items-end bg-surface-card p-4 rounded-xl border border-border-subtle">
        <div>
          <label className="font-label-sm text-label-sm text-on-surface-variant">Table Label</label>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Table #01"
            className="block mt-1 px-3 py-2 border border-border-subtle rounded-lg"
          />
        </div>
        <div>
          <label className="font-label-sm text-label-sm text-on-surface-variant">Capacity</label>
          <input
            type="number"
            value={capacity}
            onChange={(e) => setCapacity(parseInt(e.target.value) || 1)}
            min={1}
            className="block mt-1 px-3 py-2 border border-border-subtle rounded-lg w-20"
          />
        </div>
        <button
          type="submit"
          disabled={adding}
          className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-md disabled:opacity-50"
        >
          Add Table
        </button>
      </form>

      <TableGrid tables={tables} />
    </div>
  );
}
```

- [ ] **Step 3: Minimal Inventory page (MVP — list + stock display only)**

Create `src/app/dashboard/inventory/page.tsx`:

```typescript
'use client';

import { useMenus } from '@/lib/hooks/use-menus';

export default function InventoryPage() {
  const { menus, loading } = useMenus();

  if (loading) return <div className="text-center py-12 text-text-muted">Loading...</div>;

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <h1 className="font-headline-lg text-headline-lg">Inventory</h1>
      <p className="text-text-muted">
        Stock tracking is a Phase 2 feature. For now, use the availability toggle on the{' '}
        <a href="/dashboard/menu" className="text-primary underline">Menu Management</a> page to mark items in/out of stock.
      </p>
      <div className="bg-surface-card border border-border-subtle rounded-xl divide-y divide-border-subtle">
        {menus.map((m) => (
          <div key={m.id} className="flex justify-between items-center px-6 py-4">
            <span className="font-label-md">{m.name}</span>
            <span className={`font-label-sm px-2 py-0.5 rounded-full ${m.available ? 'bg-status-ready/20 text-status-ready' : 'bg-error-container text-error'}`}>
              {m.available ? 'Available' : 'Unavailable'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/tables/ src/app/dashboard/tables/ src/app/dashboard/inventory/
git commit -m "feat: add floor/table management and minimal inventory view

- TableGrid shows free/occupied/reserved status with quick link to active order
- Inventory page is intentionally MVP-light (Phase 2 note); availability
  toggle already lives on Menu Management

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 12: Dashboard Home (metrics, live orders, sales trend)

**Files:**
- Create: `src/components/dashboard/metric-card.tsx`
- Create: `src/components/dashboard/live-orders-panel.tsx`
- Create: `src/components/dashboard/sales-trend-chart.tsx`
- Create: `src/app/dashboard/page.tsx`

**Interfaces:**
- Consumes: `useOrders()`, `useTables()`
- Produces: The Dashboard home page. Note: the mockup's "Staff on Duty" panel is dropped — there is no staff/personnel data model in this MVP scope; it is called out as a Phase 2 gap, not silently omitted.

**Design reference:** `dashboard_qu_n_l_desktop/code.html` lines 198-424.

- [ ] **Step 1: MetricCard**

Create `src/components/dashboard/metric-card.tsx`:

```typescript
export function MetricCard({
  label,
  value,
  icon,
  iconBg,
  iconColor,
  footer,
}: {
  label: string;
  value: string;
  icon: string;
  iconBg: string;
  iconColor: string;
  footer?: React.ReactNode;
}) {
  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle p-gutter-desktop flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="font-label-md text-label-md text-on-surface-variant">{label}</p>
          <h3 className="font-metric-xl text-metric-xl text-on-surface mt-1">{value}</h3>
        </div>
        <div className={`p-3 rounded-lg ${iconBg} ${iconColor}`}>
          <span className="material-symbols-outlined">{icon}</span>
        </div>
      </div>
      {footer}
    </div>
  );
}
```

- [ ] **Step 2: LiveOrdersPanel**

Create `src/components/dashboard/live-orders-panel.tsx`:

```typescript
'use client';

import Link from 'next/link';
import { Order } from '@/lib/types';

const STRIPE: Record<Order['status'], string> = {
  pending: 'bg-status-pending',
  preparing: 'bg-status-preparing',
  ready: 'bg-status-ready',
  paid: 'bg-status-paid',
  cancelled: 'bg-error',
};

export function LiveOrdersPanel({ orders }: { orders: Order[] }) {
  const active = orders.filter((o) => o.status !== 'paid' && o.status !== 'cancelled').slice(0, 10);

  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle flex flex-col h-[600px]">
      <div className="p-4 border-b border-border-subtle flex justify-between items-center bg-surface-container-low rounded-t-xl">
        <h4 className="font-headline-md text-headline-md">Live Orders</h4>
        <span className="px-2 py-1 bg-primary text-on-primary rounded font-label-sm text-label-sm">
          {active.length} Active
        </span>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {active.length === 0 ? (
          <p className="text-center text-text-muted py-8">No active orders</p>
        ) : (
          active.map((order) => (
            <Link key={order.id} href={`/dashboard/orders/${order.id}`}>
              <div className="relative pl-3 bg-surface-bright border border-border-subtle rounded-lg overflow-hidden hover:scale-[1.02] transition-all">
                <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${STRIPE[order.status]}`}></div>
                <div className="p-4">
                  <div className="flex justify-between items-start">
                    <h5 className="font-label-md text-label-md">{order.tableLabel || 'Takeout'}</h5>
                  </div>
                  <p className="text-body-md text-on-surface-variant mt-1">
                    {order.items.map((i) => `${i.quantity}x ${i.dishName}`).join(', ')}
                  </p>
                  <span className="font-label-sm text-label-sm mt-2 inline-block uppercase text-on-surface-variant">
                    {order.status}
                  </span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: SalesTrendChart (simple SVG, no charting library)**

Create `src/components/dashboard/sales-trend-chart.tsx`:

```typescript
'use client';

import { useMemo } from 'react';
import { Order } from '@/lib/types';

export function SalesTrendChart({ orders }: { orders: Order[] }) {
  const points = useMemo(() => {
    const hours = Array.from({ length: 6 }, (_, i) => 12 + i * 2); // 12PM..10PM
    const paidToday = orders.filter((o) => o.status === 'paid');
    return hours.map((h) => {
      const revenue = paidToday
        .filter((o) => o.paidAt && o.paidAt.getHours() >= h && o.paidAt.getHours() < h + 2)
        .reduce((sum, o) => sum + o.totalAmount, 0);
      return revenue;
    });
  }, [orders]);

  const max = Math.max(...points, 1);
  const toY = (v: number) => 180 - (v / max) * 160;
  const path = points.map((v, i) => `${i === 0 ? 'M' : 'L'}${i * 80},${toY(v)}`).join(' ');

  return (
    <div className="bg-surface-card rounded-xl border border-border-subtle p-gutter-desktop h-full min-h-[400px] flex flex-col">
      <h4 className="font-headline-md text-headline-md mb-6">Sales Trend (Today)</h4>
      <div className="flex-1 relative">
        <svg className="w-full h-full text-primary" viewBox="0 0 400 200">
          <path d={`${path} V200 H0 Z`} fill="currentColor" opacity="0.1" />
          <path d={path} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <div className="flex justify-between mt-4 text-label-sm text-on-surface-variant">
          {['12 PM', '2 PM', '4 PM', '6 PM', '8 PM', '10 PM'].map((t) => <span key={t}>{t}</span>)}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Dashboard home page**

Create `src/app/dashboard/page.tsx`:

```typescript
'use client';

import { useMemo } from 'react';
import { useOrders } from '@/lib/hooks/use-orders';
import { useTables } from '@/lib/hooks/use-tables';
import { MetricCard } from '@/components/dashboard/metric-card';
import { LiveOrdersPanel } from '@/components/dashboard/live-orders-panel';
import { SalesTrendChart } from '@/components/dashboard/sales-trend-chart';

export default function DashboardPage() {
  const { orders } = useOrders();
  const { occupiedCount, totalCount } = useTables();

  const todaysOrders = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return orders.filter((o) => o.createdAt >= start);
  }, [orders]);

  const dailyRevenue = useMemo(
    () => todaysOrders.filter((o) => o.status === 'paid').reduce((sum, o) => sum + o.totalAmount, 0),
    [todaysOrders]
  );

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop">
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-desktop">
        <MetricCard
          label="Daily Revenue"
          value={`${dailyRevenue.toLocaleString()}đ`}
          icon="payments"
          iconBg="bg-primary-fixed"
          iconColor="text-primary"
        />
        <MetricCard
          label="Total Orders (Today)"
          value={String(todaysOrders.length)}
          icon="receipt_long"
          iconBg="bg-secondary-container"
          iconColor="text-secondary"
        />
        <MetricCard
          label="Active Tables"
          value={`${occupiedCount}/${totalCount}`}
          icon="table_restaurant"
          iconBg="bg-primary-fixed"
          iconColor="text-tertiary"
          footer={
            <div className="w-full bg-surface-container rounded-full h-2 mt-2">
              <div
                className="bg-primary h-2 rounded-full"
                style={{ width: totalCount ? `${(occupiedCount / totalCount) * 100}%` : '0%' }}
              />
            </div>
          }
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop">
        <section className="lg:col-span-5">
          <LiveOrdersPanel orders={orders} />
        </section>
        <section className="lg:col-span-7">
          <SalesTrendChart orders={todaysOrders} />
        </section>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/components/dashboard/ src/app/dashboard/page.tsx
git commit -m "feat: build Dashboard home matching Stitch mockup

- Daily Revenue / Total Orders / Active Tables metric cards
- Live Orders panel with color-coded status stripes
- Sales trend chart (lightweight inline SVG, no charting library)
- Staff-on-duty panel intentionally omitted (no personnel data model
  in MVP scope — tracked as a Phase 2 gap, not silently dropped)

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 13: Reports Page (bento metrics + donut chart + top sellers + transactions)

**Files:**
- Create: `src/lib/hooks/use-reports.ts`
- Create: `src/components/reports/metric-bento-card.tsx`
- Create: `src/components/reports/revenue-bar-chart.tsx`
- Create: `src/components/reports/payment-donut-chart.tsx`
- Create: `src/components/reports/transaction-table.tsx`
- Create: `src/app/dashboard/reports/page.tsx`

**Interfaces:**
- Consumes: `useOrders()`
- Produces: Reports page matching the bento-grid + donut chart mockup.

**Design reference:** `b_o_c_o_ph_n_t_ch_desktop/code.html` lines 219-493.

- [ ] **Step 1: useReports hook**

Create `src/lib/hooks/use-reports.ts`:

```typescript
'use client';

import { useMemo } from 'react';
import { useOrders } from './use-orders';

export function useReports() {
  const { orders } = useOrders();

  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todays = orders.filter((o) => o.createdAt >= today);
    const paid = todays.filter((o) => o.status === 'paid');

    const totalRevenue = paid.reduce((sum, o) => sum + o.totalAmount, 0);
    const averageOrder = paid.length ? totalRevenue / paid.length : 0;

    const topItemsMap: Record<string, { name: string; count: number; revenue: number }> = {};
    todays.forEach((o) =>
      o.items.forEach((item) => {
        if (!topItemsMap[item.dishId]) topItemsMap[item.dishId] = { name: item.dishName, count: 0, revenue: 0 };
        topItemsMap[item.dishId].count += item.quantity;
        topItemsMap[item.dishId].revenue += item.totalPrice;
      })
    );
    const topItems = Object.values(topItemsMap).sort((a, b) => b.count - a.count).slice(0, 5);

    const byMethod = { qr_code: 0, cash: 0 };
    paid.forEach((o) => {
      if (o.paymentMethod === 'qr_code') byMethod.qr_code += o.totalAmount;
      if (o.paymentMethod === 'cash') byMethod.cash += o.totalAmount;
    });
    const methodTotal = byMethod.qr_code + byMethod.cash || 1;

    const dayLabels = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    const byDay = dayLabels.map((_, idx) => {
      const dayOrders = orders.filter((o) => o.status === 'paid' && ((o.paidAt?.getDay() ?? 8) === (idx + 1) % 7));
      return dayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    });

    return {
      totalRevenue,
      averageOrder,
      activeOrders: todays.filter((o) => o.status !== 'paid' && o.status !== 'cancelled').length,
      topItems,
      paymentBreakdown: {
        qrPct: Math.round((byMethod.qr_code / methodTotal) * 100),
        cashPct: Math.round((byMethod.cash / methodTotal) * 100),
      },
      revenueByDay: dayLabels.map((label, i) => ({ label, amount: byDay[i] })),
      recentTransactions: paid.slice(0, 10),
    };
  }, [orders]);
}
```

- [ ] **Step 2: MetricBentoCard**

Create `src/components/reports/metric-bento-card.tsx`:

```typescript
export function MetricBentoCard({
  label,
  value,
  changeLabel,
  changeTone,
  barColor,
  barWidthPct,
}: {
  label: string;
  value: string;
  changeLabel: string;
  changeTone: 'positive' | 'negative' | 'neutral';
  barColor: string;
  barWidthPct: number;
}) {
  const toneClass =
    changeTone === 'positive'
      ? 'bg-status-ready/10 text-status-ready'
      : changeTone === 'negative'
      ? 'bg-error-container text-error'
      : 'bg-surface-container-highest text-on-surface-variant';

  return (
    <div className="bg-surface-card p-stack-loose rounded-xl border border-border-subtle hover:border-primary/30 transition-colors">
      <div className="flex items-start justify-between mb-2">
        <p className="text-label-md font-label-md text-text-muted">{label}</p>
        <span className={`px-2 py-1 text-xs font-bold rounded-lg ${toneClass}`}>{changeLabel}</span>
      </div>
      <p className="font-metric-xl text-metric-xl text-on-surface">{value}</p>
      <div className="mt-4 w-full h-1 bg-surface-container rounded-full overflow-hidden">
        <div className={`h-full ${barColor}`} style={{ width: `${barWidthPct}%` }} />
      </div>
    </div>
  );
}
```

- [ ] **Step 3: RevenueBarChart**

Create `src/components/reports/revenue-bar-chart.tsx`:

```typescript
'use client';

export function RevenueBarChart({ data }: { data: Array<{ label: string; amount: number }> }) {
  const max = Math.max(...data.map((d) => d.amount), 1);

  return (
    <div className="lg:col-span-2 bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
      <h3 className="font-headline-md text-headline-md text-on-surface mb-stack-loose">Revenue by Day</h3>
      <div className="h-64 flex items-end justify-between gap-2 pt-8">
        {data.map((d) => (
          <div key={d.label} className="flex-1 flex flex-col items-center group">
            <div
              className="w-full bg-primary/30 hover:bg-primary/50 rounded-t-lg transition-all"
              style={{ height: `${(d.amount / max) * 100}%`, minHeight: '2px' }}
            />
            <p className="text-[10px] mt-2 font-bold text-text-muted">{d.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: PaymentDonutChart**

Create `src/components/reports/payment-donut-chart.tsx`:

```typescript
'use client';

export function PaymentDonutChart({ qrPct, cashPct }: { qrPct: number; cashPct: number }) {
  const circumference = 2 * Math.PI * 80;
  const qrDash = (qrPct / 100) * circumference;

  return (
    <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle flex flex-col">
      <h3 className="font-headline-md text-headline-md text-on-surface mb-stack-default">Payment Methods</h3>
      <div className="flex-1 flex items-center justify-center relative my-4">
        <svg className="w-48 h-48 transform -rotate-90">
          <circle className="text-surface-container" cx="96" cy="96" fill="transparent" r="80" stroke="currentColor" strokeWidth="24" />
          <circle
            className="text-primary"
            cx="96" cy="96" fill="transparent" r="80" stroke="currentColor" strokeWidth="24"
            strokeDasharray={`${qrDash} ${circumference}`}
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <p className="font-display-lg text-display-lg text-on-surface leading-none">{qrPct}%</p>
          <p className="text-xs text-text-muted">Digital</p>
        </div>
      </div>
      <div className="space-y-stack-default mt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-primary"></div>
            <span className="text-label-md font-label-md">QR / Online</span>
          </div>
          <span className="text-label-md font-bold">{qrPct}%</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-secondary"></div>
            <span className="text-label-md font-label-md">Cash</span>
          </div>
          <span className="text-label-md font-bold">{cashPct}%</span>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: TransactionTable**

Create `src/components/reports/transaction-table.tsx`:

```typescript
'use client';

import { Order } from '@/lib/types';

export function TransactionTable({ orders }: { orders: Order[] }) {
  return (
    <div className="lg:col-span-2 bg-surface-card rounded-xl border border-border-subtle overflow-hidden flex flex-col">
      <div className="p-gutter-desktop border-b border-border-subtle">
        <h3 className="font-headline-md text-headline-md text-on-surface">Transaction History</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-surface-container-low border-b border-border-subtle">
            <tr>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">ID</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">Table</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase">Method</th>
              <th className="px-gutter-desktop py-4 font-label-sm text-label-sm text-text-muted uppercase text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-surface-container-low transition-colors">
                <td className="px-gutter-desktop py-4 font-label-md text-label-md">#{o.id.slice(-6).toUpperCase()}</td>
                <td className="px-gutter-desktop py-4 text-body-md">{o.tableLabel || 'Takeout'}</td>
                <td className="px-gutter-desktop py-4 text-body-md">{o.paymentMethod === 'qr_code' ? 'QR Code' : 'Cash'}</td>
                <td className="px-gutter-desktop py-4 font-bold text-right">{o.totalAmount.toLocaleString()}đ</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Reports page**

Create `src/app/dashboard/reports/page.tsx`:

```typescript
'use client';

import { useReports } from '@/lib/hooks/use-reports';
import { MetricBentoCard } from '@/components/reports/metric-bento-card';
import { RevenueBarChart } from '@/components/reports/revenue-bar-chart';
import { PaymentDonutChart } from '@/components/reports/payment-donut-chart';
import { TransactionTable } from '@/components/reports/transaction-table';

export default function ReportsPage() {
  const stats = useReports();

  return (
    <div className="p-gutter-mobile md:p-gutter-desktop space-y-gutter-desktop pb-24 md:pb-8">
      <div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface">Analytics & Reporting</h1>
        <p className="text-body-md text-text-muted">Insightful data to drive your kitchen&apos;s efficiency.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-stack-loose">
        <MetricBentoCard
          label="Total Revenue (Today)"
          value={`${stats.totalRevenue.toLocaleString()}đ`}
          changeLabel="Today"
          changeTone="positive"
          barColor="bg-primary"
          barWidthPct={75}
        />
        <MetricBentoCard
          label="Average Order"
          value={`${Math.round(stats.averageOrder).toLocaleString()}đ`}
          changeLabel="Today"
          changeTone="neutral"
          barColor="bg-secondary"
          barWidthPct={50}
        />
        <MetricBentoCard
          label="Active Orders"
          value={String(stats.activeOrders)}
          changeLabel="Now"
          changeTone="neutral"
          barColor="bg-tertiary"
          barWidthPct={65}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-loose">
        <RevenueBarChart data={stats.revenueByDay} />
        <PaymentDonutChart qrPct={stats.paymentBreakdown.qrPct} cashPct={stats.paymentBreakdown.cashPct} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-loose">
        <div className="bg-surface-card p-gutter-desktop rounded-xl border border-border-subtle">
          <h3 className="font-headline-md text-headline-md text-on-surface mb-gutter-desktop">Top Sellers</h3>
          <div className="space-y-gutter-desktop">
            {stats.topItems.length === 0 ? (
              <p className="text-text-muted text-center py-4">No sales yet today</p>
            ) : (
              stats.topItems.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div>
                    <p className="font-label-md text-label-md text-on-surface">{item.name}</p>
                    <p className="text-xs text-text-muted">{item.count} units sold</p>
                  </div>
                  <p className="font-bold text-on-surface">{item.revenue.toLocaleString()}đ</p>
                </div>
              ))
            )}
          </div>
        </div>
        <TransactionTable orders={stats.recentTransactions} />
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add src/lib/hooks/use-reports.ts src/components/reports/ src/app/dashboard/reports/
git commit -m "feat: build Reports page matching Stitch bento/donut layout

- Bento-grid metric cards (Revenue, Average Order, Active Orders)
- Revenue-by-day bar chart and payment-method donut chart (inline SVG)
- Top Sellers list and Transaction History table

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 14: Firestore Security Rules (incl. Tables collection)

**Files:**
- Create: `firestore.rules`
- Create: `FIRESTORE_RULES.md`

**Interfaces:**
- Produces: Deployable multi-tenant security rules covering `orders`, `menus`, `tables`, `transactions`, `users`.

- [ ] **Step 1: Write firestore.rules**

Create `firestore.rules`:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function getUserRestaurantId() {
      return request.auth.token.restaurantId;
    }

    function getUserRole() {
      return request.auth.token.role;
    }

    function isEmployee() {
      return getUserRole() in ['employee', 'manager', 'admin'];
    }

    function isManager() {
      return getUserRole() in ['manager', 'admin'];
    }

    function isAdmin() {
      return getUserRole() == 'admin';
    }

    match /restaurants/{restaurantId} {
      allow read: if request.auth != null && getUserRestaurantId() == restaurantId;
      allow write: if request.auth != null && getUserRestaurantId() == restaurantId && isAdmin();

      match /orders/{orderId} {
        allow read: if request.auth != null && getUserRestaurantId() == restaurantId && isEmployee();
        allow create: if request.auth != null
          && getUserRestaurantId() == restaurantId
          && isEmployee()
          && request.resource.data.restaurantId == restaurantId
          && request.resource.data.createdBy == request.auth.uid;
        allow update: if request.auth != null
          && getUserRestaurantId() == restaurantId
          && isManager()
          && resource.data.restaurantId == restaurantId;
      }

      match /menus/{menuId} {
        allow read: if request.auth != null && getUserRestaurantId() == restaurantId;
        allow create: if request.auth != null
          && getUserRestaurantId() == restaurantId
          && isManager()
          && request.resource.data.restaurantId == restaurantId;
        allow update, delete: if request.auth != null
          && getUserRestaurantId() == restaurantId
          && isManager()
          && resource.data.restaurantId == restaurantId;
      }

      match /tables/{tableId} {
        allow read: if request.auth != null && getUserRestaurantId() == restaurantId && isEmployee();
        allow create, delete: if request.auth != null
          && getUserRestaurantId() == restaurantId
          && isManager()
          && request.resource.data.restaurantId == restaurantId;
        allow update: if request.auth != null
          && getUserRestaurantId() == restaurantId
          && isEmployee()
          && resource.data.restaurantId == restaurantId;
      }

      match /transactions/{txnId} {
        allow read: if request.auth != null && getUserRestaurantId() == restaurantId && isManager();
        allow create: if request.auth != null
          && getUserRestaurantId() == restaurantId
          && isManager()
          && request.resource.data.restaurantId == restaurantId;
      }

      match /users/{userId} {
        allow read: if request.auth != null
          && getUserRestaurantId() == restaurantId
          && (request.auth.uid == userId || isAdmin());
        allow create, update, delete: if request.auth != null
          && getUserRestaurantId() == restaurantId
          && isAdmin()
          && request.resource.data.restaurantId == restaurantId;
      }
    }
  }
}
```

- [ ] **Step 2: Deployment notes**

Create `FIRESTORE_RULES.md`:

```markdown
# Firestore Security Rules Deployment

## Deploy

```bash
firebase deploy --only firestore:rules
```

## Custom Claims

New users default to `role: 'admin'` on their own restaurant at signup (see `src/lib/auth.ts`).
Additional staff accounts (manager/employee) require an admin to set custom claims via
Firebase Admin SDK (Cloud Function, Phase 2) — until then, create additional users manually
through the Firebase console and set claims with:

\`\`\`javascript
admin.auth().setCustomUserClaims(uid, { restaurantId: 'rest_123', role: 'employee' });
\`\`\`
```

- [ ] **Step 3: Commit**

```bash
git add firestore.rules FIRESTORE_RULES.md
git commit -m "feat: add Firestore security rules incl. tables collection

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Task 15: Deployment Setup

**Files:**
- Create: `firebase.json`
- Modify: `package.json` (scripts)
- Create: `README.md` (project root, replacing the placeholder created earlier)

- [ ] **Step 1: firebase.json**

Create `firebase.json`:

```json
{
  "hosting": {
    "public": "out",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{ "source": "**", "destination": "/index.html" }]
  },
  "firestore": {
    "rules": "firestore.rules"
  }
}
```

- [ ] **Step 2: Add deploy scripts**

Modify `package.json` `scripts` block:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "deploy": "npm run build && firebase deploy",
    "firebase:rules": "firebase deploy --only firestore:rules"
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add firebase.json package.json
git commit -m "chore: add Firebase Hosting deployment configuration

Co-Authored-By: Claude Haiku 4.5 <noreply@anthropic.com>"
```

---

## Self-Review Notes

**Spec coverage:** All 4 Stitch mockups are implemented — Dashboard (Task 12), Menu Management (Task 10), Order Creation/cart (Task 7-9), Reports (Task 13). Table entity (spec § "New/Changed Features," item 1) is implemented in Tasks 2, 5, 11. Navigation structure (Dashboard/Orders/Menu/Inventory/Reports) implemented in Task 4. Design tokens implemented verbatim in Task 1.

**Known MVP-scope gaps (explicit, not silent):** Staff-on-duty panel from the Dashboard mockup is dropped — no personnel/shift data model was designed; flagged as Phase 2 in Task 12's commit message. Inventory is a stub pointing at the Menu availability toggle rather than full stock tracking — flagged in Task 11. QR payment webhook auto-confirmation is manual ("Customer Paid" button) per the original spec's Phase 1 scope.

**Type consistency:** `Order.tableId`/`tableLabel` (Task 2) flows through `createOrder` (Task 5), `useCart`/checkout (Tasks 6-7), and display in `LiveOrdersPanel`/`TransactionTable` (Tasks 12-13) — consistent across all tasks. `RestaurantTable.status` values (`free`/`occupied`/`reserved`) match between Task 2's type, Task 5's Firestore functions, and Task 11's `TableGrid` styling.
