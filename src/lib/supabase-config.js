// Cloud configuration flags, kept apart from the Supabase client so screens
// that only need to know "is the cloud set up?" do not load the client library.
// Values come from the .env file through Vite and are never hardcoded.
export const isLocalPreview = import.meta.env.DEV && import.meta.env.VITE_SPIRIT_PREVIEW === 'true'
export const supabaseUrl = isLocalPreview
  ? `${window.location.origin}/__preview`
  : import.meta.env.VITE_SUPABASE_URL
export const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// True when the optional online features (accounts, AI realms) can work.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)
