import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [recovery, setRecovery] = useState(false)
  useEffect(() => {
    let alive = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
      if (!alive) return
      setSession(next); setReady(true)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_OUT') setRecovery(false)
    })
    supabase.auth.getSession().then(({ data }) => { if (alive) { setSession(data.session); setReady(true) } }).catch(() => { if (alive) setReady(true) })
    return () => { alive = false; subscription.unsubscribe() }
  }, [])
  const user = session?.user || null
  const displayName = (user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Adventurer').slice(0,60)
  return <AuthContext.Provider value={{ user, ready, displayName, recovery, finishRecovery: () => setRecovery(false) }}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
export function RequireAccount({ children }) {
  const { ready, user, recovery } = useAuth()
  const location = useLocation()
  if (!ready) return <div className="sr-loading" role="status">Opening your chronicle…</div>
  if (!user || recovery) return <Navigate to="/account" state={{ from: location.pathname }} replace />
  return children
}
