'use client';

import { useEffect, useRef, useState } from 'react';
import {
  KeyRound, ShieldCheck, Eye, EyeOff, Loader2,
  Camera,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Field, inputClass, Button, Avatar, cx,
} from '@/components/hrms/ui';
import { api, fetchCurrentEmployee, toastSuccess, toastError } from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─── Pref keys stored in localStorage ────────────────────────────────────────
const PREF_LANGUAGE  = 'hrms_pref_language';
const PREF_TIMEZONE  = 'hrms_pref_timezone';
const PREF_NOTIF     = 'hrms_pref_notifications';

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi (हिन्दी)' },
  { value: 'ar', label: 'Arabic (العربية)' },
  { value: 'fr', label: 'French (Français)' },
  { value: 'de', label: 'German (Deutsch)' },
  { value: 'es', label: 'Spanish (Español)' },
  { value: 'zh', label: 'Chinese (中文)' },
  { value: 'ja', label: 'Japanese (日本語)' },
];

const TIMEZONES = [
  'Asia/Kolkata', 'UTC', 'America/New_York', 'America/Chicago',
  'America/Los_Angeles', 'Europe/London', 'Europe/Paris', 'Europe/Berlin',
  'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney',
  'Asia/Riyadh', 'Africa/Nairobi', 'America/Toronto', 'Asia/Kuala_Lumpur',
];

type NotifPrefs = {
  leaveUpdates: boolean;
  payrollAlerts: boolean;
  taskReminders: boolean;
  systemAnnouncements: boolean;
};

const DEFAULT_NOTIF: NotifPrefs = {
  leaveUpdates: true,
  payrollAlerts: true,
  taskReminders: true,
  systemAnnouncements: true,
};

function readPref<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) as T : fallback; } catch { return fallback; }
}

