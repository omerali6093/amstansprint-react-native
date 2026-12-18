/**
 * src/screens/AuthScreen.tsx
 * Auth screen — mirrors pharma-rush AuthScreen.tsx for React Native.
 */
import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView, Switch,
  TouchableOpacity, KeyboardAvoidingView, Platform
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Colors, Spacing, FontSize, Radius } from '../constants/theme'
import { useAuth } from '../store/auth'
import { linkAccount } from '../offline/sync'
import { api, errMsg } from '../api/client'
import type { Screen } from '../types'
import Btn from '../components/ui/Btn'
import GlassCard from '../components/ui/GlassCard'
import Input from '../components/ui/Input'
import Notice from '../components/ui/Notice'

type Mode = 'login' | 'signup' | 'forgot' | 'guest' | 'link'

const PROFESSIONS = [
  { value: 'doctor',      label: 'Doctor' },
  { value: 'pharmacist',  label: 'Pharmacist' },
  { value: 'nurse',       label: 'Nurse' },
  { value: 'student',     label: 'Medical student' },
  { value: 'other',       label: 'Other' },
]

const TITLE: Record<Mode, string> = {
  guest:  'Play as Guest',
  link:   'Link Server Account',
  login:  'Sign In',
  signup: 'Create Doctor Profile',
  forgot: 'Recover Access',
}

interface Props {
  go: (s: Screen) => void
  initial?: Mode
}

