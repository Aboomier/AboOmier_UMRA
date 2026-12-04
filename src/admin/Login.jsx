import React, { useState } from 'react';
import { LogIn, AlertCircle, KeyRound } from 'lucide-react';
import { loginAdmin, sendAdminPasswordReset } from '../lib/firestore';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      await loginAdmin(email, password);
    } catch (err) {
      if (err.code === 'auth/operation-not-allowed') {
        setError('تسجيل الدخول بالبريد وكلمة المرور غير مفعّل في إعدادات Firebase Authentication.');
      } else if (err.code === 'auth/network-request-failed') {
        setError('تعذّر الاتصال بخدمة تسجيل الدخول. تحقق من اتصال الإنترنت وحاول مجددًا.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('تم إيقاف المحاولات مؤقتًا لكثرتها. انتظر قليلًا ثم حاول مجددًا.');
      } else {
        setError('تعذّر تسجيل الدخول. تحقق من البريد وكلمة المرور، أو استخدم رابط استعادة كلمة المرور أدناه.');
      }
    }
    setLoading(false);
  }

  async function handlePasswordReset() {
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError('اكتب البريد الإلكتروني أولًا لإرسال رابط الاستعادة.');
      return;
    }
    setResetting(true);
    try {
      await sendAdminPasswordReset(email);
      setNotice('إذا كان هذا البريد مسجلًا للدخول بكلمة مرور، ستصلك رسالة استعادة قريبًا.');
    } catch (err) {
      if (err.code === 'auth/operation-not-allowed') {
        setError('تسجيل الدخول بالبريد وكلمة المرور غير مفعّل في إعدادات Firebase Authentication.');
      } else if (err.code === 'auth/network-request-failed') {
        setError('تعذّر الاتصال بخدمة تسجيل الدخول. تحقق من اتصال الإنترنت وحاول مجددًا.');
      } else {
        setError('تعذّر إرسال رابط الاستعادة. تحقق من البريد وحاول مجددًا.');
      }
    }
    setResetting(false);
  }

  return (
    <div dir="rtl" className="min-h-screen bg-emerald-900 flex items-center justify-center p-6">
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 w-full max-w-sm">
        <h1 className="font-bold text-lg text-emerald-900 mb-1">لوحة تحكم البرامج</h1>
        <p className="text-xs text-stone-400 mb-4">هذه الشاشة خاصة بك فقط، ولا يصل إليها العميل</p>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="البريد الإلكتروني"
          dir="ltr"
          className="w-full border border-stone-200 rounded-xl py-2.5 px-3 text-sm mb-3"
        />
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          placeholder="كلمة المرور"
          dir="ltr"
          className="w-full border border-stone-200 rounded-xl py-2.5 px-3 text-sm mb-3"
        />
        <button
          type="button"
          onClick={handlePasswordReset}
          disabled={resetting}
          className="w-full text-emerald-900 text-xs font-bold flex items-center justify-center gap-1 mb-3 disabled:opacity-60"
        >
          <KeyRound size={13} /> {resetting ? 'جاري إرسال الرابط...' : 'نسيت كلمة المرور؟ أرسل رابط استعادة'}
        </button>
        {error && (
          <p role="alert" className="text-xs text-red-600 flex items-center gap-1 mb-3">
            <AlertCircle size={13} /> {error}
          </p>
        )}
        {notice && <p role="status" className="text-xs text-emerald-700 mb-3">{notice}</p>}
        <button
          disabled={loading}
          className="w-full bg-emerald-900 text-white rounded-xl py-2.5 text-sm font-bold flex items-center justify-center gap-2"
        >
          <LogIn size={15} /> {loading ? 'جاري الدخول...' : 'دخول'}
        </button>
      </form>
    </div>
  );
}
