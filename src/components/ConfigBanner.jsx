import { isSupabaseConfigured } from '../lib/supabase-config.js'

// Small notice shown when Supabase env vars are missing.
// Helps during first-time setup so nothing silently fails.
export default function ConfigBanner() {
  if (isSupabaseConfigured) return null

  return (
    <div role="status" className="bg-panel border-b border-blood text-parchment text-sm px-4 py-3 text-center">
      <strong className="text-blood">Online play is not set up.</strong> Add{' '}
      <code className="text-gold">VITE_SUPABASE_URL</code> and{' '}
      <code className="text-gold">VITE_SUPABASE_ANON_KEY</code> to your{' '}
      <code className="text-gold">.env</code> file, then restart the dev server.
    </div>
  )
}
