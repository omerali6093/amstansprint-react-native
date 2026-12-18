/**
 * src/constants/theme.ts
 * Design tokens for the dark medical theme — Amstan Sprint iOS.
 */

export const Colors = {
  bg:     '#020812',
  bg2:    '#06111f',
  card:   '#0a1829',
  border: '#1a3050',
  cyan:   '#22e4ff',
  pink:   '#ff3d6e',
  gold:   '#ffd24d',
  blue:   '#1a5eff',
  green:  '#1edc8c',
  white:  '#f0f8ff',
  dim:    '#6b8aaa',
  red:    '#ff4444',
  text:   '#d8eeff',
} as const

export const Spacing = {
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  24,
  xxl: 32,
} as const

export const Radius = {
  sm:  8,
  md:  12,
  lg:  18,
  xl:  24,
} as const

export const FontSize = {
  xs:   11,
  sm:   13,
  md:   15,
  lg:   17,
  xl:   20,
  xxl:  26,
  huge: 36,
} as const
