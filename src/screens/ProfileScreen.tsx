/**
 * src/screens/ProfileScreen.tsx
 */
import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Colors, Spacing, FontSize } from '../constants/theme'
import { useAuth } from '../store/auth'
import { api, errMsg } from '../api/client'
import type { Screen } from '../types'
import type { User } from '../api/types'
import Btn from '../components/ui/Btn'
import GlassCard from '../components/ui/GlassCard'
import Input from '../components/ui/Input'
import Notice from '../components/ui/Notice'

interface Props {
  go: (s: Screen) => void
}

export default function ProfileScreen({ go }: Props) {
  const { user, progress, setUser } = useAuth()
  const [name, setName] = useState(user?.displayName || '')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  if (!user || !progress) return null

  const saveName = async () => {
    setErr(''); setMsg(''); setBusy(true)
    try {
      const r = await api<{ user: User }>('/me', {
        method: 'PATCH',
        body: { displayName: name },
      })
      setUser(r.user)
      setMsg('Saved successfully!')
    } catch (e) {
      setErr(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Profile</Text>
        <GlassCard style={{ gap: Spacing.md }}>
          <View style={styles.row}>
            <View>
              <Text style={styles.email}>{user.email || 'Guest Player'}</Text>
              <Text style={styles.prof}>{user.profession}</Text>
            </View>
            <Text style={styles.levelBadge}>Lv {progress.level}</Text>
          </View>

          <Input
            label='Display name'
            value={name}
            onChangeText={setName}
            maxLength={30}
          />

          <Btn variant='primary' onPress={saveName} loading={busy} disabled={busy}>
            Save name
          </Btn>

          {msg ? <Notice kind='ok'>{msg}</Notice> : null}
          {err ? <Notice kind='error'>{err}</Notice> : null}
        </GlassCard>
        <Btn variant='ghost' onPress={() => go('home')}>← Back</Btn>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, gap: Spacing.md },
  heading: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text, marginBottom: Spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  email: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text },
  prof: { fontSize: FontSize.sm, color: Colors.dim, marginTop: 2, textTransform: 'capitalize' },
  levelBadge: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.cyan },
})
