/**
 * src/components/ui/Notice.tsx
 * Error / success notice banner.
 */
import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Colors, Radius, Spacing, FontSize } from '../../constants/theme'

interface Props {
  children: React.ReactNode
  kind?: 'error' | 'ok'
}

export default function Notice({ children, kind = 'error' }: Props) {
  const color = kind === 'ok' ? Colors.green : Colors.pink
  return (
    <View style={[styles.box, { borderColor: color }]}>
      <Text style={[styles.text, { color }]}>{String(children)}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    backgroundColor: Colors.bg2,
  },
  text: {
    fontSize: FontSize.sm,
    lineHeight: 20,
  },
})
