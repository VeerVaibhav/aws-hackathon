# Storefront URL Fix - Bugfix Design

## Overview

The storefront URL generation system currently uses a hardcoded domain (`baazarai.app`) in `shared/constants.js` that doesn't resolve, making all published storefront links non-functional. This fix will replace the hardcoded URL with environment-variable-driven configuration that uses the actual deployed web application domain (Vercel in production, localhost in development).

The fix is minimal and surgical: update `STORE_BASE_URL` in `shared/constants.js` to read from environment variables, add the new environment variable to `.env.example`, and update the web onboarding page to use the dynamic URL instead of the hardcoded string. No changes to URL construction logic, slugification, or template rendering are required.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug - when the system generates a storefront URL using the hardcoded `baazarai.app` domain
- **Property (P)**: The desired behavior - storefront URLs should use the actual deployed web application domain from environment variables
- **Preservation**: Existing URL format (`{base}/store/{slug}`), slugification logic, template rendering, and publish flow must remain unchanged
- **STORE_BASE_URL**: The constant in `shared/constants.js` that defines the base URL for storefront links (currently hardcoded to `https://baazarai.app/store`)
- **Environment Variable Pattern**: The existing pattern in `shared/constants.js` that reads from `EXPO_PUBLIC_*`, `NEXT_PUBLIC_*`, or base env vars with fallbacks

## Bug Details

### Bug Condition

The bug manifests when any part of the system generates or displays a storefront URL. The `STORE_BASE_URL` constant in `shared/constants.js` is hardcoded to `'https://baazarai.app/store'`, which is a non-existent or non-owned domain. This affects the mobile app's publish flow (admin.tsx) and the web onboarding flow (web/src/app/onboarding/page.tsx).

**Formal Specification:**
```
FUNCTION isBugCondition(context)
  INPUT: context of type { action: string, shopSlug: string }
  OUTPUT: boolean
  
  RETURN context.action IN ['publish_shop', 'display_shop_url', 'copy_shop_url', 'open_shop_url']
         AND STORE_BASE_URL == 'https://baazarai.app/store'
         AND urlIsConstructed(STORE_BASE_URL, context.shopSlug)
END FUNCTION
```

### Examples

- **Mobile App Publish**: User publishes shop "ramesh-kirana" → system displays `https://baazarai.app/store/ramesh-kirana` → URL fails to load (DNS error or 404)
- **Mobile App Copy Link**: User clicks "Copy Link" → system copies `https://baazarai.app/store/ramesh-kirana` to clipboard → shared link is non-functional
- **Mobile App Open Web Page**: User clicks "Open Web Page" → system attempts to open `https://baazarai.app/store/ramesh-kirana` → browser shows error
- **Web Onboarding**: User creates shop "quickmart" → system displays `baazarai.app/store/quickmart` → URL is non-functional (missing protocol, wrong domain)

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- URL format must remain `{base_url}/store/{slug}` where slug is derived from shop name
- Slugification logic must continue to use lowercase, hyphens for spaces, and remove special characters
- Template selection and rendering must continue to work exactly as before
- Mobile app publish flow must continue to save template choice and mark shop as published
- Web onboarding flow must continue to create shops with the same data structure
- Environment variable fallback pattern must continue to prioritize `EXPO_PUBLIC_*` → `NEXT_PUBLIC_*` → base → default

**Scope:**
All inputs and behaviors that do NOT involve generating or displaying the storefront URL should be completely unaffected by this fix. This includes:
- Shop creation logic (database operations, slug generation, template assignment)
- Product scanning and enrichment flows
- Authentication and authorization
- Template rendering on the storefront pages
- All other constants in `shared/constants.js` (BACKEND_URL, SUPABASE_URL, etc.)

## Hypothesized Root Cause

Based on the bug description and code analysis, the root cause is clear and straightforward:

1. **Hardcoded Domain in Constants**: The `STORE_BASE_URL` in `shared/constants.js` is set to a literal string `'https://baazarai.app/store'` instead of reading from environment variables like other configuration values (BACKEND_URL, SUPABASE_URL).

2. **Missing Environment Variable**: There is no `NEXT_PUBLIC_WEB_BASE_URL` or similar environment variable defined in `.env.example` or the actual `.env` files to provide the correct web application URL.

3. **Hardcoded Display in Web Onboarding**: The web onboarding page (`web/src/app/onboarding/page.tsx`) displays the URL using a hardcoded string `baazarai.app/store/{slug}` instead of using the `STORE_BASE_URL` constant or constructing it from an environment variable.

