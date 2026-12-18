/**
 * src/offline/sync.ts
 * Queue-based sync engine — drains offline SQLite actions to the cPanel server when online.
 * iOS version using expo-secure-store and fetch.
 */
import * as SecureStore from 'expo-secure-store'
import { query, run } from './db'
import { getLocalUser } from './service'
import { setOfflineMode } from './adapter'

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? ''

export function getApiBaseUrl(): string {
  return API_BASE_URL ? API_BASE_URL.replace(/\/$/, '') + '/api' : ''
}

function uuid(): string {
  return 'sq-' + Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export function enqueueSync(endpoint: string, method: string, body: unknown): void {
  run('INSERT INTO sync_queue (id, endpoint, method, body, createdAt, attempts) VALUES (?,?,?,?,?,?)',
    [uuid(), endpoint, method, JSON.stringify(body), Date.now(), 0])
}

type QueueRow = { id: string; endpoint: string; method: string; body: string; attempts: number }

export async function drainSyncQueue(): Promise<{ synced: number; failed: number }> {
  const serverToken = await SecureStore.getItemAsync('server_token').catch(() => null)
  if (!serverToken) return { synced: 0, failed: 0 }

  const baseUrl = getApiBaseUrl()
  if (!baseUrl) return { synced: 0, failed: 0 }

  const rows = query<QueueRow>('SELECT * FROM sync_queue WHERE attempts < 5 ORDER BY createdAt ASC')
  let synced = 0, failed = 0

  for (const row of rows) {
    try {
      const res = await fetch(baseUrl + row.endpoint, {
        method: row.method,
        headers: {
          'content-type': 'application/json',
          'x-requested-with': 'amstan-sprint',
          Authorization: `Bearer ${serverToken}`,
        },
        body: row.method !== 'GET' ? row.body : undefined,
      })
      if (res.ok || res.status === 409 || res.status === 422) {
        run('DELETE FROM sync_queue WHERE id = ?', [row.id])
        if (row.endpoint === '/game-sessions/sync-offline') {
          try {
            const parsed = JSON.parse(row.body) as { clientSessionId?: string }
            if (parsed.clientSessionId)
              run('UPDATE game_sessions SET synced = 1 WHERE id = ?', [parsed.clientSessionId])
          } catch { /* ignore */ }
        }
        synced++
      } else {
        run('UPDATE sync_queue SET attempts = attempts + 1 WHERE id = ?', [row.id])
        failed++
      }
    } catch {
      failed++
    }
  }
  return { synced, failed }
}

let _syncInFlight: Promise<{ synced: number; failed: number }> | null = null

export function syncProgress(): Promise<{ synced: number; failed: number }> {
  if (_syncInFlight) return _syncInFlight
  _syncInFlight = _runSyncProgress().finally(() => { _syncInFlight = null })
  return _syncInFlight
}

async function _runSyncProgress(): Promise<{ synced: number; failed: number }> {
  const baseUrl = getApiBaseUrl()
  if (!baseUrl) return { synced: 0, failed: 0 }

  // Handle pending signup from offline mode
  const pendingRaw = await SecureStore.getItemAsync('pending_signup').catch(() => null)
  if (pendingRaw) {
    try {
      const payload = JSON.parse(pendingRaw)
      let res = await fetch(baseUrl + '/auth/signup', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-requested-with': 'amstan-sprint' },
        body: JSON.stringify(payload),
      })
      if (res.status === 409) {
        const errBody = await res.json().catch(() => null)
        if (errBody?.error?.code === 'name_taken') {
          const uniqueName = `${payload.displayName.slice(0, 24)}_${Math.floor(100 + Math.random() * 900)}`
          res = await fetch(baseUrl + '/auth/signup', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-requested-with': 'amstan-sprint' },
            body: JSON.stringify({ ...payload, displayName: uniqueName }),
          })
        } else {
          res = await fetch(baseUrl + '/auth/login', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-requested-with': 'amstan-sprint' },
            body: JSON.stringify({ email: payload.email, password: payload.password }),
          })
        }
      }
      if (res.ok) {
        const data = await res.json().catch(() => null)
        if (data?.token) await SecureStore.setItemAsync('server_token', data.token)
        if (data?.user?.id) {
          const local = getLocalUser()
          if (local) run('UPDATE local_user SET serverUserId = ?, email = ? WHERE id = ?',
            [data.user.id, data.user.email, local.id])
        }
        await SecureStore.deleteItemAsync('pending_signup').catch(() => null)
      } else if (res.status === 400 || res.status === 422) {
        await SecureStore.deleteItemAsync('pending_signup').catch(() => null)
      }
    } catch {
      return { synced: 0, failed: 1 }
    }
  }

  return drainSyncQueue()
}

export async function linkAccount(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
  const baseUrl = getApiBaseUrl()
  if (!baseUrl) return { ok: false, error: 'No server URL configured. Please set EXPO_PUBLIC_API_URL.' }
  try {
    const res = await fetch(baseUrl + '/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-requested-with': 'amstan-sprint' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    if (!res.ok) return { ok: false, error: data?.error?.message || 'Login failed' }
    const token = data.token || data.sessionToken
    if (token) await SecureStore.setItemAsync('server_token', token)
    if (data.user?.id) {
      const local = getLocalUser()
      if (local) run('UPDATE local_user SET serverUserId = ?, email = ? WHERE id = ?',
        [data.user.id, data.user.email, local.id])
    }
    void syncProgress()
    return { ok: true }
  } catch {
    return { ok: false, error: 'Network error — check your connection.' }
  }
}

export async function unlinkAccount(): Promise<void> {
  await SecureStore.deleteItemAsync('server_token').catch(() => null)
}

export async function isLinked(): Promise<boolean> {
  const v = await SecureStore.getItemAsync('server_token').catch(() => null)
  return !!v
}
