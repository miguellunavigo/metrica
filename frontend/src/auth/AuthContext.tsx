import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authApi } from '../api/auth'
import { configureApiClient } from '../api/client'
import type { UserInfo } from '../api/types'
import { useToast } from '../components/Toast'

const STORAGE_KEY = 'pedidos.session'
const WARN_BEFORE_MS = 2 * 60 * 1000

interface Session { token: string; expiresAt: number; user: UserInfo }

interface AuthState {
  user: UserInfo | null
  isAuthenticated: boolean
  isAdmin: boolean
  expiresAt: number | null
  login: (email: string, password: string, remember: boolean) => Promise<void>
  logout: (reason?: string) => void
}

const AuthContext = createContext<AuthState | null>(null)

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as Session
    return s.expiresAt > Date.now() ? s : null
  } catch {
    return null
  }
}

function clearStoredSession() {
  try { localStorage.removeItem(STORAGE_KEY); sessionStorage.removeItem(STORAGE_KEY) } catch {}
}

let currentToken: string | null = readSession()?.token ?? null

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [session, setSession] = useState<Session | null>(readSession)

  const logout = useCallback((reason?: string) => {
    currentToken = null
    clearStoredSession()
    setSession(null)
    if (reason) toast.info(reason)
  }, [toast])

  useEffect(() => {
    configureApiClient({
      getToken: () => currentToken,
      onUnauthorized: () => logout('Su sesión ha expirado. Inicie sesión nuevamente.'),
    })
  }, [logout])

  useEffect(() => {
    if (!session) return
    const remaining = session.expiresAt - Date.now()
    const warn = remaining > WARN_BEFORE_MS
      ? setTimeout(() => toast.info('Su sesión expirará en 2 minutos.'), remaining - WARN_BEFORE_MS)
      : undefined
    const expire = setTimeout(() => logout('Su sesión ha expirado. Inicie sesión nuevamente.'), remaining)
    return () => { clearTimeout(warn); clearTimeout(expire) }
  }, [session, logout, toast])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && !e.newValue) { currentToken = null; setSession(null) }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const login = useCallback(async (email: string, password: string, remember: boolean) => {
    const res = await authApi.login(email, password)
    const s: Session = { token: res.token, expiresAt: Date.now() + res.expiresIn * 1000, user: res.user }
    try {
      clearStoredSession()
      ;(remember ? localStorage : sessionStorage).setItem(STORAGE_KEY, JSON.stringify(s))
    } catch {}
    currentToken = s.token
    setSession(s)
  }, [])

  const value = useMemo<AuthState>(() => ({
    user: session?.user ?? null,
    isAuthenticated: !!session,
    isAdmin: session?.user.rol === 'Admin',
    expiresAt: session?.expiresAt ?? null,
    login,
    logout,
  }), [session, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
