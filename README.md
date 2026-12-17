# 🍱 FoodBridge – Affordable Food for Students

> **Hackathon prototype – all prices, meals and transactions are illustrative.**
> Not affiliated with or connected to Swiggy or any real restaurant. No real payments are processed and no personal data is collected.

FoodBridge is a mobile-first web MVP that helps college students eat affordably through discounted surplus meals, sponsor-funded meals, community pay-it-forward tokens, group ordering and a budget comparison tool.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
```

Other scripts:

```bash
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
npm test           # logic tests (money maths, cart, checkout, tokens, sponsor, groups)
```

Requires Node 18+.

## Demo mode

On first load click **“Continue as Aarav (demo student)”**, or enter any nickname (please don't enter real personal information). Everything is stored in your browser's `localStorage` under the key `foodbridge:v1`. Use **Reset demo data** in the sidebar / “More” menu to restore the starting state.

Handy demo hooks:
- Join the pre-made group with code **`FB-DEMO`**.
- In a group, use **“Adding items as”** and **“Add demo friend”** to simulate several friends from one browser. Only the host can place the order.

## Features

| Feature | Where | Highlights |
|---|---|---|
| Smart Surplus Marketplace | `Surplus Meals` | 14 fictional meals; search, category, veg/non-veg, max-price slider, sorting; discount %, quantity left, prepared time, pickup deadline, expandable food-safety info; cart + simulated checkout + confirmation with pickup code |
| Sponsor-a-Meal | `Sponsor-a-Meal` | Enter an amount → live “meals supported” (₹60 per meal, remainder carries over); sponsored-meal availability; students redeem free meals (max 3/day); impact counters |
| Community Food Wallet | `Community Wallet` | Sponsor 1–5 ₹50 tokens with an optional message; Available/Redeemed status; each token can be redeemed **once** (enforced in the state layer, so rapid double-clicks can't double-spend) |
| Group Order | `Group Order` | Create group → code like `FB-4X7K`; friends join by code; per-member and combined basket; host places one simulated order; stock re-checked at placement |
| Quick Food Access | `Quick Access` | Filters: ready now / within 15 / 30 / 45 min; 15-minute pickup slots; remaining quantity |
| CostLens | `CostLens` | Budget input; 6 illustrative baskets with itemised breakdown, fees and totals; “Best fit”, “Cheapest”, “Over budget” badges; build-your-own basket with a live budget meter |
| Dashboard | `Dashboard` | Affordable meals, sponsored meals, community tokens, estimated savings, meals supported, recent orders |

### Demo rules honoured
- All restaurants, meals, prices, users and transactions are fictional.
- **All money is integer paise** (`src/lib/money.ts`); there is no floating-point price arithmetic. User input like `120.50` is parsed to `12050` with a strict regex.
- Surplus listings always show preparation time, pickup deadline and food-safety guidance. Surplus is defined as *freshly prepared, unsold food within safe holding time*; listings disappear when their pickup window closes. Checkout requires the buyer to acknowledge the notice.
- Checkout refuses combinations that can't physically be collected together (e.g. one item isn't ready until after another's pickup window closes).
- Loading skeletons, empty states, success toasts and inline validation messages are included throughout.

## Project structure

```
src/
  main.tsx, App.tsx          app shell, auth gate, hash router
  index.css                  Tailwind + small component classes
  data/seed.ts               ALL demo data: meals, offers, tokens, baskets, constants
  lib/
    types.ts                 domain types
    money.ts                 paise formatting / parsing
    time.ts                  time helpers, pickup-slot generator, useNow()
    actions.ts               pure state transitions (validation + business rules)
    store.tsx                React context + localStorage persistence
    router.ts                tiny hash router (no extra dependency)
    logic.test.ts            node:assert tests (npm test)
  components/                Layout (sidebar + mobile bottom nav), MealCard, Login, ui primitives
  pages/                     Dashboard, Marketplace, QuickAccess, Sponsor, Wallet,
                             GroupOrder, CostLens, Cart, Orders
```

Design note: every user action is a pure function `(state, args) => { state, result }` in `actions.ts`. The store applies it synchronously and persists the result, which keeps business rules testable and makes duplicate redemptions impossible.

## Notes & limitations
- Meal photos load from Unsplash. If they can't load (offline, blocked), each card falls back to an emoji illustration, so the UI still works.
- Fonts load from Google Fonts with system-font fallback.
- Meal times are generated relative to when the demo data is first seeded and refresh automatically after ~3 hours (or use Reset).
- “Login” is demo-only: there is no backend, no password and no real account.
- A real deployment would need a backend, authentication, vendor onboarding, real payments, and food-safety verification and audit with partners.

## Tech
React 18 · TypeScript · Vite · Tailwind CSS · lucide-react · localStorage
