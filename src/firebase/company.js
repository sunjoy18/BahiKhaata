import {
    doc, setDoc, getDoc, updateDoc, collection,
    query, where, getDocs
  } from 'firebase/firestore';
  import { db } from './config';
  import { COLLECTIONS } from './collections';
  import { auth } from './config';
  
  // Generate random 6-char invite code
  const generateCode = () => Math.random().toString(36).substring(2, 8).toUpperCase();
  
  // ── Create new company ─────────────────────────────────────
  export const createCompany = async (companyName) => {
    const user = auth.currentUser;
    const companyRef = doc(collection(db, COLLECTIONS.COMPANIES));
    const inviteCode = generateCode();
  
    await setDoc(companyRef, {
      name: companyName,
      createdBy: user.uid,
      members: [user.uid],
      inviteCode,
      createdAt: new Date(),
    });
  
    // Link company to user
    await updateDoc(doc(db, COLLECTIONS.USERS, user.uid), {
      companyId: companyRef.id,
    });
  
    return { id: companyRef.id, inviteCode };
  };
  
  // ── Join company via invite code ───────────────────────────
  export const joinCompany = async (inviteCode) => {
    const user = auth.currentUser;
  
    const q = query(
      collection(db, COLLECTIONS.COMPANIES),
      where('inviteCode', '==', inviteCode.toUpperCase())
    );
    const snapshot = await getDocs(q);
  
    if (snapshot.empty) throw new Error('Invalid invite code');
  
    const companyDoc = snapshot.docs[0];
    const companyId = companyDoc.id;
  
    // Add user to members array
    await updateDoc(doc(db, COLLECTIONS.COMPANIES, companyId), {
      members: [...companyDoc.data().members, user.uid],
    });
  
    // Link company to user
    await updateDoc(doc(db, COLLECTIONS.USERS, user.uid), {
      companyId,
    });
  
    return { id: companyId, ...companyDoc.data() };
  };
  
  // ── Get company details ────────────────────────────────────
  export const getCompany = async (companyId) => {
    const docSnap = await getDoc(doc(db, COLLECTIONS.COMPANIES, companyId));
    if (docSnap.exists()) return { id: docSnap.id, ...docSnap.data() };
    return null;
  };