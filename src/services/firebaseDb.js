import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import { INITIAL_DATES } from '../data/dates';

export function subscribeAuth(callback) {
  if (!isFirebaseConfigured || !auth) return () => {};
  return onAuthStateChanged(auth, callback);
}

export async function registerWithGmail(email, password) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function loginWithGmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function loginWithGooglePopup() {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function ensureGuestAuth() {
  if (!auth) return null;
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}

export async function logoutFirebase() {
  if (!auth) return;
  await signOut(auth);
}

export async function getUserProfile(uid) {
  if (!db || !uid) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function saveUserProfile(uid, profile) {
  if (!db || !uid) return;
  await setDoc(
    doc(db, 'users', uid),
    {
      ...profile,
      uid,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function seedCatalogDatesIfEmpty() {
  if (!db) return;
  const colRef = collection(db, 'dates');
  const existing = await getDocs(colRef);
  if (!existing.empty) return;

  const batch = writeBatch(db);
  INITIAL_DATES.forEach((item, index) => {
    batch.set(doc(db, 'dates', item.id), {
      ...item,
      isSystem: true,
      order: index,
      createdAt: serverTimestamp(),
    });
  });
  await batch.commit();
}

export function subscribeCatalogDates(onUpdate) {
  if (!db) return () => {};
  return onSnapshot(collection(db, 'dates'), (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    onUpdate(items);
  });
}

export async function addDateToFirestore(dateItem, ownerUid, coupleId) {
  if (!db) return;
  await setDoc(doc(db, 'dates', dateItem.id), {
    ...dateItem,
    isSystem: false,
    ownerUid: ownerUid || null,
    coupleId: coupleId || null,
    createdAt: serverTimestamp(),
  });
}

export async function updateDateInFirestore(dateId, updates) {
  if (!db || !dateId) return;
  await setDoc(
    doc(db, 'dates', dateId),
    {
      ...updates,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function deleteDateFromFirestore(dateId) {
  if (!db) return;
  await deleteDoc(doc(db, 'dates', dateId));
}

export async function saveCoupleSession(coupleId, data) {
  if (!db || !coupleId) return;
  await setDoc(
    doc(db, 'couples', coupleId),
    {
      ...data,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribeCoupleSession(coupleId, onUpdate) {
  if (!db || !coupleId) return () => {};
  return onSnapshot(doc(db, 'couples', coupleId), (snap) => {
    if (snap.exists()) {
      onUpdate({ id: snap.id, ...snap.data() });
    }
  });
}