export default function AuthScreen({ go, initial = 'login' }: Props) {
  const { login, signup, loginGuest } = useAuth()
  const [mode, setMode] = useState<Mode>(initial)
  const [f, setF] = useState({
    email: '', password: '', displayName: '', phone: '',
    profession: 'doctor', accept: false,
  })
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k: string) => (v: string | boolean) =>
    setF(p => ({ ...p, [k]: v }))

  const submit = async () => {
    setErr(''); setInfo(''); setBusy(true)
    try {
      if (mode === 'guest') {
        if (!f.displayName.trim()) { setErr('Please enter a name.'); return }
        await loginGuest(f.displayName.trim(), f.profession)
        go('home')
      } else if (mode === 'link') {
        const result = await linkAccount(f.email, f.password)
        if (result.ok) { setInfo('Account linked! Progress will sync automatically.'); setTimeout(() => go('home'), 1500) }
        else setErr(result.error || 'Failed to link account.')
      } else if (mode === 'login') {
        await login(f.email, f.password)
        go('home')
      } else if (mode === 'signup') {
        await signup({
          email: f.email, password: f.password, displayName: f.displayName,
          phone: f.phone, profession: f.profession, acceptTerms: f.accept,
        })
        go('home')
      } else if (mode === 'forgot') {
        const r = await api<{ message: string }>('/auth/forgot-password', { body: { email: f.email } })
        setInfo(r.message)
      }
    } catch (x) {
      setErr(errMsg(x))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps='handled'>
          <GlassCard>
            <Text style={styles.title}>{TITLE[mode]}</Text>

            {mode === 'guest' && (
              <>
                <Text style={styles.hint}>Play offline without an account. Progress saved on this device.</Text>
                <Input label='Display name' value={f.displayName} onChangeText={set('displayName')} maxLength={30} />
                <View style={styles.profRow}>
                  <Text style={styles.profLabel}>Profession</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.profScroll}>
                    {PROFESSIONS.map(p => (
                      <TouchableOpacity
                        key={p.value}
                        style={[styles.profChip, f.profession === p.value && styles.profChipActive]}
                        onPress={() => set('profession')(p.value)}
                      >
                        <Text style={[styles.profChipText, f.profession === p.value && { color: Colors.bg }]}>
                          {p.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </>
            )}

            {mode === 'link' && (
              <>
                <Text style={styles.hint}>Enter your server credentials. Offline progress syncs automatically.</Text>
                <Input label='Email' value={f.email} onChangeText={set('email')} keyboardType='email-address' autoComplete='email' />
                <Input label='Password' value={f.password} onChangeText={set('password')} secureTextEntry />
              </>
            )}

            {mode === 'signup' && (
              <Input label='Display name' value={f.displayName} onChangeText={set('displayName')} maxLength={30} />
            )}
            {mode === 'signup' && (
              <Input
                label='Phone number (up to 11 digits)' value={f.phone}
                onChangeText={v => set('phone')(v.replace(/\D/g, '').slice(0, 11))}
                keyboardType='phone-pad' maxLength={11}
              />
            )}
            {(mode === 'login' || mode === 'signup' || mode === 'forgot') && (
              <Input label='Email' value={f.email} onChangeText={set('email')} keyboardType='email-address' autoComplete='email' />
            )}
            {(mode === 'login' || mode === 'signup') && (
              <Input
                label={mode === 'login' ? 'Password' : 'Password (8+ chars, letters & numbers)'}
                value={f.password} onChangeText={set('password')} secureTextEntry
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            )}
            {mode === 'signup' && (
              <>
                <View style={styles.profRow}>
                  <Text style={styles.profLabel}>Profession</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.profScroll}>
                    {PROFESSIONS.map(p => (
                      <TouchableOpacity
                        key={p.value}
                        style={[styles.profChip, f.profession === p.value && styles.profChipActive]}
                        onPress={() => set('profession')(p.value)}
                      >
                        <Text style={[styles.profChipText, f.profession === p.value && { color: Colors.bg }]}>
                          {p.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
                <View style={styles.checkRow}>
                  <Switch
                    value={f.accept}
                    onValueChange={set('accept')}
                    trackColor={{ true: Colors.cyan }}
                    thumbColor={Colors.white}
                  />
                  <Text style={styles.checkText}>
                    I accept the privacy notice and terms. This is educational gameplay, not clinical advice.
                  </Text>
                </View>
              </>
            )}

            {!!err  && <Notice kind='error'>{err}</Notice>}
            {!!info && <Notice kind='ok'>{info}</Notice>}

            <Btn variant='big' onPress={submit} loading={busy} disabled={busy}>
              {TITLE[mode]}
            </Btn>

            {/* Mode switcher links */}
            <View style={styles.links}>
              {mode !== 'login' && (
                <TouchableOpacity onPress={() => { setMode('login'); setErr('') }}>
                  <Text style={styles.link}>Sign in</Text>
                </TouchableOpacity>
              )}
              {mode !== 'signup' && (
                <TouchableOpacity onPress={() => { setMode('signup'); setErr('') }}>
                  <Text style={styles.link}>Create account</Text>
                </TouchableOpacity>
              )}
              {mode === 'login' && (
                <TouchableOpacity onPress={() => { setMode('forgot'); setErr('') }}>
                  <Text style={styles.link}>Forgot password?</Text>
                </TouchableOpacity>
              )}
              {mode !== 'guest' && (
                <TouchableOpacity onPress={() => { setMode('guest'); setErr('') }}>
                  <Text style={styles.link}>Play as Guest</Text>
                </TouchableOpacity>
              )}
            </View>

            <Btn variant='ghost' onPress={() => go('home')}>← Back</Btn>
          </GlassCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:  { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, gap: Spacing.md, flexGrow: 1, justifyContent: 'center' },
  title: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text, marginBottom: Spacing.sm },
  hint:  { fontSize: FontSize.sm, color: Colors.dim, lineHeight: 20 },
  profRow:   { gap: Spacing.xs },
  profLabel: { fontSize: FontSize.sm, color: Colors.dim },
  profScroll:{ marginTop: Spacing.xs },
  profChip:  { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, marginRight: Spacing.sm },
  profChipActive: { backgroundColor: Colors.cyan, borderColor: Colors.cyan },
  profChipText:   { fontSize: FontSize.sm, color: Colors.text },
  checkRow:  { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  checkText: { flex: 1, fontSize: FontSize.xs, color: Colors.dim, lineHeight: 18 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md, justifyContent: 'center' },
  link:  { fontSize: FontSize.sm, color: Colors.cyan },
})
