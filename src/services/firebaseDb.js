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
  runTransaction,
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

export async function getCoupleSession(coupleId) {
  if (!db || !coupleId) return null;
  const snap = await getDoc(doc(db, 'couples', coupleId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function joinCoupleByInviteCode(rawCode, user, fallbackConfig) {
  if (!db || !user?.uid) {
    throw new Error('Firebase не подключён');
  }
  const coupleId = (rawCode || '').trim();
  if (!coupleId) {
    throw new Error('Введи Invite Code');
  }
  const coupleRef = doc(db, 'couples', coupleId);
  const snap = await getDoc(coupleRef);
  if (!snap.exists()) {
    throw new Error('Пара с таким Invite Code не найдена. Проверь код.');
  }

  const coupleData = snap.data();
  const isOwner = coupleData.ownerUid === user.uid;
  const alreadyLinkedToMe = coupleData.partnerUid === user.uid;

  if (!isOwner && !alreadyLinkedToMe) {
    if (coupleData.partnerUid && coupleData.partnerUid !== user.uid) {
      throw new Error('К этому коду уже привязан другой партнёр.');
    }
    await setDoc(
      coupleRef,
      {
        partnerUid: user.uid,
        partnerEmail: (user.email || '').trim().toLowerCase(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  const role = isOwner ? 1 : 2;
  const mergedConfig = coupleData.config || fallbackConfig;
  await saveUserProfile(user.uid, {
    email: (user.email || '').trim().toLowerCase(),
    activeCoupleId: coupleId,
    partnerRole: role,
    defaultCategory: 'all',
    defaultBudget: 'any',
    config: mergedConfig,
    onboardingDone: true,
  });

  return {
    coupleId,
    role,
    coupleData: { id: coupleId, ...coupleData, partnerUid: isOwner ? coupleData.partnerUid : user.uid },
  };
}

export function subscribeCoupleSession(coupleId, onUpdate) {
  if (!db || !coupleId) return () => {};
  return onSnapshot(doc(db, 'couples', coupleId), (snap) => {
    if (snap.exists()) {
      onUpdate({ id: snap.id, ...snap.data() });
    }
  });
}

export async function createShortTicket(ticketData, ownerUid) {
  if (!isFirebaseConfigured || !db || !ownerUid) {
    throw new Error('Firebase auth required');
  }
  const counterRef = doc(db, 'counters', 'tickets');
  const nextNum = await runTransaction(db, async (tx) => {
    const snap = await tx.get(counterRef);
    const current = snap.exists() && typeof snap.data().lastNumber === 'number'
      ? snap.data().lastNumber
      : 0;
    const next = current + 1;
    tx.set(counterRef, {
      lastNumber: next,
      updatedAt: serverTimestamp(),
    });
    const ticketRef = doc(db, 'tickets', String(next));
    tx.set(ticketRef, {
      num: next,
      title: String(ticketData.title || '').slice(0, 150),
      subtitle: String(ticketData.subtitle || '').slice(0, 250),
      when: String(ticketData.when || '').slice(0, 150),
      place: String(ticketData.place || '').slice(0, 200),
      note: String(ticketData.note || '').slice(0, 500),
      p1: String(ticketData.p1 || '').slice(0, 80),
      p2: String(ticketData.p2 || '').slice(0, 80),
      ownerUid,
      createdAt: serverTimestamp(),
    });
    return next;
  });
  return String(nextNum);
}

export async function getShortTicket(ticketId) {
  if (!isFirebaseConfigured || !db || !ticketId) return null;
  const snap = await getDoc(doc(db, 'tickets', String(ticketId)));
  if (!snap.exists()) return null;
  return snap.data();
}

export async function getSentTicketsForCouple(memberUids = []) {
  if (!isFirebaseConfigured || !db) return [];
  const validUids = new Set(memberUids.filter(Boolean));
  try {
    const counterSnap = await getDoc(doc(db, 'counters', 'tickets'));
    if (!counterSnap.exists()) return [];
    const lastNumber = Number(counterSnap.data()?.lastNumber || 0);
    if (!lastNumber || lastNumber < 1) return [];

    const maxToFetch = Math.min(lastNumber, 50);
    const ids = Array.from({ length: maxToFetch }, (_, i) => String(i + 1));
    const snaps = await Promise.all(ids.map((id) => getDoc(doc(db, 'tickets', id))));
    return snaps
      .filter((s) => s.exists())
      .map((s) => ({ id: s.id, ...s.data() }))
      .filter((t) => validUids.size === 0 || !t.ownerUid || validUids.has(t.ownerUid));
  } catch {
    return [];
  }
}
