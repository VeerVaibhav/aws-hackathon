# BaazarAI — Integration Merge Prompt
> Give this entire prompt to your AI (Cursor / Copilot / Claude Code).
> This AI will merge 3 separately built projects into one working application.

---

## Context

You are working on BaazarAI — an AI-powered digital storefront generator for small kirana shops.

Three team members built three separate pieces independently:
- `/backend` — Node.js + Express API (AI vision, price scraping, Supabase)
- `/app` — React Native + Expo (AR camera scan, admin panel, onboarding)
- `/web` — Next.js 14 (storefront pages, search, landing page)

All three are already written and merged into the main GitHub repo.
Your job is to make them all talk to each other correctly and work as one product.

---

## What The Final Product Does

1. Vendor opens the Expo mobile app on Android
2. Signs up with phone OTP
3. Enters shop name and picks a template
4. Opens camera → AI detects products from shelf frames every 3 seconds
5. AR labels float over detected products on screen
6. Taps Done → Admin Panel shows all detected products
7. Firecrawl auto-fills real prices per product
8. Vendor edits, then publishes
9. Storefront goes live at baazarai.app/store/their-slug
10. Buyers search products at baazarai.app/search
11. Find the shop, see the price, visit the storefront

---

## Step 1 — Audit All Three Projects

Before touching anything, read every file in all three folders.
Understand exactly what each piece does and does not do.
List every broken connection you find. Examples:
- App calls a hardcoded localhost URL that needs to be the Railway URL
- Web reads from wrong Supabase table column name
- Backend returns a field named differently than what app expects
- Missing error handling that would crash the demo

Do not start fixing until you have audited everything.

---

## Step 2 — Fix The Shared Constants File

The file `/shared/constants.js` is the single source of truth.
Every URL, every key reference, every config value lives here.

Make sure it looks exactly like this:

```javascript
// shared/constants.js
export const CONFIG = {
  BACKEND_URL: process.env.BACKEND_URL || 'http://localhost:3000',
  SUPABASE_URL: process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  STORE_BASE_URL: 'https://baazarai.app/store',
  TEMPLATES: ['grid', 'list', 'dark'],
  CATEGORIES: [
    'grocery', 'beverage', 'snack', 'dairy',
    'personal_care', 'household', 'medicine', 'other'
  ]
}
```

Then make every file in `/app` and `/web` import from here.
No hardcoded URLs anywhere else in the codebase.

---

## Step 3 — Fix The Backend (/backend)

### 3a. Verify vision.js is using Groq (NOT Gemini)

The vision service must use Groq + LLaVA for image analysis.
If it still uses Gemini, replace it entirely:

```javascript
// backend/src/services/vision.js
import Groq from 'groq-sdk'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export const analyzeFrame = async (base64ImageString) => {
  try {
    const response = await groq.chat.completions.create({
      model: 'llava-v1.5-7b-4096-preview',
      max_tokens: 500,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: `data:image/jpeg;base64,${base64ImageString}` }
          },
          {
            type: 'text',
            text: `You are scanning a shop shelf. List every product visible.
Return ONLY a valid JSON array. No markdown. No explanation.
Format: [{"name":"string","brand":"string","quantity":"string","category":"string"}]
Categories: grocery, beverage, snack, dairy, personal_care, household, medicine, other
If nothing visible: []`
          }
        ]
      }]
    })
    const raw = response.choices[0].message.content
    return JSON.parse(raw.replace(/```json|```/g, '').trim())
  } catch (err) {
    console.error('[vision] analyzeFrame failed:', err.message)
    return []
  }
}

export const extractProductInfo = async (markdown, productName) => {
  try {
    const response = await groq.chat.completions.create({
      model: 'llama3-70b-8192',
      max_tokens: 200,
      messages: [{
        role: 'user',
        content: `Extract product info for "${productName}" from this content:

${markdown.slice(0, 3000)}

Return ONLY valid JSON:
{"price":"₹XX or null","unit":"XXg or null","specs":"max 100 chars or null","source":"JioMart"}`
      }]
    })
    const raw = response.choices[0].message.content
    return JSON.parse(raw.replace(/```json|```/g, '').trim())
  } catch (err) {
    console.error('[vision] extractProductInfo failed:', err.message)
    return { price: null, unit: null, specs: null, source: 'JioMart' }
  }
}
```

### 3b. Verify ALL API responses follow this exact shape

Every success response:
```json
{ "success": true, ...data }
```
Every error response:
```json
{ "success": false, "error": "message" }
```

Fix any route that returns a different shape.

### 3c. Verify CORS and body size

index.js must have:
```javascript
app.use(cors({ origin: '*' }))
app.use(express.json({ limit: '20mb' }))
app.use(express.urlencoded({ extended: true, limit: '20mb' }))
```

Without the 20mb limit, base64 frames will be rejected with a 413 error.

### 3d. Verify all .env keys exist

```
PORT=3000
SUPABASE_URL=
SUPABASE_SERVICE_KEY=
GROQ_API_KEY=
FIRECRAWL_API_KEY=
```

If GEMINI_API_KEY exists and Gemini is removed, delete that line.

