import { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, RefreshControl, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '../firebase/config';
import { getUserProfile } from '../firebase/auth';
import { getCompany } from '../firebase/company';
import {
  collection, query, where, onSnapshot,
  orderBy, limit
} from 'firebase/firestore';
import { COLLECTIONS } from '../firebase/collections';
import { partyDisplayName, partyDisplayEmoji } from '../utils/partyLabels';

const COLORS = {
  primary: '#1B4332',
  accent: '#40916C',
  light: '#D8F3DC',
  white: '#FFFFFF',
  gray: '#6B7280',
  lightGray: '#F3F4F6',
  border: '#E5E7EB',
  danger: '#DC2626',
  dangerLight: '#FEF2F2',
  success: '#16A34A',
  successLight: '#F0FDF4',
  warning: '#D97706',
  warningLight: '#FFFBEB',
  text: '#111827',
  subtext: '#6B7280',
  background: '#F9FAFB',
};

export default function HomeScreen({ navigation }) {
  const [profile, setProfile]         = useState(null);
  const [company, setCompany]         = useState(null);
  const [summary, setSummary]         = useState({
    totalReceivable: 0,   // parties who owe us (positive balance)
    totalPayable: 0,      // parties we owe (negative balance)
    todaySales: 0,
    todayPurchases: 0,
    totalParties: 0,
  });
  const [recentTxns, setRecentTxns]   = useState([]);
  const [topParties, setTopParties]   = useState([]);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);

  // ── Load profile + company ───────────────────────────────
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const user = auth.currentUser;
      const userProfile = await getUserProfile(user.uid);
      setProfile(userProfile);

      if (userProfile?.companyId) {
        const companyData = await getCompany(userProfile.companyId);
        setCompany(companyData);
        setupListeners(userProfile.companyId);
      }
    } catch (e) {
      console.log('HomeScreen load error:', e);
    } finally {
      setLoading(false);
    }
  };

  // ── Real-time listeners ──────────────────────────────────
  const setupListeners = (companyId) => {
    // Parties listener → calculate receivable/payable
    const partiesQ = query(
      collection(db, COLLECTIONS.PARTIES),
      where('companyId', '==', companyId)
    );
    const unsubParties = onSnapshot(partiesQ, (snap) => {
      const parties = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      let receivable = 0;
      let payable = 0;

      parties.forEach(p => {
        if (p.balance > 0) receivable += p.balance;
        else if (p.balance < 0) payable += Math.abs(p.balance);
      });

      // Top parties by absolute balance
      const sorted = [...parties]
        .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance))
        .slice(0, 4);
      setTopParties(sorted);

      setSummary(s => ({
        ...s,
        totalReceivable: receivable,
        totalPayable: payable,
        totalParties: parties.length,
      }));
    });

    // Recent transactions listener
    const txnQ = query(
      collection(db, COLLECTIONS.TRANSACTIONS),
      where('companyId', '==', companyId),
      orderBy('createdAt', 'desc'),
      limit(8)
    );
    const unsubTxns = onSnapshot(txnQ, (snap) => {
      const txns = snap.docs.map(d => ({ id: d.id, ...d.data() }));

      // Today's totals
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let todaySales = 0;
      let todayPurchases = 0;

      txns.forEach(t => {
        const txDate = t.createdAt?.toDate?.() || new Date();
        if (txDate >= today) {
          if (t.type === 'sale') todaySales += t.totalAmount;
          if (t.type === 'purchase') todayPurchases += t.totalAmount;
        }
      });

      setRecentTxns(txns);
      setSummary(s => ({ ...s, todaySales, todayPurchases }));
    });

    return () => { unsubParties(); unsubTxns(); };
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // ── Formatters ───────────────────────────────────────────
  const formatAmount = (amt) => {
    if (amt >= 100000) return `₹${(amt / 100000).toFixed(1)}L`;
    if (amt >= 1000)   return `₹${(amt / 1000).toFixed(1)}K`;
    return `₹${amt.toFixed(0)}`;
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate?.() || new Date();
    const now = new Date();
    const diff = now - date;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 1)    return 'Abhi';
    if (mins < 60)   return `${mins} min pehle`;
    if (hours < 24)  return `${hours} ghante pehle`;
    if (days === 1)  return 'Kal';
    return `${days} din pehle`;
  };

  const getTxnLabel = (type) => ({
    sale:        { label: 'Bikri',    color: COLORS.success, bg: COLORS.successLight, icon: 'arrow-up-circle' },
    purchase:    { label: 'Khareedi',  color: COLORS.danger,  bg: COLORS.dangerLight,  icon: 'arrow-down-circle' },
    payment_in:  { label: 'Paisa aya', color: COLORS.success, bg: COLORS.successLight, icon: 'cash' },
    payment_out: { label: 'Paisa diya', color: COLORS.danger,  bg: COLORS.dangerLight,  icon: 'cash-outline' },
  }[type] || { label: type, color: COLORS.gray, bg: COLORS.lightGray, icon: 'receipt-outline' });

  if (loading) {
    return (
      <View style={styles.loadingBox}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Load ho raha hai...</Text>
      </View>
    );
  }

  const netBalance = summary.totalReceivable - summary.totalPayable;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scroll}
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

      {/* ── Greeting Banner ── */}
      <View style={styles.banner}>
        <View>
          <Text style={styles.bannerGreeting}>
            Namaste, {profile?.name?.split(' ')[0] || 'Sathi'} 👋
          </Text>
          <Text style={styles.bannerCompany}>
            <Ionicons name="storefront-outline" size={13} color="rgba(255,255,255,0.75)" />
            {'  '}{company?.name || 'Aapki Dukaan'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.bannerIconBtn}
          onPress={() => navigation.navigate('Settings')}
        >
          <Ionicons name="settings-outline" size={22} color="rgba(255,255,255,0.85)" />
        </TouchableOpacity>
      </View>

      {/* ── Net Balance Hero Card ── */}
      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>Total balance</Text>
        <Text style={[
          styles.heroAmount,
          { color: netBalance >= 0 ? COLORS.success : COLORS.danger }
        ]}>
          {netBalance >= 0 ? '+' : ''}{formatAmount(netBalance)}
        </Text>
        <Text style={styles.heroSub}>
          {netBalance >= 0
            ? 'Log aapke paas paisa denge'
            : 'Aapko log paisa dena hai'}
        </Text>

        <View style={styles.heroRow}>
          {/* Receivable */}
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: COLORS.successLight }]}>
              <Ionicons name="arrow-down" size={14} color={COLORS.success} />
            </View>
            <View>
              <Text style={styles.heroStatLabel}>Lena Hai</Text>
              <Text style={[styles.heroStatAmt, { color: COLORS.success }]}>
                {formatAmount(summary.totalReceivable)}
              </Text>
            </View>
          </View>

          <View style={styles.heroDivider} />

          {/* Payable */}
          <View style={styles.heroStat}>
            <View style={[styles.heroStatDot, { backgroundColor: COLORS.dangerLight }]}>
              <Ionicons name="arrow-up" size={14} color={COLORS.danger} />
            </View>
            <View>
              <Text style={styles.heroStatLabel}>Dena Hai</Text>
              <Text style={[styles.heroStatAmt, { color: COLORS.danger }]}>
                {formatAmount(summary.totalPayable)}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* ── Today's Summary ── */}
      <Text style={styles.sectionTitle}>Aaj Ka Hisaab</Text>
      <View style={styles.todayRow}>
        <View style={[styles.todayCard, { borderTopColor: COLORS.success }]}>
          <Ionicons name="trending-up" size={20} color={COLORS.success} />
          <Text style={styles.todayLabel}>Aaj Bikri</Text>
          <Text style={[styles.todayAmt, { color: COLORS.success }]}>
            {formatAmount(summary.todaySales)}
          </Text>
        </View>

        <View style={[styles.todayCard, { borderTopColor: COLORS.danger }]}>
          <Ionicons name="trending-down" size={20} color={COLORS.danger} />
          <Text style={styles.todayLabel}>Aaj Khareedi</Text>
          <Text style={[styles.todayAmt, { color: COLORS.danger }]}>
            {formatAmount(summary.todayPurchases)}
          </Text>
        </View>

        <View style={[styles.todayCard, { borderTopColor: COLORS.accent }]}>
          <Ionicons name="people" size={20} color={COLORS.accent} />
          <Text style={styles.todayLabel}>Parties</Text>
          <Text style={[styles.todayAmt, { color: COLORS.accent }]}>
            {summary.totalParties}
          </Text>
        </View>
      </View>

      {/* ── Quick Actions ── */}
      <Text style={styles.sectionTitle}>Jaldi Karo</Text>
      <View style={styles.quickGrid}>
        {[
          { label: 'Bikri\nDarj Karein', icon: 'add-circle',     color: COLORS.success,  screen: 'Parties', params: { type: 'sale' } },
          { label: 'Khareedi\nDarj Karein',icon: 'remove-circle', color: COLORS.danger,   screen: 'Parties', params: { type: 'purchase' } },
          { label: 'Party\nJodein',       icon: 'person-add',    color: COLORS.accent,   screen: 'Parties' },
          { label: 'Item\nJodein',        icon: 'cube',          color: COLORS.warning,  screen: 'Items' },
        ].map((action, i) => (
          <TouchableOpacity
            key={i}
            style={styles.quickBtn}
            onPress={() => navigation.navigate(action.screen, action.params)}
            activeOpacity={0.75}
          >
            <View style={[styles.quickIcon, { backgroundColor: action.color + '18' }]}>
              <Ionicons name={action.icon} size={24} color={action.color} />
            </View>
            <Text style={styles.quickLabel}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Top Parties ── */}
      {topParties.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Top Parties</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Parties')}>
              <Text style={styles.seeAll}>Sab Dekhein →</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            {topParties.map((party, i) => (
              <TouchableOpacity
                key={party.id}
                style={[styles.partyRow, i < topParties.length - 1 && styles.partyRowBorder]}
                onPress={() => navigation.navigate('Parties', {
                  screen: 'Ledger',
                  params: {
                    partyId: party.id,
                    partyName: party.name,
                    partyType: party.type,
                  },
                })}
                activeOpacity={0.7}
              >
                {/* Avatar */}
                <View style={[styles.avatar, {
                  backgroundColor: party.balance >= 0 ? COLORS.successLight : COLORS.dangerLight
                }]}>
                  <Text style={[styles.avatarText, {
                    color: party.balance >= 0 ? COLORS.success : COLORS.danger
                  }]}>
                    {party.name.charAt(0).toUpperCase()}
                  </Text>
                </View>

                {/* Name + type */}
                <View style={styles.partyInfo}>
                  <Text style={styles.partyName} numberOfLines={1}>{party.name}</Text>
                  <Text style={styles.partyType}>
                    {partyDisplayEmoji(party.type)} {partyDisplayName(party.type)}
                  </Text>
                </View>

                {/* Balance */}
                <View style={styles.partyBalance}>
                  <Text style={[
                    styles.partyAmt,
                    { color: party.balance >= 0 ? COLORS.success : COLORS.danger }
                  ]}>
                    {party.balance >= 0 ? '+' : ''}{formatAmount(party.balance)}
                  </Text>
                  <Text style={styles.partyBalanceLabel}>
                    {party.balance >= 0 ? 'Lena Hai' : 'Dena Hai'}
                  </Text>
                </View>

                <Ionicons name="chevron-forward" size={16} color={COLORS.gray} />
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      {/* ── Recent Transactions ── */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Haal Ki Entries</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Parties')}>
          <Text style={styles.seeAll}>Sab Dekhein →</Text>
        </TouchableOpacity>
      </View>

      {recentTxns.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyTitle}>Koi entry nahi hai abhi</Text>
          <Text style={styles.emptySub}>
            Pehli bikri ya khareedi darj karein
          </Text>
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => navigation.navigate('Parties')}
          >
            <Text style={styles.emptyBtnText}>Abhi Shuru Karein</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.card}>
          {recentTxns.map((txn, i) => {
            const meta = getTxnLabel(txn.type);
            return (
              <View
                key={txn.id}
                style={[styles.txnRow, i < recentTxns.length - 1 && styles.txnRowBorder]}
              >
                {/* Type icon */}
                <View style={[styles.txnIcon, { backgroundColor: meta.bg }]}>
                  <Ionicons name={meta.icon} size={20} color={meta.color} />
                </View>

                {/* Label + time */}
                <View style={styles.txnInfo}>
                  <Text style={styles.txnType}>{meta.label}</Text>
                  <Text style={styles.txnTime}>{formatDate(txn.createdAt)}</Text>
                </View>

                {/* Amount */}
                <Text style={[styles.txnAmt, { color: meta.color }]}>
                  {txn.type === 'sale' || txn.type === 'payment_in' ? '+' : '-'}
                  {formatAmount(txn.totalAmount)}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {/* ── Invite Code Banner ── */}
      {company?.inviteCode && (
        <View style={styles.inviteBanner}>
          <Ionicons name="share-social-outline" size={20} color={COLORS.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.inviteTitle}>Staff ko invite karein</Text>
            <Text style={styles.inviteCode}>{company.inviteCode}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.accent} />
        </View>
      )}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

// ── Styles ───────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    paddingBottom: 24,
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: COLORS.background,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.subtext,
  },

  // Banner
  banner: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerGreeting: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 4,
  },
  bannerCompany: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
  },
  bannerIconBtn: {
    padding: 6,
  },

  // Hero card
  heroCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    marginTop: -16,
    borderRadius: 18,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
    marginBottom: 20,
  },
  heroLabel: {
    fontSize: 13,
    color: COLORS.subtext,
    fontWeight: '500',
    marginBottom: 4,
  },
  heroAmount: {
    fontSize: 36,
    fontWeight: '900',
    marginBottom: 4,
  },
  heroSub: {
    fontSize: 12,
    color: COLORS.subtext,
    marginBottom: 16,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  heroStat: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroStatDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStatLabel: {
    fontSize: 12,
    color: COLORS.subtext,
  },
  heroStatAmt: {
    fontSize: 16,
    fontWeight: '700',
  },
  heroDivider: {
    width: 1,
    height: 36,
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },

  // Section titles
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginHorizontal: 16,
    marginBottom: 10,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginBottom: 10,
    marginTop: 4,
  },
  seeAll: {
    fontSize: 13,
    color: COLORS.accent,
    fontWeight: '600',
  },

  // Today cards
  todayRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    gap: 10,
    marginBottom: 20,
  },
  todayCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  todayLabel: {
    fontSize: 11,
    color: COLORS.subtext,
    fontWeight: '500',
    textAlign: 'center',
  },
  todayAmt: {
    fontSize: 16,
    fontWeight: '800',
  },

  // Quick actions
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 16,
    gap: 10,
    marginBottom: 20,
  },
  quickBtn: {
    width: '47%',
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  quickIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 17,
  },

  // Shared card
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },

  // Party rows
  partyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  partyRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
  },
  partyInfo: { flex: 1 },
  partyName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  partyType: {
    fontSize: 12,
    color: COLORS.subtext,
  },
  partyBalance: { alignItems: 'flex-end' },
  partyAmt: {
    fontSize: 15,
    fontWeight: '700',
  },
  partyBalanceLabel: {
    fontSize: 11,
    color: COLORS.subtext,
    marginTop: 2,
  },

  // Transactions
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  txnRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  txnIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txnInfo: { flex: 1 },
  txnType: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  txnTime: {
    fontSize: 12,
    color: COLORS.subtext,
    marginTop: 2,
  },
  txnAmt: {
    fontSize: 15,
    fontWeight: '700',
  },

  // Empty state
  emptyBox: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 20,
    padding: 32,
    alignItems: 'center',
  },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.subtext,
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  emptyBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },

  // Invite banner
  inviteBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.light,
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#B7E4C7',
  },
  inviteTitle: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  inviteCode: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 4,
  },
});