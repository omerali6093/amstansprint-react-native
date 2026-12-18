/**
 * src/data/config.ts
 * Game configuration — skins and static data.
 */
import type { Skin } from '../types'

export const SKINS: Skin[] = [
  { name: 'Lab Coat',  coat: '#f2fbff', accent: '#22e4ff', shopId: null },
  { name: 'Surgeon',   coat: '#38d6b4', accent: '#0b7a66', shopId: 'skin_surgeon' },
  { name: 'Paramedic', coat: '#ff8a3d', accent: '#ffd24d', shopId: 'skin_paramedic' },
]
