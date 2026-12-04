import React, { useEffect, useState } from 'react';
import { BookOpen, Building2, Image as ImageIcon, LogOut, Loader2, Users } from 'lucide-react';
import { getAdminRole, onAuthChange, logoutAdmin } from '../lib/firestore';
import Login from './Login';
import ProgramsTab from './ProgramsTab';
import CompaniesTab from './CompaniesTab';
import AppearanceTab from './AppearanceTab';
import EditorsTab from './EditorsTab';

export default function AdminApp() {
  const [user, setUser] = useState(undefined); // undefined = جاري التحقق، null = غير مسجل دخول
  const [role, setRole] = useState(undefined);
  const [roleError, setRoleError] = useState('');
  const [tab, setTab] = useState('programs');

  useEffect(() => onAuthChange(setUser), []);

  useEffect(() => {
    let active = true;
    if (!user) {
      setRole(undefined);
      setRoleError('');
      return () => { active = false; };
    }
    setRole(undefined);
    getAdminRole(user.email).then((nextRole) => {
      if (active) setRole(nextRole);
    }).catch(() => {
      if (active) {
        setRole(null);
        setRoleError('تعذّر التحقق من صلاحية الحساب. حاول مرة أخرى.');
      }
    });
    return () => { active = false; };
  }, [user]);

  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-emerald-800" size={26} />
      </div>
    );
  }
  if (!user) return <Login />;
  if (role === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-emerald-800" size={26} />
      </div>
    );
  }
  if (role !== 'admin' && role !== 'editor') {
    return (
      <div dir="rtl" className="min-h-screen bg-stone-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl p-6 w-full max-w-sm text-center">
          <h1 className="font-bold text-lg text-emerald-900 mb-2">لا توجد صلاحية للوحة الإدارة</h1>
          <p className="text-sm text-stone-500 mb-4">هذا الحساب غير مضاف كمدير أو محرر.</p>
          {roleError && <p className="text-xs text-red-600 mb-4">{roleError}</p>}
          <button onClick={logoutAdmin} className="bg-emerald-900 text-white rounded-xl px-4 py-2 text-sm font-bold">خروج</button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'programs', label: 'البرامج', icon: BookOpen },
    { id: 'companies', label: 'الشركات', icon: Building2 },
    ...(role === 'admin' ? [
      { id: 'appearance', label: 'واجهة العميل', icon: ImageIcon },
      { id: 'editors', label: 'المحررون', icon: Users },
    ] : []),
  ];

  return (
    <div dir="rtl" className="min-h-screen bg-stone-100">
      <div className="bg-emerald-900 text-white px-4 py-3 flex items-center justify-between">
        <h1 className="font-bold">لوحة تحكم البرامج</h1>
        <button onClick={logoutAdmin} className="flex items-center gap-1 text-xs bg-emerald-800 px-3 py-1.5 rounded-full">
          <LogOut size={13} /> خروج
        </button>
      </div>
      <div className="flex gap-2 px-4 py-3 bg-white border-b border-stone-200 overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={
                'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold shrink-0 ' +
                (tab === t.id ? 'bg-emerald-900 text-white' : 'bg-stone-100 text-stone-500')
              }
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>
      <div className="max-w-2xl mx-auto p-4">
        {tab === 'programs' && <ProgramsTab />}
        {tab === 'companies' && <CompaniesTab />}
        {tab === 'appearance' && role === 'admin' && <AppearanceTab />}
        {tab === 'editors' && role === 'admin' && <EditorsTab currentEmail={user.email} />}
      </div>
    </div>
  );
}
