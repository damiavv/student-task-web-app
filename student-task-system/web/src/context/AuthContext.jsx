import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { api } from '../lib/api'
import { stopAllListeners, trackListener } from '../lib/listeners'

const AuthContext = createContext(null)

// Generic on purpose: never reveal whether the email or the password was wrong.
const LOGIN_FAILED = 'Email or password is incorrect.'

function loginError(err) {
  if (err?.code === 'auth/too-many-requests') return 'Too many attempts. Please wait a few minutes and try again.'
  if (err?.code === 'auth/network-request-failed') return 'Cannot reach the server. Check your connection.'
  return LOGIN_FAILED
}

function registerError(err) {
  switch (err?.code) {
    case 'auth/email-already-in-use':
      return 'Could not create the account. If you already have one, log in or reset your password.'
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'That password does not meet the requirements.'
    case 'auth/network-request-failed':
      return 'Cannot reach the server. Check your connection.'
    default:
      return 'Could not create the account. Please try again.'
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined) // undefined = still checking
  const [profileState, setProfileState] = useState({ uid: null, data: null })
  const ensured = useRef(null)

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  // Make sure users/{uid} exists (created by a Cloud Function), then listen to it.
  useEffect(() => {
    if (!user) return undefined
    if (ensured.current !== user.uid) {
      ensured.current = user.uid
      api.ensureProfile({}).catch(() => {})
    }
    const stop = trackListener(
      onSnapshot(
        doc(db, 'users', user.uid),
        (snap) => setProfileState({ uid: user.uid, data: snap.exists() ? snap.data() : null }),
        () => setProfileState({ uid: user.uid, data: null }),
      ),
    )
    return stop
  }, [user])

  const login = useCallback(async (email, password) => {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch (err) {
      throw new Error(loginError(err))
    }
  }, [])

  const register = useCallback(async (name, email, password) => {
    let cred
    try {
      cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
    } catch (err) {
      throw new Error(registerError(err))
    }
    const displayName = name.trim()
    await updateProfile(cred.user, { displayName }).catch(() => {})
    await api.ensureProfile({ displayName }).catch(() => {})
  }, [])

  const logout = useCallback(async () => {
    // Unsubscribe every Firestore listener first, then clear local state and sign out.
    stopAllListeners()
    setProfileState({ uid: null, data: null })
    ensured.current = null
    for (const key of ['notifiedTasks']) localStorage.removeItem(key)
    await signOut(auth)
  }, [])

  const resetPassword = useCallback(async (email) => {
    try {
      await sendPasswordResetEmail(auth, email.trim())
    } catch (err) {
      if (err?.code === 'auth/network-request-failed') throw new Error('Cannot reach the server. Check your connection.')
      // Swallow everything else (e.g. user-not-found) so we never reveal whether an account exists.
    }
  }, [])

  const updateName = useCallback(async (displayName) => {
    await api.ensureProfile({ displayName })
    if (auth.currentUser) await updateProfile(auth.currentUser, { displayName }).catch(() => {})
  }, [])

  // Only ever expose the profile of the user who is signed in right now.
  const profile = user && profileState.uid === user.uid ? profileState.data : null

  const value = useMemo(
    () => ({
      user,
      profile,
      loading: user === undefined,
      displayName: profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'there',
      login,
      register,
      logout,
      resetPassword,
      updateName,
    }),
    [user, profile, login, register, logout, resetPassword, updateName],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
