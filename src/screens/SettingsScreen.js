import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../firebase/config';
import { getUserProfile, logoutUser } from '../firebase/auth';
import { getCompany } from '../firebase/company';

const COLORS = {
  primary: '#1B4332',
  accent: '#40916C',
  light: '#D8F3DC',
  white: '#FFFFFF',
  gray: '#6B7280',
  border: '#E5E7EB',
  danger: '#DC2626',
  text: '#111827',
  subtext: '#6B7280',
  background: '#F9FAFB',
};

export default function SettingsScreen() {
  const [profile, setProfile] = useState(null);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const user = auth.currentUser;
        if (!user) return;
        const p = await getUserProfile(user.uid);
        setProfile(p);
        if (p?.companyId) {
          const c = await getCompany(p.companyId);
          setCompany(c);
        }
      } catch (e) {
        console.log('Settings load:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const onLogout = () => {
    Alert.alert(
      'Logout?',
      'Aap dubara login kar sakte hain.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            setLoggingOut(true);
            try {
              await logoutUser();
            } catch {
              Alert.alert('Error', 'Logout nahi ho saka.');
            } finally {
              setLoggingOut(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.hero}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(profile?.name || '?').charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.name}>{profile?.name || 'User'}</Text>
        <Text style={styles.email}>{profile?.email || auth.currentUser?.email}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Company</Text>
        <View style={styles.row}>
          <Ionicons name="business-outline" size={22} color={COLORS.accent} />
          <View style={styles.rowText}>
            <Text style={styles.rowLabel}>Dukaan / company</Text>
            <Text style={styles.rowValue}>{company?.name || '—'}</Text>
          </View>
        </View>
        {company?.inviteCode != null && company.inviteCode !== '' && (
          <View style={[styles.row, { marginTop: 12 }]}>
            <Ionicons name="key-outline" size={22} color={COLORS.accent} />
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>Invite code</Text>
              <Text style={styles.rowValueMono}>{String(company.inviteCode)}</Text>
            </View>
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>App</Text>
        <Text style={styles.muted}>Bahi Khaata — Firebase + Expo</Text>
      </View>

      <TouchableOpacity
        style={[styles.logout, loggingOut && { opacity: 0.6 }]}
        onPress={onLogout}
        disabled={loggingOut}
        activeOpacity={0.85}
      >
        {loggingOut ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <>
            <Ionicons name="log-out-outline" size={22} color={COLORS.white} />
            <Text style={styles.logoutText}>Logout</Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hero: {
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 28, fontWeight: '800', color: COLORS.primary },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginTop: 12 },
  email: { fontSize: 14, color: COLORS.subtext, marginTop: 4 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: { fontSize: 13, fontWeight: '700', color: COLORS.gray, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowText: { marginLeft: 12, flex: 1 },
  rowLabel: { fontSize: 12, color: COLORS.subtext, fontWeight: '600' },
  rowValue: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  rowValueMono: { fontSize: 18, fontWeight: '800', color: COLORS.primary, marginTop: 2, letterSpacing: 1 },
  muted: { fontSize: 14, color: COLORS.subtext, lineHeight: 20 },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: COLORS.danger,
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  logoutText: { color: COLORS.white, fontWeight: '800', fontSize: 16 },
});
