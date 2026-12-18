/**
 * src/offline/adapter.ts
 * Routes all api() calls to either the offline SQLite service or the live server.
 * Synchronous version using expo-sqlite.
 */
import {
  offlineLogin,
  offlineGetMe,
  offlineLogout,
  offlineGetMissions,
  offlineGetMission,
  offlineStartSession,
  offlineGetQuizCheckpoint,
  offlineSubmitQuizAttempt,
  offlineCompleteSession,
} from './service'

let _offline = false

export function setOfflineMode(flag: boolean) {
  _offline = flag
}

export function isOfflineMode(): boolean {
  return _offline
}

export function handleOffline<T>(
  path: string,
  opts: { method?: string; body?: unknown }
): T | null {
  if (!_offline) return null

  const method = opts.method || (opts.body !== undefined ? 'POST' : 'GET')
  const body = opts.body as Record<string, unknown> | undefined

  if (path === '/auth/me' && method === 'GET') return offlineGetMe() as unknown as T
  if (path === '/auth/logout' && method === 'POST') { offlineLogout(); return { ok: true } as unknown as T }

  if ((path === '/missions' || path.startsWith('/missions?')) && method === 'GET') {
    const qs = path.includes('?') ? new URLSearchParams(path.split('?')[1]) : null
    return offlineGetMissions(qs?.get('world') ?? undefined) as unknown as T
  }
  if (path.startsWith('/missions/') && method === 'GET') {
    return offlineGetMission(path.replace('/missions/', '')) as unknown as T
  }
  if (path === '/game-sessions/start' && method === 'POST') {
    const { missionId } = body as { missionId: string }
    return offlineStartSession(missionId) as unknown as T
  }
  if (path.match(/^\/game-sessions\/[^/]+\/complete$/) && method === 'POST') {
    const sessionId = path.split('/')[2]
    return offlineCompleteSession(sessionId, body as any) as unknown as T
  }
  if (path.startsWith('/quiz/checkpoint') && method === 'GET') {
    const url = new URLSearchParams(path.includes('?') ? path.split('?')[1] : '')
    const sessionId = url.get('sessionId') || ''
    const index = Number(url.get('index') ?? '0')
    return offlineGetQuizCheckpoint(sessionId, index) as unknown as T
  }
  if (path === '/quiz/attempts' && method === 'POST') {
    return offlineSubmitQuizAttempt(body as any) as unknown as T
  }

  return null
}
