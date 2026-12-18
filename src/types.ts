/**
 * src/types.ts
 * Shared types for the iOS app — mirrors pharma-rush/client/src/types.ts
 */
import type { MissionState } from './shared/mission'

export type Screen =
  | 'auth'
  | 'home'
  | 'worlds'
  | 'missions'
  | 'briefing'
  | 'profile'
  | 'leaderboard'
  | 'game'
  | 'event'
  | 'results'
  | 'pause'

export interface WorldInfo {
  name: string
  icon: string
  gradient: [string, string]
  specialty: string
  level: number
}

export interface Skin {
  name: string
  coat: string
  accent: string
  shopId: string | null
}

export interface Profile {
  skin: number
  muted: boolean
  volume: number
  padOn: boolean
}

export interface HudState {
  state: MissionState
  hp: number
  maxHp: number
  score: number
  dist: number
  pills: number
  target: number
  time: number
  timeLimit: number
  streak: number
  shield: boolean
  mult: number
  count: number | null
}
