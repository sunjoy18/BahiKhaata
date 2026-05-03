import {
  collection, addDoc, updateDoc, deleteDoc,
  doc, query, where, onSnapshot, serverTimestamp,
} from 'firebase/firestore';
import { db } from './config';
import { COLLECTIONS } from './collections';

export const listenToItems = (companyId, callback) => {
  const q = query(
    collection(db, COLLECTIONS.ITEMS),
    where('companyId', '==', companyId)
  );
  return onSnapshot(q, (snapshot) => {
    const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    items.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    callback(items);
  });
};

export const addItem = async (companyId, name, vyapaari_price, graahak_price) => {
  const ref = await addDoc(collection(db, COLLECTIONS.ITEMS), {
    companyId,
    name: name.trim(),
    // vyapaari_price = rate when buying (Graahak side); graahak_price = rate when selling (Vyapaari side)
    vyapaari_price: Number(vyapaari_price) || 0,
    graahak_price: Number(graahak_price) || 0,
    createdAt: serverTimestamp(),
  });
  return ref.id;
};

export const updateItem = async (itemId, data) => {
  await updateDoc(doc(db, COLLECTIONS.ITEMS, itemId), data);
};

export const deleteItem = async (itemId) => {
  await deleteDoc(doc(db, COLLECTIONS.ITEMS, itemId));
};
