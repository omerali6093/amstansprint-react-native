/**
 * src/screens/WorldsScreen.tsx
 */
import React from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Colors, Spacing, FontSize, Radius } from '../constants/theme'
import { WORLDS } from '../data/worlds'
import type { Screen } from '../types'
import type { WorldId } from '../data/worlds'
import { levelOfXp } from '../shared/rules'
import Btn from '../components/ui/Btn'

interface Props {
  go: (s: Screen) => void
  xp: number
  onSelectWorld: (id: WorldId) => void
}

const WORLD_DESC: Record<string, string> = {
  Bloodstream: 'Navigate the vascular system, dodge pathogens, collect medicines.',
  Heart:       'Run through the cardiac chambers. Answer cardiology questions.',
  Lungs:       'Sprint through the airways. Master pulmonology challenges.',
}

export default function WorldsScreen({ go, xp, onSelectWorld }: Props) {
  const lv = levelOfXp(xp)
  // Testing mode — all worlds open
  const isOpen = (_level: number) => true

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Select World</Text>
        {WORLDS.map(w => {
          const open = isOpen(w.level)
          return (
            <TouchableOpacity
              key={w.name}
              activeOpacity={open ? 0.8 : 1}
              onPress={() => {
                if (!open) return
                onSelectWorld(w.name as WorldId)
                go('missions')
              }}
            >
              <LinearGradient
                colors={w.gradient as [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.card, !open && styles.locked]}
              >
                <Text style={styles.icon}>{w.icon}</Text>
                <Text style={styles.specialty}>{w.specialty}</Text>
                <Text style={styles.name}>{w.name}</Text>
                <Text style={styles.desc}>{WORLD_DESC[w.name]}</Text>
                <Text style={styles.status}>
                  {open
                    ? 'Unlocked · Tap to choose a mission'
                    : `🔒 Reach Level ${w.level}`}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          )
        })}
        <Btn variant='ghost' onPress={() => go('home')}>← Back</Btn>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:     { flex: 1, backgroundColor: Colors.bg },
  scroll:   { padding: Spacing.lg, gap: Spacing.md },
  heading:  { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text, marginBottom: Spacing.sm },
  card:     { borderRadius: Radius.xl, padding: Spacing.xl, gap: Spacing.xs },
  locked:   { opacity: 0.5 },
  icon:     { fontSize: 44 },
  specialty:{ fontSize: FontSize.xs, color: 'rgba(255,255,255,0.75)', fontStyle: 'italic' },
  name:     { fontSize: FontSize.xl, fontWeight: '700', color: '#fff' },
  desc:     { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.85)', lineHeight: 20 },
  status:   { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.65)', marginTop: Spacing.xs },
})
