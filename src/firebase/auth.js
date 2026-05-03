import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
  } from 'firebase/auth';
  import { doc, setDoc, getDoc } from 'firebase/firestore';
  import { auth, db } from './config';
  import { COLLECTIONS } from './collections';
  
  // ── Register new user ──────────────────────────────────────
  export const registerUser = async (name, email, password) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
  
    // Save user profile to Firestore
    await setDoc(doc(db, COLLECTIONS.USERS, user.uid), {
      name,
      email,
      companyId: null,
      createdAt: new Date(),
    });
  
    return user;
  };
  
  // ── Login ──────────────────────────────────────────────────
  export const loginUser = async (email, password) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  };
  
  // ── Logout ─────────────────────────────────────────────────
  export const logoutUser = async () => {
    await signOut(auth);
  };
  
  // ── Get user profile from Firestore ───────────────────────
  export const getUserProfile = async (uid) => {
    const docSnap = await getDoc(doc(db, COLLECTIONS.USERS, uid));
    if (docSnap.exists()) return { id: docSnap.id, ...docSnap.data() };
    return null;
  };
  
  // ── Listen to auth state changes ──────────────────────────
  export const onAuthChange = (callback) => {
    return onAuthStateChanged(auth, callback);
  };