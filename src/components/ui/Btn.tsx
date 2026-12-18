/**
 * src/components/ui/Btn.tsx
 * Reusable button with variants: primary, ghost, big.
 */
import React from 'react'
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
  ActivityIndicator,
} from 'react-native'
import { Colors, Radius, Spacing, FontSize } from '../../constants/theme'

type Variant = 'primary' | 'ghost' | 'big' | 'danger'

interface Props {
  onPress: () => void
  children: React.ReactNode
  variant?: Variant
  disabled?: boolean
  loading?: boolean
  style?: ViewStyle
  textStyle?: TextStyle
}

export default function Btn({
  onPress,
  children,
  variant = 'primary',
  disabled,
  loading,
  style,
  textStyle,
}: Props) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.75}
      style={[styles.base, styles[variant], disabled && styles.disabled, style]}
    >
      {loading ? (
        <ActivityIndicator color={Colors.cyan} size='small' />
      ) : (
        <Text style={[styles.text, styles[`${variant}Text` as keyof typeof styles] as TextStyle, textStyle]}>
          {children}
        </Text>
      )}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  primary: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cyan,
  },
  primaryText: { color: Colors.cyan },
  ghost: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  ghostText: { color: Colors.dim },
  big: {
    backgroundColor: Colors.cyan,
    paddingVertical: Spacing.lg,
    borderRadius: Radius.lg,
  },
  bigText: { color: Colors.bg, fontSize: FontSize.lg, fontWeight: '700' },
  danger: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.pink,
  },
  dangerText: { color: Colors.pink },
  disabled: { opacity: 0.4 },
})
