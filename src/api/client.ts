/**
 * src/api/client.ts
 * API client for the iOS app — mirrors pharma-rush/client/src/api/client.ts
 * Uses SecureStore for the Bearer token instead of Capacitor Preferences.
 */
import * as SecureStore from 'expo-secure-store'
import { handleOffline, setOfflineMode as _setMode, isOfflineMode } from '../offline/adapter'

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? ''

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message)
  }
}

export function setOfflineMode(flag: boolean) {
  _setMode(flag)
}

export { isOfflineMode }

export async function api<T>(
  path: string,
  opts: { method?: string; body?: unknown } = {}
): Promise<T> {
  // Try offline handler first
  const offlineResult = await handleOffline<T>(path, opts)
  if (offlineResult !== null) return offlineResult

  let res: Response
  try {
    const base = API_BASE_URL ? API_BASE_URL.replace(/\/$/, '') : ''
    const url = base ? base + '/api' + path : '/api' + path

    let authHeader: Record<string, string> = {}
    if (base) {
      const token = await SecureStore.getItemAsync('server_token').catch(() => null)
      if (token) authHeader = { Authorization: `Bearer ${token}` }
    }

    res = await fetch(url, {
      method: opts.method || (opts.body !== undefined ? 'POST' : 'GET'),
      credentials: base ? 'omit' : 'same-origin',
      headers: {
        'content-type': 'application/json',
        'x-requested-with': 'amstan-sprint',
        ...authHeader,
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    })
  } catch {
    // Network failure — switch to offline
    _setMode(true)
    const fallback = await handleOffline<T>(path, opts)
    if (fallback !== null) return fallback
    throw new ApiError(0, 'network', 'Cannot reach the server. Check your connection and try again.')
  }

  const data = await res.json().catch(() => null)
  if (!res.ok)
    throw new ApiError(
      res.status,
      data?.error?.code || 'error',
      data?.error?.message || `Request failed (${res.status})`,
      data?.error?.details
    )
  return data as T
}

export const errMsg = (e: unknown) =>
  e instanceof Error ? e.message : 'Something went wrong'
