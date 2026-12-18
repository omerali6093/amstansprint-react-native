/**
 * src/screens/BriefingScreen.tsx
 */
import React from 'react'
import { View, Text, StyleSheet, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Colors, Spacing, FontSize, Radius } from '../constants/theme'
import type { MissionInfo } from '../api/types'
import type { Screen } from '../types'
import Btn from '../components/ui/Btn'
import GlassCard from '../components/ui/GlassCard'
import Notice from '../components/ui/Notice'

const mmss = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

interface Props {
  mission: MissionInfo
  challengeId?: string
  starting: boolean
  error: string | null
  go: (s: Screen) => void
  onStart: () => void
}

export default function BriefingScreen({ mission: m, challengeId, starting, error, go, onStart }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <GlassCard>
          <Text style={styles.tag}>
            {challengeId ? '🏆 Challenge attempt' : `Level ${m.level}`} · {m.world}
          </Text>
          <Text style={styles.title}>{m.title}</Text>
          <Text style={styles.desc}>{m.description}</Text>

          {/* Stats grid */}
          <View style={styles.stats}>
            {[
              { label: 'OBJECTIVE', value: `💊 ${m.target}` },
              { label: 'TIME LIMIT', value: mmss(m.timeLimit) },
              { label: 'HEALTH',     value: `❤ ${m.maxHealth}` },
              { label: 'CHECKPOINTS', value: String(m.quizAt.length) },
            ].map(item => (
              <View key={item.label} style={styles.statBox}>
                <Text style={styles.statValue}>{item.value}</Text>
                <Text style={styles.statLabel}>{item.label}</Text>
              </View>
            ))}
          </View>

          {/* Rules */}
          <View style={styles.rules}>
            {[
              `Win: collect ${m.target} medicines before time runs out while you have health.`,
              `Lose: health reaches zero, or the ${mmss(m.timeLimit)} deadline passes.`,
              m.quizAt.length > 0
                ? `Quizzes at ${m.quizAt.map(mmss).join(', ')}. Run timer pauses while you answer.`
                : 'No quiz checkpoints in this mission.',
              'Each hit costs 20 HP. Correct answer heals 20, wrong costs 10.',
              `Rewards up to ${m.reward.xp} XP and ${m.reward.coins} 🪙, validated by the server.`,
            ].map((rule, i) => (
              <View key={i} style={styles.ruleRow}>
                <Text style={styles.ruleBullet}>·</Text>
                <Text style={styles.ruleText}>{rule}</Text>
              </View>
            ))}
          </View>

          {error && <Notice>{error}</Notice>}

          <View style={styles.buttons}>
            <Btn variant='big' onPress={onStart} loading={starting} disabled={starting} style={{ flex: 1 }}>
              {starting ? 'Starting…' : '▶  Start mission'}
            </Btn>
            <Btn variant='ghost' onPress={() => go(challengeId ? 'leaderboard' : 'missions')}>
              ← Back
            </Btn>
          </View>
        </GlassCard>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:     { flex: 1, backgroundColor: Colors.bg },
  scroll:   { padding: Spacing.lg },
  tag:      { fontSize: FontSize.xs, color: Colors.cyan, letterSpacing: 1, textTransform: 'uppercase' },
  title:    { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text, marginVertical: Spacing.sm },
  desc:     { fontSize: FontSize.md, color: Colors.dim, lineHeight: 22 },
  stats:    { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginVertical: Spacing.sm },
  statBox:  { flex: 1, minWidth: '45%', backgroundColor: Colors.bg2, borderRadius: Radius.md, padding: Spacing.md, alignItems: 'center' },
  statValue:{ fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  statLabel:{ fontSize: FontSize.xs, color: Colors.dim, marginTop: 2 },
  rules:    { gap: Spacing.sm },
  ruleRow:  { flexDirection: 'row', gap: Spacing.sm },
  ruleBullet:{ color: Colors.cyan, fontSize: FontSize.md, lineHeight: 22 },
  ruleText: { flex: 1, fontSize: FontSize.sm, color: Colors.dim, lineHeight: 22 },
  buttons:  { gap: Spacing.sm, marginTop: Spacing.sm },
})
