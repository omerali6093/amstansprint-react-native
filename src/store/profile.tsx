/**
 * src/store/profile.tsx
 * Profile context — stores skin/mute/volume/padOn in AsyncStorage.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Profile } from '../types'

const KEY = 'amstan-sprint-profile'
const DEFAULT: Profile = { skin: 0, muted: false, volume: 1, padOn: true }

interface Ctx {
  profile: Profile
  patch: (p: Partial<Profile>) => void
}

const ProfileCtx = createContext<Ctx>({ profile: DEFAULT, patch: () => {} })

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(DEFAULT)

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(raw => {
        if (raw) setProfile(prev => ({ ...DEFAULT, ...JSON.parse(raw), ...prev }))
      })
      .catch(() => {})
  }, [])

  const patch = useCallback((p: Partial<Profile>) => {
    setProfile(prev => {
      const next = { ...prev, ...p }
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {})
      return next
    })
  }, [])

  return <ProfileCtx.Provider value={{ profile, patch }}>{children}</ProfileCtx.Provider>
}

export const useProfile = () => useContext(ProfileCtx)
