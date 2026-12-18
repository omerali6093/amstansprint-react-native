/**
 * src/hooks/useGameFlow.ts
 * Connects the GameEngine, MissionMachine, and server API — mirrors pharma-rush useGameFlow.
 * React Native version: no canvas ref, engine loop is managed internally.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { GameEngine, type Action, type FloatText } from '../engine/gameLoop'
import { api, ApiError, errMsg } from '../api/client'
import type {
  AttemptResult,
  MissionInfo,
  QuizCheckpoint,
  ServerResult,
  SessionStart,
} from '../api/types'
import type { RunSummary } from '../shared/mission'
import { useProfile } from '../store/profile'
import { useAuth } from '../store/auth'
import type { HudState, Screen } from '../types'
import type { WorldId } from '../data/worlds'

export type QuizState = { index: number; data?: QuizCheckpoint; error?: string }
export type ResultState =
  | { status: 'saving' }
  | { status: 'ok'; data: ServerResult; mission: MissionInfo; challengeId: string | null }
  | { status: 'error'; message: string; retryable: boolean; mission: MissionInfo; challengeId: string | null }

export interface Briefing {
  mission: MissionInfo
  challengeId?: string
}

const INITIAL_HUD: HudState = {
  state: 'READY', hp: 100, maxHp: 100, score: 0, dist: 0, pills: 0, target: 0,
  time: 180, timeLimit: 180, streak: 0, shield: false, mult: 0, count: null,
}

const PRIVATE: Screen[] = ['worlds', 'missions', 'briefing', 'profile', 'leaderboard']

let uid = 0

export function useGameFlow() {
  const { profile, patch } = useProfile()
  const { progress, user, loading, setProgress } = useAuth()
  const [screenState, setScreenState] = useState<Screen>('home')
  const [hud, setHud] = useState<HudState>(INITIAL_HUD)
  const [flash, setFlash] = useState(false)
  const [banner, setBanner] = useState<{ id: number; text: string } | null>(null)
  const [floats, setFloats] = useState<FloatText[]>([])
  const [briefing, setBriefing] = useState<Briefing | null>(null)
  const [quiz, setQuiz] = useState<QuizState | null>(null)
  const [result, setResult] = useState<ResultState>({ status: 'saving' })
  const [startError, setStartError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [selectedWorld, setSelectedWorld] = useState<WorldId>('Bloodstream')
  const engine = useRef<GameEngine | null>(null)
  const startingRef = useRef(false)
  const session = useRef<SessionStart | null>(null)
  const summary = useRef<RunSummary | null>(null)
  const setProgressRef = useRef(setProgress)
  setProgressRef.current = setProgress

  // Protected screens need a signed-in user
  const screen: Screen = (() => {
    if (!loading && !user && PRIVATE.includes(screenState)) return 'auth'
    return screenState
  })()

  const inGame = screen === 'game' || screen === 'pause' || screen === 'event'

  const loadQuiz = useCallback(async (index: number) => {
    const s = session.current
    if (!s) return
    setQuiz({ index })
    try {
      const r = await api<{ checkpoint: QuizCheckpoint }>(
        `/quiz/checkpoint?sessionId=${s.sessionId}&index=${index}`
      )
      setQuiz({ index, data: r.checkpoint })
    } catch (e) {
      setQuiz({ index, error: errMsg(e) })
    }
  }, [])

  const submitResult = useCallback(async () => {
    const s = session.current, sum = summary.current
    if (!s || !sum) return
    setResult({ status: 'saving' })
    try {
      const data = await api<ServerResult>(`/game-sessions/${s.sessionId}/complete`, {
        body: {
          outcome: sum.outcome,
          reason: sum.reason,
          stats: {
            activeSeconds: sum.activeSeconds, distance: sum.distance, pills: sum.pills,
            bonusPoints: Math.round(sum.bonusPoints), collisions: sum.collisions, hpRemaining: sum.hpRemaining,
          },
        },
      })
      setProgressRef.current(data.progress)
      setResult({ status: 'ok', data, mission: s.mission, challengeId: s.challengeId })
    } catch (e) {
      setResult({
        status: 'error', message: errMsg(e),
        retryable: e instanceof ApiError && (e.code === 'network' || e.status >= 500),
        mission: s.mission, challengeId: s.challengeId,
      })
    }
  }, [])

  // Create engine once
  useEffect(() => {
    const e = new GameEngine({
      onHud: setHud,
      onHit: () => { setFlash(true); setTimeout(() => setFlash(false), 150) },
      onBanner: text => setBanner({ id: ++uid, text }),
      onFloat: f => {
        setFloats(prev => [...prev, f])
        setTimeout(() => setFloats(prev => prev.filter(i => i.id !== f.id)), 800)
      },
      onPause: p => setScreenState(p ? 'pause' : 'game'),
      onQuiz: index => { setScreenState('event'); void loadQuiz(index) },
      onEnd: sum => {
        summary.current = sum
        setScreenState('results')
        void submitResult()
      },
    })
    engine.current = e
    e.startLoop()
    return () => e.dispose()
  }, [loadQuiz, submitResult])

  const startMission = useCallback(async (m: MissionInfo, challengeId?: string) => {
    if (startingRef.current) return
    startingRef.current = true
    setStarting(true)
    setStartError(null)
    try {
      const e = engine.current!
      e.toIdle()
      e.setWorld(selectedWorld)
      const s = await api<SessionStart>('/game-sessions/start', { body: { missionId: m.id, challengeId } })
      session.current = s
      summary.current = null
      const k = s.mission
      if (e.start({ timeLimit: k.timeLimit, maxHealth: k.maxHealth, target: k.target, quizAt: k.quizAt, requireFinalQuiz: k.requireFinalQuiz }))
        setScreenState('game')
    } catch (err) {
      setStartError(errMsg(err))
    } finally {
      startingRef.current = false
      setStarting(false)
    }
  }, [selectedWorld])

  const go = useCallback((s: Screen) => {
    engine.current?.toIdle()
    setStartError(null)
    setScreenState(s)
  }, [])

  const openBriefing = useCallback((mission: MissionInfo, challengeId?: string) => {
    engine.current?.toIdle()
    setStartError(null)
    setBriefing({ mission, challengeId })
    setScreenState('briefing')
  }, [])

  const submitAnswer = useCallback((selected: number, ms: number) => {
    const s = session.current!
    return api<AttemptResult>('/quiz/attempts', {
      body: { sessionId: s.sessionId, checkpointIndex: quiz!.index, selectedIndex: selected, responseMs: ms },
    })
  }, [quiz])

  const finishQuiz = useCallback((correct: boolean) => {
    engine.current?.answerQuiz(correct)
    setQuiz(null)
    setScreenState('game')
  }, [])

  const act = useCallback((a: Action) => engine.current?.act(a), [])
  const togglePause = useCallback(() => engine.current?.togglePause(), [])

  return {
    screen, go, hud, flash, banner, floats, briefing, openBriefing, startMission, starting,
    startError, quiz, loadQuiz, submitAnswer, finishQuiz, result, submitResult, act, togglePause,
    profile, patch, selectedWorld, setSelectedWorld, inGame, progress, user,
  }
}
