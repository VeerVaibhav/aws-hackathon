# BaazarAI — Project Context
> Paste this into any AI to get full context instantly.

---

## What Is BaazarAI?

BaazarAI is an AI-powered digital storefront generator for small kirana shops in Phagwara/LPU area.
These shops are not on Amazon, Blinkit, or any digital platform.

A shopkeeper records their shelves via phone camera.
AI detects every product live using computer vision.
Real prices are fetched automatically from JioMart via Firecrawl.
A live shareable storefront is generated at baazarai.app/store/their-shop-name.
Zero manual data entry.

---

## How It Works — Full Flow

### Vendor Side
```
1. Vendor signs up with phone OTP (Supabase Auth)
2. Enters shop name → slug auto-generated ("Ramesh Kirana" → "ramesh-kirana")
3. Picks a storefront template: Grid / List / Dark
4. Opens AR Scan screen on mobile
5. Points camera at shelves — frame sent to backend every 3 seconds
6. Groq + LLaVA detects products → names float as AR labels on camera
7. Taps "Done" → lands on Admin Panel
8. Firecrawl fetches real prices per product (async, shows spinners)
9. Vendor edits wrong items, deletes false positives
10. Taps Publish → store goes live at /store/ramesh-kirana
```

### Buyer Side
```
1. Opens baazarai.app/search in any browser
2. Types product name: "Maggi", "Dettol", "Parle G"
3. Supabase full-text search returns matching products across all shops
4. Sees: product name, price, shop name, location
5. Taps shop → full storefront loads
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile App | React Native + Expo |
| Web | Next.js 14 (App Router) |
| AR + Camera | Expo Camera + Canvas overlay |
| AI Vision | Groq API + LLaVA 1.5 7B (fast, free) |
| Text Extraction | Groq API + Llama 3 70B |
| Price Scraping | Firecrawl API → JioMart/BigBasket |
| Backend | Node.js + Express |
| Database | Supabase (Postgres) |
| Auth | Supabase Phone OTP |
| Backend Deploy | Railway |
| Web Deploy | Vercel |
| Android Deploy | Expo EAS Build → APK |

---

## Repo Structure

```
BazaarAI/
├── backend/                 → Express API
│   └── src/
│       ├── routes/          (scan.js, enrich.js, shop.js, product.js)
│       ├── services/        (vision.js, firecrawl.js, supabase.js)
│       ├── middleware/      (auth.js)
│       └── index.js
├── app/                     → Expo mobile app
│   └── screens/             (OnboardingScreen, ScanScreen, AdminScreen)
├── web/                     → Next.js storefront
│   └── app/                 (/, /onboarding, /store/[slug], /search)
├── shared/
│   └── constants.js         → single source of truth for all URLs/config
└── supabase/
    └── schema.sql
```

---

## Database Schema

```sql
create table shops (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null,
  shop_name text not null,
  slug text unique not null,
  template text default 'grid' check (template in ('grid', 'list', 'dark')),
  location text,
  is_published boolean default false,
  created_at timestamp with time zone default now()
);

create table products (
  id uuid primary key default uuid_generate_v4(),
  shop_id uuid references shops(id) on delete cascade,
  name text not null,
  brand text,
  quantity text,
  category text,
  price text,
  specs text,
  image_url text,
  is_verified boolean default false,
  created_at timestamp with time zone default now()
);
```

---

## API Endpoints

```
POST /api/scan              base64 frame → detected products array
POST /api/enrich            productName → price + specs
POST /api/shop/create       create shop with slug
GET  /api/shop/:slug        public shop + verified products
GET  /api/shop/:id/products all products (admin)
POST /api/shop/:id/publish  set is_published = true
PUT  /api/product/:id       update product fields
DELETE /api/product/:id     delete product
POST /api/product/bulk      bulk insert scanned products
GET  /                      health check
```

---

## Shared Constants

```javascript
// shared/constants.js
export const CONFIG = {
  BACKEND_URL: 'https://baazarai-backend.railway.app',
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
  TEMPLATES: ['grid', 'list', 'dark'],
  CATEGORIES: ['grocery','beverage','snack','dairy','personal_care','household','medicine','other']
}
```

---

## Key Decisions

| Decision | Reason |
|---|---|
| Groq + LLaVA over Gemini | Gemini vision was too slow. Groq LPU is sub-second. |
| Firecrawl over Playwright | One API call, managed infra, no browser to spin up |
| Canvas AR over WebXR | WebXR is buggy on Android. Canvas overlay looks same. |
| Expo over Flutter | JS, faster for team, shared logic with web |
| Phone OTP auth | Vendors are non-technical, no passwords |
| Supabase over Firebase | Better for relational shop/product data |

---

## Current State

- All 3 branches built and merged into GitHub
- Backend: Express + Groq vision + Firecrawl scraping + Supabase
- App: Expo camera scan + AR overlay + Admin panel
- Web: Next.js storefront templates + search + landing
- Status: Needs final integration pass to wire all 3 together
