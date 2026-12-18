/**
 * src/store/auth.tsx
 * Auth context for the iOS app — mirrors pharma-rush/client/src/store/auth.tsx
 * Uses SecureStore instead of Capacitor Preferences.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import * as SecureStore from 'expo-secure-store'
import { api, ApiError, isOfflineMode, setOfflineMode } from '../api/client'
import {
  offlineLogin,
  offlineGetMe,
  offlineLogout,
  saveLinkedLocalUser,
} from '../offline/service'
import { getApiBaseUrl, syncProgress, unlinkAccount } from '../offline/sync'
import type { Progress, User } from '../api/types'

interface Ctx {
  user: User | null
  progress: Progress | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (b: {
    email: string
    password: string
    displayName: string
    phone: string
    profession: string
    acceptTerms: boolean
  }) => Promise<void>
  loginGuest: (displayName: string, profession?: string) => Promise<void>
  logout: () => Promise<void>
  setProgress: (p: Progress) => void
  refresh: () => Promise<void>
  setUser: (u: User) => void
}

const AuthCtx = createContext<Ctx>(null as unknown as Ctx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [loading, setLoading] = useState(true)

  const apply = (d: { user: User; progress: Progress }) => {
    setUser(d.user)
    setProgress(d.progress)
  }

  const refresh = useCallback(async () => {
    try {
      if (isOfflineMode() || !getApiBaseUrl()) {
        apply(offlineGetMe())
        return
      }
      const token = await SecureStore.getItemAsync('server_token').catch(() => null)
      if (!token) {
        apply(offlineGetMe())
        return
      }
      const data = await api<{ user: User; progress: Progress }>('/auth/me')
      saveLinkedLocalUser(data.user)
      apply(data)
    } catch (e) {
      if (e instanceof ApiError && e.status === 0) {
        setOfflineMode(true)
        try { apply(offlineGetMe()); return } catch { /* fall through */ }
      }
      setUser(null)
      setProgress(null)
    }
  }, [])

  useEffect(() => {
    refresh().finally(() => setLoading(false))
  }, [refresh])

  const login = useCallback(async (email: string, password: string) => {
    if (!getApiBaseUrl()) throw new Error('Server URL is not configured. Please Play as Guest.')
    const data = await api<{ user: User; progress: Progress; token?: string }>(
      '/auth/login', { body: { email, password } })
    if (data.token) {
      await SecureStore.setItemAsync('server_token', data.token)
      saveLinkedLocalUser(data.user)
      void syncProgress()
    }
    apply(data)
  }, [])

  const signup = useCallback(async (b: Parameters<Ctx['signup']>[0]) => {
    if (!getApiBaseUrl()) throw new Error('Server URL is not configured. Please Play as Guest.')
    if (isOfflineMode()) {
      if (b.displayName.trim().length < 2) throw new Error('Display name must be at least 2 characters.')
      if (!/^\d{1,11}$/.test(b.phone)) throw new Error('Phone number must contain 1 to 11 digits.')
      if (!b.email.includes('@')) throw new Error('Please enter a valid email address.')
      if (b.password.length < 8 || !/[A-Za-z]/.test(b.password) || !/\d/.test(b.password))
        throw new Error('Password must be 8+ characters with letters and numbers.')
      if (!b.acceptTerms) throw new Error('Please accept the privacy notice and terms.')
      await SecureStore.setItemAsync('pending_signup', JSON.stringify(b))
      apply(offlineLogin(b.displayName.trim(), b.profession))
      return
    }
    try {
      const data = await api<{ user: User; progress: Progress; token?: string }>('/auth/signup', { body: b })
      if (data.token) {
        await SecureStore.setItemAsync('server_token', data.token)
        saveLinkedLocalUser(data.user)
        void syncProgress()
      }
      apply(data)
    } catch (e) {
      if (e instanceof ApiError && e.status === 0) {
        setOfflineMode(true)
        await SecureStore.setItemAsync('pending_signup', JSON.stringify(b))
        apply(offlineLogin(b.displayName.trim(), b.profession))
        return
      }
      throw e
    }
  }, [])

  const loginGuest = useCallback(async (displayName: string, profession = 'doctor') => {
    apply(offlineLogin(displayName, profession))
  }, [])

  const logout = useCallback(async () => {
    await unlinkAccount()
    offlineLogout()
    if (!isOfflineMode() && getApiBaseUrl()) {
      await api('/auth/logout', { body: {} }).catch(() => undefined)
    }
    setUser(null)
    setProgress(null)
  }, [])

  return (
    <AuthCtx.Provider value={{ user, progress, loading, login, signup, loginGuest, logout, setProgress, refresh, setUser }}>
      {children}
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)
