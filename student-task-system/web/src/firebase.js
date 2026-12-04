import { initializeApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions'

const env = import.meta.env

// `npm run dev` talks to the local Emulator Suite unless VITE_USE_EMULATORS=false.
export const usingEmulators = env.DEV && env.VITE_USE_EMULATORS !== 'false'

// Emulators run under a "demo-" project, which can never reach real Firebase services.
const config = usingEmulators
  ? {
      apiKey: 'demo-key',
      authDomain: 'demo-planner.firebaseapp.com',
      projectId: 'demo-planner',
      appId: 'demo-app',
    }
  : {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    }

if (!usingEmulators && !config.apiKey) {
  console.error('Firebase config missing: copy web/.env.example to web/.env and fill it in.')
}

export const app = initializeApp(config)

// App Check: proves requests come from this app. Enforced by every Cloud Function in production.
if (!usingEmulators && env.VITE_RECAPTCHA_SITE_KEY) {
  if (env.DEV) {
    // Prints a debug token in the console; register it in Firebase Console → App Check.
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = env.VITE_APPCHECK_DEBUG_TOKEN || true
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  })
}

export const auth = getAuth(app)
export const db = getFirestore(app)
// Must match the region the functions are deployed to (Firestore lives there too).
export const functions = getFunctions(app, 'asia-southeast2')

if (usingEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
}
