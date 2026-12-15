import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'

export function RequireAuth() {
  const { user, loading } = useAuth()
  if (loading) return <div className="p-8 text-center text-ink-soft">Loading…</div>
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}
