import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

// Fail clearly if Supabase is not configured
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '⚠️  Supabase not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local'
  )
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder'
)

// Global flag to check if Supabase is active
export const supabaseReady = !!(
  /^https?:\/\//i.test(supabaseUrl) && supabaseAnonKey
)
