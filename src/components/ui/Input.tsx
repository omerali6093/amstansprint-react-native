/**
 * src/components/ui/Input.tsx
 * Styled text input for the dark medical theme.
 */
import React from 'react'
import { View, Text, TextInput, StyleSheet, type TextInputProps } from 'react-native'
import { Colors, Radius, Spacing, FontSize } from '../../constants/theme'

interface Props extends TextInputProps {
  label: string
}

export default function Input({ label, ...rest }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        placeholderTextColor={Colors.dim}
        autoCapitalize='none'
        autoCorrect={false}
        {...rest}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: Spacing.xs },
  label: {
    fontSize: FontSize.sm,
    color: Colors.dim,
    fontWeight: '500',
  },
  input: {
    backgroundColor: Colors.bg2,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.md,
    color: Colors.text,
    fontSize: FontSize.md,
  },
})