4. **Development vs Production Mismatch**: The system needs different URLs for different environments:
   - Development: `http://localhost:3001/store` (Next.js default dev port)
   - Production: `https://{vercel-domain}.vercel.app/store` or custom domain

## Correctness Properties

Property 1: Bug Condition - Dynamic URL Generation

_For any_ context where a storefront URL is generated or displayed (publish, copy, open, display), the system SHALL use the actual deployed web application domain from environment variables, resulting in a functional URL that resolves correctly in the current environment (production or development).

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5**

Property 2: Preservation - URL Format and Logic

_For any_ shop creation, URL construction, or storefront rendering operation, the system SHALL continue to use the exact same URL format (`{base}/store/{slug}`), slugification logic, template selection, and publish flow as before, with only the base URL value changing from hardcoded to environment-driven.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**

## Fix Implementation

### Changes Required

The fix requires changes to three files:

**File 1**: `shared/constants.js`

**Function**: `CONFIG` object

**Specific Changes**:
1. **Replace Hardcoded STORE_BASE_URL**: Change from `STORE_BASE_URL: 'https://baazarai.app/store'` to environment-variable-driven pattern
2. **Follow Existing Pattern**: Use the same multi-fallback pattern as BACKEND_URL (EXPO_PUBLIC → NEXT_PUBLIC → base → default)
3. **Set Correct Default**: Use `http://localhost:3001/store` as the default for local development (Next.js dev server runs on port 3001)
4. **Construct Full Path**: The environment variable should provide the base web URL (e.g., `https://baazarai.vercel.app`), and the constant should append `/store`

**Implementation**:
```javascript
STORE_BASE_URL:
  (process.env.EXPO_PUBLIC_WEB_BASE_URL ||
   process.env.NEXT_PUBLIC_WEB_BASE_URL ||
   process.env.WEB_BASE_URL ||
   'http://localhost:3001') + '/store',
```

**File 2**: `.env.example`

**Specific Changes**:
1. **Add WEB_BASE_URL Variables**: Add three new environment variables for the web application base URL
2. **Add Comments**: Explain that this is for storefront URL generation and should be set to the deployed Vercel URL in production

**Implementation**:
```bash
# Web application base URL (for storefront links)
# In production: set to your Vercel deployment URL (e.g., https://baazarai.vercel.app)
# In development: defaults to http://localhost:3001
WEB_BASE_URL=http://localhost:3001
NEXT_PUBLIC_WEB_BASE_URL=http://localhost:3001
EXPO_PUBLIC_WEB_BASE_URL=http://localhost:3001
```

**File 3**: `web/src/app/onboarding/page.tsx`

