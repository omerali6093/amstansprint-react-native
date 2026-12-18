/**
 * src/screens/PauseScreen.tsx
 */
import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Colors, Spacing, FontSize } from '../constants/theme'
import type { Profile, Screen } from '../types'
import Btn from '../components/ui/Btn'
import GlassCard from '../components/ui/GlassCard'

interface Props {
  go: (s: Screen) => void
  togglePause: () => void
  profile: Profile
  patch: (p: Partial<Profile>) => void
}

export default function PauseScreen({ go, togglePause, profile, patch }: Props) {
  return (
    <View style={styles.overlay}>
      <GlassCard style={styles.card}>
        <Text style={styles.title}>⏸ Paused</Text>
        <Btn variant='big' onPress={togglePause}>Resume</Btn>
        <Btn
          variant='ghost'
          onPress={() => patch({ padOn: !profile.padOn })}
        >
          🎮 D-pad: {profile.padOn ? 'on' : 'off'}
        </Btn>
        <Btn variant='danger' onPress={() => go('home')}>Quit mission</Btn>
      </GlassCard>
    </View>
  )
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2,8,18,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    zIndex: 10,
  },
  card:  { width: '100%', gap: Spacing.md, alignItems: 'stretch' },
  title: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text, textAlign: 'center' },
})