export default function AccountSettingsPage() {
  const { t } = useLocale();
  // ── Password ──
  const [currentPw, setCurrentPw] = useState('');
  const [newPw,     setNewPw]     = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [saving,    setSaving]    = useState(false);
  const [showCur,   setShowCur]   = useState(false);
  const [showNew,   setShowNew]   = useState(false);
  const [showCon,   setShowCon]   = useState(false);

  // ── Avatar ──
  const [me, setMe] = useState<{ id: string; firstName: string; lastName: string; photoUrl?: string | null } | null>(null);
  const [photoUrl,  setPhotoUrl]  = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Preferences ──
  const [language, setLanguage] = useState('en');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [notif,    setNotif]    = useState<NotifPrefs>(DEFAULT_NOTIF);
  const [prefSaving, setPrefSaving] = useState(false);

  useEffect(() => {
    setLanguage(readPref(PREF_LANGUAGE, 'en'));
    setTimezone(readPref(PREF_TIMEZONE, 'Asia/Kolkata'));
    setNotif(readPref(PREF_NOTIF, DEFAULT_NOTIF));
    fetchCurrentEmployee().then((emp) => {
      if (emp) {
        setMe(emp as typeof me);
        setPhotoUrl((emp as { photoUrl?: string | null }).photoUrl ?? null);
      }
    });
  }, []);

  const strength = newPw.length === 0 ? 0
    : newPw.length < 8 ? 1
    : /[A-Z]/.test(newPw) && /[0-9]/.test(newPw) && /[^A-Za-z0-9]/.test(newPw) ? 3
    : 2;
  const strengthLabel = ['', 'Weak', 'Good', 'Strong'][strength];
  const strengthColor = ['', 'bg-rose-400', 'bg-amber-400', 'bg-emerald-400'][strength];

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPw || !newPw || !confirmPw) return toastError('All fields are required');
    if (newPw !== confirmPw) return toastError('New passwords do not match');
    if (newPw.length < 8) return toastError('Password must be at least 8 characters');
    if (newPw === currentPw) return toastError('New password must be different from current');
    setSaving(true);
    try {
      await api.post('/api/hrms/me/change-password', { currentPassword: currentPw, newPassword: newPw });
      toastSuccess('Password changed', 'Your password has been updated successfully.');
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
    } catch (err) {
      toastError('Failed to change password', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toastError('Image must be under 5 MB'); return; }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/hrms/upload', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Upload failed');
      const url: string = data.url;
      await api.patch('/api/hrms/me', { photoUrl: url });
      setPhotoUrl(url);
      toastSuccess('Photo updated', 'Your profile photo has been saved.');
    } catch (err) {
      toastError('Upload failed', (err as Error).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function savePreferences() {
    setPrefSaving(true);
    try {
      localStorage.setItem(PREF_LANGUAGE, JSON.stringify(language));
      localStorage.setItem(PREF_TIMEZONE, JSON.stringify(timezone));
      localStorage.setItem(PREF_NOTIF,    JSON.stringify(notif));
      toastSuccess('Preferences saved', 'Your settings have been updated.');
    } catch {
      toastError('Could not save preferences');
    } finally {
      setPrefSaving(false);
    }
  }

  const name = me ? `${me.firstName} ${me.lastName}` : 'Me';

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('settingsAccount.eyebrow')}
        title={t('settingsAccount.title')}
        description={t('settingsAccount.description')}
        icon={ShieldCheck}
        accent="brand"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Account Settings' },
        ]}
      />

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-2 max-w-4xl">

        {/* ── Avatar ─────────────────────────────────────────────────── */}
        <SectionCard title="Profile Photo" description="Upload a photo that appears across the system." padding="lg">
          <div className="flex items-center gap-5 mt-4">
            <div className="relative shrink-0">
              <Avatar name={name} size={72} photoUrl={photoUrl} />
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-md hover:bg-brand-700 transition-colors disabled:opacity-60"
                title="Change photo"
              >
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-stone-800 text-sm">{name}</p>
              <p className="text-xs text-stone-500 mt-0.5">JPG, PNG or WebP · max 5 MB</p>
              <div className="flex gap-2 mt-2.5">
                <Button variant="secondary" size="sm" icon={Camera} onClick={() => fileRef.current?.click()} disabled={uploading}>
                  {uploading ? 'Uploading…' : 'Change Photo'}
                </Button>
                {photoUrl && (
                  <Button variant="ghost" size="sm" onClick={async () => {
                    try { await api.patch('/api/hrms/me', { photoUrl: null }); setPhotoUrl(null); toastSuccess('Photo removed'); }
                    catch (err) { toastError('Could not remove photo', (err as Error).message); }
                  }}>Remove</Button>
                )}
              </div>
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
        </SectionCard>

        {/* ── Password ────────────────────────────────────────────────── */}
        <SectionCard title="Change Password" description="Choose a strong password you haven't used before." padding="lg">
          <form onSubmit={handleChangePassword} className="space-y-4 mt-4">
            <Field label="Current Password" required>
              <div className="relative">
                <input type={showCur ? 'text' : 'password'} className={cx(inputClass, 'pr-10')} value={currentPw}
                  onChange={e => setCurrentPw(e.target.value)} autoComplete="current-password" placeholder="Enter current password" />
                <button type="button" tabIndex={-1} onClick={() => setShowCur(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                  {showCur ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </Field>
            <Field label="New Password" required>
              <div className="relative">
                <input type={showNew ? 'text' : 'password'} className={cx(inputClass, 'pr-10')} value={newPw}
                  onChange={e => setNewPw(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" />
                <button type="button" tabIndex={-1} onClick={() => setShowNew(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {newPw.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1">{[1, 2, 3].map(i => <div key={i} className={cx('h-1 flex-1 rounded-full transition-all', i <= strength ? strengthColor : 'bg-stone-200')} />)}</div>
                  <p className="text-[11px] text-stone-500">{strengthLabel} — use uppercase, numbers, and symbols.</p>
                </div>
              )}
            </Field>
            <Field label="Confirm New Password" required>
              <div className="relative">
                <input type={showCon ? 'text' : 'password'}
                  className={cx(inputClass, 'pr-10', confirmPw && confirmPw !== newPw ? 'border-rose-300 focus:ring-rose-400' : '')}
                  value={confirmPw} onChange={e => setConfirmPw(e.target.value)} autoComplete="new-password" placeholder="Re-enter new password" />
                <button type="button" tabIndex={-1} onClick={() => setShowCon(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                  {showCon ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPw && confirmPw !== newPw && <p className="text-[11px] text-rose-500 mt-1">Passwords do not match</p>}
            </Field>
            <div className="flex justify-end pt-1">
              <Button type="submit" variant="primary" icon={saving ? undefined : KeyRound}
                disabled={saving || !currentPw || !newPw || !confirmPw || newPw !== confirmPw}>
                {saving ? <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" />Saving…</> : 'Change Password'}
              </Button>
            </div>
          </form>
        </SectionCard>

        {/* ── Language & Timezone ──────────────────────────────────────── */}
        <SectionCard title="Language & Timezone" description="Set your preferred language and local time zone." padding="lg">
          <div className="space-y-4 mt-4">
            <Field label="Display Language">
              <select value={language} onChange={e => setLanguage(e.target.value)} className={inputClass}>
                {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </Field>
            <Field label="Timezone">
              <select value={timezone} onChange={e => setTimezone(e.target.value)} className={inputClass}>
                {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz.replace('_', ' ')}</option>)}
              </select>
            </Field>
          </div>
        </SectionCard>

        {/* ── Notification Preferences ─────────────────────────────────── */}
        <SectionCard title="Notification Preferences" description="Choose which events trigger in-app notifications." padding="lg">
          <div className="space-y-3 mt-4">
            {(Object.entries(notif) as [keyof NotifPrefs, boolean][]).map(([key, val]) => {
              const labels: Record<keyof NotifPrefs, string> = {
                leaveUpdates: 'Leave request updates',
                payrollAlerts: 'Payroll & payslip alerts',
                taskReminders: 'Task & onboarding reminders',
                systemAnnouncements: 'System announcements',
              };
              return (
                <label key={key} className="flex items-center gap-3 cursor-pointer group">
                  <div className="relative">
                    <input type="checkbox" className="sr-only peer" checked={val}
                      onChange={e => setNotif(p => ({ ...p, [key]: e.target.checked }))} />
                    <div className={cx(
                      'w-9 h-5 rounded-full transition-colors',
                      val ? 'bg-brand-600' : 'bg-stone-200',
                    )} />
                    <div className={cx(
                      'absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform',
                      val ? 'translate-x-4' : 'translate-x-0',
                    )} />
                  </div>
                  <span className="text-sm text-stone-700 group-hover:text-stone-900">{labels[key]}</span>
                </label>
              );
            })}
          </div>
        </SectionCard>

      </div>

      {/* Save prefs row */}
      <div className="max-w-4xl flex justify-end">
        <Button variant="primary" onClick={savePreferences} disabled={prefSaving}>
          {prefSaving ? <><Loader2 className="w-4 h-4 mr-1.5 animate-spin" />Saving…</> : 'Save Preferences'}
        </Button>
      </div>
    </div>
  );
}
