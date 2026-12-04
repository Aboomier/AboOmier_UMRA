import { onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../firebase';

const allowedCollections = new Set(['programs', 'companies', 'settings', 'adminUsers']);

async function request(action, collectionName, { id, data } = {}) {
  if (!allowedCollections.has(collectionName)) throw new Error('مجموعة بيانات غير مدعومة.');
  const token = await auth.currentUser?.getIdToken();
  const response = await fetch('/api/firestore', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ action, collection: collectionName, ...(id ? { id } : {}), ...(data ? { data } : {}) }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.message || 'تعذّر الاتصال بقاعدة البيانات.');
    error.code = result.code || 'unavailable';
    throw error;
  }
  return result;
}

export function firestoreErrorMessage(error) {
  switch (error?.code) {
    case 'permission-denied': return 'تم رفض الوصول إلى قاعدة البيانات. تحقق من صلاحية حساب المسؤول وقواعد Firestore.';
    case 'unavailable': return 'تعذّر الاتصال بقاعدة Firestore. تحقق من إعداد قاعدة البيانات والاتصال بالإنترنت.';
    case 'failed-precondition': return 'قاعدة Firestore غير مهيأة أو تحتاج إلى فهرس للاستعلام الحالي.';
    case 'unauthenticated': return 'انتهت جلسة الدخول. سجّل الدخول مرة أخرى.';
    default: return error?.message || 'تعذّر تحميل البيانات من Firestore.';
  }
}

function subscribe(collectionName, cb, onError = () => {}) {
  let stopped = false;
  let timer;
  const refresh = async () => {
    try {
      const { documents = [] } = await request('list', collectionName);
      if (!stopped) cb(documents);
    } catch (error) {
      if (!stopped) onError(error);
    } finally {
      if (!stopped) timer = setTimeout(refresh, 12000);
    }
  };
  refresh();
  return () => { stopped = true; clearTimeout(timer); };
}

export function subscribePrograms(cb, onError) { return subscribe('programs', cb, onError); }
export function addProgram(data) { return request('create', 'programs', { data }); }
export function updateProgram(id, data) { return request('update', 'programs', { id, data }); }
export function deleteProgram(id) { return request('delete', 'programs', { id }); }

export function subscribeCompanies(cb, onError) { return subscribe('companies', cb, onError); }
export function addCompany(data) { return request('create', 'companies', { data }); }
export function updateCompany(id, data) { return request('update', 'companies', { id, data }); }
export function deleteCompany(id) { return request('delete', 'companies', { id }); }

export function subscribeSettings(cb, onError) {
  let stopped = false;
  let timer;
  const refresh = async () => {
    try {
      const { document = {} } = await request('get', 'settings', { id: 'site' });
      if (!stopped) cb(document);
    } catch (error) { if (!stopped) onError?.(error); }
    finally { if (!stopped) timer = setTimeout(refresh, 12000); }
  };
  refresh();
  return () => { stopped = true; clearTimeout(timer); };
}
export function updateSettings(data) { return request('update', 'settings', { id: 'site', data }); }

export async function getAdminRole(email) {
  if (!email) return null;
  const { document = {} } = await request('get', 'adminUsers', { id: email.trim().toLowerCase() });
  return document.role || null;
}

export function subscribeAdminUsers(cb, onError) { return subscribe('adminUsers', cb, onError); }
export function saveEditor(email) {
  const normalizedEmail = email.trim().toLowerCase();
  return request('update', 'adminUsers', {
    id: normalizedEmail,
    data: { email: normalizedEmail, role: 'editor' },
  });
}
export function removeAdminUser(email) {
  return request('delete', 'adminUsers', { id: email.trim().toLowerCase() });
}

export function loginAdmin(email, password) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}
export function sendAdminPasswordReset(email) {
  return sendPasswordResetEmail(auth, email.trim());
}
export function logoutAdmin() { return signOut(auth); }
export function onAuthChange(cb) { return onAuthStateChanged(auth, cb); }
