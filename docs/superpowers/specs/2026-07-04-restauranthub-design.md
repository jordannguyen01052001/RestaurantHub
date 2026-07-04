# RestaurantHub - Multi-Tenant Restaurant Management Platform
## Design Document

**Date:** 2026-07-04  
**Author:** Jordan Nguyen  
**Status:** Design Phase  
**Version:** 1.0

---

## Table of Contents

1. [Project Overview & Analysis](#project-overview--analysis)
2. [System Architecture](#system-architecture)
3. [Feature Breakdown & Data Model](#feature-breakdown--data-model)
4. [Responsive Design Strategy](#responsive-design-strategy)
5. [Tech Stack & Infrastructure](#tech-stack--infrastructure)
6. [Security & Multi-Tenant Isolation](#security--multi-tenant-isolation)
7. [Development Phases & Timeline](#development-phases--timeline)

---

## Project Overview & Analysis

### Project Summary

**Project Name:** RestaurantHub  
**Goal:** Build a multi-tenant SaaS platform for restaurant/food service management that allows staff to order dishes, managers to track orders in real-time, manage menus, inventory, and generate revenue reports.

**Key Metrics:**
- **Initial Deployment:** 5-10 restaurants
- **Users per Restaurant:** ≤ 20 employees
- **Platform:** Responsive web (Desktop, Tablet, Mobile)
- **Tech Stack:** Next.js + Firebase (Firestore, Auth, Hosting)
- **Timeline:** ASAP (target 4-6 weeks)
- **Team:** 1 developer

### Business Context

**Problem Statement:**
Restaurant managers need a unified system to:
1. Allow staff to efficiently create food orders (replace manual writing)
2. Track order status in real-time (pending → preparing → ready → paid)
3. Manage menu items, pricing, and categories
4. Monitor inventory and receive low-stock alerts
5. Process payments via QR code or cash
6. Generate sales reports and analytics

**Multi-Tenant Architecture:**
- Each restaurant is an **isolated tenant** with separate data
- Each restaurant has its own:
  - Admin (manager/owner)
  - Staff (employees/cashiers)
  - Menu & Inventory
  - Orders & Transactions
  - Settings & Configurations
- Platform owner can access cross-tenant analytics (future phase)

### User Roles & Personas

| Role | User Type | Primary Functions | Device Preference |
|------|-----------|------------------|-------------------|
| **Employee** | Restaurant staff, cashier, kitchen staff | Create orders, view order status, print receipts | Mobile/Tablet (at counter) |
| **Manager** | Restaurant manager/supervisor | View all orders, manage menu, manage inventory, process payments, view reports | Desktop/Tablet |
| **Admin** | Restaurant owner | Full access, user management, system settings, analytics | Desktop |
| **Platform Owner** | Developer/Business owner | Cross-tenant analytics, system health, billing management | Desktop |

### Core Features (MVP v1.0)

#### **Feature Set A: Order Management**
- Create orders (staff select menu items + quantity)
- Real-time order status tracking (pending → preparing → ready → paid)
- Order history & search
- Kitchen print/receipt generation
- Order assignment to staff

#### **Feature Set B: Menu & Inventory Management**
- Menu CRUD (Create, Read, Update, Delete)
- Dish categories
- Item pricing & descriptions
- Inventory tracking (stock levels)
- Low-stock alerts
- Item availability toggle (available/unavailable)

#### **Feature Set C: Payment & Transactions**
- Payment method selection (QR code / Cash)
- QR code display (for MoMo, QRPAY, etc.)
- Transaction logging
- Change calculation (for cash payments)
- Payment status tracking

#### **Feature Set D: Reporting & Analytics**
- Daily/Weekly/Monthly sales reports
- Top selling items
- Revenue by category
- Order count & trends
- Staff performance metrics (optional)

### Constraints & Success Criteria

**Constraints:**
- Single developer (you)
- Tight deadline (ASAP launch)
- Initial scale: 5-10 restaurants
- Low initial traffic (flexible expected concurrency)
- Responsive design requirement (Desktop, Tablet, Mobile)

**Success Criteria:**
✅ Launch MVP in 4-6 weeks  
✅ Zero downtime during order spikes  
✅ Real-time sync between staff & manager views  
✅ Easy onboarding for new restaurants (< 5 mins to setup)  
✅ Mobile-optimized for counter staff  
✅ Scalable to 50+ restaurants (future-proof)  
✅ < 2s page load time  
✅ 99.9% uptime SLA  

---

## System Architecture

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Layer                             │
├─────────────────────────────────────────────────────────────┤
│  Next.js App (SSR + Client-side)                            │
│  - Authentication Pages (Login/Register)                    │
│  - Employee Dashboard (Order Creation)                      │
│  - Manager Dashboard (Order Tracking, Menu, Inventory)      │
│  - Reports & Analytics Page                                 │
│  - Responsive: Mobile, Tablet, Desktop                      │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       │ HTTPS/WebSocket
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                  Firebase Backend                            │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Authentication (Firebase Auth)                       │   │
│  │ - Email/Password + Google Sign-in                   │   │
│  │ - Custom Claims for role-based access               │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Firestore Database (Real-time)                       │   │
│  │ - Collections: restaurants, users, menus, orders...  │   │
│  │ - Real-time listeners for live updates              │   │
│  │ - Security rules for multi-tenant isolation         │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Cloud Storage (Optional)                             │   │
│  │ - Menu item images                                   │   │
│  │ - Receipt/invoice PDFs                               │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Cloud Functions (Optional Phase 2)                   │   │
│  │ - Scheduled reports                                  │   │
│  │ - Email notifications                                │   │
│  │ - Inventory alerts                                   │   │
│  └──────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
```

### Data Flow

**Order Creation Flow:**
```
Employee (Tablet) → Next.js Client → Firebase Auth → Firestore
                       ↓
                   Real-time listener
                       ↓
Manager Dashboard ← Updates instantly ← Firestore
```

**Real-Time Sync:**
- Firestore real-time listeners on orders collection
- WebSocket connection maintained (Firebase managed)
- Manager sees order updates instantly (< 1s latency)
- Kitchen print triggered via Cloud Functions (Phase 2)

### Multi-Tenant Isolation Strategy

**At Database Level:**
```
Collection: restaurants/
  ├─ restaurantId1/
  │  ├─ metadata (name, owner, settings)
  │  ├─ users/
  │  │  ├─ userId1 (email, role, profile)
  │  │  └─ userId2
  │  ├─ menus/
  │  │  ├─ dishId1
  │  │  └─ dishId2
  │  ├─ orders/
  │  │  ├─ orderId1
  │  │  └─ orderId2
  │  ├─ inventory/
  │  │  ├─ itemId1 (stock levels)
  │  │  └─ itemId2
  │  └─ transactions/
  │     ├─ txnId1
  │     └─ txnId2
  └─ restaurantId2/
     └─ [same structure]
```

**Firestore Security Rules:**
- User can only access their assigned restaurant's data
- Role-based access control (Employee < Manager < Admin)
- Custom claims in Firebase Auth (restaurantId, role)
- Rules enforced at database level (not app level)

**Authentication Flow:**
```
1. User logs in → Firebase Auth
2. Auth token includes custom claims:
   - restaurantId (which restaurant they belong to)
   - role (employee, manager, admin)
3. Firestore rules validate:
   - User's restaurantId matches requested data
   - User's role permits the operation
4. All queries auto-scoped to user's restaurant
```

---

## Feature Breakdown & Data Model

### Feature 1: Order Management

**User Flow:**
1. **Employee** taps "New Order" button
2. Selects menu items + quantities
3. Adds notes (optional)
4. Submits order
5. **Manager** sees order in real-time with status indicator
6. Manager updates status: Pending → Preparing → Ready → Paid
7. **Employee** prints receipt for customer

**Data Model:**

```javascript
// Firestore: restaurants/{restaurantId}/orders/{orderId}
{
  orderId: "ord_1234567890",
  restaurantId: "rest_1",
  createdBy: "user_emp1",        // Employee who created
  createdAt: Timestamp,
  items: [
    {
      dishId: "dish_1",
      dishName: "Cơm tấm",
      quantity: 2,
      unitPrice: 25000,
      totalPrice: 50000,
      notes: "No onions"
    }
  ],
  status: "preparing",             // pending | preparing | ready | paid
  totalAmount: 150000,
  paymentMethod: null,             // "qr_code" | "cash" | null
  paymentAt: null,                 // Timestamp when paid
  table: "T1",                      // Table number (optional)
  notes: "Customer prefers spicy",
  updatedAt: Timestamp,
  updatedBy: "user_mgr1"           // Last user who updated
}
```

**Real-Time Features:**
- Firestore listeners on orders collection
- Manager dashboard updates instantly when order status changes
- Employee gets notification when order is ready
- Order count badge updates in real-time

---

### Feature 2: Menu & Inventory

**Manager Flow:**
1. Go to "Menu Management"
2. Add/Edit/Delete dishes
3. Set category, price, availability
4. View current inventory levels
5. Receive alerts for low stock

**Data Model:**

```javascript
// Firestore: restaurants/{restaurantId}/menus/{dishId}
{
  dishId: "dish_1",
  restaurantId: "rest_1",
  name: "Cơm tấm",
  category: "Rice Dishes",
  description: "Broken rice with grilled pork",
  price: 25000,
  image: "gs://bucket/dish_1.jpg",
  available: true,
  createdAt: Timestamp,
  updatedAt: Timestamp
}

// Firestore: restaurants/{restaurantId}/inventory/{itemId}
{
  itemId: "inv_1",
  restaurantId: "rest_1",
  dishId: "dish_1",
  currentStock: 50,
  minimumStock: 10,
  unit: "portions",
  lastUpdated: Timestamp,
  lastUpdatedBy: "user_mgr1",
  lowStockAlert: false
}
```

**Inventory Tracking:**
- Manual stock adjustments by manager
- Auto-decrement when order is placed (Phase 2)
- Low-stock alerts (< minimumStock)
- Stock movement history log

---

### Feature 3: Payment & Transactions

**Payment Flow:**
1. Manager clicks "Finalize Order"
2. App shows payment options: QR Code / Cash
3. **If QR Code:** Display QR image (no backend processing)
4. **If Cash:** Show amount due + change calculation
5. Record transaction
6. Order marked as "Paid"

**Data Model:**

```javascript
// Firestore: restaurants/{restaurantId}/transactions/{txnId}
{
  txnId: "txn_1234567890",
  restaurantId: "rest_1",
  orderId: "ord_1234567890",
  paymentMethod: "qr_code",        // "qr_code" | "cash"
  amount: 150000,
  paidAt: Timestamp,
  paidBy: "user_cashier1",
  status: "completed",              // completed | pending | failed
  qrCodeUrl: "momo://...",          // For QR code payment
  notes: null
}

// For Cash Payment Receipt:
{
  txnId: "txn_9876543210",
  orderId: "ord_1234567890",
  paymentMethod: "cash",
  amount: 150000,
  amountReceived: 200000,           // Cash received
  changeDue: 50000,
  paidAt: Timestamp,
  status: "completed"
}
```

**QR Code Strategy:**
- Generate QR code dynamically (no backend call)
- Display MoMo/QRPAY QR code with order amount
- Customer scans → completes payment on their app
- Staff manually confirms payment → order marked paid
- (Alternative: Firebase Cloud Function webhook for auto-confirmation - Phase 2)

---

### Feature 4: Reporting & Analytics

**Manager View - Reports Page:**
- Date range picker
- Report types:
  - **Daily Report:** Total orders, revenue, top items
  - **Weekly Report:** Trends, busiest days, item performance
  - **Monthly Report:** Revenue vs target, item forecasting

**Data Model - No separate collection needed:**
- Query existing orders + transactions
- Aggregate at app level (Phase 1)
- Move to Cloud Functions for heavy aggregation (Phase 2)

```javascript
// Example query result:
{
  period: "2026-07-04",
  totalOrders: 45,
  totalRevenue: 2250000,
  topItems: [
    { dishId: "dish_1", name: "Cơm tấm", count: 15 },
    { dishId: "dish_2", name: "Phở", count: 12 }
  ],
  paymentBreakdown: {
    qrCode: 1500000,
    cash: 750000
  },
  averageOrderValue: 50000
}
```

---

## UI Design System (from Stitch mockups)

**Status:** UI mockups delivered via Stitch for 4 key screens (Dashboard, Menu Management, Order Creation/Mobile, Reports). This section documents the actual design tokens and structural decisions extracted from those mockups — supersedes the generic Tailwind guidance elsewhere in this doc wherever they conflict.

**Source files:** `RestaurantHub/ui-designs/stitch_responsive_web_ui_design/`

### Design Tokens (Tailwind config — use verbatim)

```js
colors: {
  primary: '#a43700',            // Deep Orange — primary actions, brand
  'primary-container': '#cd4700',
  'primary-fixed': '#ffdbcf',
  'on-primary': '#ffffff',
  'on-primary-container': '#fffbff',
  secondary: '#4c56af',          // Navy — global nav, structural, "Paid" status
  'secondary-container': '#959efd',
  'on-secondary': '#ffffff',
  tertiary: '#005ab7',
  background: '#f8f9fa',
  'on-background': '#191c1d',
  surface: '#f8f9fa',
  'surface-card': '#FFFFFF',     // card containers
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
  // Order status colors (functionally distinct, not brand colors)
  'status-pending': '#FFB300',   // Amber — urgency without alarm
  'status-preparing': '#03A9F4', // Sky Blue — active progress
  'status-ready': '#4CAF50',     // Green — completion/relief
  'status-paid': '#1A237E',      // Deep Navy — financial finality
},
borderRadius: { DEFAULT: '0.25rem', lg: '0.5rem', xl: '0.75rem', full: '9999px' },
spacing: {
  base: '8px', 'tap-target': '48px', 'gutter-mobile': '16px',
  'gutter-desktop': '24px', 'margin-edge': '24px',
  'stack-tight': '4px', 'stack-default': '12px', 'stack-loose': '20px',
},
fontFamily: { /* all roles use Inter */ },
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
```

Icons: **Material Symbols Outlined** (Google Fonts), not emoji or a separate icon library.

### Design Language

- **Style:** Modern Minimalism + Functional Density. Card-based architecture (white cards, 1px `border-subtle`, no heavy shadows — "Tonal Layering" over drop shadows).
- **Shape:** 0.5rem (8px) base radius for buttons/inputs/cards. Status chips use `rounded-full` (pill). Elevation only via subtle 8px/4%-opacity shadow on drag/active states.
- **Buttons:** Primary = Deep Orange bg + white text, bold. Secondary = white bg + Navy border/text. All interactive elements ≥48px tap target on mobile/tablet.
- **Order cards:** color-coded left-edge vertical stripe (3-4px) matching status color; table number + elapsed time top-right in bold `label-md`.
- **Data tables (desktop):** 56px row height, zebra-free but hover highlight, category filter chips above the table, pagination footer ("Showing X of Y items").

### Revised Navigation Structure

Sidebar (desktop, fixed 256px `w-64`) / Bottom nav (mobile, 5 items max):

1. **Dashboard** — `dashboard` icon
2. **Orders** — `receipt_long` icon
3. **Menu** — `restaurant_menu` icon
4. **Inventory** — `inventory_2` icon (own top-level route, not nested under Menu as originally planned)
5. **Reports** — `assessment` icon

Settings/Logout live in a separate bottom section of the desktop sidebar (not in mobile bottom nav, which is capped at 5 icons: Home/Orders/Menu/Stock/Stats).

### New/Changed Features Discovered in Mockups

**1. Table entity (new — not in original data model)**

The Dashboard's "Live Orders" panel and Reports' "Transaction History" both reference **tables** (Table #14, Table #08, Table 12, Table 05), not just anonymous orders. This means orders need an explicit table association surfaced throughout the UI, and floor/table state (occupied vs. free) is tracked.

```javascript
// Firestore: restaurants/{restaurantId}/tables/{tableId}
{
  tableId: "table_14",
  restaurantId: "rest_1",
  label: "Table #14",           // display label, not the doc id
  capacity: 4,
  status: "occupied",            // occupied | free | reserved
  currentOrderId: "ord_123",     // null when free
  section: "Terrace",            // optional, matches staff "Section" assignment
}
```

Dashboard summary card "Active Tables: 24/32" = count of `status == 'occupied'` vs total table docs.

**2. Cart-based order creation (replaces the single-page Order Form)**

The mobile Order Creation screen (`m_n_h_nh_g_i_m_n_mobile`) uses a **browse-and-add-to-cart** pattern, not a form:
- Category filter tabs (All / Rice / Noodles / Drinks / Appetizers) — horizontally scrollable pill buttons
- Grid of menu item cards (image, price badge top-right, name, short description, full-width "+ Add" button)
- A floating cart summary bar (bottom on mobile, slides up when cart is non-empty) showing item count + running total + "View Cart" button leading to checkout/table-assignment step

This changes Task 7 in the implementation plan: instead of a `<select>`-based order form, build a **cart context** (add/remove/adjust quantity in client state) + a menu browsing grid, with order submission happening at "View Cart" / checkout time (where table number is assigned).

**3. Menu Management uses a data table, not a card grid (desktop)**

Desktop Menu Management is a **table** (Item Details w/ thumbnail | Category | Price | Status toggle | Actions), with category filter pills and a list/grid view switcher above it, plus pagination ("Showing 4 of 48 items"). Mobile still likely uses a card grid with a floating "+" action button. Build both: `MenuTable` (desktop ≥768px) and reuse the existing card-based browsing grid for staff-facing views.

**4. Reports adds a donut chart + bento-style metric cards**

Reports screen shows 4 metric cards in a responsive grid (Total Revenue, Average Order, Active Orders, Table Turnover) each with a % change badge and a thin progress/trend bar — plus a **Payment Methods donut chart** (SVG `<circle>` stroke-dasharray technique, not a charting library) showing QR/Online vs Cash vs Credit Vouchers as percentages. This is in addition to the previously planned bar/line revenue trend and Top Sellers list.

---

## Responsive Design Strategy

### Breakpoints & Layouts

```
┌─────────────────────────────────────────────────┐
│ Mobile (< 640px)                                │
├─────────────────────────────────────────────────┤
│ Single column layout                            │
│ Bottom navigation bar (for quick access)        │
│ Large tap targets (48px min)                    │
│ Optimized for thumbs (bottom-heavy UI)          │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ Tablet (640px - 1024px)                         │
├─────────────────────────────────────────────────┤
│ Two-column layout possible                      │
│ Sidebar navigation (collapsible)                │
│ Order list + Details side-by-side               │
│ Medium-sized tap targets                        │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ Desktop (> 1024px)                              │
├─────────────────────────────────────────────────┤
│ Three-column or dashboard layout                │
│ Fixed sidebar navigation                        │
│ Full-featured UI                                │
│ Mouse/keyboard optimized                        │
└─────────────────────────────────────────────────┘
```

### Device-Specific UX

**Mobile (Employee - Counter/Table)**
- ✅ Large buttons for quick tapping (48px+)
- ✅ Swipe gestures for navigation
- ✅ Minimal scrolling (one-page order creation)
- ✅ Quick-order buttons for popular items
- ✅ Voice order notes (Phase 2)

**Tablet (Manager - Front-of-house)**
- ✅ Split-screen (order list + detail)
- ✅ Drag-and-drop order status update
- ✅ Real-time order ticker
- ✅ Quick access to menu/inventory

**Desktop (Admin - Office/Management)**
- ✅ Full dashboards with charts
- ✅ Detailed reports
- ✅ User management interface
- ✅ System settings

### Responsive Components

**Key Components:**
1. **Order Creation Form** - Mobile: Single column, Tablet: 2 columns, Desktop: 3 columns
2. **Order List** - Mobile: Stacked cards, Tablet: Compact list, Desktop: Table
3. **Dashboard** - Mobile: Scrollable tiles, Tablet: Grid layout, Desktop: Full dashboard
4. **Navigation** - Mobile: Bottom nav, Tablet: Collapsible sidebar, Desktop: Fixed sidebar

**CSS Approach:**
- Use Tailwind CSS responsive utilities (mobile-first)
- Example: `flex-col md:flex-row lg:grid-cols-3`
- Breakpoints: `sm:640px | md:768px | lg:1024px | xl:1280px`

---

## Tech Stack & Infrastructure

### Frontend

**Framework:** Next.js 14 (App Router)
- ✅ Server-side rendering for SEO
- ✅ Static generation for performance
- ✅ Built-in API routes (not needed, using Firebase)
- ✅ Fast refresh for development

**Styling:** Tailwind CSS + Headless UI
- ✅ Utility-first CSS
- ✅ Responsive by default
- ✅ Dark mode support (nice-to-have)
- ✅ Component library (Headless UI)

**State Management:** React Context + Hooks (no Redux needed)
- ✅ Firebase auth state
- ✅ User preferences
- ✅ Real-time order state (from Firestore listeners)

**UI Library:** Custom + Headless UI
- ✅ Form components (order form, menu editor)
- ✅ Modal dialogs
- ✅ Real-time indicators (order status)
- ✅ Charts for reports (Chart.js or Recharts)

### Backend

**Firebase Services:**
1. **Authentication** (Firebase Auth)
   - Email/Password sign-up
   - Google Sign-in (optional)
   - Custom claims for role-based access
   - Session persistence

2. **Firestore Database**
   - Real-time syncing
   - Multi-tenant data isolation
   - Security rules enforcement
   - Offline support (web)

3. **Hosting** (Firebase Hosting)
   - Auto-deploy from git
   - SSL/TLS by default
   - Global CDN
   - Preview URLs for PRs

4. **Cloud Functions** (Phase 2)
   - Scheduled reports
   - Email notifications
   - Inventory alerts
   - QR code webhooks

5. **Cloud Storage** (Phase 2)
   - Menu item images
   - Receipt PDFs
   - Kitchen prints

### Development Tools

- **Version Control:** Git + GitHub
- **Package Manager:** npm or pnpm
- **Development:** Next.js dev server
- **Testing:** Jest + React Testing Library (Phase 2)
- **Linting:** ESLint + Prettier
- **Deployment:** Firebase CLI + GitHub Actions (auto-deploy on push)

### Infrastructure & Deployment

```
┌──────────────────────────────────┐
│ GitHub Repository                │
│ - Source code                    │
│ - Auto-deploy on push            │
└──────────────────────────────────┘
         │
         │ (GitHub Actions)
         ▼
┌──────────────────────────────────┐
│ Firebase Hosting                 │
│ - Next.js build                  │
│ - Global CDN                     │
│ - Auto SSL                       │
└──────────────────────────────────┘
         │
         │ (HTTPS)
         ▼
┌──────────────────────────────────┐
│ Client Browser (Mobile/Tablet)   │
│ - Real-time sync with Firestore  │
└──────────────────────────────────┘
```

---

## Security & Multi-Tenant Isolation

### Authentication & Authorization

**Login Flow:**
1. User enters email + password
2. Firebase Auth validates credentials
3. Auth token issued with custom claims:
   ```javascript
   {
     restaurantId: "rest_1",
     role: "employee",  // employee | manager | admin
     uid: "user_123"
   }
   ```
4. Token stored in httpOnly cookie (secure)
5. All API calls include token

**Role-Based Access Control (RBAC):**
```
Employee:
  - View own restaurant's menu
  - Create orders (assign to own ID)
  - View own order history

Manager:
  - Employee permissions +
  - View all orders in restaurant
  - Edit order status
  - Manage menu & inventory
  - View reports

Admin:
  - Manager permissions +
  - Manage users
  - System settings
  - Billing (Phase 2)
```

### Firestore Security Rules

```javascript
// Rules at restaurants/{restaurantId}
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper to get user's restaurantId from auth token
    function getUserRestaurantId() {
      return request.auth.token.restaurantId;
    }
    
    function getUserRole() {
      return request.auth.token.role;
    }
    
    match /restaurants/{restaurantId} {
      // User can only access their own restaurant
      allow read, write: if request.auth != null 
        && getUserRestaurantId() == restaurantId;
      
      // Orders collection
      match /orders/{orderId} {
        allow read: if request.auth != null 
          && getUserRestaurantId() == restaurantId;
        allow create: if request.auth != null 
          && getUserRestaurantId() == restaurantId
          && getUserRole() in ['employee', 'manager', 'admin'];
        allow update: if request.auth != null 
          && getUserRestaurantId() == restaurantId
          && getUserRole() in ['manager', 'admin'];
      }
      
      // Menus collection
      match /menus/{dishId} {
        allow read: if request.auth != null 
          && getUserRestaurantId() == restaurantId;
        allow write: if request.auth != null 
          && getUserRestaurantId() == restaurantId
          && getUserRole() in ['manager', 'admin'];
      }
      
      // Inventory collection
      match /inventory/{itemId} {
        allow read: if request.auth != null 
          && getUserRestaurantId() == restaurantId;
        allow write: if request.auth != null 
          && getUserRestaurantId() == restaurantId
          && getUserRole() in ['manager', 'admin'];
      }
      
      // Transactions collection
      match /transactions/{txnId} {
        allow read: if request.auth != null 
          && getUserRestaurantId() == restaurantId;
        allow create, write: if request.auth != null 
          && getUserRestaurantId() == restaurantId
          && getUserRole() in ['manager', 'admin'];
      }
    }
  }
}
```

### Data Isolation Best Practices

✅ **Do:**
- Always filter queries by restaurantId
- Never trust client-side filters alone
- Validate restaurantId in Firestore rules
- Use custom claims in auth token
- Log access for auditing (Phase 2)

❌ **Don't:**
- Query across restaurants
- Expose restaurantId in URLs (use session)
- Allow direct data access without auth
- Assume client-side validation is sufficient

---

## Development Phases & Timeline

### Phase 1: MVP (Weeks 1-4)
**Target:** Core order + menu management

**Week 1-2: Setup & Authentication**
- [ ] Next.js + Tailwind setup
- [ ] Firebase project initialization
- [ ] Authentication flow (sign-up, login, logout)
- [ ] Custom claims setup for roles
- [ ] Protected routes

**Week 2-3: Order Management**
- [ ] Employee dashboard (order creation)
- [ ] Menu display (real-time from Firestore)
- [ ] Order list (manager view)
- [ ] Real-time order status updates
- [ ] Order details page

**Week 3-4: Menu & Payment**
- [ ] Menu management interface
- [ ] QR code display (payment)
- [ ] Cash payment recording
- [ ] Basic reporting (revenue, top items)
- [ ] Responsive design (mobile, tablet, desktop)

**Deliverable:** Working MVP deployed on Firebase Hosting

### Phase 2: Polish & Scale (Weeks 5-6+)
- [ ] Inventory management (auto-decrement on order)
- [ ] Low-stock alerts
- [ ] Kitchen print integration
- [ ] Advanced reporting
- [ ] Email notifications
- [ ] User management interface
- [ ] Testing & QA

### Phase 3: Future Enhancements
- [ ] Multi-restaurant dashboard (platform owner)
- [ ] Billing & payment processing
- [ ] Voice orders (mobile)
- [ ] Table booking system
- [ ] Loyalty program
- [ ] POS hardware integration

---

## Success Metrics & KPIs

**Performance:**
- Page load time: < 2 seconds (85th percentile)
- Order creation time: < 5 seconds
- Real-time sync latency: < 1 second

**Availability:**
- Uptime: 99.9% (Firebase managed)
- Recovery time: < 30 minutes (Firebase auto-recovery)

**User Adoption:**
- Onboarding time: < 5 minutes per restaurant
- User satisfaction: > 4/5 stars (internal feedback)

**Business:**
- Target 5-10 restaurants in beta
- NPS (Net Promoter Score): > 50
- Churn rate: < 5% monthly

---

## Next Steps

1. ✅ **Design Review** → Get user approval
2. **Implementation Planning** → Create detailed feature tasks
3. **Development** → Build Phase 1 MVP
4. **Testing** → QA & user feedback
5. **Deployment** → Firebase Hosting launch
6. **Monitoring** → Analytics & performance tracking

---

**Document Version:** 1.0  
**Last Updated:** 2026-07-04  
**Status:** Awaiting User Review
