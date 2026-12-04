const allowedCollections = new Set(['programs', 'companies', 'settings', 'adminUsers']);

function encode(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
  if (typeof value === 'object') {
    if (value instanceof Date) return { timestampValue: value.toISOString() };
    return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encode(item)])) } };
  }
  return { nullValue: null };
}

function decode(value = {}) {
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('timestampValue' in value) return value.timestampValue;
  if ('nullValue' in value) return null;
  if (value.arrayValue) return (value.arrayValue.values || []).map(decode);
  if (value.mapValue) return decodeFields(value.mapValue.fields);
  return null;
}

function decodeFields(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decode(value)]));
}

function mapStatus(status) {
  if (status === 401) return 'unauthenticated';
  if (status === 403) return 'permission-denied';
  if (status === 404) return 'not-found';
  if (status === 400 || status === 412) return 'failed-precondition';
  if (status >= 500) return 'unavailable';
  return 'unknown';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ code: 'method-not-allowed', message: 'طريقة الطلب غير مدعومة.' });
  const { action, collection, id, data } = req.body || {};
  if (!allowedCollections.has(collection) || !['list', 'get', 'create', 'update', 'delete'].includes(action)) {
    return res.status(400).json({ code: 'invalid-argument', message: 'طلب قاعدة البيانات غير صالح.' });
  }
  // Firebase project IDs are public configuration. Keep a fallback because Vite
  // exposes VITE_* variables to the client build, but not necessarily to Functions.
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID || 'omra-programs';
  if (!projectId) return res.status(500).json({ code: 'failed-precondition', message: 'إعدادات Firebase غير مكتملة على الخادم.' });
  const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${collection}`;
  let url = action === 'list' ? base : `${base}/${encodeURIComponent(id || '')}`;
  const params = new URLSearchParams();
  const headers = { 'Content-Type': 'application/json' };
  const authorization = req.headers.authorization;
  if (authorization) headers.Authorization = authorization;
  let method = 'GET';
  let body;

  if (action === 'create') {
    method = 'POST';
    body = JSON.stringify({ fields: encodeFields({ ...data, ...(collection === 'programs' ? { createdAt: new Date().toISOString() } : {}) }) });
  } else if (action === 'update') {
    method = 'PATCH';
    const fields = data || {};
    for (const key of Object.keys(fields)) params.append('updateMask.fieldPaths', key);
    if (collection === 'settings' && !Object.keys(fields).length) return res.status(200).json({ ok: true });
    body = JSON.stringify({ fields: encodeFields(fields) });
  } else if (action === 'delete') method = 'DELETE';
  if (action === 'get' && collection === 'settings') method = 'GET';

  try {
    const response = await fetch(`${url}?${params}`, { method, headers, ...(body ? { body } : {}) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (action === 'get' && response.status === 404) return res.status(200).json({ document: {} });
      const code = mapStatus(response.status);
      const message = result.error?.message || 'تعذّر تنفيذ طلب قاعدة البيانات.';
      return res.status(response.status).json({ code, message });
    }
    if (action === 'list') {
      const documents = (result.documents || []).map((item) => ({ id: item.name.split('/').pop(), ...decodeFields(item.fields) }));
      documents.sort((a, b) => String(a.startDate || '').localeCompare(String(b.startDate || '')));
      return res.status(200).json({ documents });
    }
    if (action === 'get') return res.status(200).json({ document: decodeFields(result.fields) });
    if (action === 'create') return res.status(200).json({ id: result.name?.split('/').pop() });
    return res.status(200).json({ ok: true });
  } catch (error) {
    return res.status(502).json({ code: 'unavailable', message: 'تعذّر على الخادم الاتصال بـ Firestore.' });
  }
}

function encodeFields(data = {}) {
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, encode(value)]));
}
