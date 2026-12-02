import { createClient } from '@supabase/supabase-js'

// ---------------------------------------------------------------
// Supabase client.
// The URL and anon key are read from environment variables that
// Vite exposes on `import.meta.env` (any var prefixed with VITE_).
// These live in the .env file and are NEVER hardcoded here.
// ---------------------------------------------------------------
// The flags live in supabase-config.js so the home screen, Academy, Characters
// and DM Helper can check them without loading this client library.
import { isLocalPreview, isSupabaseConfigured, supabaseUrl, supabaseAnonKey } from './supabase-config.js'
export { isLocalPreview, isSupabaseConfigured }

// We still create a client even with empty strings so imports don't throw;
// calls simply won't work until the env vars are filled in.
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key'
)
