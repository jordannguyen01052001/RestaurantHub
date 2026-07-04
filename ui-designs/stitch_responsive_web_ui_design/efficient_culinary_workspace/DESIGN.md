---
name: Efficient Culinary Workspace
colors:
  surface: '#f8f9fa'
  surface-dim: '#d9dadb'
  surface-bright: '#f8f9fa'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f4f5'
  surface-container: '#edeeef'
  surface-container-high: '#e7e8e9'
  surface-container-highest: '#e1e3e4'
  on-surface: '#191c1d'
  on-surface-variant: '#5a4138'
  inverse-surface: '#2e3132'
  inverse-on-surface: '#f0f1f2'
  outline: '#8f7066'
  outline-variant: '#e3bfb2'
  surface-tint: '#a83900'
  primary: '#a43700'
  on-primary: '#ffffff'
  primary-container: '#cd4700'
  on-primary-container: '#fffbff'
  inverse-primary: '#ffb59a'
  secondary: '#4c56af'
  on-secondary: '#ffffff'
  secondary-container: '#959efd'
  on-secondary-container: '#27308a'
  tertiary: '#005ab7'
  on-tertiary: '#ffffff'
  tertiary-container: '#0072e4'
  on-tertiary-container: '#fefcff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdbcf'
  primary-fixed-dim: '#ffb59a'
  on-primary-fixed: '#380d00'
  on-primary-fixed-variant: '#802a00'
  secondary-fixed: '#e0e0ff'
  secondary-fixed-dim: '#bdc2ff'
  on-secondary-fixed: '#000767'
  on-secondary-fixed-variant: '#343d96'
  tertiary-fixed: '#d7e2ff'
  tertiary-fixed-dim: '#abc7ff'
  on-tertiary-fixed: '#001b3f'
  on-tertiary-fixed-variant: '#00458f'
  background: '#f8f9fa'
  on-background: '#191c1d'
  surface-variant: '#e1e3e4'
  status-pending: '#FFB300'
  status-preparing: '#03A9F4'
  status-ready: '#4CAF50'
  status-paid: '#1A237E'
  surface-card: '#FFFFFF'
  border-subtle: '#E0E0E0'
  text-main: '#1C1C1C'
  text-muted: '#616161'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.04em
  metric-xl:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.01em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 8px
  tap-target: 48px
  gutter-mobile: 16px
  gutter-desktop: 24px
  margin-edge: 24px
  stack-tight: 4px
  stack-default: 12px
  stack-loose: 20px
---

## Brand & Style

The brand identity centers on the intersection of culinary passion and operational precision. It is designed for the high-stakes environment of modern hospitality—where every second counts and reliability is the ultimate feature. The visual language conveys a sense of "calm control" amidst the chaos of a busy kitchen or dining room.

This design system employs a **Modern Minimalism** style with a focus on **Functional Density**. 
- **Reliability:** Communicated through a sturdy grid and disciplined typography.
- **Efficiency:** Evoked by generous tap targets, high-contrast states, and a lack of decorative clutter.
- **Appetizing:** Subtle use of warm chromatic accents to remind the user of the craft behind the data.

The interface uses a card-based architecture to modularize complex information, ensuring that even on data-heavy screens, the most critical "next action" is always visually prioritized.

## Colors

The palette is strategically split between "Brand" and "Operational" roles. 
- **Deep Orange (Primary):** Used exclusively for primary actions, critical brand touchpoints, and appetizing highlights. It draws the eye to the most important task on the screen.
- **Professional Navy (Secondary):** Used for global navigation, structural elements, and financial status (Paid), reinforcing the system's stability.
- **Status Colors:** These are functionally distinct. **Amber** (Pending) creates urgency without alarm; **Sky Blue** (Preparing) represents active progress; **Green** (Ready) signals completion and relief.

The background uses a hierarchy of light grays to separate the workspace from individual task containers, reducing eye strain during long shifts.

## Typography

This design system uses **Inter** for all roles to ensure maximum legibility and a systematic, technical feel. 

- **Display & Metrics:** For high-level analytics (Revenue, AOV), use `metric-xl` and `display-lg`. These should be high-contrast (Navy or Black) to be readable from a distance.
- **Functional Labels:** `label-md` and `label-sm` are used for status badges and button text, often in all-caps or medium weights to differentiate them from content.
- **Hierarchy:** Use weight over size to create hierarchy in high-density tables. For example, use `body-md` bold for Order IDs and `body-md` regular for secondary details.

## Layout & Spacing

The layout follows a **Hybrid Grid** model optimized for the specific hardware used in restaurants.

- **Mobile (Staff Handhelds):** Uses a single-column layout with a fixed **Bottom Navigation** bar for thumb-reach. Elements use a 16px side margin.
- **Tablet (Counter/Kitchen):** Transitions to a **Split-View** (List on left, Detail on right). The 48px minimum tap target is strictly enforced here to account for rapid, often imprecise interaction.
- **Desktop (Manager Office):** Employs a 12-column fluid grid with a **Fixed Sidebar**. This view optimizes for data density, reducing internal padding to fit more rows in tables.

All spacing is derived from a **4px/8px base unit**, ensuring alignment across different component scales.

## Elevation & Depth

To maintain a clean, professional aesthetic, this design system avoids heavy shadows. Instead, it uses **Tonal Layering** and **Low-Contrast Outlines**.

- **Level 0 (Base):** The application background (`#F8F9FA`).
- **Level 1 (Cards):** White surfaces (`#FFFFFF`) with a 1px solid border (`#E0E0E0`). This is the primary container for orders and menu items.
- **Level 2 (Active/Hover):** A subtle, diffused ambient shadow (8px blur, 4% opacity) is used only when a card is being dragged or actively selected.
- **Modals:** Use a heavy backdrop blur (8px) to push the background into the distance, focusing the user entirely on the task at hand (e.g., adding a discount or editing an order).

## Shapes

The shape language is **Rounded (0.5rem)**, striking a balance between the friendliness of the hospitality industry and the precision of a SaaS tool.

- **Standard Elements:** Buttons, Input fields, and Cards use the base 0.5rem (8px) radius.
- **Status Chips:** Use `rounded-xl` (1.5rem) to create a distinct, pill-shaped visual language that separates "Status" from "Action."
- **Selection Indicators:** Use sharp 0px rounding for vertical accent bars (e.g., the active state marker on the edge of an order card) to denote focus without taking up space.

## Components

### Buttons
- **Primary:** Deep Orange background, White text. Bold weight.
- **Secondary:** White background, Navy border, Navy text.
- **Action Targets:** All interactive elements must maintain a 48px footprint on mobile/tablet.

### Order Cards
- Cards feature a color-coded vertical stripe on the left edge corresponding to the `status` color.
- Critical info (Table Number, Time Elapsed) is placed in the top-right in `label-md` bold.

### Input Fields
- Use a "Floating Label" or "High-Contrast Label" approach. Borders should darken to Primary Orange on focus.

### Status Chips
- High-contrast background with dark text for `pending` and `preparing`. 
- Deep Navy with White text for `paid`.

### Data Tables (Desktop)
- Zebra-striping using a very faint neutral tint. 
- Row height should be exactly 56px to allow for comfortable clicking while maintaining high density.