### 3e. Test every endpoint manually

Use curl or a REST client to test each endpoint before moving on:

```bash
# Health check
curl http://localhost:3000/

# Scan test (use a tiny real base64 image)
curl -X POST http://localhost:3000/api/scan \
  -H "Content-Type: application/json" \
  -d '{"frame":"YOUR_BASE64_HERE"}'

# Enrich test
curl -X POST http://localhost:3000/api/enrich \
  -H "Content-Type: application/json" \
  -d '{"productName":"Maggi Masala Noodles"}'

# Create shop test
curl -X POST http://localhost:3000/api/shop/create \
  -H "Content-Type: application/json" \
  -d '{"owner_id":"test-uuid","shop_name":"Test Shop","slug":"test-shop","template":"grid"}'

# Get shop test
curl http://localhost:3000/api/shop/test-shop
```

All must return valid JSON before proceeding.

---

## Step 4 — Fix The Mobile App (/app)

### 4a. Wire API calls to backend

Create or fix `/app/services/api.js`:

```javascript
import { CONFIG } from '../../shared/constants.js'

const BASE = CONFIG.BACKEND_URL

const post = async (path, body) => {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  return res.json()
}

const put = async (path, body) => {
  const res = await fetch(`${BASE}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  return res.json()
}

const del = async (path) => {
  const res = await fetch(`${BASE}${path}`, { method: 'DELETE' })
  return res.json()
}

export const scanFrame = (frame, shopId) =>
  post('/api/scan', { frame, shopId })

export const enrichProduct = (productName, productId) =>
  post('/api/enrich', { productName, productId })

export const createShop = (data) =>
  post('/api/shop/create', data)

export const getShopProducts = (shopId) =>
  fetch(`${BASE}/api/shop/${shopId}/products`).then(r => r.json())

export const publishShop = (shopId, ownerId) =>
  post(`/api/shop/${shopId}/publish`, { owner_id: ownerId })

export const updateProduct = (productId, fields) =>
  put(`/api/product/${productId}`, fields)

export const deleteProduct = (productId) =>
  del(`/api/product/${productId}`)

export const bulkSaveProducts = (shopId, products) =>
  post('/api/product/bulk', { shop_id: shopId, products })
```

Replace any direct fetch calls in screens with imports from this file.

### 4b. Fix ScanScreen

The scan screen must do exactly this:

```
1. Request camera permission on mount
2. If denied: show message "Camera permission required"
3. Show camera feed full screen
4. Position canvas absolutely on top with same width/height
5. Every 3000ms (not 2000 — reduces API hammering):
   a. Extract frame as base64 JPEG at quality 0.7
   b. Strip data URI prefix: frame.split(',')[1]
   c. Call scanFrame(base64, shopId)
   d. On success: merge returned products into local state (deduplicate by name.toLowerCase())
   e. Draw green label boxes on canvas for each product
   f. Update product count badge
6. On API error: log it, do NOT crash or show error to user, just skip that frame
7. "Done Scanning" button:
   a. Stop the interval
   b. Call bulkSaveProducts(shopId, scannedProducts)
   c. Navigate to AdminScreen passing shopId
```

### 4c. Fix AdminScreen

The admin screen must do exactly this:

```
1. On mount: call getShopProducts(shopId)
2. Display products in a scrollable table
3. Columns: Name | Brand | Qty | Price | Specs | Actions
4. On mount, for each product WITHOUT a price:
   - Call enrichProduct(product.name, product.id)
   - Show spinner in Price cell while loading
   - On response: update that row's price and specs in state
   - Max 3 concurrent enrich calls at once (use a queue)
5. Each row: tapping any cell opens inline text input to edit
6. On edit blur: call updateProduct(product.id, { fieldName: newValue })
7. Delete button per row: confirm dialog → deleteProduct(id) → remove from state
8. "Add Product" button: adds empty row at top, auto-focuses name field
9. "Publish Store" button:
   - Call publishShop(shopId, ownerId)
   - On success: show modal with URL
     "Your store is live!\nbaazarai.app/store/{slug}"
   - Copy button in modal copies URL to clipboard
   - Close button dismisses modal
10. Handle all API errors: show brief toast, never crash
```

### 4d. Fix OnboardingScreen

Two screens: Sign Up and Log In. Keep it dead simple.

```
SIGN UP SCREEN:
- Email input
- Password input
- "Create Account" button
- On submit:
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) show error message
    if success: save user UUID → navigate to Shop Setup

LOG IN SCREEN:
- Email input
- Password input
- "Log In" button
- On submit:
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) show "Invalid email or password"
    if success: check if user already has a shop
      → if yes: navigate to ScanScreen
      → if no: navigate to Shop Setup

SHOP SETUP SCREEN (after auth):
- Shop name input
  - As user types, show slug preview:
    slug = name.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'')
  - Show: "Your store URL: baazarai.app/store/{slug}"
- Template picker: 3 cards (Grid, List, Dark), selected = green border
- "Let's Go" button:
    Call createShop({ owner_id: user.id, shop_name, slug, template })
    On success: save shop to global state → navigate to ScanScreen
    On 409: show "This URL is taken, try a different shop name"

