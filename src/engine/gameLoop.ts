/**
 * src/engine/gameLoop.ts
 * React Native game loop — replaces the Three.js WebGL engine with a pure
 * React Native Animated / interval-based simulation.
 *
 * The Three.js 3-D renderer cannot run in a React Native context, so the
 * "canvas" is replaced by an Animated lane-runner view.  All game-state
 * logic (MissionMachine, scoring, quiz checkpoints) is IDENTICAL to the
 * web version.
 */
import { MissionMachine, type MissionRules, type RunSummary } from '../shared/mission'
import type { HudState } from '../types'
import { ZONES, type WorldId } from '../data/worlds'

export type Action = 'l' | 'r' | 'u' | 'd'

export interface FloatText {
  id: number
  t: string
  color: string
}

export interface GameEngineState {
  lane: number
  y: number
  speed: number
  dist: number
  inv: number
  shield: boolean
  mult: number
  streak: number
  pills: number
}

export type GameMode = 'idle' | 'count' | 'run' | 'pause' | 'event' | 'over'

interface EngineEvents {
  onHud(h: HudState): void
  onQuiz(index: number): void
  onEnd(s: RunSummary): void
  onBanner(t: string): void
  onFloat(t: FloatText): void
  onHit(): void
  onPause(p: boolean): void
}

const IDLE_RULES: MissionRules = {
  timeLimit: 180, maxHealth: 100, target: 1, quizAt: [], requireFinalQuiz: false,
}

const freshState = (): GameEngineState => ({
  lane: 1, y: 0, speed: 15, dist: 0, inv: 0, shield: false, mult: 0, streak: 0, pills: 0,
})

export type EntType = 'pill' | 'virus' | 'bact' | 'shield' | 'x2'

export interface Entity {
  id: number
  type: EntType
  lane: number
  z: number
}

let _uid = 0
const nextId = () => ++_uid

const SPAWN_INTERVAL = 10

export class GameEngine {
  private mode: GameMode = 'idle'
  private machine: MissionMachine | null = null
  private s = freshState()
  private worldId: WorldId = 'Bloodstream'
  private entities: Entity[] = []
  private acc = 0
  private cd = 3
  private cdn = -1
  private goT = 0
  private pendingEnd: RunSummary | null = null
  private overT = 0
  private rafId: ReturnType<typeof setInterval> | null = null

  constructor(private ev: EngineEvents) {}

  setWorld(id: WorldId) { this.worldId = id }

  start(rules: MissionRules): boolean {
    if (['count', 'run', 'event', 'pause'].includes(this.mode)) return false
    this.reset()
    this.machine = new MissionMachine(rules, {
      onQuiz: i => this.ev.onQuiz(i),
      onEnd: e => { this.pendingEnd = e; this.overT = 0 },
    })
    this.mode = 'count'
    this.cd = 3
    this.cdn = -1
    this.emitHud()
    return true
  }

  toIdle() {
    this.reset()
    this.machine = null
    this.mode = 'idle'
    this.emitHud()
  }

  togglePause() {
    if (this.mode === 'run') { this.mode = 'pause'; this.ev.onPause(true) }
    else if (this.mode === 'pause') { this.mode = 'run'; this.ev.onPause(false) }
  }

  answerQuiz(correct: boolean) {
    const m = this.machine
    if (!m || this.mode !== 'event') return
    m.quizAnswered(correct)
    this.s.inv = 2
    this.mode = m.state === 'RUNNING' ? 'run' : 'over'
    this.emitHud()
  }

  act(a: Action) {
    if (this.mode !== 'run') return
    if (a === 'l') this.s.lane = Math.max(0, this.s.lane - 1)
    if (a === 'r') this.s.lane = Math.min(2, this.s.lane + 1)
    if (a === 'u' && this.s.y === 0) this.s.y = 1
    if (a === 'd') this.s.y = -1
  }

  startLoop() {
    let lastT = Date.now()
    this.rafId = setInterval(() => {
      const now = Date.now()
      const dt = Math.min(0.1, (now - lastT) / 1000)
      lastT = now
      this.step(dt)
    }, 16)
  }

  stopLoop() {
    if (this.rafId !== null) { clearInterval(this.rafId); this.rafId = null }
  }

  dispose() { this.stopLoop() }

  getMode() { return this.mode }
  getState() { return { ...this.s } }
  getEntities() { return [...this.entities] }
  getMachine() { return this.machine }

  private reset() {
    this.entities = []
    this.s = freshState()
    this.acc = 0
    this.overT = 0
    this.pendingEnd = null
    this.goT = 0
  }

