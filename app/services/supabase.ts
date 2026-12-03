// app/services/supabase.ts
// Supabase client — auth only, per instructions.
// Moved from app/lib/supabase.ts to app/services/ to match required folder structure.

import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../constants.js';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  global: {
    fetch: async (input, init) => {
      const url = new URL(typeof input === 'string' ? input : 'url' in input ? input.url : input.href);
      const endpoint = url.origin + url.pathname;
      const started = Date.now();
      console.info('[supabase]', init?.method ?? 'GET', endpoint);
      try {
        const response = await fetch(input, init);
        console.info('[supabase]', url.pathname, 'HTTP', response.status, Date.now() - started, 'ms');
        return response;
      } catch (error) {
        console.warn('[supabase]', endpoint, 'no HTTP response', Date.now() - started, 'ms');
        throw error;
      }
    },
  },
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
