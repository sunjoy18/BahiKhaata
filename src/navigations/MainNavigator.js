import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, StyleSheet } from 'react-native';

import HomeScreen from '../screens/HomeScreen';
import PartyListScreen from '../screens/PartyListScreen';
import LedgerScreen from '../screens/LedgerScreen';
import AddTransactionScreen from '../screens/AddTransactionScreen';
import ItemsScreen from '../screens/ItemsScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// ── Colors ─────────────────────────────────────────────────
const COLORS = {
  primary: '#1B4332',    // dark green — main brand
  accent: '#40916C',     // medium green
  light: '#D8F3DC',      // light green tint
  white: '#FFFFFF',
  gray: '#6B7280',
  danger: '#DC2626',
  warning: '#D97706',
  background: '#F9FAFB',
};

// ── Party Stack (Graahak = khareedi, Vyapaari = bikri → Ledger → Add Txn) ───
function PartyStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontWeight: '700', fontSize: 18 },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen
        name="PartyList"
        component={PartyListScreen}
        options={{ title: 'Parties' }}
      />
      <Stack.Screen
        name="Ledger"
        component={LedgerScreen}
        options={({ route }) => ({
          title: route.params?.partyName || 'Ledger',
        })}
      />
      <Stack.Screen
        name="AddTransaction"
        component={AddTransactionScreen}
        options={({ route }) => {
          const t = route.params?.type;
          let title = 'Add Entry';
          if (t === 'payment_in' || t === 'payment_out') title = 'Payment';
          else if (t === 'purchase') title = 'Khareedi';
          else if (t === 'sale') title = 'Bikri';
          return { title, presentation: 'modal' };
        }}
      />
    </Stack.Navigator>
  );
}

// ── Home Stack ─────────────────────────────────────────────
function HomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontWeight: '700', fontSize: 18 },
      }}
    >
      <Stack.Screen
        name="HomeMain"
        component={HomeScreen}
        options={{ title: 'Bahi Khaata' }}
      />
    </Stack.Navigator>
  );
}

// ── Items Stack ────────────────────────────────────────────
function ItemsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontWeight: '700', fontSize: 18 },
      }}
    >
      <Stack.Screen
        name="ItemsMain"
        component={ItemsScreen}
        options={{ title: 'Items / Maal' }}
      />
    </Stack.Navigator>
  );
}

// ── Settings Stack ─────────────────────────────────────────
function SettingsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontWeight: '700', fontSize: 18 },
      }}
    >
      <Stack.Screen
        name="SettingsMain"
        component={SettingsScreen}
        options={{ title: 'Settings' }}
      />
    </Stack.Navigator>
  );
}

// ── Tab badge component ────────────────────────────────────
function TabBadge({ count, color }) {
  if (!count) return null;
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

// ── Main Bottom Tab Navigator ──────────────────────────────
export default function MainNavigator({ profile }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.gray,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            Home: focused ? 'home' : 'home-outline',
            Parties: focused ? 'people' : 'people-outline',
            Items: focused ? 'cube' : 'cube-outline',
            Settings: focused ? 'settings' : 'settings-outline',
          };
          return (
            <Ionicons
              name={icons[route.name]}
              size={22}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeStack}
        options={{ tabBarLabel: 'Home' }}
      />
      <Tab.Screen
        name="Parties"
        component={PartyStack}
        options={{ tabBarLabel: 'Parties' }}
      />
      <Tab.Screen
        name="Items"
        component={ItemsStack}
        options={{ tabBarLabel: 'Items' }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsStack}
        options={{ tabBarLabel: 'Settings' }}
      />
    </Tab.Navigator>
  );
}

// ── Styles ─────────────────────────────────────────────────
const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    height: 62,
    paddingBottom: 8,
    paddingTop: 6,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
});