import { useEffect, useState, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Alert, Modal, KeyboardAvoidingView, Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../firebase/config';
import { getUserProfile } from '../firebase/auth';
import { listenToItems, addItem, updateItem, deleteItem } from '../firebase/items';

const COLORS = {
  primary: '#1B4332',
  accent: '#40916C',
  light: '#D8F3DC',
  white: '#FFFFFF',
  gray: '#6B7280',
  lightGray: '#F3F4F6',
  border: '#E5E7EB',
  danger: '#DC2626',
  text: '#111827',
  subtext: '#6B7280',
  background: '#F9FAFB',
};

export default function ItemsScreen() {
  const [companyId, setCompanyId] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [vyPrice, setVyPrice] = useState('');
  const [grPrice, setGrPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const unsub = useRef(null);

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
    setLoading(true);
    unsub.current?.();
    unsub.current = listenToItems(companyId, (rows) => {
      setItems(rows);
      setLoading(false);
    });
    return () => unsub.current?.();
  }, [companyId]);

  const openNew = () => {
    setEditing(null);
    setName('');
    setVyPrice('');
    setGrPrice('');
    setModalOpen(true);
  };

  const openEdit = (it) => {
    setEditing(it);
    setName(it.name || '');
    setVyPrice(String(it.vyapaari_price ?? ''));
    setGrPrice(String(it.graahak_price ?? ''));
    setModalOpen(true);
  };

  const saveItem = async () => {
    if (!name.trim()) {
      Alert.alert('Naam', 'Item ka naam likhein.');
      return;
    }
    if (!companyId) return;
    setSaving(true);
    try {
      if (editing) {
        await updateItem(editing.id, {
          name: name.trim(),
          vyapaari_price: Number(vyPrice) || 0,
          graahak_price: Number(grPrice) || 0,
        });
      } else {
        await addItem(companyId, name.trim(), vyPrice, grPrice);
      }
      setModalOpen(false);
    } catch (e) {
      Alert.alert('Error', e.message || 'Save nahi hua.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (it) => {
    Alert.alert(
      'Hatayein?',
      `"${it.name}" hamesha ke liye hat jayega.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Hatayein',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteItem(it.id);
            } catch {
              Alert.alert('Error', 'Delete nahi ho saka.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>Maal / Items</Text>
        <Text style={styles.bannerSub}>
          Graahak se khareedi daam aur Vyapaari ko bikri daam alag rakhein
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {items.length === 0 ? (
            <Text style={styles.empty}>Abhi koi item nahi — + dabayein.</Text>
          ) : (
            items.map((it) => (
              <TouchableOpacity
                key={it.id}
                style={styles.card}
                onPress={() => openEdit(it)}
                onLongPress={() => confirmDelete(it)}
                delayLongPress={450}
                activeOpacity={0.85}
              >
                <View style={styles.cardTop}>
                  <Text style={styles.cardName}>{it.name}</Text>
                  <Ionicons name="create-outline" size={20} color={COLORS.accent} />
                </View>
                <View style={styles.priceRow}>
                  <View>
                    <Text style={styles.priceLabel}>Graahak (khareedi)</Text>
                    <Text style={styles.priceAmt}>₹{Number(it.vyapaari_price || 0).toFixed(0)}</Text>
                  </View>
                  <View style={styles.vline} />
                  <View>
                    <Text style={styles.priceLabel}>Vyapaari (bikri)</Text>
                    <Text style={styles.priceAmt}>₹{Number(it.graahak_price || 0).toFixed(0)}</Text>
                  </View>
                </View>
                <Text style={styles.longHint}>Delete ke liye card par lamba dabayein</Text>
              </TouchableOpacity>
            ))
          )}
          <View style={{ height: 100 }} />
        </ScrollView>
      )}

      <TouchableOpacity style={styles.fab} onPress={openNew} activeOpacity={0.85}>
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editing ? 'Item badlein' : 'Naya item'}</Text>

            <Text style={styles.label}>Naam</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Maal ka naam"
              placeholderTextColor={COLORS.gray}
            />

            <View style={styles.row2}>
              <View style={styles.half}>
                <Text style={styles.label}>Graahak (khareedi) ₹</Text>
                <TextInput
                  style={styles.input}
                  value={vyPrice}
                  onChangeText={setVyPrice}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={COLORS.gray}
                />
              </View>
              <View style={styles.half}>
                <Text style={styles.label}>Vyapaari (bikri) ₹</Text>
                <TextInput
                  style={styles.input}
                  value={grPrice}
                  onChangeText={setGrPrice}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={COLORS.gray}
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.btnGhost} onPress={() => setModalOpen(false)}>
                <Text style={styles.btnGhostText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnPrimary, saving && { opacity: 0.6 }]}
                onPress={saveItem}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.btnPrimaryText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  banner: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  bannerTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  bannerSub: { fontSize: 13, color: COLORS.subtext, marginTop: 4, lineHeight: 18 },
  list: { paddingHorizontal: 16, paddingTop: 8 },
  empty: { textAlign: 'center', color: COLORS.gray, marginTop: 40, fontSize: 15 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardName: { fontSize: 17, fontWeight: '700', color: COLORS.text, flex: 1 },
  priceRow: { flexDirection: 'row', marginTop: 12, alignItems: 'center' },
  priceLabel: { fontSize: 11, color: COLORS.subtext, fontWeight: '600' },
  priceAmt: { fontSize: 16, fontWeight: '800', color: COLORS.primary, marginTop: 2 },
  vline: { width: 1, height: 36, backgroundColor: COLORS.border, marginHorizontal: 16 },
  longHint: { fontSize: 11, color: COLORS.gray, marginTop: 10 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 32,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.subtext, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
    color: COLORS.text,
  },
  row2: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 8 },
  btnGhost: { paddingVertical: 12, paddingHorizontal: 16 },
  btnGhostText: { color: COLORS.gray, fontWeight: '700' },
  btnPrimary: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    minWidth: 100,
    alignItems: 'center',
  },
  btnPrimaryText: { color: COLORS.white, fontWeight: '800' },
});
