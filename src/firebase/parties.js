import {
    collection, addDoc, updateDoc, deleteDoc,
    doc, query, where, onSnapshot, serverTimestamp
  } from 'firebase/firestore';
  import { db } from './config';
  import { COLLECTIONS } from './collections';
  
  // ── Add new party ──────────────────────────────────────────
  export const addParty = async (companyId, name, type, phone = '') => {
    const ref = await addDoc(collection(db, COLLECTIONS.PARTIES), {
      companyId,
      name,
      type,        // 'vyapaari' = buy-from (UI: Graahak); 'graahak' = sell-to (UI: Vyapaari)
      phone,
      balance: 0,  // + means they owe us, - means we owe them
      createdAt: serverTimestamp(),
    });
    return ref.id;
  };
  
  // ── Update party ───────────────────────────────────────────
  export const updateParty = async (partyId, data) => {
    await updateDoc(doc(db, COLLECTIONS.PARTIES, partyId), data);
  };
  
  // ── Delete party ───────────────────────────────────────────
  export const deleteParty = async (partyId) => {
    await deleteDoc(doc(db, COLLECTIONS.PARTIES, partyId));
  };
  
  // ── Single party (e.g. ledger header balance) ─────────────
  export const listenToParty = (partyId, callback) => {
    return onSnapshot(doc(db, COLLECTIONS.PARTIES, partyId), (snap) => {
      if (snap.exists()) callback({ id: snap.id, ...snap.data() });
      else callback(null);
    });
  };

  // ── Real-time listener for all parties ────────────────────
  export const listenToParties = (companyId, type, callback) => {
    const q = query(
      collection(db, COLLECTIONS.PARTIES),
      where('companyId', '==', companyId),
      where('type', '==', type)
    );
    return onSnapshot(q, (snapshot) => {
      const parties = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      callback(parties);
    });
  };