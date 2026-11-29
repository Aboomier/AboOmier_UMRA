import {
  collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot,
  query, orderBy, serverTimestamp, setDoc,
} from 'firebase/firestore';
import {
  signInWithEmailAndPassword, signOut, onAuthStateChanged,
} from 'firebase/auth';
import { db, auth } from '../firebase';

export function firestoreErrorMessage(error) {
  switch (error?.code) {
    case 'permission-denied':
      return 'تم رفض الوصول إلى قاعدة البيانات. تحقق من نشر قواعد Firestore والسماح بقراءة البرامج.';
    case 'unavailable':
      return 'تعذّر الاتصال بقاعدة Firestore. تحقق من إعداد قاعدة البيانات والاتصال بالإنترنت.';
    case 'failed-precondition':
      return 'قاعدة Firestore غير مهيأة أو تحتاج إلى فهرس للاستعلام الحالي.';
    case 'unauthenticated':
      return 'انتهت جلسة الدخول. سجّل الدخول مرة أخرى.';
    default:
      return error?.message || 'تعذّر تحميل البيانات من Firestore.';
  }
}

// ---------- البرامج ----------
export function subscribePrograms(cb, onError = () => {}) {
  const q = query(collection(db, 'programs'), orderBy('startDate', 'asc'));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, onError);
}
export function addProgram(data) {
  return addDoc(collection(db, 'programs'), { ...data, createdAt: serverTimestamp() });
}
export function updateProgram(id, data) {
  return updateDoc(doc(db, 'programs', id), data);
}
export function deleteProgram(id) {
  return deleteDoc(doc(db, 'programs', id));
}

// ---------- الشركات ----------
export function subscribeCompanies(cb, onError = () => {}) {
  return onSnapshot(collection(db, 'companies'), (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, onError);
}
export function addCompany(data) {
  return addDoc(collection(db, 'companies'), data);
}
export function updateCompany(id, data) {
  return updateDoc(doc(db, 'companies', id), data);
}
export function deleteCompany(id) {
  return deleteDoc(doc(db, 'companies', id));
}

// ---------- إعدادات الواجهة (الغلاف / البانر / بيانات التواصل) ----------
export function subscribeSettings(cb, onError = () => {}) {
  return onSnapshot(doc(db, 'settings', 'site'), (snap) => {
    cb(snap.exists() ? snap.data() : {});
  }, onError);
}
export function updateSettings(data) {
  return setDoc(doc(db, 'settings', 'site'), data, { merge: true });
}

// ---------- الدخول (لوحة التحكم فقط) ----------
export function loginAdmin(email, password) {
  return signInWithEmailAndPassword(auth, email, password);
}
export function logoutAdmin() {
  return signOut(auth);
}
export function onAuthChange(cb) {
  return onAuthStateChanged(auth, cb);
}