**Specific Changes**:
1. **Import STORE_BASE_URL**: Add import from shared constants (need to check if web can import from shared, or if it needs its own constant)
2. **Replace Hardcoded Strings**: Replace `baazarai.app/store/{slug}` with dynamic URL construction
3. **Handle Protocol**: Ensure the displayed URL includes the protocol (https:// or http://)

**Implementation Option A** (if web can import from shared):
```typescript
// At top of file
const STORE_BASE_URL = process.env.NEXT_PUBLIC_WEB_BASE_URL 
  ? `${process.env.NEXT_PUBLIC_WEB_BASE_URL}/store`
  : 'http://localhost:3001/store';

// In step 2 (line 141)
{slug && <p className="rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">{STORE_BASE_URL}/{slug}</p>}

// In step 5 (line 189)
<p className="rounded-lg bg-neutral-50 p-3 text-sm font-semibold text-neutral-700">{STORE_BASE_URL}/{liveSlug}</p>
```

**Implementation Option B** (if web needs separate constant):
Create a web-specific constants file or use environment variable directly in the component.

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code (hardcoded URLs fail to load), then verify the fix works correctly across environments and preserves existing behavior.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm that the hardcoded URL is non-functional and that the root cause is indeed the hardcoded constant.

**Test Plan**: Manually test the publish flow in the mobile app and the onboarding flow in the web app on the UNFIXED code. Attempt to open the generated URLs and observe failures.

**Test Cases**:
1. **Mobile App Publish Test**: Publish a shop in the mobile app → observe URL displayed → attempt to open URL → expect DNS error or 404 (will fail on unfixed code)
2. **Mobile App Copy Link Test**: Publish a shop → click "Copy Link" → paste URL in browser → expect DNS error or 404 (will fail on unfixed code)
3. **Web Onboarding Display Test**: Complete web onboarding → observe displayed URL → note it shows `baazarai.app/store/{slug}` without protocol (will fail on unfixed code)
4. **Environment Variable Test**: Check if `NEXT_PUBLIC_WEB_BASE_URL` or similar exists in `.env` files → expect it to be missing (will fail on unfixed code)

**Expected Counterexamples**:
- URLs generated with `baazarai.app` domain fail to load
- No environment variable exists to configure the web base URL
- Web onboarding displays hardcoded domain string instead of dynamic URL

### Fix Checking

**Goal**: Verify that for all contexts where the bug condition holds (URL generation/display), the fixed system produces functional URLs using the actual deployed domain.

**Pseudocode:**
```
FOR ALL context WHERE isBugCondition(context) DO
  url := generateStorefrontUrl_fixed(context.shopSlug)
  ASSERT url contains actualDeployedDomain
  ASSERT url does NOT contain 'baazarai.app'
  ASSERT url is accessible (HTTP 200 or redirects to valid page)
END FOR
```

**Test Plan**: After implementing the fix, test URL generation in both development and production environments.

**Test Cases**:
1. **Development Environment Test**: 
   - Set `NEXT_PUBLIC_WEB_BASE_URL=http://localhost:3001` in `.env`
   - Publish shop in mobile app → expect URL `http://localhost:3001/store/{slug}`
   - Open URL → expect storefront page to load successfully

2. **Production Environment Test**:
   - Set `NEXT_PUBLIC_WEB_BASE_URL=https://baazarai.vercel.app` in Vercel environment variables
   - Publish shop in mobile app → expect URL `https://baazarai.vercel.app/store/{slug}`
   - Open URL → expect storefront page to load successfully

3. **Web Onboarding Display Test**:
   - Complete web onboarding in development → expect displayed URL `http://localhost:3001/store/{slug}`
   - Complete web onboarding in production → expect displayed URL `https://baazarai.vercel.app/store/{slug}`

4. **Fallback Test**:
   - Remove all WEB_BASE_URL environment variables
   - Publish shop → expect URL `http://localhost:3001/store/{slug}` (default fallback)

### Preservation Checking

**Goal**: Verify that for all operations that do NOT involve URL generation/display, the system produces exactly the same results as before the fix.

**Pseudocode:**
```
FOR ALL operation WHERE NOT involvesUrlGeneration(operation) DO
  ASSERT systemBehavior_original(operation) = systemBehavior_fixed(operation)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because it can generate many test cases across different shop names, templates, and contexts to ensure nothing breaks.

**Test Plan**: Test all non-URL-related functionality on both unfixed and fixed code to ensure identical behavior.

**Test Cases**:
1. **Slugification Preservation**: 
   - Test shop names: "Ramesh Kirana", "Quick-Mart!", "Shop@123", "   Spaces   "
   - Verify slugs are identical before and after fix: "ramesh-kirana", "quick-mart", "shop123", "spaces"

2. **Template Selection Preservation**:
   - Create shops with each template (grid, list, dark)
   - Verify template is saved correctly in database
   - Verify storefront renders with correct template

3. **Publish Flow Preservation**:
   - Publish shop with products
   - Verify `is_published` flag is set correctly
   - Verify products are associated with shop
   - Verify template choice is saved

4. **Shop Creation Preservation**:
   - Create shop via web onboarding
   - Verify shop record in database has correct fields (owner_id, shop_name, slug, template, location)
   - Verify shop can be retrieved by mobile app

5. **Other Constants Preservation**:
   - Verify BACKEND_URL still works correctly
   - Verify SUPABASE_URL and SUPABASE_ANON_KEY still work correctly
   - Verify API calls to backend succeed

### Unit Tests

- Test `STORE_BASE_URL` constant generation with different environment variable combinations
- Test URL construction in mobile app (admin.tsx) with mock STORE_BASE_URL values
- Test URL display in web onboarding with mock environment variables
- Test slugification logic remains unchanged
- Test environment variable fallback chain (EXPO_PUBLIC → NEXT_PUBLIC → base → default)

### Property-Based Tests

- Generate random shop names and verify slugification produces valid slugs
- Generate random environment variable combinations and verify STORE_BASE_URL is always a valid URL format
- Generate random shop creation scenarios and verify all non-URL fields are preserved correctly
- Test that URL format always matches `{base}/store/{slug}` pattern regardless of environment

### Integration Tests

- Test full publish flow: create shop → add products → publish → verify URL is functional
- Test full onboarding flow: sign up → create shop → verify URL is displayed correctly
- Test environment switching: verify URLs change correctly when environment variables change
- Test cross-platform consistency: verify mobile app and web app generate identical URLs for the same shop
- Test URL opening: verify "Open Web Page" button in mobile app opens correct URL
- Test URL copying: verify "Copy Link" button copies correct URL to clipboard
