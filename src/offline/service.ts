/**
 * src/offline/service.ts
 * Full offline implementation of every server endpoint the app uses.
 * Returns data shaped identically to the Express API.
 * Uses synchronous expo-sqlite calls.
 */
import * as SecureStore from 'expo-secure-store'
import { kvGet, kvSet, query, run } from './db'
import {
  computeRewards,
  computeScore,
  levelOfXp,
  starsFor,
  XP_PER_LEVEL,
} from '../shared/rules'
import type {
  AttemptResult,
  MissionInfo,
  Progress,
  QuizCheckpoint,
  ServerResult,
  User,
} from '../api/types'

// ─── Types ───────────────────────────────────────────────────────────────────

interface LocalUser {
  id: string
  displayName: string
  profession: string
  email: string | null
  serverUserId: string | null
}

interface LocalProgress {
  xp: number
  coins: number
  unlockedLevel: number
  missions: Record<string, { qualified: boolean; bestScore: number; bestStars: number; attempts: number; completions: number }>
  achievements: string[]
  inventory: string[]
  personalBest: number
  totals: { runs: number; wins: number; pills: number; quizAnswered: number; quizCorrect: number; collisions: number; playSeconds: number }
  rev: number
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function uuid(): string {
  return 'local-' + Math.random().toString(36).slice(2) + Date.now().toString(36)
}

function defaultProgress(): LocalProgress {
  return {
    xp: 0, coins: 0, unlockedLevel: 1,
    missions: {}, achievements: [], inventory: [],
    personalBest: 0,
    totals: { runs: 0, wins: 0, pills: 0, quizAnswered: 0, quizCorrect: 0, collisions: 0, playSeconds: 0 },
    rev: 0,
  }
}

function progressToView(p: LocalProgress, _userId: string): Progress {
  const level = levelOfXp(p.xp)
  const xpIntoLevel = p.xp - (level - 1) * XP_PER_LEVEL
  const xpForNext = XP_PER_LEVEL
  const achievementMap: Record<string, { title: string; desc: string }> = {
    first_win:    { title: 'First Dose',   desc: 'Win your first mission' },
    sharp_mind:   { title: 'Sharp Mind',   desc: 'Answer every quiz correctly in a winning run' },
    untouchable:  { title: 'Untouchable',  desc: 'Win a mission without taking damage' },
    collector_100:{ title: 'Collector',    desc: 'Collect 100 medicines in total' },
    level_5:      { title: 'Rising Star',  desc: 'Reach player level 5' },
    three_stars:  { title: 'Perfect Run',  desc: 'Earn 3 stars on a mission' },
  }
  return {
    xp: p.xp, coins: p.coins, level, xpIntoLevel, xpForNext,
    unlockedLevel: p.unlockedLevel, personalBest: p.personalBest,
    inventory: p.inventory, totals: p.totals,
    achievements: p.achievements.map(key => ({
      key: key as any,
      ...(achievementMap[key] ?? { title: key, desc: '' }),
      earned: true,
    })),
  }
}

function getLocalUser(): LocalUser | null {
  const uid = kvGet('local_user_id')
  if (!uid) return null
  const rows = query<LocalUser>('SELECT * FROM local_user WHERE id = ?', [uid])
  return rows.length ? rows[0] : null
}

function getLocalProgress(userId: string): LocalProgress {
  const rows = query<{
    xp: number; coins: number; unlockedLevel: number; missions: string
    achievements: string; inventory: string; personalBest: number; totals: string; rev: number
  }>('SELECT * FROM player_progress WHERE userId = ?', [userId])
  if (!rows.length) return defaultProgress()
  const r = rows[0]
  return {
    xp: r.xp, coins: r.coins, unlockedLevel: r.unlockedLevel,
    missions: JSON.parse(r.missions || '{}'),
    achievements: JSON.parse(r.achievements || '[]'),
    inventory: JSON.parse(r.inventory || '[]'),
    personalBest: r.personalBest,
    totals: JSON.parse(r.totals || '{}'),
    rev: r.rev,
  }
}

function saveProgress(userId: string, p: LocalProgress): void {
  run(
    `INSERT OR REPLACE INTO player_progress
      (userId, xp, coins, unlockedLevel, missions, achievements, inventory, personalBest, totals, rev)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [userId, p.xp, p.coins, p.unlockedLevel, JSON.stringify(p.missions),
     JSON.stringify(p.achievements), JSON.stringify(p.inventory), p.personalBest,
     JSON.stringify(p.totals), p.rev]
  )
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export function offlineLogin(displayName: string, profession = 'doctor'): { user: User; progress: Progress } {
  const existing = query<LocalUser>('SELECT * FROM local_user WHERE displayName = ?', [displayName])
  let user: LocalUser
  if (existing.length) {
    user = existing[0]
  } else {
    const id = uuid()
    run('INSERT INTO local_user (id, displayName, profession, createdAt) VALUES (?,?,?,?)',
      [id, displayName, profession, Date.now()])
    user = { id, displayName, profession, email: null, serverUserId: null }
    saveProgress(id, defaultProgress())
  }
  kvSet('local_user_id', user.id)
  const p = getLocalProgress(user.id)
  return {
    user: { id: user.id, email: user.email || '', displayName: user.displayName, profession: user.profession },
    progress: progressToView(p, user.id),
  }
}

export function offlineGetMe(): { user: User; progress: Progress } {
  const user = getLocalUser()
  if (!user) throw new Error('No local user found')
  const p = getLocalProgress(user.id)
  return {
    user: { id: user.id, email: user.email || '', displayName: user.displayName, profession: user.profession },
    progress: progressToView(p, user.id),
  }
}

export function offlineLogout(): void {
  const kv = query<{ key: string }>('SELECT key FROM kv WHERE key = ?', ['local_user_id'])
  if (kv.length) run('DELETE FROM kv WHERE key = ?', ['local_user_id'])
}

export function saveLinkedLocalUser(serverUser: User): void {
  const existing = getLocalUser()
  const now = Date.now()
  if (existing) {
    run('UPDATE local_user SET displayName = ?, profession = ?, email = ?, serverUserId = ? WHERE id = ?',
      [serverUser.displayName, serverUser.profession || 'doctor', serverUser.email || null, serverUser.id, existing.id])
    return
  }
  const uid = uuid()
  run('INSERT INTO local_user (id, displayName, profession, email, serverUserId, createdAt) VALUES (?,?,?,?,?,?)',
    [uid, serverUser.displayName, serverUser.profession || 'doctor', serverUser.email || null, serverUser.id, now])
  kvSet('local_user_id', uid)
  saveProgress(uid, defaultProgress())
}

// ─── Missions ─────────────────────────────────────────────────────────────────

type MissionRow = {
  id: string; key: string; world: string; level: number; title: string
  description: string; difficulty: number; timeLimit: number; maxHealth: number
  objectiveTarget: number; quizAt: string; quizSeconds: number; requireFinalQuiz?: number
  rewardXp: number; rewardCoins: number; rewardQuizXp: number; rewardMaxXp: number; rewardMaxCoins: number
}

function rowToMission(m: MissionRow, rec?: LocalProgress['missions'][string]): MissionInfo {
  return {
    id: m.id, key: m.key, world: m.world, level: m.level, title: m.title,
    description: m.description, difficulty: m.difficulty, timeLimit: m.timeLimit,
    maxHealth: m.maxHealth, target: m.objectiveTarget, quizAt: JSON.parse(m.quizAt || '[]'),
    quizSeconds: m.quizSeconds, requireFinalQuiz: false,
    reward: { xp: m.rewardXp, coins: m.rewardCoins },
    locked: false, completed: !!rec?.qualified,
    bestScore: rec?.bestScore ?? 0, bestStars: rec?.bestStars ?? 0, attempts: rec?.attempts ?? 0,
  }
}

export function offlineGetMissions(world?: string): { missions: MissionInfo[]; unlockedLevel: number } {
  const user = getLocalUser()
  const p = user ? getLocalProgress(user.id) : defaultProgress()
  let sql = 'SELECT * FROM missions'
  const params: (string | number | null)[] = []
  if (world) { sql += ' WHERE world = ?'; params.push(world) }
  sql += ' ORDER BY level ASC'
  const rows = query<MissionRow>(sql, params)
  return { missions: rows.map(m => rowToMission(m, p.missions[m.id])), unlockedLevel: p.unlockedLevel }
}

export function offlineGetMission(id: string): { mission: MissionInfo } {
  const user = getLocalUser()
  const p = user ? getLocalProgress(user.id) : defaultProgress()
  const rows = query<MissionRow>('SELECT * FROM missions WHERE id = ?', [id])
  if (!rows.length) throw new Error('Mission not found')
  return { mission: rowToMission(rows[0], p.missions[id]) }
}

// ─── Quiz ─────────────────────────────────────────────────────────────────────

function permutationSync(sessionId: string, index: number, n: number): number[] {
  // Simple deterministic shuffle using session ID as seed (no async crypto needed)
  let seed = 0
  const str = `${sessionId}:${index}`
  for (let i = 0; i < str.length; i++) seed = (seed * 31 + str.charCodeAt(i)) >>> 0
  const arr = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    const j = seed % (i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

type QuizRow = {
  id: string; scenario: string; question: string; options: string
  correctIndex: number; explanation: string; difficulty: number; topics: string; vitals: string | null
}

function pickLocalQuizPlan(missionDifficulty: number, count: number, world: string): string[] {
  const WORLD_TOPICS: Record<string, string[]> = {
    Bloodstream: ['haematology', 'pharmacology', 'toxicology', 'emergency'],
    Heart: ['cardiology', 'pharmacology', 'emergency'],
    Lungs: ['pulmonology', 'respiratory', 'critical care', 'emergency'],
  }
  let pool = query<QuizRow>('SELECT id, difficulty, topics FROM quiz_questions WHERE difficulty <= ?', [missionDifficulty])
  if (pool.length < count) {
    const all = query<QuizRow>('SELECT id, difficulty, topics FROM quiz_questions', [])
    pool.push(...all.filter(q => !pool.find(p => p.id === q.id)))
  }
  const preferred = new Set(WORLD_TOPICS[world] ?? [])
  const scored = pool.map(q => {
    const topics: string[] = JSON.parse(q.topics || '[]')
    return { id: q.id, k: (topics.some(t => preferred.has(t)) ? 0 : 4) + Math.random() }
  })
  scored.sort((a, b) => a.k - b.k)
  return scored.slice(0, count).map(s => s.id)
}

export function offlineStartSession(missionId: string): {
  sessionId: string; mission: MissionInfo; challengeId: null; expiresAt: string; quizPlan: string[]
} {
  const { mission } = offlineGetMission(missionId)
  const quizAt: number[] = mission.quizAt
  const quizPlan = pickLocalQuizPlan(mission.difficulty, quizAt.length, mission.world)
  const sessionId = uuid()
  const startedAt = Date.now()
  const expiresAt = startedAt + (mission.timeLimit + quizAt.length * 30 + 45) * 1000
  run(
    `INSERT INTO game_sessions (id, missionId, missionLevel, status, quizPlan, startedAt, synced)
     VALUES (?,?,?,?,?,?,?)`,
    [sessionId, missionId, mission.level, 'active', JSON.stringify(quizPlan), startedAt, 0]
  )
  return { sessionId, mission, challengeId: null, expiresAt: new Date(expiresAt).toISOString(), quizPlan }
}

export function offlineGetQuizCheckpoint(sessionId: string, index: number): { checkpoint: QuizCheckpoint } {
  const sessionRows = query<{ quizPlan: string; missionId: string }>(
    'SELECT quizPlan, missionId FROM game_sessions WHERE id = ?', [sessionId])
  if (!sessionRows.length) throw new Error('Session not found')
  const quizPlan: string[] = JSON.parse(sessionRows[0].quizPlan)
  const qId = quizPlan[index]
  if (!qId) throw new Error('Invalid checkpoint index')

  const qs = query<QuizRow>('SELECT * FROM quiz_questions WHERE id = ?', [qId])
  if (!qs.length) throw new Error('Question not found')
  const q = qs[0]

  const missionRows = query<{ quizSeconds: number }>('SELECT quizSeconds FROM missions WHERE id = ?', [sessionRows[0].missionId])
  const quizSeconds = missionRows[0]?.quizSeconds ?? 12

  const options: string[] = JSON.parse(q.options)
  const perm = permutationSync(sessionId, index, options.length)
  const vitals = q.vitals ? JSON.parse(q.vitals) : null

  return {
    checkpoint: {
      index, id: q.id, scenario: q.scenario, question: q.question,
      options: perm.map(i => options[i]),
      vitals, difficulty: q.difficulty, topics: JSON.parse(q.topics || '[]'),
      seconds: quizSeconds,
    },
  }
}

export function offlineSubmitQuizAttempt(params: {
  sessionId: string; checkpointIndex: number; selectedIndex: number; responseMs: number
}): AttemptResult {
  const { sessionId, checkpointIndex, selectedIndex, responseMs } = params
  const sessionRows = query<{ quizPlan: string; missionId: string }>(
    'SELECT quizPlan, missionId FROM game_sessions WHERE id = ?', [sessionId])
  if (!sessionRows.length) throw new Error('Session not found')
  const quizPlan: string[] = JSON.parse(sessionRows[0].quizPlan)
  const qId = quizPlan[checkpointIndex]
  const qs = query<QuizRow>('SELECT * FROM quiz_questions WHERE id = ?', [qId])
  const q = qs[0]
  const missionRows = query<{ quizSeconds: number }>('SELECT quizSeconds FROM missions WHERE id = ?', [sessionRows[0].missionId])
  const quizSeconds = missionRows[0]?.quizSeconds ?? 12

  const options: string[] = JSON.parse(q.options)
  const perm = permutationSync(sessionId, checkpointIndex, options.length)
  const correctShown = perm.indexOf(q.correctIndex)

  const existing = query<{ correct: number; timedOut: number }>(
    'SELECT correct, timedOut FROM quiz_attempts WHERE sessionId = ? AND checkpointIndex = ?',
    [sessionId, checkpointIndex])
  if (existing.length) {
    return { correct: !!existing[0].correct, timedOut: !!existing[0].timedOut,
      correctIndex: correctShown, explanation: q.explanation, xpPreview: existing[0].correct ? 40 : 0 }
  }

  const timedOut = selectedIndex < 0 || responseMs > (quizSeconds + 3) * 1000
  const correct = !timedOut && selectedIndex === correctShown

  run(
    `INSERT OR IGNORE INTO quiz_attempts
      (id, sessionId, checkpointIndex, questionId, selectedIndex, correct, timedOut, responseMs)
     VALUES (?,?,?,?,?,?,?,?)`,
    [uuid(), sessionId, checkpointIndex, q.id, selectedIndex, correct ? 1 : 0, timedOut ? 1 : 0, responseMs]
  )
  return { correct, timedOut, correctIndex: correctShown, explanation: q.explanation, xpPreview: correct ? 40 : 0 }
}

export function offlineCompleteSession(
  sessionId: string,
  body: {
    outcome: 'won' | 'lost'
    reason?: 'health' | 'timeout' | null
    stats: { activeSeconds: number; distance: number; pills: number; bonusPoints: number; collisions: number; hpRemaining: number }
  }
): ServerResult {
  const user = getLocalUser()
  if (!user) throw new Error('No local user')

  const sessionRows = query<{ missionId: string; missionLevel: number }>(
    'SELECT missionId, missionLevel FROM game_sessions WHERE id = ?', [sessionId])
  if (!sessionRows.length) throw new Error('Session not found')
  const { missionId } = sessionRows[0]

  const mRows = query<MissionRow>('SELECT * FROM missions WHERE id = ?', [missionId])
  const mission = mRows[0]

  const attempts = query<{ correct: number }>('SELECT correct FROM quiz_attempts WHERE sessionId = ?', [sessionId])
  const quizCorrect = attempts.filter(a => a.correct).length
  const quizWrong = attempts.length - quizCorrect

  const { stats } = body
  const won = body.outcome === 'won'

  const runStats = {
    activeSeconds: stats.activeSeconds, distance: stats.distance, pills: stats.pills,
    bonusPoints: stats.bonusPoints, collisions: stats.collisions, quizCorrect, quizWrong,
  }

  const score = computeScore(runStats, won, mission.timeLimit)
  const stars = starsFor(runStats, won, mission.timeLimit)

  const p = getLocalProgress(user.id)
  const prev = p.missions[missionId]
  const rewardCfg = { xp: mission.rewardXp, coins: mission.rewardCoins, quizXp: mission.rewardQuizXp, maxXp: mission.rewardMaxXp, maxCoins: mission.rewardMaxCoins }
  const rewards = computeRewards(rewardCfg, runStats, won, stars, !!prev?.completions)
  const qualifying = won && stars >= 1

  const levelBefore = levelOfXp(p.xp)
  p.xp += rewards.xp
  p.coins += rewards.coins
  const levelAfter = levelOfXp(p.xp)

  const missionRecord = p.missions[missionId] ?? { qualified: false, bestScore: 0, bestStars: 0, attempts: 0, completions: 0 }
  missionRecord.attempts++
  if (won) missionRecord.completions = (missionRecord.completions || 0) + 1
  if (qualifying) missionRecord.qualified = true
  if (score > missionRecord.bestScore) missionRecord.bestScore = score
  if (stars > missionRecord.bestStars) missionRecord.bestStars = stars
  p.missions[missionId] = missionRecord

  p.totals = p.totals || { runs: 0, wins: 0, pills: 0, quizAnswered: 0, quizCorrect: 0, collisions: 0, playSeconds: 0 }
  p.totals.runs++
  if (won) p.totals.wins++
  p.totals.pills += stats.pills
  p.totals.quizAnswered += attempts.length
  p.totals.quizCorrect += quizCorrect
  p.totals.collisions += stats.collisions
  p.totals.playSeconds += Math.floor(stats.activeSeconds)

  const newBest = score > p.personalBest
  if (newBest) p.personalBest = score

  const newAchievements: string[] = []
  const earn = (key: string) => {
    if (!p.achievements.includes(key)) { p.achievements.push(key); newAchievements.push(key) }
  }
  if (won && p.totals.wins === 1) earn('first_win')
  if (won && quizCorrect === attempts.length && attempts.length > 0) earn('sharp_mind')
  if (won && stats.collisions === 0) earn('untouchable')
  if (p.totals.pills >= 100) earn('collector_100')
  if (levelAfter >= 5) earn('level_5')
  if (stars === 3) earn('three_stars')

  const nextLevel = (mission.level ?? 0) + 1
  if (qualifying && p.unlockedLevel < nextLevel) p.unlockedLevel = nextLevel

  saveProgress(user.id, p)

  run(
    `UPDATE game_sessions SET status='completed', outcome=?, reason=?, score=?, stars=?,
      xpAwarded=?, coinsAwarded=?, activeSeconds=?, pills=?, collisions=?,
      quizCorrect=?, quizAnswered=?, synced=0 WHERE id=?`,
    [body.outcome, body.reason ?? null, score, stars, rewards.xp, rewards.coins,
     stats.activeSeconds, stats.pills, stats.collisions, quizCorrect, attempts.length, sessionId]
  )

  // Queue for sync when online
  run(
    'INSERT INTO sync_queue (id, endpoint, method, body, createdAt, attempts) VALUES (?,?,?,?,?,?)',
    [
      'sq-' + Math.random().toString(36).slice(2) + Date.now().toString(36),
      '/game-sessions/sync-offline', 'POST',
      JSON.stringify({
        clientSessionId: sessionId, missionKey: mission.key, outcome: body.outcome,
        reason: body.reason ?? null, stats: body.stats, quizCorrect, quizWrong,
      }),
      Date.now(), 0,
    ]
  )

  const nextRows = query<MissionRow>('SELECT * FROM missions WHERE level = ?', [nextLevel])
  const nextMission = nextRows.length ? nextRows[0] : null

  return {
    outcome: body.outcome, reason: won ? null : (body.reason ?? 'timeout'),
    score, stars, xp: rewards.xp, coins: rewards.coins, qualifying,
    collisions: stats.collisions, pills: stats.pills, activeSeconds: stats.activeSeconds,
    distance: Math.floor(stats.distance),
    quiz: { answered: attempts.length, correct: quizCorrect, accuracy: attempts.length ? quizCorrect / attempts.length : 0 },
    newBest, levelBefore, levelAfter,
    unlocked: nextMission && qualifying ? { id: nextMission.id, level: nextMission.level, title: nextMission.title } : null,
    nextMissionId: nextMission ? nextMission.id : null,
    newAchievements, progress: progressToView(p, user.id),
  }
}

export { getLocalUser, getLocalProgress, progressToView }
