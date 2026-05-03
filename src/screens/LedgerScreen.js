import { useEffect, useState, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, Modal, ScrollView,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../firebase/config';
import { getUserProfile } from '../firebase/auth';
import { listenToParty } from '../firebase/parties';
import { listenToLedger, fetchTransactionItems } from '../firebase/transactions';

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
  text: '#111827',
  subtext: '#6B7280',
  background: '#F9FAFB',
  warning: '#D97706',
};

function getTxnMeta(type) {
  return {
    sale:        { label: 'Bikri',      color: COLORS.success, bg: COLORS.successLight, icon: 'arrow-up-circle' },
    purchase:    { label: 'Khareedi',   color: COLORS.danger,  bg: COLORS.dangerLight,  icon: 'arrow-down-circle' },
    payment_in:  { label: 'Paisa aya',  color: COLORS.success, bg: COLORS.successLight, icon: 'cash' },
    payment_out: { label: 'Paisa diya', color: COLORS.danger,  bg: COLORS.dangerLight,  icon: 'cash-outline' },
  }[type] || { label: type, color: COLORS.gray, bg: COLORS.lightGray, icon: 'receipt-outline' };
}

function hasLineItems(type) {
  return type === 'sale' || type === 'purchase';
}

export default function LedgerScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { partyId, partyName, partyType } = route.params || {};

  const [companyId, setCompanyId] = useState(null);
  const [party, setParty] = useState(null);
  const [txns, setTxns] = useState([]);
  const [loading, setLoading] = useState(true);
  const unsubParty = useRef(null);
  const unsubLedger = useRef(null);

  const [detailTxn, setDetailTxn] = useState(null);
  const [detailLines, setDetailLines] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (!partyId) {
      setLoading(false);
      return;
    }
    (async () => {
      const user = auth.currentUser;
      if (!user) return;
      const profile = await getUserProfile(user.uid);
      setCompanyId(profile?.companyId || null);
    })();
  }, [partyId]);

  useEffect(() => {
    if (!companyId || !partyId) return;
    unsubParty.current?.();
    unsubLedger.current?.();
    unsubParty.current = listenToParty(partyId, setParty);
    unsubLedger.current = listenToLedger(companyId, partyId, (rows) => {
      setTxns(rows);
      setLoading(false);
    });
    return () => {
      unsubParty.current?.();
      unsubLedger.current?.();
    };
  }, [companyId, partyId]);

  const formatAmt = (n) => `₹${Number(n || 0).toFixed(0)}`;

  const formatWhen = (ts) => {
    if (!ts?.toDate) return '';
    const d = ts.toDate();
    return d.toLocaleString('en-IN', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    });
  };

  const openAdd = (type) => {
    navigation.navigate('AddTransaction', {
      partyId,
      partyName,
      partyType,
      type,
    });
  };

  const closeDetail = () => {
    setDetailTxn(null);
    setDetailLines([]);
    setDetailLoading(false);
  };

  const openTxnDetail = async (txn) => {
    setDetailTxn(txn);
    setDetailLines([]);
    if (!hasLineItems(txn.type)) {
      return;
    }
    setDetailLoading(true);
    try {
      const lines = await fetchTransactionItems(txn.id);
      setDetailLines(lines);
    } catch {
      setDetailLines([]);
    } finally {
      setDetailLoading(false);
    }
  };

  if (!partyId) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Party nahi mili.</Text>
      </View>
    );
  }

  const sellSide = partyType === 'graahak';
  const bal = party?.balance ?? 0;
  const positive = bal >= 0;

  const detailMeta = detailTxn ? getTxnMeta(detailTxn.type) : null;

  return (
    <View style={styles.container}>
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Abhi ka balance</Text>
        <Text style={[styles.balanceAmt, { color: positive ? COLORS.success : COLORS.danger }]}>
          {positive ? '+' : ''}{formatAmt(bal)}
        </Text>
        <Text style={styles.balanceHint}>
          {sellSide
            ? (positive ? 'Vyapaari se lena baki' : 'Vyapaari ko dena')
            : (positive ? 'Graahak se lena / mudda' : 'Graahak ko dena baki')}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Entries</Text>
      <Text style={styles.sectionHint}>Bikri / Khareedi par dabayein — maal ki detail</Text>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={txns}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listPad}
          ListEmptyComponent={
            <Text style={styles.empty}>Abhi koi entry nahi — neeche se jodein.</Text>
          }
          renderItem={({ item }) => {
            const meta = getTxnMeta(item.type);
            return (
              <TouchableOpacity
                style={styles.row}
                onPress={() => openTxnDetail(item)}
                activeOpacity={0.75}
              >
                <View style={[styles.rowIcon, { backgroundColor: meta.bg }]}>
                  <Ionicons name={meta.icon} size={22} color={meta.color} />
                </View>
                <View style={styles.rowBody}>
                  <Text style={styles.rowTitle}>{meta.label}</Text>
                  <Text style={styles.rowSub}>{formatWhen(item.createdAt)}</Text>
                  <Text style={styles.rowTapHint}>Dabayein — detail</Text>
                </View>
                <Text style={[styles.rowAmt, { color: meta.color }]}>
                  {formatAmt(item.totalAmount)}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={COLORS.gray} style={styles.rowChev} />
              </TouchableOpacity>
            );
          }}
        />
      )}

      <Modal visible={!!detailTxn} animationType="slide" transparent onRequestClose={closeDetail}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={closeDetail} />
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
            {detailTxn && detailMeta && (
              <>
                <View style={styles.modalHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalTitle}>{detailMeta.label}</Text>
                    <Text style={styles.modalSub}>{formatWhen(detailTxn.createdAt)}</Text>
                  </View>
                  <TouchableOpacity onPress={closeDetail} hitSlop={12}>
                    <Ionicons name="close" size={26} color={COLORS.text} />
                  </TouchableOpacity>
                </View>
                <View style={styles.modalTotalRow}>
                  <Text style={styles.modalTotalLabel}>Total</Text>
                  <Text style={[styles.modalTotalAmt, { color: detailMeta.color }]}>
                    {formatAmt(detailTxn.totalAmount)}
                  </Text>
                </View>

                {hasLineItems(detailTxn.type) ? (
                  detailLoading ? (
                    <View style={styles.modalLoading}>
                      <ActivityIndicator color={COLORS.primary} />
                    </View>
                  ) : detailLines.length === 0 ? (
                    <Text style={styles.modalEmpty}>Koi line item save nahi mila.</Text>
                  ) : (
                    <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
                      <Text style={styles.modalSection}>Maal / item</Text>
                      {detailLines.map((line) => {
                        const w = Number(line.weight) || 0;
                        const p = Number(line.price) || 0;
                        const t = line.total != null ? Number(line.total) : w * p;
                        return (
                          <View key={line.id} style={styles.lineRow}>
                            <Text style={styles.lineName} numberOfLines={2}>{line.itemName || 'Item'}</Text>
                            <Text style={styles.lineMeta}>
                              {w} × {formatAmt(p)} = {formatAmt(t)}
                            </Text>
                          </View>
                        );
                      })}
                    </ScrollView>
                  )
                ) : (
                  <Text style={styles.modalEmpty}>
                    Is entry mein alag se maal ki lines nahi — seedhi rashi.
                  </Text>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>

      <View style={styles.actions}>
        {sellSide ? (
          <>
            <TouchableOpacity
              style={[styles.actBtn, { backgroundColor: COLORS.success }]}
              onPress={() => openAdd('sale')}
              activeOpacity={0.85}
            >
              <Ionicons name="add-circle-outline" size={20} color={COLORS.white} />
              <Text style={styles.actBtnText}>Bikri</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actBtn, { backgroundColor: COLORS.accent }]}
              onPress={() => openAdd('payment_in')}
              activeOpacity={0.85}
            >
              <Ionicons name="cash-outline" size={20} color={COLORS.white} />
              <Text style={styles.actBtnText}>Paisa aya</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity
              style={[styles.actBtn, { backgroundColor: COLORS.danger }]}
              onPress={() => openAdd('purchase')}
              activeOpacity={0.85}
            >
              <Ionicons name="remove-circle-outline" size={20} color={COLORS.white} />
              <Text style={styles.actBtnText}>Khareedi</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actBtn, { backgroundColor: COLORS.warning }]}
              onPress={() => openAdd('payment_out')}
              activeOpacity={0.85}
            >
              <Ionicons name="wallet-outline" size={20} color={COLORS.white} />
              <Text style={styles.actBtnText}>Paisa diya</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  muted: { color: COLORS.gray, fontSize: 15 },
  balanceCard: {
    margin: 16,
    padding: 18,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  balanceLabel: { fontSize: 13, color: COLORS.subtext, fontWeight: '600' },
  balanceAmt: { fontSize: 32, fontWeight: '800', marginTop: 4 },
  balanceHint: { fontSize: 13, color: COLORS.gray, marginTop: 6 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  sectionHint: {
    fontSize: 12,
    color: COLORS.subtext,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  listPad: { paddingHorizontal: 16, paddingBottom: 120 },
  empty: { textAlign: 'center', color: COLORS.gray, paddingVertical: 32, fontSize: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, marginLeft: 10 },
  rowTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  rowSub: { fontSize: 12, color: COLORS.subtext, marginTop: 2 },
  rowTapHint: { fontSize: 11, color: COLORS.accent, marginTop: 3, fontWeight: '600' },
  rowAmt: { fontSize: 15, fontWeight: '800', marginRight: 4 },
  rowChev: { marginLeft: 2 },
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    paddingBottom: 18,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  actBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  actBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 15 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    maxHeight: '78%',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  modalHead: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  modalSub: { fontSize: 13, color: COLORS.subtext, marginTop: 4 },
  modalTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: COLORS.lightGray,
    borderRadius: 10,
    marginBottom: 12,
  },
  modalTotalLabel: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  modalTotalAmt: { fontSize: 20, fontWeight: '800' },
  modalSection: { fontSize: 13, fontWeight: '700', color: COLORS.subtext, marginBottom: 8 },
  modalScroll: { maxHeight: 340 },
  modalLoading: { paddingVertical: 24, alignItems: 'center' },
  modalEmpty: { fontSize: 14, color: COLORS.gray, paddingVertical: 16, lineHeight: 20 },
  lineRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  lineName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  lineMeta: { fontSize: 13, color: COLORS.subtext, marginTop: 4 },
});
