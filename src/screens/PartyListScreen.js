import { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, RefreshControl, ActivityIndicator,
  Animated, Alert, Modal, KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../firebase/config';
import { getUserProfile } from '../firebase/auth';
import { listenToParties, addParty, deleteParty } from '../firebase/parties';
import { partyDisplayName, partyDisplayEmoji } from '../utils/partyLabels';

const COLORS = {
  primary:      '#1B4332',
  accent:       '#40916C',
  light:        '#D8F3DC',
  white:        '#FFFFFF',
  gray:         '#6B7280',
  lightGray:    '#F3F4F6',
  border:       '#E5E7EB',
  danger:       '#DC2626',
  dangerLight:  '#FEF2F2',
  success:      '#16A34A',
  successLight: '#F0FDF4',
  warning:      '#D97706',
  warningLight: '#FFFBEB',
  text:         '#111827',
  subtext:      '#6B7280',
  background:   '#F9FAFB',
};

// ── Tab config (Firestore type vs UI name — see src/utils/partyLabels.js) ──
const TABS = [
  { key: 'tab_buy', label: 'Graahak', emoji: '🧑', desc: 'Jahan se maal khareedte hain', firestoreType: 'vyapaari' },
  { key: 'tab_sell', label: 'Vyapaari', emoji: '🏭', desc: 'Jinhe maal bechte hain', firestoreType: 'graahak' },
];

function firestoreTypeForTab(tabKey) {
  return TABS.find((t) => t.key === tabKey)?.firestoreType ?? 'vyapaari';
}

export default function PartyListScreen({ navigation }) {
  const [activeTab, setActiveTab]     = useState('tab_buy');
  const [parties, setParties]         = useState([]);
  const [filtered, setFiltered]       = useState([]);
  const [search, setSearch]           = useState('');
  const [companyId, setCompanyId]     = useState(null);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [sortBy, setSortBy]           = useState('name'); // 'name' | 'balance' | 'recent'

  const unsubRef = useRef(null);

  // ── Load company ID then listen to parties ───────────────
  useEffect(() => {
    (async () => {
      const user = auth.currentUser;
      const profile = await getUserProfile(user.uid);
      setCompanyId(profile.companyId);
    })();
  }, []);

  useEffect(() => {
    if (!companyId) return;
    subscribeParties();
    return () => unsubRef.current?.();
  }, [companyId, activeTab]);

  const subscribeParties = () => {
    setLoading(true);
    unsubRef.current?.(); // unsub previous
    unsubRef.current = listenToParties(companyId, firestoreTypeForTab(activeTab), (data) => {
      setParties(data);
      setLoading(false);
    });
  };

  // ── Filter + sort whenever parties/search/sort changes ───
  useEffect(() => {
    let result = [...parties];

    // Search filter
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.phone?.includes(q)
      );
    }

    // Sort
    if (sortBy === 'name') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'balance') {
      result.sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
    } else if (sortBy === 'recent') {
      result.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    }

    setFiltered(result);
  }, [parties, search, sortBy]);

  const onRefresh = () => {
    setRefreshing(true);
    subscribeParties();
    setTimeout(() => setRefreshing(false), 800);
  };

  // ── Summary stats for tab ────────────────────────────────
  const getStats = () => {
    const totalReceivable = parties.filter(p => p.balance > 0).reduce((s, p) => s + p.balance, 0);
    const totalPayable    = parties.filter(p => p.balance < 0).reduce((s, p) => s + Math.abs(p.balance), 0);
    const zeroPending     = parties.filter(p => p.balance === 0).length;
    return { totalReceivable, totalPayable, zeroPending };
  };

  const formatAmt = (n) => {
    if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
    if (n >= 1000)   return `₹${(n / 1000).toFixed(1)}K`;
    return `₹${Math.abs(n).toFixed(0)}`;
  };

  const stats = getStats();

  return (
    <View style={styles.container}>

      {/* ── Tab switcher ── */}
      <View style={styles.tabBar}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => { setActiveTab(tab.key); setSearch(''); }}
            activeOpacity={0.8}
          >
            <Text style={styles.tabEmoji}>{tab.emoji}</Text>
            <View>
              <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
                {tab.label}
              </Text>
              <Text style={styles.tabDesc}>{tab.desc}</Text>
            </View>
            {activeTab === tab.key && (
              <View style={styles.tabCount}>
                <Text style={styles.tabCountText}>{parties.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Stats strip ── */}
      <View style={styles.statsStrip}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Lena Hai</Text>
          <Text style={[styles.statAmt, { color: COLORS.success }]}>
            {formatAmt(stats.totalReceivable)}
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Dena Hai</Text>
          <Text style={[styles.statAmt, { color: COLORS.danger }]}>
            {formatAmt(stats.totalPayable)}
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Clear</Text>
          <Text style={[styles.statAmt, { color: COLORS.gray }]}>
            {stats.zeroPending}
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Total</Text>
          <Text style={[styles.statAmt, { color: COLORS.primary }]}>
            {parties.length}
          </Text>
        </View>
      </View>

      {/* ── Search + Sort ── */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.gray} />
          <TextInput
            style={styles.searchInput}
            placeholder={`${TABS.find((t) => t.key === activeTab)?.label ?? ''} dhundein...`}
            placeholderTextColor={COLORS.gray}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.gray} />
            </TouchableOpacity>
          )}
        </View>

        {/* Sort button */}
        <SortButton sortBy={sortBy} onSelect={setSortBy} />
      </View>

      {/* ── List ── */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Load ho raha hai...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        >
          {filtered.length === 0 ? (
            <EmptyState
              search={search}
              type={firestoreTypeForTab(activeTab)}
              onAdd={() => setShowAddModal(true)}
            />
          ) : (
            filtered.map((party, i) => (
              <PartyCard
                key={party.id}
                party={party}
                formatAmt={formatAmt}
                onPress={() => navigation.navigate('Ledger', {
                  partyId: party.id,
                  partyName: party.name,
                  partyType: party.type,
                })}
                onDelete={() => handleDelete(party)}
              />
            ))
          )}
          <View style={{ height: 100 }} />
        </ScrollView>
      )}

      {/* ── FAB: Add party ── */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowAddModal(true)}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>

      {/* ── Add Party Modal ── */}
      <AddPartyModal
        visible={showAddModal}
        type={firestoreTypeForTab(activeTab)}
        companyId={companyId}
        onClose={() => setShowAddModal(false)}
      />

    </View>
  );

  // ── Delete handler ─────────────────────────────────────
  async function handleDelete(party) {
    Alert.alert(
      'Party Hatayein?',
      `"${party.name}" ko hatana chahte hain? Yeh action wapas nahi hoga.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Hatayein',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteParty(party.id);
            } catch {
              Alert.alert('Error', 'Delete nahi ho saka. Dobara try karein.');
            }
          }
        }
      ]
    );
  }
}

// ── Party Card ───────────────────────────────────────────
function PartyCard({ party, formatAmt, onPress, onDelete }) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const onPressIn = () => Animated.spring(scaleAnim, {
    toValue: 0.97, useNativeDriver: true, speed: 50
  }).start();

  const onPressOut = () => Animated.spring(scaleAnim, {
    toValue: 1, useNativeDriver: true, speed: 50
  }).start();

  const isPositive = party.balance >= 0;
  const initial = party.name.charAt(0).toUpperCase();

  return (
    <Animated.View style={[styles.partyCard, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        style={styles.partyCardInner}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onLongPress={onDelete}
        delayLongPress={500}
        activeOpacity={1}
      >
        {/* Avatar */}
        <View style={[styles.avatar, {
          backgroundColor: isPositive ? COLORS.successLight : COLORS.dangerLight
        }]}>
          <Text style={[styles.avatarText, {
            color: isPositive ? COLORS.success : COLORS.danger
          }]}>
            {initial}
          </Text>
        </View>

        {/* Info */}
        <View style={styles.partyInfo}>
          <Text style={styles.partyName} numberOfLines={1}>{party.name}</Text>
          {party.phone ? (
            <View style={styles.phoneRow}>
              <Ionicons name="call-outline" size={11} color={COLORS.gray} />
              <Text style={styles.partyPhone}>{party.phone}</Text>
            </View>
          ) : (
            <Text style={styles.partyPhone}>Phone nahi diya</Text>
          )}
        </View>

        {/* Balance */}
        <View style={styles.balanceBox}>
          <Text style={[
            styles.balanceAmt,
            { color: isPositive ? COLORS.success : party.balance === 0 ? COLORS.gray : COLORS.danger }
          ]}>
            {party.balance === 0
              ? '₹0'
              : `${isPositive ? '+' : '-'}${formatAmt(Math.abs(party.balance))}`
            }
          </Text>
          <View style={[
            styles.balancePill,
            {
              backgroundColor:
                party.balance === 0 ? COLORS.lightGray :
                isPositive ? COLORS.successLight : COLORS.dangerLight
            }
          ]}>
            <Text style={[
              styles.balancePillText,
              {
                color:
                  party.balance === 0 ? COLORS.gray :
                  isPositive ? COLORS.success : COLORS.danger
              }
            ]}>
              {party.balance === 0 ? 'Clear' : isPositive ? 'Lena Hai' : 'Dena Hai'}
            </Text>
          </View>
        </View>

        <Ionicons name="chevron-forward" size={16} color={COLORS.gray} />
      </TouchableOpacity>
    </Animated.View>
  );
}

// ── Sort Button + Dropdown ───────────────────────────────
function SortButton({ sortBy, onSelect }) {
  const [open, setOpen] = useState(false);
  const options = [
    { key: 'name',    label: 'Naam se',    icon: 'text-outline' },
    { key: 'balance', label: 'Balance se', icon: 'bar-chart-outline' },
    { key: 'recent',  label: 'Naya pehle', icon: 'time-outline' },
  ];
  const current = options.find(o => o.key === sortBy);

  return (
    <View style={{ position: 'relative' }}>
      <TouchableOpacity
        style={styles.sortBtn}
        onPress={() => setOpen(!open)}
        activeOpacity={0.8}
      >
        <Ionicons name="funnel-outline" size={16} color={COLORS.primary} />
        <Text style={styles.sortBtnText}>{current.label}</Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={14}
          color={COLORS.primary}
        />
      </TouchableOpacity>

      {open && (
        <View style={styles.sortDropdown}>
          {options.map(opt => (
            <TouchableOpacity
              key={opt.key}
              style={[styles.sortOption, sortBy === opt.key && styles.sortOptionActive]}
              onPress={() => { onSelect(opt.key); setOpen(false); }}
            >
              <Ionicons
                name={opt.icon}
                size={15}
                color={sortBy === opt.key ? COLORS.primary : COLORS.gray}
              />
              <Text style={[
                styles.sortOptionText,
                sortBy === opt.key && styles.sortOptionTextActive
              ]}>
                {opt.label}
              </Text>
              {sortBy === opt.key && (
                <Ionicons name="checkmark" size={15} color={COLORS.primary} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

// ── Add Party Modal ──────────────────────────────────────
function AddPartyModal({ visible, type, companyId, onClose }) {
  const [name, setName]     = useState('');
  const [phone, setPhone]   = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const typeLabel = partyDisplayName(type);

  const validate = () => {
    const e = {};
    if (!name.trim())       e.name = 'Naam daalne';
    else if (name.length < 2) e.name = 'Naam bahut chhota hai';
    if (phone && !/^[6-9]\d{9}$/.test(phone))
      e.phone = 'Sahi 10-digit number daalne';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleAdd = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await addParty(companyId, name.trim(), type, phone.trim());
      setName(''); setPhone(''); setErrors({});
      onClose();
    } catch {
      Alert.alert('Error', 'Party add nahi ho saki. Dobara try karein.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setName(''); setPhone(''); setErrors({});
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={handleClose}
        />

        <View style={styles.modalSheet}>
          {/* Handle */}
          <View style={styles.modalHandle} />

          {/* Header */}
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>
                Naya {typeLabel} Jodein
              </Text>
              <Text style={styles.modalSubtitle}>
                {type === 'vyapaari'
                  ? 'Jis se maal / commission khareedte hain, uska detail'
                  : 'Jin vyapaari ko maal bechte hain, unka detail'}
              </Text>
            </View>
            <TouchableOpacity onPress={handleClose} style={styles.modalCloseBtn}>
              <Ionicons name="close" size={22} color={COLORS.gray} />
            </TouchableOpacity>
          </View>

          {/* Name field */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{typeLabel} ka Naam *</Text>
            <View style={[styles.inputBox, errors.name && styles.inputError]}>
              <Ionicons name="person-outline" size={18} color={COLORS.gray} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={type === 'vyapaari' ? 'Jaise: Ramu Kisan / Mandi party' : 'Jaise: Sharma Commission'}
                placeholderTextColor={COLORS.gray}
                value={name}
                onChangeText={t => { setName(t); setErrors(e => ({ ...e, name: '' })); }}
                autoCapitalize="words"
                autoFocus
              />
            </View>
            {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
          </View>

          {/* Phone field */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Phone Number (Optional)</Text>
            <View style={[styles.inputBox, errors.phone && styles.inputError]}>
              <Ionicons name="call-outline" size={18} color={COLORS.gray} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="9876543210"
                placeholderTextColor={COLORS.gray}
                value={phone}
                onChangeText={t => { setPhone(t); setErrors(e => ({ ...e, phone: '' })); }}
                keyboardType="phone-pad"
                maxLength={10}
              />
            </View>
            {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
          </View>

          {/* Add button */}
          <TouchableOpacity
            style={[styles.addBtn, loading && styles.addBtnDisabled]}
            onPress={handleAdd}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color={COLORS.white} size="small" />
              : <>
                  <Ionicons name="person-add-outline" size={20} color={COLORS.white} />
                  <Text style={styles.addBtnText}>{typeLabel} Jodein</Text>
                </>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Empty State ──────────────────────────────────────────
function EmptyState({ search, type, onAdd }) {
  const typeLabel = partyDisplayName(type);

  if (search) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyIcon}>🔍</Text>
        <Text style={styles.emptyTitle}>Koi nahi mila</Text>
        <Text style={styles.emptySub}>
          "{search}" ke naam se koi {typeLabel} nahi mila
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyIcon}>
        {partyDisplayEmoji(type)}
      </Text>
      <Text style={styles.emptyTitle}>Koi {typeLabel} nahi hai abhi</Text>
      <Text style={styles.emptySub}>
        Pehla {typeLabel} jodein aur hisaab shuru karein
      </Text>
      <TouchableOpacity style={styles.emptyBtn} onPress={onAdd}>
        <Ionicons name="add" size={18} color={COLORS.white} />
        <Text style={styles.emptyBtnText}>{typeLabel} Jodein</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── Styles ───────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // Tabs
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: COLORS.primary,
  },
  tabEmoji: {
    fontSize: 20,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.gray,
  },
  tabLabelActive: {
    color: COLORS.primary,
  },
  tabDesc: {
    fontSize: 10,
    color: COLORS.gray,
    marginTop: 1,
  },
  tabCount: {
    marginLeft: 'auto',
    backgroundColor: COLORS.light,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tabCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },

  // Stats strip
  statsStrip: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statLabel: {
    fontSize: 10,
    color: COLORS.subtext,
    fontWeight: '500',
  },
  statAmt: {
    fontSize: 14,
    fontWeight: '800',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
  },

  // Search row
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
  },
  sortBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  sortDropdown: {
    position: 'absolute',
    top: 48,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 100,
    minWidth: 150,
    overflow: 'hidden',
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  sortOptionActive: {
    backgroundColor: COLORS.light,
  },
  sortOptionText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '500',
  },
  sortOptionTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },

  // List
  list: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.subtext,
  },

  // Party card
  partyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
    overflow: 'hidden',
  },
  partyCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
  },
  partyInfo: {
    flex: 1,
    gap: 4,
  },
  partyName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  partyPhone: {
    fontSize: 12,
    color: COLORS.subtext,
  },
  balanceBox: {
    alignItems: 'flex-end',
    gap: 4,
  },
  balanceAmt: {
    fontSize: 15,
    fontWeight: '800',
  },
  balancePill: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  balancePillText: {
    fontSize: 10,
    fontWeight: '700',
  },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 10,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 20,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    color: COLORS.subtext,
    maxWidth: '80%',
  },
  modalCloseBtn: {
    padding: 4,
  },

  // Form inside modal
  fieldGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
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
    backgroundColor: COLORS.dangerLight,
  },
  inputIcon: { marginRight: 8 },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.danger,
    marginTop: 4,
    marginLeft: 4,
  },
  addBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  addBtnDisabled: { opacity: 0.6 },
  addBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },

  // Empty state
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyIcon: { fontSize: 48, marginBottom: 8 },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.subtext,
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 20,
    marginBottom: 8,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginTop: 8,
  },
  emptyBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
});