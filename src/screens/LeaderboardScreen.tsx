/**
 * src/screens/LeaderboardScreen.tsx
 */
import React, { useState, useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Colors, Spacing, FontSize, Radius } from '../constants/theme'
import { useAuth } from '../store/auth'
import { api, errMsg } from '../api/client'
import type { Screen } from '../types'
import type { ChallengeInfo, Standing } from '../api/types'
import Btn from '../components/ui/Btn'
import GlassCard from '../components/ui/GlassCard'
import Notice from '../components/ui/Notice'

type Tab = 'all' | 'weekly' | 'challenges'

const mmss = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const medal = (i: number) => ['🥇', '🥈', '🥉'][i] || i + 1

interface Props {
  go: (s: Screen) => void
  onPlay: (c: ChallengeInfo) => void
}

export default function LeaderboardScreen({ go, onPlay }: Props) {
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('all')
  const [entries, setEntries] = useState<any[]>([])
  const [challenges, setChallenges] = useState<ChallengeInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    setLoading(true); setErr('')
    if (tab === 'challenges') {
      api<{ challenges: ChallengeInfo[] }>('/challenges')
        .then(d => setChallenges(d.challenges))
        .catch(e => setErr(errMsg(e)))
        .finally(() => setLoading(false))
    } else {
      api<{ entries: any[] }>(`/leaderboards/global?period=${tab}`)
        .then(d => setEntries(d.entries))
        .catch(e => setErr(errMsg(e)))
        .finally(() => setLoading(false))
    }
  }, [tab])

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Leaderboards</Text>

        <View style={styles.tabs}>
          {(['all', 'weekly', 'challenges'] as Tab[]).map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.tab, tab === t && styles.tabActive]}
              onPress={() => setTab(t)}
            >
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                {t === 'all' ? 'Global' : t === 'weekly' ? 'Weekly' : 'Challenges'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {err ? <Notice>{err}</Notice> : null}
        {loading ? <Text style={styles.loading}>Loading…</Text> : null}

        {tab !== 'challenges' && (
          <GlassCard style={{ gap: Spacing.sm }}>
            {entries.length === 0 && !loading ? (
              <Text style={styles.loading}>No validated wins yet — be the first!</Text>
            ) : null}
            {entries.map((r, i) => (
              <View key={r.userId} style={[styles.row, r.userId === user?.id && styles.me]}>
                <Text style={styles.rk}>{medal(i)}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.nm}>{r.displayName}</Text>
                  <Text style={styles.sub}>Lv {r.level} · ⭐ {r.xp} XP</Text>
                </View>
                <Text style={styles.score}>{r.score?.toLocaleString()}</Text>
              </View>
            ))}
          </GlassCard>
        )}

        {tab === 'challenges' && (
          <GlassCard style={{ gap: Spacing.md }}>
            {challenges.length === 0 && !loading ? (
              <Text style={styles.loading}>No challenges available right now.</Text>
            ) : null}
            {challenges.map(c => (
              <View key={c.id} style={styles.chalCard}>
                <Text style={styles.cardTitle}>{c.title}</Text>
                <Text style={styles.sub}>{c.missionTitle} · {c.status} · {c.participantCount} doctors</Text>
                {c.status === 'open' && !c.joined && (
                  <Btn variant='primary' onPress={() => {}}>Join</Btn>
                )}
                {c.status === 'open' && c.joined && (
                  <Btn variant='primary' onPress={() => onPlay(c)}>▶ Play attempt</Btn>
                )}
              </View>
            ))}
          </GlassCard>
        )}

        <Btn variant='ghost' onPress={() => go('home')}>← Back</Btn>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, gap: Spacing.md },
  heading: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text, marginBottom: Spacing.xs },
  tabs: { flexDirection: 'row', gap: Spacing.sm },
  tab: { flex: 1, paddingVertical: Spacing.sm, alignItems: 'center', borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border },
  tabActive: { backgroundColor: Colors.cyan, borderColor: Colors.cyan },
  tabText: { fontSize: FontSize.sm, color: Colors.dim, fontWeight: '600' },
  tabTextActive: { color: Colors.bg },
  loading: { color: Colors.dim, textAlign: 'center', marginVertical: Spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  me: { backgroundColor: 'rgba(34,228,255,0.08)' },
  rk: { width: 36, fontSize: FontSize.md, fontWeight: '700', color: Colors.text, textAlign: 'center' },
  nm: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text },
  sub: { fontSize: FontSize.xs, color: Colors.dim, marginTop: 2 },
  score: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.cyan },
  chalCard: { backgroundColor: Colors.bg2, borderRadius: Radius.md, padding: Spacing.md, gap: Spacing.sm },
  cardTitle: { fontSize: FontSize.lg, fontWeight: '600', color: Colors.text },
})
