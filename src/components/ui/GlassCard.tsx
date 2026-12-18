/**
 * src/components/ui/GlassCard.tsx
 * Reusable glass-morphism card — the dark medical UI building block.
 */
import React from 'react'
import { View, StyleSheet, type ViewStyle } from 'react-native'
import { Colors, Radius, Spacing } from '../../constants/theme'

interface Props {
  children: React.ReactNode
  style?: ViewStyle
}

export default function GlassCard({ children, style }: Props) {
  return <View style={[styles.card, style]}>{children}</View>
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
})
