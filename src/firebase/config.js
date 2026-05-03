import { initializeApp, getApp, getApps } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';
import Constants from 'expo-constants';

function readExtra() {
  return Constants.expoConfig?.extra ?? Constants.manifest?.extra ?? {};
}

function resolveFirebaseConfig() {
  const extra = readExtra();
  let fromJson = null;
  if (extra.firebaseJson && typeof extra.firebaseJson === 'string') {
    try {
      fromJson = JSON.parse(extra.firebaseJson);
    } catch {
      fromJson = null;
    }
  }
  const fromObj = extra.firebase && typeof extra.firebase === 'object' ? extra.firebase : null;
  const base = fromJson || fromObj || {};
  return {
    apiKey: base.apiKey || process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: base.authDomain || process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: base.projectId || process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: base.storageBucket || process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: base.messagingSenderId || process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: base.appId || process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    measurementId: base.measurementId || process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
  };
}

const firebaseConfig = resolveFirebaseConfig();

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  throw new Error(
    '[BahiKhaata] Firebase is not configured. Add EXPO_PUBLIC_FIREBASE_* to your .env (local) or EAS project Environment variables / Secrets (cloud build), then rebuild the APK.'
  );
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

let auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (e) {
  if (e?.code === 'auth/already-initialized') {
    auth = getAuth(app);
  } else {
    throw e;
  }
}

export const db = getFirestore(app);
export { auth };
export default app;
