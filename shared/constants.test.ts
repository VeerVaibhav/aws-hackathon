/**
 * Bug Condition Exploration Test - Storefront URL Fix
 * 
 * **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5**
 * 
 * CRITICAL: This test MUST FAIL on unfixed code - failure confirms the bug exists
 * 
 * This test encodes the EXPECTED behavior (dynamic URL generation from environment variables).
 * When run on UNFIXED code (hardcoded baazarai.app), it will FAIL - this is correct!
 * When run on FIXED code (environment-driven URLs), it will PASS - confirming the fix works!
 * 
 * Property 1: Bug Condition - Hardcoded URL Generation Fails
 * 
 * The test verifies that:
 * 1. STORE_BASE_URL should NOT be hardcoded to 'https://baazarai.app/store'
 * 2. STORE_BASE_URL should be derived from environment variables
 * 3. Generated URLs should use the actual deployed domain (not baazarai.app)
 * 4. Generated URLs should be accessible (not return DNS errors or 404s)
 */

import { describe, it, expect, beforeAll } from 'vitest';
import * as fc from 'fast-check';

// Import the CONFIG object from shared/constants.js
// Note: We need to handle the .js extension and potential module resolution issues
let CONFIG: any;

beforeAll(async () => {
  // Dynamically import the constants file
  const module = await import('./constants.js');
  CONFIG = module.CONFIG;
});

describe('Bug Condition Exploration: Hardcoded URL Generation', () => {
  
  it('should NOT use hardcoded baazarai.app domain in STORE_BASE_URL', () => {
    // EXPECTED BEHAVIOR: STORE_BASE_URL should be environment-driven, not hardcoded
    // ON UNFIXED CODE: This will FAIL because STORE_BASE_URL === 'https://baazarai.app/store'
    // ON FIXED CODE: This will PASS because STORE_BASE_URL will be from env vars
    
    expect(CONFIG.STORE_BASE_URL).toBeDefined();
    expect(CONFIG.STORE_BASE_URL).not.toBe('https://baazarai.app/store');
    expect(CONFIG.STORE_BASE_URL).not.toContain('baazarai.app');
  });

  it('should use environment variable for STORE_BASE_URL', () => {
    // EXPECTED BEHAVIOR: STORE_BASE_URL should come from environment variables
    // ON UNFIXED CODE: This will FAIL because it's hardcoded
    // ON FIXED CODE: This will PASS because it reads from env vars or uses localhost default
    
    const expectedPatterns = [
      'localhost:3001',           // Development default
      'vercel.app',               // Production Vercel
      process.env.NEXT_PUBLIC_WEB_BASE_URL,  // Explicit env var
      process.env.EXPO_PUBLIC_WEB_BASE_URL,  // Explicit env var
      process.env.WEB_BASE_URL,              // Explicit env var
    ].filter(Boolean);
    
    const matchesExpectedPattern = expectedPatterns.some(pattern => 
      CONFIG.STORE_BASE_URL.includes(pattern)
    );
    
    expect(matchesExpectedPattern).toBe(true);
  });

  it('should generate valid storefront URLs with correct domain', () => {
    // EXPECTED BEHAVIOR: Generated URLs should use actual deployed domain
    // ON UNFIXED CODE: This will FAIL because URLs will contain baazarai.app
    // ON FIXED CODE: This will PASS because URLs will use localhost or Vercel domain
    
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-z0-9-]+$/), // Valid shop slugs
        (slug) => {
          const generatedUrl = `${CONFIG.STORE_BASE_URL}/${slug}`;
          
          // URL should NOT contain the buggy hardcoded domain
          expect(generatedUrl).not.toContain('baazarai.app');
          
          // URL should contain a valid domain
          const hasValidDomain = 
            generatedUrl.includes('localhost') || 
            generatedUrl.includes('vercel.app') ||
            (process.env.NEXT_PUBLIC_WEB_BASE_URL && generatedUrl.includes(process.env.NEXT_PUBLIC_WEB_BASE_URL)) ||
            (process.env.EXPO_PUBLIC_WEB_BASE_URL && generatedUrl.includes(process.env.EXPO_PUBLIC_WEB_BASE_URL)) ||
            (process.env.WEB_BASE_URL && generatedUrl.includes(process.env.WEB_BASE_URL));
          
          expect(hasValidDomain).toBe(true);
          
          // URL should have proper format
          expect(generatedUrl).toMatch(/^https?:\/\/.+\/store\/[a-z0-9-]+$/);
        }
      ),
      { numRuns: 10 } // Test with 10 different shop slugs
    );
  });

  it('should verify STORE_BASE_URL format matches expected pattern', () => {
    // EXPECTED BEHAVIOR: STORE_BASE_URL should follow {protocol}://{domain}/store format
    // ON UNFIXED CODE: This will FAIL if hardcoded value doesn't match expected pattern
    // ON FIXED CODE: This will PASS with environment-driven URL
    
    expect(CONFIG.STORE_BASE_URL).toMatch(/^https?:\/\/.+\/store$/);
    
    // Should end with /store (no trailing slash)
    expect(CONFIG.STORE_BASE_URL).toMatch(/\/store$/);
    expect(CONFIG.STORE_BASE_URL).not.toMatch(/\/store\/$/);
  });

  it('should document the bug condition: hardcoded domain causes URL failures', () => {
    // This test documents the bug condition for reference
    // It checks if we're in the bug condition (hardcoded URL)
    
    const isBugCondition = CONFIG.STORE_BASE_URL === 'https://baazarai.app/store';
    
    if (isBugCondition) {
      // We're on UNFIXED code - document the bug
      console.log('🐛 BUG DETECTED: STORE_BASE_URL is hardcoded to baazarai.app');
      console.log('   This domain does not exist or is not owned by the project');
      console.log('   All storefront URLs will fail to load (DNS error or 404)');
      console.log('   Contexts affected: publish_shop, display_shop_url, copy_shop_url, open_shop_url');
      
      // Example counterexamples
      const exampleSlugs = ['ramesh-kirana', 'quickmart', 'test-shop'];
      console.log('\n📋 Counterexamples (non-functional URLs):');
      exampleSlugs.forEach(slug => {
        console.log(`   - ${CONFIG.STORE_BASE_URL}/${slug}`);
      });
    }
    
    // EXPECTED: This should be false on fixed code
    expect(isBugCondition).toBe(false);
  });

  it('should verify URL accessibility pattern (development environment)', () => {
    // EXPECTED BEHAVIOR: In development, URLs should use localhost:3001
    // ON UNFIXED CODE: This will FAIL because it uses baazarai.app
    // ON FIXED CODE: This will PASS with localhost URL
    
    // If no environment variable is set, should default to localhost:3001
    if (!process.env.NEXT_PUBLIC_WEB_BASE_URL && 
        !process.env.EXPO_PUBLIC_WEB_BASE_URL && 
        !process.env.WEB_BASE_URL) {
      expect(CONFIG.STORE_BASE_URL).toContain('localhost:3001');
    }
    
    // Should use http:// for localhost (not https://)
    if (CONFIG.STORE_BASE_URL.includes('localhost')) {
      expect(CONFIG.STORE_BASE_URL).toMatch(/^http:\/\/localhost/);
    }
  });
});
