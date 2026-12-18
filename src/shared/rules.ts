/**
 * shared/rules.ts
 * Game rules — identical to the pharma-rush web version so both apps share the same scoring logic.
 */
export const XP_PER_LEVEL = 500
export const levelOfXp = (xp: number) => 1 + Math.floor(xp / XP_PER_LEVEL)

export const DAMAGE = 20
export const QUIZ_HEAL = 20
export const QUIZ_PENALTY = 10
export const MAX_SPEED = 32
export const MAX_PILLS_PER_SEC = 8
export const QUIZ_ALLOWANCE = 30
export const QUIZ_CLOCK_TOLERANCE = 5

export const maxDistanceFor = (activeSec: number) =>
  Math.ceil(activeSec * MAX_SPEED) + 20
export const maxPillsFor = (distance: number) =>
  Math.ceil(distance / 10) * 4 + 4
export const maxHitsFor = (distance: number) => Math.ceil(distance / 10) * 2 + 2
export const maxWallSeconds = (timeLimit: number, quizCount: number) =>
  timeLimit + quizCount * QUIZ_ALLOWANCE + 45

export interface RunStats {
  activeSeconds: number
  distance: number
  pills: number
  bonusPoints: number
  collisions: number
  quizCorrect: number
  quizWrong: number
}

export function computeScore(s: RunStats, won: boolean, timeLimit: number): number {
  const bonus = Math.min(Math.max(0, s.bonusPoints), s.pills * 50)
  const timeBonus = won ? Math.max(0, Math.floor(timeLimit - s.activeSeconds)) * 5 : 0
  const clean = won && s.collisions === 0 ? 300 : 0
  return Math.max(
    0,
    Math.floor(s.distance) +
      s.pills * 10 +
      bonus +
      s.quizCorrect * 150 +
      timeBonus +
      clean -
      s.collisions * 25
  )
}

export function starsFor(s: RunStats, won: boolean, timeLimit: number): number {
  if (!won) return 0
  const n = s.quizCorrect + s.quizWrong
  return (
    1 +
    (n > 0 && s.quizCorrect / n >= 2 / 3 ? 1 : 0) +
    (timeLimit - s.activeSeconds >= timeLimit * 0.25 ? 1 : 0)
  )
}

export interface RewardCfg {
  xp: number
  coins: number
  quizXp: number
  maxXp: number
  maxCoins: number
}

export function computeRewards(cfg: RewardCfg, s: RunStats, won: boolean, stars: number, repeat: boolean) {
  const f = repeat ? 0.5 : 1
  const xp = Math.min(
    cfg.maxXp,
    Math.floor(((won ? cfg.xp : 0) + s.quizCorrect * cfg.quizXp + Math.floor(s.pills * 0.5)) * f)
  )
  const coins = Math.min(
    cfg.maxCoins,
    Math.floor(((won ? cfg.coins : 0) + Math.floor(s.pills / 5) + (stars >= 3 ? 10 : 0)) * f)
  )
  return { xp, coins }
}

export const ACHIEVEMENTS = [
  { key: 'first_win', title: 'First Dose', desc: 'Win your first mission' },
  { key: 'sharp_mind', title: 'Sharp Mind', desc: 'Answer every quiz correctly in a winning run' },
  { key: 'untouchable', title: 'Untouchable', desc: 'Win a mission without taking damage' },
  { key: 'collector_100', title: 'Collector', desc: 'Collect 100 medicines in total' },
  { key: 'level_5', title: 'Rising Star', desc: 'Reach player level 5' },
  { key: 'three_stars', title: 'Perfect Run', desc: 'Earn 3 stars on a mission' },
] as const

export const SHOP = [
  { id: 'skin_surgeon', name: 'Surgeon scrubs', price: 150, skin: 1 },
  { id: 'skin_paramedic', name: 'Paramedic jacket', price: 300, skin: 2 },
] as const
