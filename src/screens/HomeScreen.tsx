/**
 * src/screens/HomeScreen.tsx
 * Home screen — mirrors pharma-rush Home.tsx adapted for React Native.
 */
import React from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Colors, Spacing, FontSize, Radius } from '../constants/theme'
import { useAuth } from '../store/auth'
import type { Screen } from '../types'
import Btn from '../components/ui/Btn'
import GlassCard from '../components/ui/GlassCard'
import type { MissionInfo } from '../api/types'

const mmss = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

interface Props {
  go: (s: Screen) => void
  playNext: () => void
}

export default function HomeScreen({ go, playNext }: Props) {
  const { user, progress, logout } = useAuth()

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Logo / Title */}
        <View style={styles.hero}>
          <Text style={styles.emoji}>💊</Text>
          <Text style={styles.title}>Amstan Sprint</Text>
          <Text style={styles.tagline}>Race Through the Human Body</Text>
        </View>

        {user && progress ? (
          <>
            {/* Stats row */}
            <GlassCard style={styles.statsCard}>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>Lv {progress.level}</Text>
                  <Text style={styles.statLabel}>LEVEL</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{progress.xp}</Text>
                  <Text style={styles.statLabel}>⭐ XP</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{progress.coins}</Text>
                  <Text style={styles.statLabel}>🪙 COINS</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{progress.personalBest}</Text>
                  <Text style={styles.statLabel}>🏆 BEST</Text>
                </View>
              </View>
              {/* XP progress bar */}
              <View style={styles.barBg}>
                <View style={[styles.barFill, {
                  width: `${Math.min(100, (progress.xpIntoLevel / progress.xpForNext) * 100)}%` as any
                }]} />
              </View>
              <Text style={styles.welcome}>
                Welcome back, <Text style={{ color: Colors.cyan }}>{user.displayName}</Text>
                {'  ·  '}Level {progress.unlockedLevel} unlocked
              </Text>
            </GlassCard>

            {/* Primary CTA */}
            <Btn variant='big' onPress={playNext} style={styles.playBtn}>
              ▶  PLAY NOW
            </Btn>

            {/* Nav grid */}
            <View style={styles.grid}>
              {[
                { label: '🌍  Worlds',      screen: 'worlds' as Screen },
                { label: '🎯  Missions',    screen: 'missions' as Screen },
                { label: '🏆  Leaderboard', screen: 'leaderboard' as Screen },
                { label: '👤  Profile',     screen: 'profile' as Screen },
              ].map(({ label, screen }) => (
                <Btn key={screen} variant='ghost' onPress={() => go(screen)} style={styles.gridBtn}>
                  {label}
                </Btn>
              ))}
            </View>

            <Btn variant='ghost' onPress={() => void logout()} style={{ marginTop: Spacing.sm }}>
              Switch Player
            </Btn>
          </>
        ) : (
          <>
            <GlassCard>
              <Text style={styles.desc}>
                Timed 3-minute missions, medical quiz checkpoints, doctor challenges.
                Play offline as a guest or sign in to sync your progress.
              </Text>
            </GlassCard>
            <Btn variant='big' onPress={() => go('auth')} style={styles.playBtn}>
              👤  Play as Guest
            </Btn>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, gap: Spacing.md },
  hero: { alignItems: 'center', paddingVertical: Spacing.xl },
  emoji: { fontSize: 56, marginBottom: Spacing.sm },
  title: {
    fontSize: FontSize.huge,
    color: Colors.cyan,
    fontWeight: '800',
    letterSpacing: 2,
  },
  tagline: {
    fontSize: FontSize.sm,
    color: Colors.dim,
    marginTop: Spacing.xs,
    letterSpacing: 1,
  },
  statsCard: { gap: Spacing.sm },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statItem: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  statLabel: { fontSize: FontSize.xs, color: Colors.dim, marginTop: 2 },
  barBg: {
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  barFill: {
    height: 4,
    backgroundColor: Colors.cyan,
    borderRadius: 2,
  },
  welcome: { fontSize: FontSize.sm, color: Colors.dim, textAlign: 'center' },
  playBtn: { marginVertical: Spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  gridBtn: { flex: 1, minWidth: '45%' },
  desc: { fontSize: FontSize.md, color: Colors.dim, lineHeight: 22, textAlign: 'center' },
})
