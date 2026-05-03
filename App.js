import { useCallback, useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { onAuthChange, getUserProfile } from './src/firebase/auth';
import { auth } from './src/firebase/config';
import AppNavigator from './src/navigations/AppNavigator';

export default function App() {
  const [user, setUser] = useState(undefined);      // undefined = loading
  const [profile, setProfile] = useState(null);

  const refreshProfile = useCallback(async () => {
    const firebaseUser = auth.currentUser;
    if (firebaseUser) {
      const userProfile = await getUserProfile(firebaseUser.uid);
      setProfile(userProfile);
    }
  }, []);

  useEffect(() => {
    // Listen to Firebase auth state
    const unsubscribe = onAuthChange(async (firebaseUser) => {
      if (firebaseUser) {
        const userProfile = await getUserProfile(firebaseUser.uid);
        setProfile(userProfile);
        setUser(firebaseUser);
      } else {
        setUser(null);
        setProfile(null);
      }
    });

    return () => unsubscribe(); // cleanup on unmount
  }, []);

  // Still checking auth state
  if (user === undefined) return null;

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        <AppNavigator user={user} profile={profile} onProfileRefresh={refreshProfile} />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}