  private emitHud() {
    const s = this.s, m = this.machine, r = m?.rules ?? IDLE_RULES
    this.ev.onHud({
      state: m?.state ?? 'READY',
      hp: m?.health ?? r.maxHealth,
      maxHp: r.maxHealth,
      score: m ? m.liveScore() : 0,
      dist: Math.floor(s.dist),
      pills: m?.pills ?? 0,
      target: r.target,
      time: m ? Math.ceil(m.remaining) : r.timeLimit,
      timeLimit: r.timeLimit,
      streak: s.streak,
      shield: s.shield,
      mult: s.mult,
      count: this.mode === 'count' ? this.cdn : this.goT > 0 ? 0 : null,
    })
  }

  private spawn() {
    const free = [0, 1, 2]
    const n = Math.random() < 0.35 ? 2 : 1
    for (let i = 0; i < n; i++) {
      const li = Math.floor(Math.random() * free.length)
      this.entities.push({ id: nextId(), type: Math.random() < 0.5 ? 'virus' : 'bact', lane: free.splice(li, 1)[0], z: 25 })
    }
    const k = free[Math.floor(Math.random() * free.length)]
    const r = Math.random()
    const pickup: EntType = r < 0.08 ? 'shield' : r < 0.15 ? 'x2' : 'pill'
    this.entities.push({ id: nextId(), type: pickup, lane: k, z: 25 })
  }

  private hurt() {
    const s = this.s
    if (s.inv > 0) return
    s.streak = 0
    if (s.shield) { s.shield = false; s.inv = 1; return }
    this.machine?.damage()
    s.inv = 1.3
    this.ev.onHit()
  }

  private pick(e: Entity) {
    const s = this.s
    const m = s.mult > 0 ? 2 : 1
    if (e.type === 'pill') {
      s.streak++
      const v = (10 + Math.min(s.streak, 20)) * m
      this.machine?.collect(1, v - 10)
      this.ev.onFloat({ id: e.id, t: '+' + v, color: '#1a5eff' })
    } else if (e.type === 'shield') {
      s.shield = true
      this.ev.onFloat({ id: e.id, t: '🛡 SHIELD', color: '#6aa8ff' })
    } else {
      s.mult = 8
      this.ev.onFloat({ id: e.id, t: '✨ x2', color: '#ffd24d' })
    }
  }

  private stepRun(dt: number) {
    const s = this.s, mm = this.machine!
    s.speed = Math.min(32, 15 + s.dist * 0.004)
    const d = s.speed * dt
    s.dist += d
    mm.advance(dt, s.dist)
    this.acc += d
    if (this.acc >= SPAWN_INTERVAL) { this.acc = 0; this.spawn() }
    s.inv = Math.max(0, s.inv - dt)
    s.mult = Math.max(0, s.mult - dt)

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i]
      e.z -= d
      if (e.z < -2) { this.entities.splice(i, 1); continue }
      if (e.z < 1.5 && Math.abs(e.lane - s.lane) < 1) {
        if (e.type === 'virus') {
          if (s.y >= 0) this.hurt()
        } else if (e.type === 'bact') {
          if (s.y > -0.5) this.hurt()
        } else {
          this.pick(e)
          this.entities.splice(i, 1)
        }
      }
    }

    if (s.dist >= s.pills * 500 + 500) {
      const zones = ZONES[this.worldId]
      this.ev.onBanner(`${Math.floor(s.dist)}m · ENTERING ${zones[Math.floor(s.dist / 500) % zones.length]}`)
    }

    mm.resolve()
    if (mm.state === 'QUIZ_PAUSED') this.mode = 'event'
    else if (mm.state === 'WON' || mm.state === 'LOST') this.mode = 'over'
    if (mm.state !== 'RUNNING') this.emitHud()
  }

  private step(dt: number) {
    if (this.mode === 'count') {
      this.cd -= dt
      const n = Math.ceil(this.cd)
      if (n !== this.cdn) {
        this.cdn = n
        if (n <= 0) this.goT = 0.7
        this.emitHud()
      }
      if (this.cd <= 0) { this.mode = 'run'; this.machine?.start() }
    }
    if (this.goT > 0) { this.goT -= dt; if (this.goT <= 0) this.emitHud() }
    if (this.mode === 'run') { this.stepRun(dt); this.emitHud() }
    if (this.mode === 'over' && this.pendingEnd) {
      this.overT += dt
      if (this.overT > 0.9) {
        const e = this.pendingEnd!
        this.pendingEnd = null
        this.machine?.toResults()
        this.ev.onEnd(e)
      }
    }
  }
}