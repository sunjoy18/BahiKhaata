import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, KeyboardAvoidingView,
  Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { createCompany, joinCompany } from '../firebase/company';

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
  yellow: '#FEF3C7',
  yellowText: '#92400E',
};

export default function CompanyScreen({ onProfileRefresh }) {
  const [tab, setTab] = useState('create'); // 'create' | 'join'
  const [companyName, setCompanyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [createdInfo, setCreatedInfo] = useState(null); // show invite code after creation

  // ── Create Company ───────────────────────────────────────
  const handleCreate = async () => {
    if (!companyName.trim()) {
      setErrors({ companyName: 'Dukaan ka naam daalne' });
      return;
    }
    if (companyName.trim().length < 2) {
      setErrors({ companyName: 'Naam thoda lamba chahiye' });
      return;
    }
    setLoading(true);
    try {
      const result = await createCompany(companyName.trim());
      setCreatedInfo(result); // show success + invite code
    } catch (error) {
      Alert.alert('Error', 'Kuch problem aayi. Dobara try karein.');
    } finally {
      setLoading(false);
    }
  };

  // ── Join Company ─────────────────────────────────────────
  const handleJoin = async () => {
    if (!inviteCode.trim()) {
      setErrors({ inviteCode: 'Invite code daalne' });
      return;
    }
    if (inviteCode.trim().length !== 6) {
      setErrors({ inviteCode: 'Code 6 characters ka hona chahiye' });
      return;
    }
    setLoading(true);
    try {
      await joinCompany(inviteCode.trim().toUpperCase());
      await onProfileRefresh?.();
    } catch (error) {
      if (error.message === 'Invalid invite code') {
        setErrors({ inviteCode: 'Yeh code sahi nahi hai. Dobara check karein.' });
      } else {
        Alert.alert('Error', 'Kuch problem aayi. Dobara try karein.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ── After company created — show invite code ─────────────
  if (createdInfo) {
    return (
      <SuccessView
        companyName={companyName.trim()}
        inviteCode={createdInfo.inviteCode}
        onContinue={async () => {
          try {
            await onProfileRefresh?.();
          } catch (e) {
            Alert.alert('Error', 'Profile load nahi hua. Internet check karke dubara dabayein.');
          }
        }}
      />
    );
  }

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
          <View style={styles.logoBox}>
            <Text style={styles.logoIcon}>🏪</Text>
          </View>
          <Text style={styles.title}>Apni Dukaan Setup Karein</Text>
          <Text style={styles.subtitle}>
            Naya account banaayein ya kisi ka invite code use karein
          </Text>
        </View>

        {/* ── Tab Switcher ── */}
        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'create' && styles.tabBtnActive]}
            onPress={() => { setTab('create'); setErrors({}); }}
            activeOpacity={0.8}
          >
            <Ionicons
              name="add-circle-outline"
              size={18}
              color={tab === 'create' ? COLORS.white : COLORS.primary}
            />
            <Text style={[styles.tabText, tab === 'create' && styles.tabTextActive]}>
              Nayi Dukaan
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, tab === 'join' && styles.tabBtnActive]}
            onPress={() => { setTab('join'); setErrors({}); }}
            activeOpacity={0.8}
          >
            <Ionicons
              name="enter-outline"
              size={18}
              color={tab === 'join' ? COLORS.white : COLORS.primary}
            />
            <Text style={[styles.tabText, tab === 'join' && styles.tabTextActive]}>
              Dukaan Join Karein
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Create Form ── */}
        {tab === 'create' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Nayi Dukaan Banaayein</Text>
            <Text style={styles.cardSubtitle}>
              Apni dukaan ya business ka naam daalne
            </Text>

            {/* Info box */}
            <View style={styles.infoBox}>
              <Ionicons name="information-circle-outline" size={18} color={COLORS.accent} />
              <Text style={styles.infoText}>
                Account banane ke baad ek invite code milega. Usse share karke apne
                partner ya staff ko jod sakte hain.
              </Text>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Dukaan / Business ka Naam</Text>
              <View style={[styles.inputBox, errors.companyName && styles.inputError]}>
                <Ionicons name="storefront-outline" size={18} color={COLORS.gray} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Jaise: Sharma General Store"
                  placeholderTextColor={COLORS.gray}
                  value={companyName}
                  onChangeText={(t) => {
                    setCompanyName(t);
                    setErrors({});
                  }}
                  autoCapitalize="words"
                  autoCorrect={false}
                  maxLength={50}
                />
              </View>
              {errors.companyName
                ? <Text style={styles.errorText}>{errors.companyName}</Text>
                : <Text style={styles.hintText}>{companyName.length}/50</Text>
              }
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
              onPress={handleCreate}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading
                ? <ActivityIndicator color={COLORS.white} size="small" />
                : <>
                    <Ionicons name="add-circle-outline" size={20} color={COLORS.white} />
                    <Text style={styles.primaryBtnText}>Dukaan Banaayein</Text>
                  </>
              }
            </TouchableOpacity>
          </View>
        )}

        {/* ── Join Form ── */}
        {tab === 'join' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Dukaan Join Karein</Text>
            <Text style={styles.cardSubtitle}>
              Apne malik ya partner se invite code lo
            </Text>

            {/* Warning box */}
            <View style={styles.warningBox}>
              <Ionicons name="warning-outline" size={18} color={COLORS.yellowText} />
              <Text style={styles.warningText}>
                Sirf trusted person ka code use karein. Join karne par unhe aapka
                poora hisaab dikhega.
              </Text>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Invite Code</Text>
              <View style={[styles.inputBox, styles.codeInputBox, errors.inviteCode && styles.inputError]}>
                <Ionicons name="key-outline" size={18} color={COLORS.gray} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, styles.codeInput]}
                  placeholder="ABC123"
                  placeholderTextColor={COLORS.gray}
                  value={inviteCode}
                  onChangeText={(t) => {
                    setInviteCode(t.toUpperCase());
                    setErrors({});
                  }}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={6}
                />
              </View>
              {errors.inviteCode
                ? <Text style={styles.errorText}>{errors.inviteCode}</Text>
                : <Text style={styles.hintText}>6-character code, jaise: XY7K2M</Text>
              }
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
              onPress={handleJoin}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading
                ? <ActivityIndicator color={COLORS.white} size="small" />
                : <>
                    <Ionicons name="enter-outline" size={20} color={COLORS.white} />
                    <Text style={styles.primaryBtnText}>Join Karein</Text>
                  </>
              }
            </TouchableOpacity>
          </View>
        )}

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Success screen after company created ─────────────────
function SuccessView({ companyName, inviteCode, onContinue }) {
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState(false);
  const [continuing, setContinuing] = useState(false);

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      Alert.alert('Copy', 'Clipboard use nahi ho saka. Code manually likh lein.');
    }
  };

  const handleContinue = async () => {
    setContinuing(true);
    try {
      await onContinue();
    } finally {
      setContinuing(false);
    }
  };

  return (
    <View style={[successStyles.container, { paddingTop: insets.top + 12 }]}>
      <ScrollView
        contentContainerStyle={successStyles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={successStyles.heroRing}>
          <View style={successStyles.heroInner}>
            <Ionicons name="checkmark" size={44} color={COLORS.white} />
          </View>
        </View>

        <Text style={successStyles.heading}>Dukaan tayyar hai</Text>
        <Text style={successStyles.subheading}>
          <Text style={successStyles.bold}>{companyName}</Text>
          {'\n'}Firebase par save ho chuka hai. Neeche invite code share karein.
        </Text>

        <View style={successStyles.companyPill}>
          <Ionicons name="storefront" size={18} color={COLORS.primary} />
          <Text style={successStyles.companyPillText} numberOfLines={1}>{companyName}</Text>
        </View>

        <View style={successStyles.codeCard}>
          <Text style={successStyles.codeLabel}>Invite code</Text>
          <Text style={successStyles.codeValue} selectable>
            {inviteCode}
          </Text>
          <Text style={successStyles.codeHint}>
            Staff / partner ko yeh code bhejein — woh &quot;Dukaan Join Karein&quot; wale tab se join kar sakte hain.
          </Text>

          <TouchableOpacity
            style={[successStyles.copyBtn, copied && successStyles.copyBtnDone]}
            onPress={handleCopy}
            activeOpacity={0.85}
          >
            <Ionicons
              name={copied ? 'checkmark-outline' : 'copy-outline'}
              size={18}
              color={copied ? COLORS.white : COLORS.primary}
            />
            <Text style={[successStyles.copyBtnText, copied && successStyles.copyBtnTextDone]}>
              {copied ? 'Clipboard mein copy ho gaya' : 'Code copy karein'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={successStyles.tipsBox}>
          <Text style={successStyles.tipsTitle}>Ab aap yeh kar sakte hain</Text>
          {[
            'Graahak (khareedi) aur Vyapaari (bikri) parties jodein',
            'Maal / items ki list banayein',
            'Bikri aur khareedi ki entries likhein',
          ].map((tip, i) => (
            <View key={i} style={successStyles.tipRow}>
              <View style={successStyles.tipDot}>
                <Text style={successStyles.tipNum}>{i + 1}</Text>
              </View>
              <Text style={successStyles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[successStyles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <TouchableOpacity
          style={[successStyles.continueBtn, continuing && successStyles.continueBtnDisabled]}
          onPress={handleContinue}
          disabled={continuing}
          activeOpacity={0.88}
        >
          {continuing ? (
            <ActivityIndicator color={COLORS.primary} />
          ) : (
            <>
              <Text style={successStyles.continueBtnText}>Hisaab kholen</Text>
              <Ionicons name="arrow-forward" size={20} color={COLORS.primary} />
            </>
          )}
        </TouchableOpacity>
        <Text style={successStyles.footerHint}>
          Is button se aap seedhe home dashboard par jayenge
        </Text>
      </View>
    </View>
  );
}

// ── Main styles ──────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 48,
  },

  // Header
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  logoIcon: { fontSize: 36 },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.white,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.65)',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
    paddingHorizontal: 12,
  },

  // Tabs
  tabRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
    opacity: 0.75,
  },
  tabTextActive: {
    opacity: 1,
    color: COLORS.white,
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
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: COLORS.subtext,
    marginBottom: 16,
  },

  // Info / Warning boxes
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.accent,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: '#065F46',
    lineHeight: 18,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.yellow,
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.yellowText,
    lineHeight: 18,
  },

  // Form
  fieldGroup: { marginBottom: 16 },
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
  codeInputBox: {
    height: 56,
  },
  inputError: {
    borderColor: COLORS.danger,
    backgroundColor: '#FEF2F2',
  },
  inputIcon: { marginRight: 8 },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
  },
  codeInput: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 6,
    color: COLORS.primary,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.danger,
    marginTop: 4,
    marginLeft: 4,
  },
  hintText: {
    fontSize: 11,
    color: COLORS.subtext,
    marginTop: 4,
    marginLeft: 4,
  },

  // Button
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

// ── Success view styles ───────────────────────────────────
const successStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 24,
    alignItems: 'center',
  },
  heroRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  heroInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.white,
    marginBottom: 10,
    textAlign: 'center',
  },
  subheading: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.82)',
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  bold: {
    fontWeight: '800',
    color: COLORS.white,
  },
  companyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'center',
    maxWidth: '100%',
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    marginBottom: 20,
  },
  companyPillText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
    flexShrink: 1,
  },

  codeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 22,
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  codeLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.subtext,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  codeValue: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 6,
    marginBottom: 10,
  },
  codeHint: {
    fontSize: 13,
    color: COLORS.subtext,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 22,
    width: '100%',
  },
  copyBtnDone: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  copyBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  copyBtnTextDone: {
    color: COLORS.white,
  },

  tipsBox: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    padding: 18,
    width: '100%',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  tipsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.white,
    marginBottom: 12,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  tipDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipNum: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.white,
  },
  tipText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    flex: 1,
    lineHeight: 20,
  },

  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.15)',
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    paddingVertical: 16,
    borderRadius: 14,
  },
  continueBtnDisabled: {
    opacity: 0.65,
  },
  continueBtnText: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.primary,
  },
  footerHint: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 17,
  },
});