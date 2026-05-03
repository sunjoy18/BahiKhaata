import { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Alert, ActivityIndicator, Modal, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useHeaderHeight } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../firebase/config';
import { getUserProfile } from '../firebase/auth';
import { listenToItems } from '../firebase/items';
import { addTransaction } from '../firebase/transactions';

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
  background: '#F9FAFB',
};

const emptyLine = () => ({
  key: `${Date.now()}-${Math.random()}`,
  itemId: '',
  itemName: '',
  weight: '',
  price: '',
});

function lineTotal(row) {
  const w = parseFloat(row.weight) || 0;
  const pr = parseFloat(row.price) || 0;
  return w * pr;
}

export default function AddTransactionScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { partyId, partyName, partyType, type } = route.params || {};
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();

  const [companyId, setCompanyId] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [lines, setLines] = useState([emptyLine()]);
  const [paymentAmt, setPaymentAmt] = useState('');
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerLineKey, setPickerLineKey] = useState(null);

  const weightRefs = useRef({});
  const pendingFocusWeightKey = useRef(null);

  const isPayment = type === 'payment_in' || type === 'payment_out';

  useEffect(() => {
    (async () => {
      const user = auth.currentUser;
      if (!user) return;
      const profile = await getUserProfile(user.uid);
      setCompanyId(profile?.companyId || null);
    })();
  }, []);

  useEffect(() => {
    if (!companyId) return;
    const unsub = listenToItems(companyId, setCatalog);
    return () => unsub?.();
  }, [companyId]);

  useEffect(() => {
    const k = pendingFocusWeightKey.current;
    if (!k) return;
    pendingFocusWeightKey.current = null;
    const id = requestAnimationFrame(() => {
      weightRefs.current[k]?.focus?.();
    });
    return () => cancelAnimationFrame(id);
  }, [lines]);

  const defaultPrice = useCallback((item) => {
    if (!item) return '';
    if (type === 'sale') return String(item.graahak_price ?? '');
    if (type === 'purchase') return String(item.vyapaari_price ?? '');
    return '';
  }, [type]);

  const pickItem = (item) => {
    const lineKey = pickerLineKey;
    setLines((prev) => prev.map((row) => {
      if (row.key !== lineKey) return row;
      return {
        ...row,
        itemId: item.id,
        itemName: item.name,
        price: row.price || defaultPrice(item),
      };
    }));
    setPickerOpen(false);
    setPickerLineKey(null);
    if (lineKey) {
      pendingFocusWeightKey.current = lineKey;
    }
  };

  const updateLine = (key, field, value) => {
    setLines((prev) => prev.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  };

  const addRow = () => {
    const nl = emptyLine();
    pendingFocusWeightKey.current = nl.key;
    setLines((p) => [...p, nl]);
  };

  const removeRow = (key) => {
    delete weightRefs.current[key];
    setLines((p) => (p.length <= 1 ? p : p.filter((r) => r.key !== key)));
  };

  const computeTotal = () => {
    if (isPayment) return parseFloat(paymentAmt) || 0;
    return lines.reduce((sum, r) => sum + lineTotal(r), 0);
  };

  const submit = async () => {
    if (!companyId || !partyId || !type) {
      Alert.alert('Error', 'Data poora load nahi hua.');
      return;
    }
    const total = computeTotal();
    if (total <= 0) {
      Alert.alert('Check karein', 'Rashi 0 se zyada honi chahiye.');
      return;
    }

    let payloadItems = [];
    if (!isPayment) {
      payloadItems = lines
        .map((r) => ({
          itemId: r.itemId,
          itemName: r.itemName || 'Item',
          weight: parseFloat(r.weight) || 0,
          price: parseFloat(r.price) || 0,
        }))
        .filter((r) => r.weight > 0 && r.price >= 0 && r.itemId);
      if (payloadItems.length === 0) {
        Alert.alert('Item chahiye', 'Kam se kam ek item, vazan aur daam daalein.');
        return;
      }
    }

    setSaving(true);
    try {
      await addTransaction(companyId, partyId, type, payloadItems, total);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Save nahi hua', e.message || 'Dobara try karein.');
    } finally {
      setSaving(false);
    }
  };

  const titleHint = isPayment
    ? `${partyName || 'Party'} — payment`
    : `${partyName || 'Party'} — ${type === 'sale' ? 'bikri' : 'khareedi'}`;

  const keyboardOffset = Platform.OS === 'ios' ? headerHeight : 0;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={keyboardOffset}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 120 },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.hint}>{titleHint}</Text>

        {isPayment ? (
          <View style={styles.card}>
            <Text style={styles.label}>Rashi (₹)</Text>
            <TextInput
              style={styles.input}
              placeholder="0"
              keyboardType="decimal-pad"
              value={paymentAmt}
              onChangeText={setPaymentAmt}
              placeholderTextColor={COLORS.gray}
            />
          </View>
        ) : (
          <>
            {lines.map((row, idx) => (
              <View key={row.key} style={styles.card}>
                <View style={styles.cardHead}>
                  <Text style={styles.cardTitle}>#{idx + 1}</Text>
                  <Text style={styles.lineTotal}>₹{lineTotal(row).toFixed(0)}</Text>
                  {lines.length > 1 ? (
                    <TouchableOpacity
                      onPress={() => removeRow(row.key)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.trashSpacer} />
                  )}
                </View>

                <TouchableOpacity
                  style={styles.selectRow}
                  onPress={() => { setPickerLineKey(row.key); setPickerOpen(true); }}
                  activeOpacity={0.75}
                >
                  <Text style={row.itemName ? styles.selectText : styles.selectPh} numberOfLines={1}>
                    {row.itemName || 'Item chunein...'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={COLORS.gray} />
                </TouchableOpacity>

                <View style={styles.row2}>
                  <View style={styles.half}>
                    <Text style={styles.label}>Vazan</Text>
                    <TextInput
                      ref={(el) => { weightRefs.current[row.key] = el; }}
                      style={styles.input}
                      placeholder="0"
                      keyboardType="decimal-pad"
                      value={row.weight}
                      onChangeText={(t) => updateLine(row.key, 'weight', t)}
                      placeholderTextColor={COLORS.gray}
                    />
                  </View>
                  <View style={styles.half}>
                    <Text style={styles.label}>Daam / unit</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="0"
                      keyboardType="decimal-pad"
                      value={row.price}
                      onChangeText={(t) => updateLine(row.key, 'price', t)}
                      placeholderTextColor={COLORS.gray}
                    />
                  </View>
                </View>
              </View>
            ))}

            <TouchableOpacity style={styles.addRow} onPress={addRow} activeOpacity={0.75}>
              <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
              <Text style={styles.addRowText}>Ek aur line</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={styles.totalBar}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalAmt}>₹{computeTotal().toFixed(0)}</Text>
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          onPress={submit}
          disabled={saving}
          activeOpacity={0.88}
        >
          {saving ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.saveText}>Save Karein</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={pickerOpen} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => { setPickerOpen(false); setPickerLineKey(null); }}
          />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 12 }]}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Item</Text>
              <TouchableOpacity onPress={() => { setPickerOpen(false); setPickerLineKey(null); }}>
                <Ionicons name="close" size={26} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              {catalog.length === 0 ? (
                <Text style={styles.modalEmpty}>Pehle Items tab se maal jodein.</Text>
              ) : (
                catalog.map((it) => (
                  <TouchableOpacity
                    key={it.id}
                    style={styles.modalRow}
                    onPress={() => pickItem(it)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.modalRowName} numberOfLines={2}>{it.name}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1 },
  scroll: { padding: 16, flexGrow: 1 },
  hint: { fontSize: 14, color: COLORS.subtext, marginBottom: 12 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 8,
  },
  cardTitle: { fontWeight: '700', fontSize: 13, color: COLORS.text },
  lineTotal: { fontSize: 13, fontWeight: '800', color: COLORS.primary, flex: 1, textAlign: 'right', marginRight: 8 },
  trashSpacer: { width: 22, height: 22 },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 6,
    backgroundColor: COLORS.lightGray,
  },
  selectText: { fontSize: 14, color: COLORS.text, fontWeight: '600', flex: 1, marginRight: 8 },
  selectPh: { fontSize: 14, color: COLORS.gray, flex: 1 },
  row2: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  label: { fontSize: 11, fontWeight: '600', color: COLORS.subtext, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.white,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  addRowText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  totalBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 14,
    padding: 14,
    backgroundColor: COLORS.light,
    borderRadius: 10,
  },
  totalLabel: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  totalAmt: { fontSize: 20, fontWeight: '800', color: COLORS.primary },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveText: { color: COLORS.white, fontWeight: '800', fontSize: 16 },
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
    maxHeight: '70%',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  modalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  modalEmpty: { padding: 20, textAlign: 'center', color: COLORS.gray },
  modalRow: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalRowName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
});
