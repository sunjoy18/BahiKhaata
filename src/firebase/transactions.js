import {
  collection, query, where,
  onSnapshot, serverTimestamp, doc, writeBatch, increment,
  getDocs,
} from 'firebase/firestore';
import { db, auth } from './config';
import { COLLECTIONS } from './collections';

// ── Add transaction with multiple items ───────────────────
export const addTransaction = async (companyId, partyId, type, items, totalAmount) => {
  const batch = writeBatch(db);

  // 1. Create transaction doc
  const txRef = doc(collection(db, COLLECTIONS.TRANSACTIONS));
  batch.set(txRef, {
    companyId,
    partyId,
    type,           // 'sale' | 'purchase' | 'payment_in' | 'payment_out'
    totalAmount,
    createdBy: auth.currentUser.uid,
    createdAt: serverTimestamp(),
  });

  // 2. Create transaction_items docs
  items.forEach((item) => {
    const itemRef = doc(collection(db, COLLECTIONS.TRANSACTION_ITEMS));
    batch.set(itemRef, {
      transactionId: txRef.id,
      itemId: item.itemId,
      itemName: item.itemName,
      weight: item.weight,
      price: item.price,
      total: item.weight * item.price,
    });
  });

  // 3. Update party balance
  const balanceDelta = getBalanceDelta(type, totalAmount);
  const partyRef = doc(db, COLLECTIONS.PARTIES, partyId);
  batch.update(partyRef, {
    balance: increment(balanceDelta),
  });

  await batch.commit();
  return txRef.id;
};

// Balance logic as per documentation
const getBalanceDelta = (type, amount) => {
  switch (type) {
    case 'sale':        return amount;   // customer owes us more
    case 'purchase':    return -amount;  // we owe supplier more
    case 'payment_in':  return -amount;  // customer paid, balance reduces
    case 'payment_out': return amount;   // we paid supplier, balance increases
    default: return 0;
  }
};

// ── Real-time listener for party ledger ───────────────────
export const listenToLedger = (companyId, partyId, callback) => {
  const q = query(
    collection(db, COLLECTIONS.TRANSACTIONS),
    where('companyId', '==', companyId),
    where('partyId', '==', partyId)
  );
  return onSnapshot(q, (snapshot) => {
    const txns = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    // Sort by date descending
    txns.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds);
    callback(txns);
  });
};

// ── Line items for one transaction (bikri / khareedi detail) ─
export const fetchTransactionItems = async (transactionId) => {
  const q = query(
    collection(db, COLLECTIONS.TRANSACTION_ITEMS),
    where('transactionId', '==', transactionId)
  );
  const snap = await getDocs(q);
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  rows.sort((a, b) => (a.itemName || '').localeCompare(b.itemName || ''));
  return rows;
};