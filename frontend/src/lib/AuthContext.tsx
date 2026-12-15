import { createContext, type ReactNode, useContext } from 'react'
import { authClient } from './authClient'

interface User {
  id: string
  name: string
  email: string
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  forgotPassword: (email: string) => Promise<void>
  resetPassword: (token: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending, refetch } = authClient.useSession()
  const user: User | null = session?.user
    ? { id: session.user.id, name: session.user.name ?? session.user.email, email: session.user.email }
    : null

  async function login(email: string, password: string) {
    const { error } = await authClient.signIn.email({ email, password })
    if (error) throw new Error(error.message)
    await refetch()
  }

  async function forgotPassword(email: string) {
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: `${window.location.origin}/reset-password` })
    if (error) throw new Error(error.message)
  }

  async function resetPassword(token: string, password: string) {
    const { error } = await authClient.resetPassword({ newPassword: password, token })
    if (error) throw new Error(error.message)
  }

  function logout() {
    authClient.signOut().finally(() => refetch())
  }

  return (
    <AuthContext.Provider value={{ user, loading: isPending, login, forgotPassword, resetPassword, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
