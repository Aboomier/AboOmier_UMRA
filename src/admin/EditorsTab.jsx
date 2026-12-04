import React, { useEffect, useState } from 'react';
import { Plus, Trash2, AlertCircle, Loader2 } from 'lucide-react';
import { removeAdminUser, saveEditor, subscribeAdminUsers } from '../lib/firestore';

export default function EditorsTab({ currentEmail }) {
  const [users, setUsers] = useState([]);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState('');

  useEffect(() => subscribeAdminUsers(setUsers, () => setError('تعذّر تحميل قائمة المحررين.')), []);

  async function addEditor(event) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;
    if (normalizedEmail === currentEmail?.toLowerCase()) {
      setError('هذا الحساب مدير بالفعل.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await saveEditor(normalizedEmail);
      setEmail('');
    } catch (err) {
      setError(err?.message || 'تعذّر إضافة المحرر.');
    } finally {
      setSaving(false);
    }
  }

  async function removeEditor(targetEmail) {
    setError('');
    setRemoving(targetEmail);
    try {
      await removeAdminUser(targetEmail);
    } catch (err) {
      setError(err?.message || 'تعذّر سحب الصلاحية.');
    } finally {
      setRemoving('');
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-bold">إدارة المحررين</h2>
        <p className="text-xs text-stone-500 mt-1">المحرر يستطيع إدارة البرامج والشركات فقط. إعدادات الموقع وإدارة الصلاحيات للمدير.</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl px-3 py-2.5 flex items-start gap-2">
          <AlertCircle size={14} className="shrink-0 mt-0.5" /><span>{error}</span>
        </div>
      )}

      <form onSubmit={addEditor} className="flex gap-2">
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="بريد حساب المحرر في Firebase"
          dir="ltr"
          required
          className="flex-1 bg-white border border-stone-200 rounded-xl py-2.5 px-3 text-sm"
        />
        <button disabled={saving} className="bg-emerald-900 text-white rounded-xl px-4 text-sm font-bold flex items-center gap-1 disabled:opacity-60">
          {saving ? <Loader2 className="animate-spin" size={14} /> : <Plus size={14} />} إضافة
        </button>
      </form>

      {users.filter((item) => item.role === 'editor').map((item) => (
        <div key={item.id} className="bg-white border border-stone-200 rounded-xl p-3 flex items-center gap-3">
          <span dir="ltr" className="flex-1 text-sm">{item.email || item.id}</span>
          <span className="text-[11px] text-emerald-800 bg-emerald-50 rounded-full px-2 py-1">محرر</span>
          <button
            onClick={() => removeEditor(item.email || item.id)}
            disabled={removing === (item.email || item.id)}
            aria-label={`سحب صلاحية ${item.email || item.id}`}
            className="text-stone-400 disabled:opacity-50"
          >
            {removing === (item.email || item.id) ? <Loader2 className="animate-spin" size={15} /> : <Trash2 size={15} />}
          </button>
        </div>
      ))}
      {users.every((item) => item.role !== 'editor') && <p className="text-sm text-stone-400">لا يوجد محررون مضافون.</p>}
    </div>
  );
}
