import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { startPerfTimer } from '../utils/perfDiagnostics.js';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

const env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};

const isValidEnvValue = (val) => {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('your-') || trimmed.includes('YOUR_')) return false;
  return true;
};

// Public Firebase Web SDK defaults for Vercel / static builds when .env is not injected
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBgQ4QkuKaZrK5Ghbc3oXlurPm5EOhgHK8',
  authDomain: 'scolastionbase-new.firebaseapp.com',
  projectId: 'scolastionbase-new',
  storageBucket: 'scolastionbase-new.firebasestorage.app',
  messagingSenderId: '545216618631',
  appId: '1:545216618631:web:30b261cabbca5c36149822',
  measurementId: 'G-DF5HDDPW20',
};

const pickConfigValue = (envVal, fallbackVal) =>
  isValidEnvValue(envVal) ? String(envVal).trim() : fallbackVal;

export const firebaseConfig = {
  apiKey: pickConfigValue(env.VITE_FIREBASE_API_KEY, DEFAULT_FIREBASE_CONFIG.apiKey),
  authDomain: pickConfigValue(env.VITE_FIREBASE_AUTH_DOMAIN, DEFAULT_FIREBASE_CONFIG.authDomain),
  projectId: pickConfigValue(env.VITE_FIREBASE_PROJECT_ID, DEFAULT_FIREBASE_CONFIG.projectId),
  storageBucket: pickConfigValue(env.VITE_FIREBASE_STORAGE_BUCKET, DEFAULT_FIREBASE_CONFIG.storageBucket),
  messagingSenderId: pickConfigValue(env.VITE_FIREBASE_MESSAGING_SENDER_ID, DEFAULT_FIREBASE_CONFIG.messagingSenderId),
  appId: pickConfigValue(env.VITE_FIREBASE_APP_ID, DEFAULT_FIREBASE_CONFIG.appId),
  ...(isValidEnvValue(env.VITE_FIREBASE_MEASUREMENT_ID)
    ? { measurementId: String(env.VITE_FIREBASE_MEASUREMENT_ID).trim() }
    : { measurementId: DEFAULT_FIREBASE_CONFIG.measurementId }),
  ...(isValidEnvValue(env.VITE_FIREBASE_DATABASE_URL)
    ? { databaseURL: String(env.VITE_FIREBASE_DATABASE_URL).trim() }
    : {}),
};

export const isFirebaseConfigured = Boolean(
  isValidEnvValue(firebaseConfig.apiKey) &&
  isValidEnvValue(firebaseConfig.projectId) &&
  isValidEnvValue(firebaseConfig.appId)
);

let firebaseApp = null;
let db = null;
let auth = null;
let storage = null;
let analytics = null;

if (isFirebaseConfigured) {
  try {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

    try {
      // Enable multi-tab IndexedDB persistent cache in browser environments for instant reloads;
      // fall back safely to memoryLocalCache in Node/SSR or restricted WebViews.
      const canUseIndexedDb = typeof window !== 'undefined' && typeof indexedDB !== 'undefined';
      db = initializeFirestore(firebaseApp, {
        localCache: canUseIndexedDb
          ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
          : memoryLocalCache(),
      });
    } catch {
      try {
        db = initializeFirestore(firebaseApp, { localCache: memoryLocalCache() });
      } catch {
        db = getFirestore(firebaseApp);
      }
    }

    auth = getAuth(firebaseApp);
    storage = getStorage(firebaseApp);

    if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
      isAnalyticsSupported()
        .then((supported) => {
          if (supported) {
            analytics = getAnalytics(firebaseApp);
          }
        })
        .catch(() => {});
    }
  } catch (err) {
    console.error('[Firebase] Initialization error:', err);
  }
} else if (typeof window !== 'undefined') {
  console.info(
    '[Firebase] VITE_FIREBASE_* credentials are not set yet. Firebase client is in standby mode.'
  );
}

let pendingAuthPromise = null;
let authConfigMissingWarned = false;

/**
 * Ensures an authenticated Firebase session (anonymous fallback if no user is signed in).
 * Safe to call concurrently; returns current user or fallback object when in standby mode.
 */
export async function ensureFirebaseAnonymousAuth() {
  if (!isFirebaseConfigured || !auth) {
    return { uid: 'standby_user', isAnonymous: true };
  }
  if (auth.currentUser) {
    return auth.currentUser;
  }
  if (authConfigMissingWarned) {
    return { uid: 'firebase_unauth', isAnonymous: true };
  }
  if (!pendingAuthPromise) {
    const endTimer = startPerfTimer('firebase.auth.signInAnonymously');
    pendingAuthPromise = signInAnonymously(auth)
      .then((cred) => {
        endTimer({ cacheHit: false });
        return cred?.user || { uid: 'firebase_anon', isAnonymous: true };
      })
      .catch((err) => {
        endTimer({ failed: true });
        if (err?.code === 'auth/configuration-not-found' || err?.code === 'auth/operation-not-allowed') {
          authConfigMissingWarned = true;
          console.warn(
            '[Firebase Auth] Anonymous sign-in is not enabled in Firebase Console yet. Enable Authentication -> Sign-in method -> Anonymous.'
          );
        } else {
          console.warn('[Firebase Auth] Anonymous sign-in skipped:', err?.code || err?.message);
        }
        return { uid: 'firebase_unauth', isAnonymous: true };
      })
      .finally(() => {
        pendingAuthPromise = null;
      });
  }
  return pendingAuthPromise;
}

export { firebaseApp, db, auth, storage, analytics };
export default firebaseApp;