NO email verification. NO OTP. NO confirm email step.
Supabase → Authentication → Email → disable "Confirm email" toggle.
```

### 4e. Global State

Use React Context or Zustand. Store:
```javascript
{
  ownerId: string,
  shop: { id, shop_name, slug, template, is_published },
  scannedProducts: []
}
```

Every screen reads from and writes to this state.
Do not pass data between screens via navigation params except for simple flags.

---

## Step 5 — Fix The Web (/web)

### 5a. Supabase client

```javascript
// web/lib/supabase.js
import { createClient } from '@supabase/supabase-js'
import { CONFIG } from '../../shared/constants.js'

export const supabase = createClient(
  CONFIG.SUPABASE_URL,
  CONFIG.SUPABASE_ANON_KEY
)
```

### 5b. Fix /store/[slug] page

This is the public storefront. It must:

```javascript
// app/store/[slug]/page.js
// Server component — fetch at request time

export default async function StorePage({ params }) {
  const { slug } = params

  const { data: shop } = await supabase
    .from('shops')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .single()

  if (!shop) {
    return <div>This store is not available.</div>
  }

  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('shop_id', shop.id)
    .eq('is_verified', true)
    .order('created_at', { ascending: true })

  // Render the correct template
  if (shop.template === 'grid') return <GridTemplate shop={shop} products={products} />
  if (shop.template === 'list') return <ListTemplate shop={shop} products={products} />
  if (shop.template === 'dark') return <DarkTemplate shop={shop} products={products} />
}
```

### 5c. All three templates must accept identical props

```javascript
// Props shape — same for ALL templates
{
  shop: { id, shop_name, slug, location, template },
  products: [{ id, name, brand, quantity, price, specs, category }]
}
```

Each template is a completely self-contained React component.
No conditional logic inside templates — they just render what they receive.

**GridTemplate** — white background, 3-column card grid, name + price visible on card
**ListTemplate** — white/gray background, full-width rows, all fields visible
**DarkTemplate** — black background (#0a0a0a), neon green accents (#00ff88), same grid as Grid

### 5d. Fix /search page

```javascript
// Debounced search — wait 400ms after user stops typing
// Then query Supabase:

const { data } = await supabase
  .from('products')
  .select(`
    id, name, brand, price, quantity,
    shops ( shop_name, slug, location )
  `)
  .textSearch('name', query, { type: 'websearch' })
  .eq('is_verified', true)

// Display results grouped by shop
// Each result: product name, price, → shop name (clickable → /store/slug)
```

### 5e. Fix /onboarding page

Web onboarding mirrors app onboarding but calls backend API for shop creation:

```javascript
const res = await fetch(`${CONFIG.BACKEND_URL}/api/shop/create`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ owner_id, shop_name, slug, template })
})
```

After creation: show message "Now download the BaazarAI app to scan your products"
Include the Expo EAS APK download link.

---

## Step 6 — Environment Variables

### Backend (.env)
```
PORT=3000
SUPABASE_URL=
SUPABASE_SERVICE_KEY=
GROQ_API_KEY=
FIRECRAWL_API_KEY=
```

### Web (.env.local)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_BACKEND_URL=https://baazarai-backend.railway.app
```

### App (app/.env or constants)
```
EXPO_PUBLIC_BACKEND_URL=https://baazarai-backend.railway.app
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

---

## Step 7 — Run The Full Integration Test

Do this in order. Do not skip steps.

```
1. Start backend locally: cd backend && npm run dev
2. Verify GET http://localhost:3000/ returns { status: 'ok' }

3. Start web locally: cd web && npm run dev
4. Visit http://localhost:3001/
5. Visit http://localhost:3001/search — search for any product

6. Open Expo app: cd app && npx expo start
7. Scan a QR code on Android device or emulator
8. Go through onboarding → scan → admin → publish

9. After publishing, visit http://localhost:3001/store/{your-slug}
10. Verify the storefront shows your products with correct template

11. Search for one of your products at http://localhost:3001/search
12. Verify the result links to your storefront
```

If any step fails, fix it before moving to the next.

---

## Step 8 — Final Polish Before Demo

- [ ] All API errors show a user-friendly message, never a raw JSON dump
- [ ] Loading states exist everywhere (spinners, skeleton loaders)
- [ ] Empty states exist (no products yet, no search results)
- [ ] Storefront looks good on mobile browser (not just desktop)
- [ ] Backend deployed to Railway with all env vars set
- [ ] Web deployed to Vercel with all env vars set
- [ ] Android APK built via `eas build --platform android --profile preview`
- [ ] Test the full flow on a real Android phone, not just emulator
- [ ] Test the storefront URL on a real phone browser

---

## What The Demo Must Show In Order

```
1. Open app on Android phone
2. Go through onboarding (can be pre-done to save time)
3. Open scan screen — show camera with AR labels appearing
4. Tap Done — show admin panel with products + prices loading in
5. Tap Publish — show success modal with URL
6. Open that URL in browser on another phone
7. Show the storefront
8. Go to /search — search "Maggi" — show it appearing from that shop
```

Practice this flow 3 times before presenting. It must be under 60 seconds.
