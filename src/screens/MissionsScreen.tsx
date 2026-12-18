/**
 * src/screens/MissionsScreen.tsx
 */
import React, { useState, useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Colors, Spacing, FontSize, Radius } from '../constants/theme'
import { WORLDS } from '../data/worlds'
import type { Screen } from '../types'
import type { WorldId } from '../data/worlds'
import type { MissionInfo } from '../api/types'
import Btn from '../components/ui/Btn'
import GlassCard from '../components/ui/GlassCard'
import Stars from '../components/ui/Stars'
import Notice from '../components/ui/Notice'
import { api } from '../api/client'

const DIFF = ['', 'Student', 'Resident', 'Specialist']

interface Props {
  go: (s: Screen) => void
  onPick: (m: MissionInfo) => void
  worldId: WorldId
}

export default function MissionsScreen({ go, onPick, worldId }: Props) {
  const world = WORLDS.find(w => w.name === worldId) ?? WORLDS[0]
  const [loading, setLoading] = useState(true)
  const [missions, setMissions] = useState<MissionInfo[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    api<{ missions: MissionInfo[]; unlockedLevel: number }>(`/missions?world=${encodeURIComponent(worldId)}`)
      .then(d => setMissions(d.missions))
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false))
  }, [worldId])

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>{world.icon} {world.name} missions</Text>
        {loading && <Text style={styles.loading}>Loading…</Text>}
        {error && <Notice>{error}</Notice>}

        {missions.map((m, i) => (
          <TouchableOpacity
            key={m.id}
            activeOpacity={m.locked ? 1 : 0.8}
            onPress={() => !m.locked && onPick(m)}
            style={[styles.card, m.locked && styles.locked]}
          >
            <View style={styles.cardTop}>
              <Text style={styles.level}>
                {m.locked ? '🔒' : m.completed ? '✅' : m.level}
              </Text>
              <View style={styles.cardMeta}>
                <Text style={styles.cardTitle}>{m.title}</Text>
                <Text style={styles.cardInfo}>
                  Collect {m.target} · {Math.floor(m.timeLimit / 60)}:00 · {DIFF[m.difficulty]}
                </Text>
                <Text style={styles.cardReward}>
                  {m.locked ? 'Complete previous mission to unlock' :
                    m.attempts ? `Best ${m.bestScore} · ` :
                      `Reward up to ${m.reward.xp} XP · ${m.reward.coins} 🪙`}
                  {m.bestStars ? <Stars n={m.bestStars} /> : null}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
        <Btn variant='ghost' onPress={() => go('worlds')}>← Back</Btn>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, gap: Spacing.md },
  heading: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text, marginBottom: Spacing.sm },
  loading: { color: Colors.dim, textAlign: 'center', marginVertical: Spacing.xl },
  card: { backgroundColor: Colors.card, borderRadius: Radius.lg, padding: Spacing.md, borderWidth: 1, borderColor: Colors.border },
  locked: { opacity: 0.5 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  level: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.cyan, width: 50, textAlign: 'center' },
  cardMeta: { flex: 1 },
  cardTitle: { fontSize: FontSize.lg, fontWeight: '600', color: Colors.text },
  cardInfo: { fontSize: FontSize.sm, color: Colors.dim, marginTop: 2 },
  cardReward: { fontSize: FontSize.xs, color: Colors.gold, marginTop: 4 },
})