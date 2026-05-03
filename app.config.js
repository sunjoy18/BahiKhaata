/**
 * EAS Build: set EXPO_PUBLIC_FIREBASE_* as project Environment Variables or Secrets.
 * Firebase is stored as a JSON string so Android embeds it reliably in the native manifest.
 */
module.exports = ({ config } = {}) => {
  const base = config ?? require('./app.json').expo;

  const firebase = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
  };

  return {
    expo: {
      ...base,
      newArchEnabled: false,
      extra: {
        ...(base.extra || {}),
        firebaseJson: JSON.stringify(firebase),
      },
    },
  };
};
