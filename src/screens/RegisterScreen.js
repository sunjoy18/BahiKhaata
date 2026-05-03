import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView,
  Platform, ScrollView, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { registerUser } from '../firebase/auth';

const COLORS = {
  primary: '#1B4332',
  accent: '#40916C',
  light: '#D8F3DC',
  white: '#FFFFFF',
  gray: '#6B7280',
  lightGray: '#F3F4F6',
  border: '#E5E7EB',
  danger: '#DC2626',
  success: '#16A34A',
  text: '#111827',
  subtext: '#6B7280',
};

// ── Main styles (before RegisterInputField so it can use `styles`) ──
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },

  // Header
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  backBtn: {
    position: 'absolute',
    left: 0,
    top: 0,
    padding: 4,
  },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoIcon: {
    fontSize: 32,
  },
  appName: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    marginTop: 5,
    fontStyle: 'italic',
  },

  // Card
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: COLORS.subtext,
    marginBottom: 24,
  },

  // Form
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.lightGray,
    paddingHorizontal: 12,
    height: 50,
  },
  inputError: {
    borderColor: COLORS.danger,
    backgroundColor: '#FEF2F2',
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
  },
  eyeBtn: {
    padding: 4,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.danger,
    marginTop: 4,
    marginLeft: 4,
  },

  // Button
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryBtnDisabled: {
    opacity: 0.6,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  // Footer
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
  },
  footerText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 14,
  },
  footerLink: {
    color: COLORS.light,
    fontSize: 14,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});

// Module-level component: inner components remount every parent render and drop keyboard focus
function RegisterInputField({
  label, placeholder, icon,
  keyboardType = 'default', secure = false,
  showToggle = false, toggleState, onToggle,
  autoCapitalize = 'words',
  value,
  error,
  onChangeText,
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputBox, error ? styles.inputError : null]}>
        <Ionicons name={icon} size={18} color={COLORS.gray} style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={COLORS.gray}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          secureTextEntry={secure && !toggleState}
        />
        {showToggle && (
          <TouchableOpacity onPress={onToggle} style={styles.eyeBtn}>
            <Ionicons
              name={toggleState ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color={COLORS.gray}
            />
          </TouchableOpacity>
        )}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

export default function RegisterScreen({ navigation }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const updateForm = (key, value) => {
    setForm(f => ({ ...f, [key]: value }));
    setErrors(e => ({ ...e, [key]: '' }));
  };

  // ── Validation ───────────────────────────────────────────
  const validate = () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = 'Apna naam daalne';
    else if (form.name.trim().length < 2) newErrors.name = 'Naam bahut chhota hai';

    if (!form.email.trim()) newErrors.email = 'Email daalne';
    else if (!/\S+@\S+\.\S+/.test(form.email)) newErrors.email = 'Sahi email daalne';

    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone))
      newErrors.phone = 'Sahi 10-digit phone number daalne';

    if (!form.password) newErrors.password = 'Password daalne';
    else if (form.password.length < 6) newErrors.password = 'Password kam se kam 6 characters';

    if (!form.confirmPassword) newErrors.confirmPassword = 'Password dobara daalne';
    else if (form.password !== form.confirmPassword) newErrors.confirmPassword = 'Dono password match nahi kar rahe';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ── Register handler ─────────────────────────────────────
  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await registerUser(
        form.name.trim(),
        form.email.trim().toLowerCase(),
        form.password,
        form.phone.trim()
      );
      // AppNavigator will auto-navigate to CompanyScreen
    } catch (error) {
      const msg = getFirebaseError(error.code);
      Alert.alert('Registration Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  // ── Firebase error messages ──────────────────────────────
  const getFirebaseError = (code) => {
    switch (code) {
      case 'auth/email-already-in-use': return 'Yeh email pehle se registered hai. Login karein.';
      case 'auth/invalid-email': return 'Email sahi nahi hai.';
      case 'auth/weak-password': return 'Password zyada strong banana padega.';
      case 'auth/network-request-failed': return 'Internet connection check karein.';
      default: return 'Kuch problem aayi. Dobara try karein.';
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.logoBox}>
            <Text style={styles.logoIcon}>📒</Text>
          </View>
          <Text style={styles.appName}>Naya Account</Text>
          <Text style={styles.tagline}>Aaj se shuru karein apna hisaab</Text>
        </View>

        {/* ── Form Card ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Register Karein</Text>
          <Text style={styles.cardSubtitle}>Apni details bharein</Text>

          <RegisterInputField
            label="Pura Naam"
            placeholder="Ramesh Kumar"
            icon="person-outline"
            autoCapitalize="words"
            value={form.name}
            error={errors.name}
            onChangeText={(t) => updateForm('name', t)}
          />

          <RegisterInputField
            label="Email"
            placeholder="aapka@email.com"
            icon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
            value={form.email}
            error={errors.email}
            onChangeText={(t) => updateForm('email', t)}
          />

          <RegisterInputField
            label="Phone Number (Optional)"
            placeholder="9876543210"
            icon="call-outline"
            keyboardType="phone-pad"
            autoCapitalize="none"
            value={form.phone}
            error={errors.phone}
            onChangeText={(t) => updateForm('phone', t)}
          />

          <RegisterInputField
            label="Password"
            placeholder="Apna password banayein"
            icon="lock-closed-outline"
            secure={true}
            showToggle={true}
            toggleState={showPassword}
            onToggle={() => setShowPassword(!showPassword)}
            autoCapitalize="none"
            value={form.password}
            error={errors.password}
            onChangeText={(t) => updateForm('password', t)}
          />

          <RegisterInputField
            label="Password Dobara Daalne"
            placeholder="Password confirm karein"
            icon="shield-checkmark-outline"
            secure={true}
            showToggle={true}
            toggleState={showConfirm}
            onToggle={() => setShowConfirm(!showConfirm)}
            autoCapitalize="none"
            value={form.confirmPassword}
            error={errors.confirmPassword}
            onChangeText={(t) => updateForm('confirmPassword', t)}
          />

          {/* Password strength hint */}
          {form.password.length > 0 && (
            <PasswordStrength password={form.password} />
          )}

          {/* Register Button */}
          <TouchableOpacity
            style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color={COLORS.white} size="small" />
              : <Text style={styles.primaryBtnText}>Account Banayein</Text>
            }
          </TouchableOpacity>

        </View>

        {/* ── Login link ── */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Pehle se account hai? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footerLink}>Login Karein</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Password strength indicator ──────────────────────────
function PasswordStrength({ password }) {
  const getStrength = () => {
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };

  const score = getStrength();
  const levels = [
    { label: 'Bahut Kamzor', color: '#DC2626' },
    { label: 'Kamzor', color: '#F97316' },
    { label: 'Theek Hai', color: '#EAB308' },
    { label: 'Acha', color: '#22C55E' },
    { label: 'Bahut Acha', color: '#16A34A' },
  ];
  const level = levels[Math.min(score, 4)];

  return (
    <View style={strengthStyles.container}>
      <View style={strengthStyles.bars}>
        {[0, 1, 2, 3, 4].map(i => (
          <View
            key={i}
            style={[
              strengthStyles.bar,
              { backgroundColor: i < score ? level.color : '#E5E7EB' }
            ]}
          />
        ))}
      </View>
      <Text style={[strengthStyles.label, { color: level.color }]}>
        {level.label}
      </Text>
    </View>
  );
}

const strengthStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  bars: {
    flexDirection: 'row',
    gap: 4,
    flex: 1,
  },
  bar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    minWidth: 80,
    textAlign: 'right',
  },
});