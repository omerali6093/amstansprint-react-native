/**
 * src/offline/db.ts
 * SQLite database layer using expo-sqlite (synchronous API).
 * Mirrors the pharma-rush Capacitor SQLite version.
 */
import * as SQLite from 'expo-sqlite'

const DB_NAME = 'amstan_sprint.db'
let _db: SQLite.SQLiteDatabase | null = null

export function getDb(): SQLite.SQLiteDatabase {
  if (!_db) {
    _db = SQLite.openDatabaseSync(DB_NAME)
  }
  return _db
}

export function initDb(): void {
  const db = getDb()
  db.execSync(`
    CREATE TABLE IF NOT EXISTS local_user (
      id           TEXT PRIMARY KEY,
      displayName  TEXT NOT NULL,
      profession   TEXT NOT NULL DEFAULT 'doctor',
      email        TEXT,
      serverUserId TEXT,
      createdAt    INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS missions (
      id              TEXT PRIMARY KEY,
      key             TEXT UNIQUE NOT NULL,
      world           TEXT NOT NULL,
      level           INTEGER NOT NULL,
      title           TEXT NOT NULL,
      description     TEXT NOT NULL DEFAULT '',
      difficulty      INTEGER NOT NULL DEFAULT 1,
      timeLimit       INTEGER NOT NULL DEFAULT 180,
      maxHealth       INTEGER NOT NULL DEFAULT 100,
      objectiveTarget INTEGER NOT NULL,
      quizAt          TEXT NOT NULL DEFAULT '[]',
      quizSeconds     INTEGER NOT NULL DEFAULT 12,
      rewardXp        INTEGER NOT NULL DEFAULT 120,
      rewardCoins     INTEGER NOT NULL DEFAULT 30,
      rewardQuizXp    INTEGER NOT NULL DEFAULT 40,
      rewardMaxXp     INTEGER NOT NULL DEFAULT 600,
      rewardMaxCoins  INTEGER NOT NULL DEFAULT 200
    );
    CREATE TABLE IF NOT EXISTS quiz_questions (
      id           TEXT PRIMARY KEY,
      scenario     TEXT NOT NULL,
      question     TEXT NOT NULL,
      options      TEXT NOT NULL DEFAULT '[]',
      correctIndex INTEGER NOT NULL DEFAULT 0,
      explanation  TEXT NOT NULL DEFAULT '',
      difficulty   INTEGER NOT NULL DEFAULT 1,
      topics       TEXT NOT NULL DEFAULT '[]',
      vitals       TEXT
    );
    CREATE TABLE IF NOT EXISTS game_sessions (
      id            TEXT PRIMARY KEY,
      missionId     TEXT NOT NULL,
      missionLevel  INTEGER,
      status        TEXT NOT NULL DEFAULT 'active',
      quizPlan      TEXT NOT NULL DEFAULT '[]',
      startedAt     INTEGER NOT NULL,
      outcome       TEXT,
      reason        TEXT,
      score         INTEGER DEFAULT 0,
      stars         INTEGER DEFAULT 0,
      xpAwarded     INTEGER DEFAULT 0,
      coinsAwarded  INTEGER DEFAULT 0,
      activeSeconds REAL    DEFAULT 0,
      pills         INTEGER DEFAULT 0,
      collisions    INTEGER DEFAULT 0,
      quizCorrect   INTEGER DEFAULT 0,
      quizAnswered  INTEGER DEFAULT 0,
      synced        INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id              TEXT PRIMARY KEY,
      sessionId       TEXT NOT NULL,
      checkpointIndex INTEGER NOT NULL,
      questionId      TEXT NOT NULL,
      selectedIndex   INTEGER NOT NULL,
      correct         INTEGER NOT NULL DEFAULT 0,
      timedOut        INTEGER NOT NULL DEFAULT 0,
      responseMs      INTEGER NOT NULL DEFAULT 0,
      UNIQUE(sessionId, checkpointIndex)
    );
    CREATE TABLE IF NOT EXISTS player_progress (
      userId        TEXT PRIMARY KEY,
      xp            INTEGER NOT NULL DEFAULT 0,
      coins         INTEGER NOT NULL DEFAULT 0,
      unlockedLevel INTEGER NOT NULL DEFAULT 1,
      missions      TEXT    NOT NULL DEFAULT '{}',
      achievements  TEXT    NOT NULL DEFAULT '[]',
      inventory     TEXT    NOT NULL DEFAULT '[]',
      personalBest  INTEGER NOT NULL DEFAULT 0,
      totals        TEXT    NOT NULL DEFAULT '{}',
      rev           INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS sync_queue (
      id        TEXT PRIMARY KEY,
      endpoint  TEXT NOT NULL,
      method    TEXT NOT NULL DEFAULT 'POST',
      body      TEXT NOT NULL DEFAULT '{}',
      createdAt INTEGER NOT NULL,
      attempts  INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS kv (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `)
}

export function query<T = Record<string, unknown>>(
  sql: string,
  values: (string | number | null)[] = []
): T[] {
  return getDb().getAllSync(sql, values) as T[]
}

export function run(
  sql: string,
  values: (string | number | null)[] = []
): SQLite.SQLiteRunResult {
  return getDb().runSync(sql, values)
}

export function kvGet(key: string): string | null {
  const rows = query<{ value: string }>('SELECT value FROM kv WHERE key = ?', [key])
  return rows.length ? rows[0].value : null
}

export function kvSet(key: string, value: string): void {
  run('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', [key, value])
}
