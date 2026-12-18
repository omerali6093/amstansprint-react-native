/**
 * src/components/ui/Stars.tsx
 * Star rating display (1-3 stars).
 */
import React from 'react'
import { View, Text, StyleSheet } from 'react-native'

interface Props {
  n: number
}

export default function Stars({ n }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>
        {'⭐'.repeat(Math.max(0, Math.min(3, n)))}
        {'☆'.repeat(Math.max(0, 3 - Math.min(3, n)))}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row' },
  text: { fontSize: 14 },
})
