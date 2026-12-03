# Bugfix Requirements Document

## Introduction

The storefront URL generation system currently uses a hardcoded domain (`baazarai.app`) that doesn't exist or isn't owned by the project. This causes all published storefront links to be non-functional, preventing vendors from sharing their stores and customers from accessing them. The bug affects the mobile app's publish flow, the web onboarding flow, and any URL generation or display throughout the system.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a vendor publishes their store in the mobile app THEN the system displays a URL like `https://baazarai.app/store/{slug}` which returns a DNS error or 404

1.2 WHEN a vendor clicks "Open Web Page" in the mobile app after publishing THEN the system attempts to open `https://baazarai.app/store/{slug}` which fails to load

1.3 WHEN a vendor clicks "Copy Link" in the mobile app THEN the system copies `https://baazarai.app/store/{slug}` to the clipboard, which is a non-working URL

1.4 WHEN a user completes shop creation in the web onboarding flow THEN the system displays `baazarai.app/store/{slug}` as the shop URL, which is non-functional

1.5 WHEN a vendor shares the copied storefront link with customers THEN recipients cannot access the store because the domain doesn't resolve

### Expected Behavior (Correct)

2.1 WHEN a vendor publishes their store in the mobile app THEN the system SHALL display a URL using the actual deployed web application domain (e.g., `https://baazarai.vercel.app/store/{slug}` or `http://localhost:3001/store/{slug}` in development)

2.2 WHEN a vendor clicks "Open Web Page" in the mobile app after publishing THEN the system SHALL open the storefront using the actual deployed web application URL, which loads successfully

2.3 WHEN a vendor clicks "Copy Link" in the mobile app THEN the system SHALL copy the actual deployed web application URL to the clipboard, which is a working URL

2.4 WHEN a user completes shop creation in the web onboarding flow THEN the system SHALL display the actual deployed web application URL as the shop URL, which is functional

2.5 WHEN a vendor shares the storefront link with customers THEN recipients SHALL be able to access the store successfully using the actual deployed URL

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the system generates a storefront URL THEN the system SHALL CONTINUE TO use the format `{base_url}/store/{slug}` where the slug is derived from the shop name

3.2 WHEN the web application serves a storefront page at `/store/{slug}` THEN the system SHALL CONTINUE TO render the correct template (grid, list, or dark) with the shop's products

3.3 WHEN the mobile app publishes a store with a specific template selection THEN the system SHALL CONTINUE TO save and apply that template choice to the storefront

3.4 WHEN the system slugifies a shop name THEN the system SHALL CONTINUE TO use the same slugification logic (lowercase, hyphens for spaces, remove special characters)

3.5 WHEN environment variables are not set THEN the system SHALL CONTINUE TO fall back to localhost URLs for development purposes
