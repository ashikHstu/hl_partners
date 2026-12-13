// Firebase backend: same functions as local.js, backed by Auth + Firestore.
import { onAuthStateChanged, signInAnonymously, signInWithPopup, signOut as fbSignOut } from "firebase/auth";
import {
  addDoc, arrayUnion, collection, deleteDoc, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where,
} from "firebase/firestore";
import { getFb } from "../firebase";
import { genCode } from "../lib";

export const mode = "firebase";
const wrap = (d) => ({ id: d.id, ...d.data() });

export const onAuth = (cb) => onAuthStateChanged(getFb().auth, cb);
export const signInGoogle = () => signInWithPopup(getFb().auth, getFb().google);
export const signInGuest = () => signInAnonymously(getFb().auth);
export const signOut = () => fbSignOut(getFb().auth);

export const watchMyBusinesses = (uid, cb, onErr) =>
  onSnapshot(query(collection(getFb().db, "businesses"), where("memberUids", "array-contains", uid)), (s) => cb(s.docs.map(wrap)), onErr);

export const watchBusiness = (code, cb) =>
  onSnapshot(doc(getFb().db, "businesses", code), (s) => cb(s.exists() ? wrap(s) : null), () => cb(null));

export async function createBusiness(user, data) {
  const { db } = getFb();
  let code;
  do { code = genCode(); } while ((await getDoc(doc(db, "businesses", code))).exists());
  await setDoc(doc(db, "businesses", code), { ...data, ownerUid: user.uid, memberUids: [user.uid], createdAt: serverTimestamp() });
  return code;
}

export const joinBusiness = (code, uid) => updateDoc(doc(getFb().db, "businesses", code), { memberUids: arrayUnion(uid) });

export const watchEntries = (code, kind, cb) =>
  onSnapshot(query(collection(getFb().db, "businesses", code, kind), orderBy("date", "desc")), (s) => cb(s.docs.map(wrap)));

export const addEntry = (code, kind, data, user) =>
  addDoc(collection(getFb().db, "businesses", code, kind), {
    ...data, createdBy: user.uid, createdByName: user.displayName || "Guest", createdAt: serverTimestamp(),
  });

export const deleteEntry = (code, kind, id) => deleteDoc(doc(getFb().db, "businesses", code, kind, id));
