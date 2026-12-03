// /shared/constants.js
// UPDATE THESE AS DEPLOYMENTS GO LIVE

export const CONFIG = {
  // Member 1 updates this when Railway deploys
  BACKEND_URL:
    process.env.EXPO_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.BACKEND_URL ||
    'http://localhost:3000',
  // 'https://baazarai-backend.railway.app'  ← replace when live

  // Supabase — same for everyone
  SUPABASE_URL:
    process.env.EXPO_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL,
  SUPABASE_ANON_KEY:
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY,

  // App config
  APP_NAME: 'BaazarAI',
  STORE_BASE_URL: `${(
    process.env.EXPO_PUBLIC_WEB_BASE_URL ||
    process.env.NEXT_PUBLIC_WEB_BASE_URL ||
    process.env.WEB_BASE_URL ||
    'http://localhost:3001'
  ).replace(/\/+$/, '')}/store`,

  // Storefront templates
  TEMPLATES: ['grid', 'list', 'dark'],

  // Product categories (use these exact strings everywhere)
  CATEGORIES: [
    'grocery',
    'beverage',
    'snack',
    'dairy',
    'personal_care',
    'household',
    'medicine',
    'other'
  ]
}
