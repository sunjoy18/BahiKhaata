import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import CompanyScreen from '../screens/CompanyScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator({ user, profile, onProfileRefresh }) {
  // Not logged in → show auth screens
  if (!user) {
    return <AuthNavigator />;
  }

  // Logged in but no company yet → show company setup
  if (!profile?.companyId) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Company">
          {(props) => (
            <CompanyScreen {...props} onProfileRefresh={onProfileRefresh} />
          )}
        </Stack.Screen>
      </Stack.Navigator>
    );
  }

  // Logged in + has company → show main app
  return <MainNavigator profile={profile} />;
}