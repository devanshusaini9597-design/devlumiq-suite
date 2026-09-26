'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Bell, Shield, Save, Check, Mail, Settings, Loader2,
  Eye, EyeOff, Lock, KeyRound, Palette, Building2, Globe,
  Smartphone, Monitor, Sun, Moon, Sparkles, ChevronRight,
  ClipboardCopy, LogOut, AlertTriangle, AtSign,
  Clock, BarChart3, Zap, CreditCard, Key,
  ArrowRight, ShieldCheck,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import RoleBadge from '@/components/ui/RoleBadge';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useToast } from '@/components/ui/Toast';
import { required, email as validateEmail } from '@/lib/validation';
import { useAuth } from '@/hooks/useAuth';
import type { Permission } from '@/lib/roles';
import BillingSettings from '@/components/dashboard/BillingSettings';
import ApiKeyManager from '@/components/dashboard/ApiKeyManager';
import SsoSettings from '@/components/dashboard/SsoSettings';
import { PushNotificationSettings } from '@/components/dashboard/PushNotificationSettings';
import TimezoneSelect from '@/components/ui/TimezoneSelect';
import IntegrationsManager from '@/components/dashboard/IntegrationsManager';
import HrmsSyncCard from '@/components/dashboard/HrmsSyncCard';

// ── nav tabs ────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'profile',       labelKey: 'settings.profile',        icon: User,           permission: null },
  { id: 'notifications', labelKey: 'settings.notifications',  icon: Bell,           permission: null },
  { id: 'security',      labelKey: 'settings.security',       icon: Shield,         permission: null },
  { id: 'appearance',    labelKey: 'settings.tab.appearance', icon: Palette,        permission: null },
  { id: 'workspace',     labelKey: 'settings.tab.workspace',  icon: Building2,      permission: 'MANAGE_COMPANY' as Permission },
  { id: 'billing',       labelKey: 'settings.tab.billing',    icon: CreditCard,     permission: 'MANAGE_SETTINGS' as Permission },
  { id: 'api-keys',      labelKey: 'settings.tab.apiKeys',    icon: Key,            permission: 'MANAGE_API_KEYS' as Permission },
  { id: 'integrations',  labelKey: 'settings.tab.integrations', icon: Zap,          permission: 'MANAGE_INTEGRATIONS' as Permission },
  { id: 'danger',        labelKey: 'settings.tab.danger',     icon: AlertTriangle,  permission: null },
] as const;

type TabId = (typeof TABS)[number]['id'];

type NotificationPrefs = {
  emailDigest: boolean;
  callbackReminders: boolean;
  candidateUpdates: boolean;
  weeklyDigest: boolean;
  interviewReminder: boolean;
  offerAlerts: boolean;
};

type AppearancePrefs = {
  theme: 'light' | 'dark' | 'system';
  density: 'comfortable' | 'compact';
};

type SessionRow = {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
};

function detectBrowserUtcOffset(): string {
  try {
    const iana = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (iana) return iana;
  } catch {
    /* fall through to offset */
  }
  try {
    const offsetMin = -new Date().getTimezoneOffset();
    const sign = offsetMin >= 0 ? '+' : '-';
    const abs = Math.abs(offsetMin);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    if (h === 0 && m === 0) return 'UTC';
    return m === 0 ? `UTC${sign}${h}` : `UTC${sign}${h}:${String(m).padStart(2, '0')}`;
  } catch {
    return 'UTC';
  }
}

/** Parse a User-Agent into a human-readable device label. */
function parseUa(ua: string | null): { label: string; mobile: boolean } {
  if (!ua) return { label: 'Unknown device', mobile: false };
  const mobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  let browser = 'Browser';
  if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/Chrome\//.test(ua) && !/Edg\//.test(ua)) browser = 'Chrome';
  else if (/Firefox\//.test(ua)) browser = 'Firefox';
  else if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) browser = 'Safari';
  else if (/OPR\/|Opera\//.test(ua)) browser = 'Opera';

  let os = 'Unknown OS';
  if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad/i.test(ua)) os = 'iOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return { label: `${browser} on ${os}`, mobile };
}

function prettyPlan(plan: string | null | undefined): string {
  if (!plan) return 'Free';
  const map: Record<string, string> = {
    FREE: 'Free',
    STARTER: 'Starter',
    GROWTH: 'Growth',
    PROFESSIONAL: 'Professional',
    BUSINESS: 'Business',
    ENTERPRISE: 'Enterprise',
  };
  const upper = plan.toUpperCase();
  if (map[upper]) return map[upper];
  return plan
    .replace(/[_-]+/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function applyAppearance(theme: AppearancePrefs['theme'], density: AppearancePrefs['density']) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.density = density;
}

function isValidWebsite(raw: string): boolean {
  const s = raw.trim();
  if (!s) return true;
  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    // eslint-disable-next-line no-new
    new URL(withProto);
    return true;
  } catch {
    return false;
  }
}

// ── small helpers ───────────────────────────────────────────────────────────
const sectionHd = (icon: React.ReactNode, title: string, subtitle?: string) => (
  <div className="flex items-center gap-3 mb-6">
    <div className="p-2.5 rounded-xl bg-stone-100">{icon}</div>
    <div>
      <h2 className="text-base font-bold text-stone-900">{title}</h2>
      {subtitle && <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>}
    </div>
  </div>
);

const inputCls = (err?: string, icons?: 'left' | 'right' | 'both') => {
  const icon =
    icons === 'left' ? 'input-icon-left' :
    icons === 'right' ? 'input-icon-right' :
    icons === 'both' ? 'input-icon-both' : '';
  return `input-ats ${icon} ${err ? 'border-red-400 focus:border-red-400' : ''}`.trim();
};

function FieldError({ msg }: { msg?: string }) {
  return msg ? (
    <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
      <AlertTriangle className="w-3 h-3" />
      {msg}
    </p>
  ) : null;
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center justify-between py-3 cursor-pointer group">
      <span className="font-medium text-stone-700 text-sm group-hover:text-stone-900 transition-colors">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-brand-500/30 ${checked ? 'bg-brand-500' : 'bg-stone-200'}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
      </button>
    </label>
  );
}

function SaveBtn({
  saving,
  saved,
  label,
  savedLabel,
  savingLabel,
  onClick,
  disabled,
}: {
  saving: boolean;
  saved: boolean;
  label: string;
  savedLabel: string;
  savingLabel: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={saving || disabled}
      whileHover={{ scale: saving || disabled ? 1 : 1.015 }}
      whileTap={{ scale: 0.97 }}
      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all disabled:opacity-70 ${
        saved
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          : 'btn-primary !px-5 !py-2.5 !text-sm'
      }`}
    >
      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
      {saving ? savingLabel : saved ? savedLabel : label}
    </motion.button>
  );
}

const DEFAULT_NOTIFS: NotificationPrefs = {
  emailDigest: false,
  callbackReminders: true,
  candidateUpdates: true,
  weeklyDigest: false,
  interviewReminder: true,
  offerAlerts: true,
};

// ── main component ──────────────────────────────────────────────────────────
export default function SettingsPage() {
  const { t } = useLocale();
  const toast = useToast();
  const router = useRouter();
  const { hasPermission, loading: authLoading } = useAuth();

  const [tab, setTab] = useState<TabId>('profile');
  const [deepLinkReady, setDeepLinkReady] = useState(false);
  const focusMfa = useRef(false);
  const mfaSectionRef = useRef<HTMLDivElement>(null);

  const visibleTabs = useMemo(() => {
    if (authLoading) return TABS.filter((t) => t.permission === null);
    return TABS.filter((t) => !t.permission || hasPermission(t.permission));
  }, [authLoading, hasPermission]);

  // Deep links: ?tab=… and ?mfa=1
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('mfa') === '1') {
      focusMfa.current = true;
      setTab('security');
    } else {
      const requested = params.get('tab');
      if (requested && TABS.some((t) => t.id === requested)) {
        setTab(requested as TabId);
      }
    }
    setDeepLinkReady(true);
  }, []);

  // If current tab becomes inaccessible after RBAC resolves, fall back to profile
  useEffect(() => {
    if (authLoading || !deepLinkReady) return;
    const allowed = visibleTabs.some((t) => t.id === tab);
    if (!allowed) setTab('profile');
  }, [authLoading, deepLinkReady, visibleTabs, tab]);

  // Scroll/focus MFA when ?mfa=1
  useEffect(() => {
    if (tab !== 'security' || !focusMfa.current) return;
    const t = window.setTimeout(() => {
      mfaSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      mfaSectionRef.current?.querySelector<HTMLElement>('button, input')?.focus();
      focusMfa.current = false;
    }, 280);
    return () => window.clearTimeout(t);
  }, [tab]);

  // ── profile ───────────────────────────────────────────────────────────────
  const [userEmail, setUserEmail] = useState('');
  const [userName, setUserName] = useState('');
  const [userRole, setUserRole] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [memberSince, setMemberSince] = useState('—');
  const [planLabel, setPlanLabel] = useState('Free');
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const [profileErrors, setProfileErrors] = useState<{ name?: string; email?: string }>({});
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  // ── password ──────────────────────────────────────────────────────────────
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSaved, setPwSaved] = useState(false);
  const [pwErrors, setPwErrors] = useState<{ current?: string; new?: string; confirm?: string }>({});

  // ── notifications ─────────────────────────────────────────────────────────
  const [notifs, setNotifs] = useState<NotificationPrefs>({ ...DEFAULT_NOTIFS });
  const [notifSaving, setNotifSaving] = useState(false);
  const [notifSaved, setNotifSaved] = useState(false);

  // ── appearance ────────────────────────────────────────────────────────────
  const [theme, setTheme] = useState<AppearancePrefs['theme']>('light');
  const [density, setDensity] = useState<AppearancePrefs['density']>('comfortable');
  const [appearanceSaving, setAppearanceSaving] = useState(false);
  const [appearanceSaved, setAppearanceSaved] = useState(false);

  // ── sessions ──────────────────────────────────────────────────────────────
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [revokingSessions, setRevokingSessions] = useState(false);

  // ── MFA ───────────────────────────────────────────────────────────────────
  const [mfaStatusLoading, setMfaStatusLoading] = useState(false);
  const [orgRequiresMfa, setOrgRequiresMfa] = useState(false);
  const [mfaSetupSecret, setMfaSetupSecret] = useState<string | null>(null);
  const [mfaOtpauthUrl, setMfaOtpauthUrl] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaBackupCodes, setMfaBackupCodes] = useState<string[] | null>(null);
  const [mfaDisableCode, setMfaDisableCode] = useState('');

  // ── workspace ─────────────────────────────────────────────────────────────
  const [companyName, setCompanyName] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [companySlug, setCompanySlug] = useState('');
  const [workspaceError, setWorkspaceError] = useState<{ website?: string; name?: string }>({});
  const [workspaceSaving, setWorkspaceSaving] = useState(false);
  const [workspaceSaved, setWorkspaceSaved] = useState(false);
  const [careersFaq, setCareersFaq] = useState<Array<{ q: string; a: string; keywords: string }>>([]);
  const [faqSaving, setFaqSaving] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);
  const [appOrigin, setAppOrigin] = useState('');

  // ── danger / confirm modals ───────────────────────────────────────────────
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [signOutModalOpen, setSignOutModalOpen] = useState(false);
  const [revokeSessionsModalOpen, setRevokeSessionsModalOpen] = useState(false);
  const [disableMfaModalOpen, setDisableMfaModalOpen] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);

  const canManageCompany = !authLoading && hasPermission('MANAGE_COMPANY');

  useEffect(() => {
    if (typeof window !== 'undefined') setAppOrigin(window.location.origin);
  }, []);

  // Load profile + prefs
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/users/me', { credentials: 'include', cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          const u = json?.user;
          if (u?.email) setUserEmail(u.email);
          if (u?.name) setUserName(u.name);
          if (u?.role) setUserRole(u.role);
          if (u?.timezone) {
            setTimezone(u.timezone);
            localStorage.setItem('userTimezone', u.timezone);
          } else {
            const stored = localStorage.getItem('userTimezone');
            setTimezone(stored || detectBrowserUtcOffset());
          }
          if (u?.createdAt) {
            setMemberSince(
              new Date(u.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
            );
          }
          setPlanLabel(prettyPlan(u?.plan));
          if (typeof u?.mfaEnabled === 'boolean') setMfaEnabled(u.mfaEnabled);
          if (u?.notifications && typeof u.notifications === 'object') {
            setNotifs({
              emailDigest: !!u.notifications.emailDigest,
              callbackReminders: u.notifications.callbackReminders !== false,
              candidateUpdates: u.notifications.candidateUpdates !== false,
              weeklyDigest: !!u.notifications.weeklyDigest,
              interviewReminder: u.notifications.interviewReminder !== false,
              offerAlerts: u.notifications.offerAlerts !== false,
            });
          }
          if (u?.appearance && typeof u.appearance === 'object') {
            const th = (['light', 'dark', 'system'].includes(u.appearance.theme)
              ? u.appearance.theme
              : 'system') as AppearancePrefs['theme'];
            const dens: AppearancePrefs['density'] =
              u.appearance.density === 'compact' ? 'compact' : 'comfortable';
            setTheme(th);
            setDensity(dens);
            applyAppearance(th, dens);
          }
          return;
        }
      } catch {
        /* fall through */
      }

      try {
        const res = await fetch('/api/auth/session', { credentials: 'include', cache: 'no-store' });
        const json = await res.json();
        const u = json?.user;
        if (u?.email) setUserEmail(u.email);
        if (u?.name) setUserName(u.name);
        if (u?.role) setUserRole(u.role);
      } catch {
        if (typeof window !== 'undefined') {
          setUserEmail(localStorage.getItem('userEmail') ?? '');
          setUserName(localStorage.getItem('userName') ?? '');
        }
      }
      const stored = typeof window !== 'undefined' ? localStorage.getItem('userTimezone') : null;
      setTimezone(stored || detectBrowserUtcOffset());
    };
    void load();
  }, []);

  // Load sessions + MFA when security tab opens
  useEffect(() => {
    if (tab !== 'security') return;

    const loadSessions = async () => {
      setSessionsLoading(true);
      try {
        const res = await fetch('/api/users/me/sessions', { credentials: 'include', cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setSessions(Array.isArray(data?.sessions) ? data.sessions : []);
        }
      } catch {
        /* ignore */
      } finally {
        setSessionsLoading(false);
      }
    };

    const loadMfa = async () => {
      setMfaStatusLoading(true);
      try {
        const res = await fetch('/api/auth/mfa/setup', { credentials: 'include', cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setMfaEnabled(!!data.mfaEnabled);
          setOrgRequiresMfa(!!data.orgRequiresMfa);
        }
      } catch {
        /* ignore */
      } finally {
        setMfaStatusLoading(false);
      }
    };

    void loadSessions();
    void loadMfa();
  }, [tab]);

  // Workspace load
  useEffect(() => {
    if (tab !== 'workspace' || !canManageCompany) return;
    fetch('/api/company', { credentials: 'include', cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (data?.name) setCompanyName(data.name);
        if (data?.website) setCompanyWebsite(data.website);
        if (data?.slug) setCompanySlug(data.slug);
        if (Array.isArray(data?.careersFaq)) {
          setCareersFaq(
            data.careersFaq.map((item: { q?: string; a?: string; keywords?: string[] }) => ({
              q: item.q || '',
              a: item.a || '',
              keywords: Array.isArray(item.keywords) ? item.keywords.join(', ') : '',
            })),
          );
        }
      })
      .catch(() => {});
  }, [tab, canManageCompany]);

  const handleProfileSave = async () => {
    setProfileErrors({});
    const name = nameRef.current?.value?.trim() ?? '';
    const email = emailRef.current?.value?.trim() ?? '';
    const nameErr = required(name, t('settings.name'));
    const emailErr = validateEmail(email);
    if (nameErr || emailErr) {
      setProfileErrors({ name: nameErr ?? undefined, email: emailErr ?? undefined });
      return;
    }
    setProfileSaving(true);
    try {
      const res = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, timezone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.code === 'DEMO_READONLY') {
          localStorage.setItem('userName', name);
          localStorage.setItem('userEmail', email);
          localStorage.setItem('userTimezone', timezone);
          setUserName(name);
          setUserEmail(email);
          setProfileSaved(true);
          toast.success(t('settings.toast.demoSaved'), t('settings.toast.demoSavedDesc'));
          setTimeout(() => setProfileSaved(false), 3000);
          return;
        }
        toast.error(t('settings.toast.saveFailed'), data?.error ?? '');
        return;
      }
      localStorage.setItem('userName', data.user?.name ?? name);
      localStorage.setItem('userEmail', data.user?.email ?? email);
      localStorage.setItem('userTimezone', data.user?.timezone ?? timezone);
      setUserName(data.user?.name ?? name);
      setUserEmail(data.user?.email ?? email);
      if (data.user?.timezone) setTimezone(data.user.timezone);
      setProfileSaved(true);
      toast.success(t('settings.toast.profileUpdated'), t('settings.toast.profileUpdatedDesc'));
      setTimeout(() => setProfileSaved(false), 3000);
    } catch {
      toast.error(t('settings.toast.saveFailed'), t('settings.toast.unexpected'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handleNotifSave = async () => {
    setNotifSaving(true);
    try {
      const res = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ notifications: notifs }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(t('settings.toast.saveFailed'), data?.error ?? t('settings.toast.notifSaveFailed'));
        return;
      }
      if (data?.user?.notifications) setNotifs({ ...DEFAULT_NOTIFS, ...data.user.notifications });
      setNotifSaved(true);
      toast.success(t('settings.toast.prefsSaved'), t('settings.toast.prefsSavedDesc'));
      setTimeout(() => setNotifSaved(false), 3000);
    } catch {
      toast.error(t('settings.toast.saveFailed'), t('settings.toast.unexpected'));
    } finally {
      setNotifSaving(false);
    }
  };

  const handleAppearanceSave = async () => {
    setAppearanceSaving(true);
    try {
      const res = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appearance: { theme, density } }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(t('settings.toast.saveFailed'), data?.error ?? t('settings.toast.appearanceSaveFailed'));
        return;
      }
      const nextTheme = (data?.user?.appearance?.theme ?? theme) as AppearancePrefs['theme'];
      const nextDensity = (data?.user?.appearance?.density ?? density) as AppearancePrefs['density'];
      setTheme(nextTheme);
      setDensity(nextDensity);
      applyAppearance(nextTheme, nextDensity);
      setAppearanceSaved(true);
      toast.success(t('settings.toast.appearanceSaved'), t('settings.toast.appearanceSavedDesc'));
      setTimeout(() => setAppearanceSaved(false), 3000);
    } catch {
      toast.error(t('settings.toast.saveFailed'), t('settings.toast.unexpected'));
    } finally {
      setAppearanceSaving(false);
    }
  };

  const handlePasswordSave = async () => {
    setPwErrors({});
    if (!currentPw) {
      setPwErrors({ current: t('settings.err.currentPwRequired') });
      return;
    }
    if (newPw.length < 8) {
      setPwErrors({ new: t('settings.err.min8') });
      return;
    }
    if (newPw !== confirmPw) {
      setPwErrors({ confirm: t('settings.err.pwMismatch') });
      return;
    }
    setPwSaving(true);
    try {
      const res = await fetch('/api/users/me/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPwErrors({ current: data?.error ?? 'Failed' });
        return;
      }
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setPwSaved(true);
      toast.success(t('settings.toast.passwordUpdated'), t('settings.toast.passwordUpdatedDesc'));
      try {
        localStorage.removeItem('token');
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
      } catch { /* ignore */ }
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
      setTimeout(() => {
        router.push('/login?passwordChanged=1');
      }, 900);
    } catch {
      toast.error(t('settings.toast.failed'), t('settings.toast.unexpected'));
    } finally {
      setPwSaving(false);
    }
  };

  const handleRevokeOtherSessions = async () => {
    setRevokingSessions(true);
    try {
      const res = await fetch('/api/users/me/sessions', {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(t('settings.toast.failed'), data?.error ?? t('settings.toast.revokeFailed'));
        return;
      }
      toast.success(t('settings.toast.sessionsRevoked'), data?.message ?? t('settings.toast.sessionsRevokedDesc'));
      // Refresh list
      const listRes = await fetch('/api/users/me/sessions', { credentials: 'include', cache: 'no-store' });
      if (listRes.ok) {
        const list = await listRes.json();
        setSessions(Array.isArray(list?.sessions) ? list.sessions : []);
      } else {
        setSessions([]);
      }
    } catch {
      toast.error(t('settings.toast.failed'), t('settings.toast.unexpected'));
    } finally {
      setRevokingSessions(false);
    }
  };

  const handleMfaStart = async () => {
    setMfaBusy(true);
    setMfaBackupCodes(null);
    try {
      const res = await fetch('/api/auth/mfa/setup', {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(t('settings.toast.mfaSetupFailed'), data?.error ?? t('settings.toast.mfaSetupFailedDesc'));
        return;
      }
      setMfaSetupSecret(data.secret ?? null);
      setMfaOtpauthUrl(data.otpauthUrl ?? null);
      setMfaCode('');
      toast.success(t('settings.toast.authenticatorReady'), t('settings.toast.authenticatorReadyDesc'));
    } catch {
      toast.error(t('settings.toast.mfaSetupFailed'), t('settings.toast.unexpected'));
    } finally {
      setMfaBusy(false);
    }
  };

  const handleMfaConfirm = async () => {
    if (!/^\d{6}$/.test(mfaCode.trim())) {
      toast.error(t('settings.toast.invalidCode'), t('settings.toast.invalidCodeDesc'));
      return;
    }
    setMfaBusy(true);
    try {
      const res = await fetch('/api/auth/mfa/setup', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ code: mfaCode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(t('settings.toast.confirmFailed'), data?.error ?? t('settings.toast.confirmFailedDesc'));
        return;
      }
      setMfaEnabled(true);
      setMfaSetupSecret(null);
      setMfaOtpauthUrl(null);
      setMfaCode('');
      setMfaBackupCodes(Array.isArray(data.backupCodes) ? data.backupCodes : null);
      toast.success(t('settings.toast.mfaEnabled'), t('settings.toast.mfaEnabledDesc'));
    } catch {
      toast.error(t('settings.toast.confirmFailed'), t('settings.toast.unexpected'));
    } finally {
      setMfaBusy(false);
    }
  };

  const handleMfaDisable = async () => {
    if (!mfaDisableCode.trim()) {
      toast.error(t('settings.toast.codeRequired'), t('settings.toast.codeRequiredDesc'));
      return;
    }
    setMfaBusy(true);
    try {
      const res = await fetch('/api/auth/mfa/setup', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ code: mfaDisableCode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(t('settings.toast.disableMfaFailed'), data?.error ?? t('settings.toast.disableMfaFailedDesc'));
        return;
      }
      setMfaEnabled(false);
      setMfaDisableCode('');
      setMfaBackupCodes(null);
      setMfaSetupSecret(null);
      toast.success(t('settings.toast.mfaDisabled'), t('settings.toast.mfaDisabledDesc'));
    } catch {
      toast.error(t('settings.toast.disableMfaFailed'), t('settings.toast.unexpected'));
    } finally {
      setMfaBusy(false);
    }
  };

  const handleWorkspaceSave = async () => {
    if (!canManageCompany) return;
    setWorkspaceError({});
    const name = companyName.trim();
    if (!name) {
      setWorkspaceError({ name: t('settings.err.companyName') });
      toast.error(t('settings.toast.companyNameRequired'), t('settings.toast.companyNameRequiredDesc'));
      return;
    }
    if (!isValidWebsite(companyWebsite)) {
      setWorkspaceError({ website: t('settings.err.website') });
      return;
    }
    const slug =
      companySlug.trim() ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    setWorkspaceSaving(true);
    try {
      const res = await fetch('/api/company', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, slug, website: companyWebsite.trim() || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(t('settings.toast.saveFailed'), data?.error ?? t('settings.toast.workspaceSaveFailed'));
        return;
      }
      setCompanySlug(data.slug ?? slug);
      setWorkspaceSaved(true);
      toast.success(t('settings.toast.workspaceSaved'), t('settings.toast.workspaceSavedDesc'));
      setTimeout(() => setWorkspaceSaved(false), 3000);
    } catch {
      toast.error(t('settings.toast.saveFailed'), t('settings.toast.unexpected'));
    } finally {
      setWorkspaceSaving(false);
    }
  };

  const handleSignOutEverywhere = async () => {
    setSigningOutAll(true);
    try {
      const res = await fetch('/api/users/me/sessions', {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(t('settings.toast.failed'), data?.error ?? t('settings.toast.signOutFailed'));
        return;
      }
      toast.success(t('settings.toast.signedOut'), data?.message ?? t('settings.toast.sessionsRevokedDesc'));
    } catch {
      toast.error(t('settings.toast.failed'), t('settings.toast.unexpected'));
    } finally {
      setSigningOutAll(false);
    }
  };

  const currentUa = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const sessionsWithMeta = sessions.map((s, idx) => {
    const parsed = parseUa(s.userAgent);
    const uaMatch = !!s.userAgent && s.userAgent === currentUa;
    return { ...s, ...parsed, uaMatch, idx };
  });
  const currentSessionId =
    sessionsWithMeta.find((s) => s.uaMatch)?.id ??
    (sessionsWithMeta.length > 0 ? sessionsWithMeta[0].id : null);

  const INITIALS = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || '??';

  return (
    <PageShell>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-6"
      >
        <PageHeader icon={Settings} title={t('settings.title')} subtitle={t('settings.pageSubtitle')} />

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Sidebar */}
          <aside className="w-full lg:w-56 flex-shrink-0 space-y-4 lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-[var(--shadow-card)] text-center">
              <div className="relative inline-block">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center text-white font-extrabold text-xl shadow-lg shadow-brand-500/25 mx-auto">
                  {INITIALS}
                </div>
              </div>
              <p className="mt-3 font-bold text-stone-900 text-sm truncate">{userName || '—'}</p>
              <p className="text-stone-400 text-xs truncate">{userEmail}</p>
              {userRole && (
                <div className="mt-2 flex justify-center">
                  <RoleBadge role={userRole} showIcon />
                </div>
              )}
            </div>

            <nav className="flex lg:flex-col overflow-x-auto gap-1 lg:gap-0 rounded-2xl border border-stone-200/80 bg-white p-1 lg:p-0 lg:overflow-hidden shadow-[var(--shadow-card)]">
              {visibleTabs.map((tItem, idx) => {
                const Icon = tItem.icon;
                const active = tab === tItem.id;
                return (
                  <button
                    key={tItem.id}
                    type="button"
                    onClick={() => setTab(tItem.id)}
                    className={`flex-shrink-0 lg:w-full whitespace-nowrap flex items-center gap-2.5 lg:gap-3 px-3.5 lg:px-4 py-2.5 lg:py-3.5 text-sm font-medium transition-all rounded-xl lg:rounded-none ${
                      idx !== visibleTabs.length - 1 ? 'lg:border-b lg:border-stone-100' : ''
                    } ${
                      active
                        ? 'bg-brand-50 text-brand-700'
                        : tItem.id === 'danger'
                          ? 'text-red-500 hover:bg-red-50/60'
                          : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 flex-shrink-0 ${
                        active ? 'text-brand-600' : tItem.id === 'danger' ? 'text-red-400' : 'text-stone-400'
                      }`}
                    />
                    <span className="flex-1 text-left">{t(tItem.labelKey)}</span>
                    {active && <ChevronRight className="w-3.5 h-3.5 text-brand-400 hidden lg:block" />}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Content */}
          <div className="flex-1 min-w-0 w-full overflow-x-clip">
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.18 }}
              >
                {/* PROFILE */}
                {tab === 'profile' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-[var(--shadow-card)]">
                      {sectionHd(
                        <User className="w-4.5 h-4.5 text-brand-600" />,
                        t('settings.personalInfo'),
                        t('settings.personalInfoDesc'),
                      )}
                      <div className="space-y-5">
                        <div>
                          <label htmlFor="s-name" className="block text-sm font-semibold text-stone-700 mb-1.5">
                            {t('settings.fullName')}
                          </label>
                          <div className="relative">
                            <AtSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none flex-shrink-0" />
                            <input
                              id="s-name"
                              ref={nameRef}
                              type="text"
                              key={userName}
                              defaultValue={userName}
                              placeholder={t('settings.fullNamePlaceholder')}
                              className={inputCls(profileErrors.name, 'left')}
                            />
                          </div>
                          <FieldError msg={profileErrors.name} />
                        </div>
                        <div>
                          <label htmlFor="s-email" className="block text-sm font-semibold text-stone-700 mb-1.5">
                            {t('settings.emailAddress')}
                          </label>
                          <div className="relative">
                            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none flex-shrink-0" />
                            <input
                              id="s-email"
                              ref={emailRef}
                              type="email"
                              key={userEmail}
                              defaultValue={userEmail}
                              placeholder={t('settings.emailPlaceholder')}
                              className={inputCls(profileErrors.email, 'left')}
                            />
                          </div>
                          <FieldError msg={profileErrors.email} />
                        </div>
                        <div>
                          <label htmlFor="s-tz" className="block text-sm font-semibold text-stone-700 mb-1.5">
                            {t('settings.timezone')}
                          </label>
                          <TimezoneSelect id="s-tz" value={timezone} onChange={setTimezone} />
                          <p className="text-xs text-stone-400 mt-1.5">{t('settings.timezoneHint')}</p>
                        </div>
                      </div>
                      <div className="mt-6 flex items-center gap-3">
                        <SaveBtn
                          saving={profileSaving}
                          saved={profileSaved}
                          label={t('settings.saveChanges')}
                          savedLabel={t('settings.saved')}
                          savingLabel={t('settings.saving')}
                          onClick={handleProfileSave}
                        />
                        <span className="text-xs text-stone-400">{t('settings.changesSync')}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {[
                        {
                          icon: <BarChart3 className="w-5 h-5 text-brand-600" />,
                          label: t('settings.memberSince'),
                          value: memberSince,
                          bg: 'bg-brand-50',
                        },
                        {
                          icon: <Zap className="w-5 h-5 text-amber-600" />,
                          label: t('settings.plan'),
                          value: planLabel,
                          bg: 'bg-amber-50',
                        },
                        {
                          icon: <Clock className="w-5 h-5 text-teal-600" />,
                          label: t('settings.timezone'),
                          value:
                            timezone === 'UTC'
                              ? 'UTC±0'
                              : timezone.includes('/')
                                ? timezone.split('/').pop()!.replace(/_/g, ' ')
                                : timezone,
                          bg: 'bg-teal-50',
                        },
                      ].map((s) => (
                        <div
                          key={s.label}
                          className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-[var(--shadow-card)] flex items-center gap-4"
                        >
                          <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center flex-shrink-0`}>
                            {s.icon}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs text-stone-500 font-medium">{s.label}</p>
                            <p className="text-sm font-bold text-stone-900 truncate">{s.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* NOTIFICATIONS */}
                {tab === 'notifications' && (
                  <div className="rounded-2xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-[var(--shadow-card)]">
                    {sectionHd(
                      <Bell className="w-4.5 h-4.5 text-amber-600" />,
                      t('settings.notifPrefs'),
                      t('settings.notifPrefsDesc'),
                    )}
                    <div className="space-y-1 divide-y divide-stone-100">
                      {(
                        [
                          { key: 'emailDigest', label: t('settings.notif.emailDigest'), desc: t('settings.notif.emailDigestDesc') },
                          { key: 'callbackReminders', label: t('settings.notif.callbackReminders'), desc: t('settings.notif.callbackRemindersDesc') },
                          { key: 'candidateUpdates', label: t('settings.notif.candidateUpdates'), desc: t('settings.notif.candidateUpdatesDesc') },
                          { key: 'weeklyDigest', label: t('settings.notif.weeklyDigest'), desc: t('settings.notif.weeklyDigestDesc') },
                          { key: 'interviewReminder', label: t('settings.notif.interviewReminder'), desc: t('settings.notif.interviewReminderDesc') },
                          { key: 'offerAlerts', label: t('settings.notif.offerAlerts'), desc: t('settings.notif.offerAlertsDesc') },
                        ] as const
                      ).map(({ key, label, desc }) => (
                        <div key={key} className="py-3.5 first:pt-0 last:pb-0">
                          <div className="flex items-center justify-between gap-4">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-stone-800">{label}</p>
                              <p className="text-xs text-stone-500 mt-0.5">{desc}</p>
                            </div>
                            <Toggle
                              checked={notifs[key]}
                              onChange={(v) => setNotifs((prev) => ({ ...prev, [key]: v }))}
                              label=""
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-6">
                      <SaveBtn
                        saving={notifSaving}
                        saved={notifSaved}
                        label={t('settings.saveNotifPrefs')}
                        savedLabel={t('settings.saved')}
                        savingLabel={t('settings.saving')}
                        onClick={handleNotifSave}
                      />
                    </div>
                    <PushNotificationSettings />
                  </div>
                )}

                {/* SECURITY */}
                {tab === 'security' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-[var(--shadow-card)]">
                      {sectionHd(
                        <KeyRound className="w-4.5 h-4.5 text-emerald-600" />,
                        t('settings.passwordSection'),
                        t('settings.passwordSectionDesc'),
                      )}
                      <div className="space-y-4">
                        <div>
                          <label htmlFor="pw-cur" className="block text-sm font-semibold text-stone-700 mb-1.5">
                            {t('settings.currentPassword')}
                          </label>
                          <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                            <input
                              id="pw-cur"
                              type={showCurrent ? 'text' : 'password'}
                              value={currentPw}
                              onChange={(e) => setCurrentPw(e.target.value)}
                              placeholder={t('settings.currentPasswordPlaceholder')}
                              className={inputCls(pwErrors.current, 'both')}
                            />
                            <button
                              type="button"
                              onClick={() => setShowCurrent(!showCurrent)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-600 transition-colors rounded-lg"
                            >
                              {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                          <FieldError msg={pwErrors.current} />
                        </div>
                        <div>
                          <label htmlFor="pw-new" className="block text-sm font-semibold text-stone-700 mb-1.5">
                            {t('settings.newPassword')}
                          </label>
                          <div className="relative">
                            <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                            <input
                              id="pw-new"
                              type={showNew ? 'text' : 'password'}
                              value={newPw}
                              onChange={(e) => setNewPw(e.target.value)}
                              placeholder={t('settings.newPasswordPlaceholder')}
                              className={inputCls(pwErrors.new, 'both')}
                            />
                            <button
                              type="button"
                              onClick={() => setShowNew(!showNew)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-600 transition-colors rounded-lg"
                            >
                              {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                          {newPw && (
                            <div className="mt-2 flex gap-1">
                              {[6, 8, 10, 12].map((n) => (
                                <div
                                  key={n}
                                  className={`flex-1 h-1 rounded-full transition-colors ${
                                    newPw.length >= n ? 'bg-brand-500' : 'bg-stone-200'
                                  }`}
                                />
                              ))}
                              <span className="text-xs text-stone-400 ml-2 flex-shrink-0">
                                {newPw.length < 6 ? t('settings.pwWeak') : newPw.length < 10 ? t('settings.pwGood') : t('settings.pwStrong')}
                              </span>
                            </div>
                          )}
                          <FieldError msg={pwErrors.new} />
                        </div>
                        <div>
                          <label htmlFor="pw-con" className="block text-sm font-semibold text-stone-700 mb-1.5">
                            {t('settings.confirmPassword')}
                          </label>
                          <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                            <input
                              id="pw-con"
                              type="password"
                              value={confirmPw}
                              onChange={(e) => setConfirmPw(e.target.value)}
                              placeholder={t('settings.confirmPasswordPlaceholder')}
                              className={inputCls(pwErrors.confirm, 'left')}
                            />
                          </div>
                          {confirmPw && newPw === confirmPw && (
                            <p className="text-xs text-emerald-600 mt-1.5 flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              {t('settings.passwordsMatch')}
                            </p>
                          )}
                          <FieldError msg={pwErrors.confirm} />
                        </div>
                        <SaveBtn
                          saving={pwSaving}
                          saved={pwSaved}
                          label={t('settings.updatePassword')}
                          savedLabel={t('settings.passwordUpdatedLabel')}
                          savingLabel={t('settings.saving')}
                          onClick={handlePasswordSave}
                        />
                      </div>
                    </div>

                    {/* Sessions */}
                    <div className="rounded-2xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-[var(--shadow-card)]">
                      {sectionHd(
                        <Shield className="w-4.5 h-4.5 text-brand-600" />,
                        t('settings.sessions'),
                        t('settings.sessionsDesc'),
                      )}
                      {sessionsLoading ? (
                        <div className="flex items-center gap-2 text-sm text-stone-500 py-4">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {t('settings.loadingSessions')}
                        </div>
                      ) : sessionsWithMeta.length === 0 ? (
                        <p className="text-sm text-stone-500 py-2">{t('settings.noSessions')}</p>
                      ) : (
                        <div className="space-y-3">
                          {sessionsWithMeta.map((s) => {
                            const isCurrent = s.id === currentSessionId;
                            return (
                              <div
                                key={s.id}
                                className="flex items-center gap-4 p-4 rounded-xl border border-stone-100 bg-stone-50/60"
                              >
                                <div
                                  className={`p-2 rounded-lg ${
                                    isCurrent ? 'bg-brand-100 text-brand-700' : 'bg-stone-200 text-stone-600'
                                  }`}
                                >
                                  {s.mobile ? <Smartphone className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold text-stone-900">{s.label}</p>
                                  <p className="text-xs text-stone-500 flex items-center gap-1 mt-0.5">
                                    {isCurrent && (
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                                    )}
                                    {isCurrent
                                      ? t('settings.currentSession')
                                      : t('settings.startedAt', { date: new Date(s.createdAt).toLocaleString() })}
                                    {s.ipAddress ? ` · ${s.ipAddress}` : ''}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                      <div className="mt-5">
                        <button
                          type="button"
                          disabled={revokingSessions || sessionsWithMeta.length <= 1}
                          onClick={() => setRevokeSessionsModalOpen(true)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-amber-700 bg-amber-50 border border-amber-200 hover:bg-amber-100 transition-colors disabled:opacity-50"
                        >
                          {revokingSessions ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                          {t('settings.revokeOtherSessions')}
                        </button>
                      </div>
                    </div>

                    {/* MFA */}
                    <div
                      ref={mfaSectionRef}
                      id="mfa-section"
                      className="rounded-2xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-[var(--shadow-card)]"
                    >
                      {sectionHd(
                        <ShieldCheck className="w-4.5 h-4.5 text-brand-600" />,
                        t('settings.mfa'),
                        t('settings.mfaDesc'),
                      )}
                      {mfaStatusLoading ? (
                        <div className="flex items-center gap-2 text-sm text-stone-500">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {t('settings.mfaChecking')}
                        </div>
                      ) : (
                        <div className="space-y-5">
                          <div
                            className={`flex items-start gap-3 p-4 rounded-xl border ${
                              mfaEnabled
                                ? 'bg-emerald-50/70 border-emerald-200'
                                : 'bg-stone-50 border-stone-200'
                            }`}
                          >
                            <ShieldCheck
                              className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                                mfaEnabled ? 'text-emerald-600' : 'text-stone-400'
                              }`}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-stone-900">
                                {mfaEnabled ? t('settings.mfaEnabled') : t('settings.mfaNotEnabled')}
                              </p>
                              <p className="text-xs text-stone-500 mt-0.5">
                                {orgRequiresMfa
                                  ? t('settings.mfaOrgRequired')
                                  : t('settings.mfaRecommend')}
                              </p>
                            </div>
                          </div>

                          {!mfaEnabled && !mfaSetupSecret && (
                            <button
                              type="button"
                              disabled={mfaBusy}
                              onClick={handleMfaStart}
                              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold btn-primary !px-4 !py-2.5 disabled:opacity-60"
                            >
                              {mfaBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                              {t('settings.enableMfa')}
                            </button>
                          )}

                          {!mfaEnabled && mfaSetupSecret && (
                            <div className="space-y-4 rounded-xl border border-brand-200 bg-brand-50/40 p-5">
                              <p className="text-sm font-semibold text-stone-800">
                                {t('settings.mfaAddSecret')}
                              </p>
                              <code className="block text-xs sm:text-sm font-mono bg-white border border-stone-200 rounded-xl px-4 py-3 break-all text-stone-800">
                                {mfaSetupSecret}
                              </code>
                              {mfaOtpauthUrl && (
                                <p className="text-[11px] text-stone-500 break-all">
                                  otpauth: <span className="font-mono">{mfaOtpauthUrl}</span>
                                </p>
                              )}
                              <div>
                                <label htmlFor="mfa-code" className="block text-sm font-semibold text-stone-700 mb-1.5">
                                  {t('settings.mfaVerificationCode')}
                                </label>
                                <input
                                  id="mfa-code"
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="one-time-code"
                                  maxLength={6}
                                  value={mfaCode}
                                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                  placeholder="000000"
                                  className="w-full max-w-[200px] tracking-[0.35em] text-center font-mono text-lg px-4 py-2.5 bg-white border border-stone-200 rounded-xl focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none"
                                />
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  disabled={mfaBusy || mfaCode.length !== 6}
                                  onClick={handleMfaConfirm}
                                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold btn-primary !px-4 !py-2.5 disabled:opacity-60"
                                >
                                  {mfaBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                  {t('settings.mfaConfirmEnable')}
                                </button>
                                <button
                                  type="button"
                                  disabled={mfaBusy}
                                  onClick={() => {
                                    setMfaSetupSecret(null);
                                    setMfaOtpauthUrl(null);
                                    setMfaCode('');
                                  }}
                                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-600 border border-stone-200 hover:bg-stone-50"
                                >
                                  {t('common.cancel')}
                                </button>
                              </div>
                            </div>
                          )}

                          {mfaBackupCodes && mfaBackupCodes.length > 0 && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5 space-y-3">
                              <p className="text-sm font-bold text-amber-900">{t('settings.mfaBackupCodes')}</p>
                              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {mfaBackupCodes.map((c) => (
                                  <li
                                    key={c}
                                    className="font-mono text-xs bg-white border border-amber-100 rounded-lg px-3 py-2 text-stone-800"
                                  >
                                    {c}
                                  </li>
                                ))}
                              </ul>
                              <button
                                type="button"
                                onClick={() => {
                                  void navigator.clipboard.writeText(mfaBackupCodes.join('\n')).then(() => {
                                    toast.success(t('settings.toast.copied'), t('settings.toast.backupCopied'));
                                  });
                                }}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:text-amber-900"
                              >
                                <ClipboardCopy className="w-3.5 h-3.5" />
                                {t('settings.copyAll')}
                              </button>
                            </div>
                          )}

                          {mfaEnabled && (
                            <div className="space-y-3 pt-2 border-t border-stone-100">
                              <p className="text-sm font-semibold text-stone-800">{t('settings.disableMfa')}</p>
                              <p className="text-xs text-stone-500">
                                {t('settings.disableMfaHint')}
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  value={mfaDisableCode}
                                  onChange={(e) => setMfaDisableCode(e.target.value)}
                                  placeholder={t('settings.mfaCodePlaceholder')}
                                  className="w-full max-w-[220px] px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm"
                                />
                                <button
                                  type="button"
                                  disabled={mfaBusy || !mfaDisableCode.trim()}
                                  onClick={() => setDisableMfaModalOpen(true)}
                                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 disabled:opacity-50"
                                >
                                  {mfaBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <AlertTriangle className="w-4 h-4" />}
                                  {t('settings.disableMfa')}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <SsoSettings />
                  </div>
                )}

                {/* APPEARANCE */}
                {tab === 'appearance' && (
                  <div className="rounded-2xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-[var(--shadow-card)]">
                    {sectionHd(
                      <Palette className="w-4.5 h-4.5 text-violet-600" />,
                      t('settings.displayPrefs'),
                      t('settings.displayPrefsDesc'),
                    )}
                    <div className="space-y-8">
                      <div>
                        <p className="text-sm font-bold text-stone-700 mb-3">{t('settings.theme')}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {(
                            [
                              {
                                id: 'light' as const,
                                label: t('settings.theme.light'),
                                icon: <Sun className="w-5 h-5" />,
                                preview: (
                                  <div className="h-2.5 w-full rounded-full overflow-hidden flex">
                                    <span className="flex-1 bg-white border border-stone-200" />
                                    <span className="flex-1 bg-stone-100" />
                                    <span className="flex-1 bg-stone-200" />
                                  </div>
                                ),
                              },
                              {
                                id: 'dark' as const,
                                label: t('settings.theme.dark'),
                                icon: <Moon className="w-5 h-5" />,
                                preview: (
                                  <div className="h-2.5 w-full rounded-full overflow-hidden flex">
                                    <span className="flex-1 bg-stone-800" />
                                    <span className="flex-1 bg-stone-700" />
                                    <span className="flex-1 bg-stone-600" />
                                  </div>
                                ),
                              },
                              {
                                id: 'system' as const,
                                label: t('settings.theme.system'),
                                icon: <Monitor className="w-5 h-5" />,
                                preview: (
                                  <div className="h-2.5 w-full rounded-full overflow-hidden flex">
                                    <span className="flex-1 bg-white border-r border-stone-300" />
                                    <span className="flex-1 bg-stone-800" />
                                  </div>
                                ),
                              },
                            ]
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setTheme(opt.id);
                                applyAppearance(opt.id, density);
                              }}
                              className={`flex flex-col items-start gap-3 p-5 rounded-xl border-2 transition-all text-left ${
                                theme === opt.id
                                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                                  : 'border-stone-200 bg-stone-50/50 text-stone-500 hover:border-stone-300'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 w-full">
                                {opt.icon}
                                <span className="text-sm font-semibold">{opt.label}</span>
                              </div>
                              {opt.preview}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-sm font-bold text-stone-700 mb-3">{t('settings.layoutDensity')}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {(
                            [
                              {
                                id: 'comfortable' as const,
                                label: t('settings.density.comfortable'),
                                desc: t('settings.density.comfortableDesc'),
                                bars: ['h-2.5', 'h-2', 'h-1.5'],
                              },
                              {
                                id: 'compact' as const,
                                label: t('settings.density.compact'),
                                desc: t('settings.density.compactDesc'),
                                bars: ['h-1.5', 'h-1', 'h-0.5'],
                              },
                            ]
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setDensity(opt.id);
                                applyAppearance(theme, opt.id);
                              }}
                              className={`flex flex-col items-start gap-3 p-5 rounded-xl border-2 text-left transition-all ${
                                density === opt.id
                                  ? 'border-brand-500 bg-brand-50'
                                  : 'border-stone-200 bg-stone-50/50 hover:border-stone-300'
                              }`}
                            >
                              <div className="w-full space-y-1.5">
                                {opt.bars.map((h, i) => (
                                  <div
                                    key={i}
                                    className={`w-full rounded-sm ${h} ${
                                      density === opt.id ? 'bg-brand-400/70' : 'bg-stone-300'
                                    }`}
                                    style={{ width: `${100 - i * 18}%` }}
                                  />
                                ))}
                              </div>
                              <div>
                                <span
                                  className={`text-sm font-bold ${
                                    density === opt.id ? 'text-brand-700' : 'text-stone-800'
                                  }`}
                                >
                                  {opt.label}
                                </span>
                                <p className="text-xs text-stone-500 mt-0.5">{opt.desc}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <SaveBtn
                        saving={appearanceSaving}
                        saved={appearanceSaved}
                        label={t('settings.saveDisplayPrefs')}
                        savedLabel={t('settings.saved')}
                        savingLabel={t('settings.saving')}
                        onClick={handleAppearanceSave}
                      />
                    </div>
                  </div>
                )}

                {/* WORKSPACE */}
                {tab === 'workspace' && (
                  <div className="space-y-4">
                    {!canManageCompany ? (
                      <div className="rounded-2xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-[var(--shadow-card)]">
                        <p className="text-sm text-stone-600">
                          {t('settings.workspaceDenied')}
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="rounded-2xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-[var(--shadow-card)]">
                          {sectionHd(
                            <Building2 className="w-4.5 h-4.5 text-teal-600" />,
                            t('settings.orgProfile'),
                            t('settings.orgProfileDesc'),
                          )}
                          <div className="space-y-5">
                            <div>
                              <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                                {t('settings.orgName')}
                              </label>
                              <input
                                type="text"
                                value={companyName}
                                onChange={(e) => setCompanyName(e.target.value)}
                                className={inputCls(workspaceError.name)}
                                placeholder={t('settings.orgNamePlaceholder')}
                              />
                              <FieldError msg={workspaceError.name} />
                            </div>
                            <div>
                              <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                                {t('settings.slug')}
                              </label>
                              <div className="relative">
                                <AtSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                                <input
                                  type="text"
                                  value={companySlug}
                                  onChange={(e) =>
                                    setCompanySlug(
                                      e.target.value
                                        .toLowerCase()
                                        .replace(/[^a-z0-9-]/g, '-')
                                        .replace(/--+/g, '-'),
                                    )
                                  }
                                  className={inputCls(undefined, 'left')}
                                  placeholder={t('settings.slugPlaceholder')}
                                />
                              </div>
                              <p className="text-xs text-stone-400 mt-1.5">
                                {t('settings.slugHint')}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                                {t('settings.companyWebsite')}
                              </label>
                              <div className="relative">
                                <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                                <input
                                  type="url"
                                  value={companyWebsite}
                                  onChange={(e) => {
                                    setCompanyWebsite(e.target.value);
                                    if (workspaceError.website) setWorkspaceError((p) => ({ ...p, website: undefined }));
                                  }}
                                  className={inputCls(workspaceError.website, 'left')}
                                  placeholder={t('settings.websitePlaceholder')}
                                />
                              </div>
                              <FieldError msg={workspaceError.website} />
                            </div>
                            <p className="text-xs text-stone-500 leading-relaxed">
                              {t('settings.companyBuilderBefore')}{' '}
                              <Link href="/dashboard/company" className="font-semibold text-brand-700 hover:underline">
                                {t('settings.companyBuilder')}
                              </Link>
                              {t('settings.companyBuilderAfter')}
                            </p>
                          </div>
                          <div className="mt-6">
                            <SaveBtn
                              saving={workspaceSaving}
                              saved={workspaceSaved}
                              label={t('settings.saveOrgProfile')}
                              savedLabel={t('settings.saved')}
                              savingLabel={t('settings.saving')}
                              onClick={handleWorkspaceSave}
                              disabled={!canManageCompany}
                            />
                          </div>
                        </div>

                        <div className="rounded-2xl border border-brand-200/60 bg-gradient-to-br from-brand-50 to-teal-50/30 p-6 shadow-[var(--shadow-card)]">
                          <div className="flex items-center gap-3 mb-4">
                            <Sparkles className="w-5 h-5 text-brand-600" />
                            <div>
                              <h3 className="font-bold text-stone-900">{t('settings.careersPage')}</h3>
                              <p className="text-xs text-stone-500 mt-0.5">{t('settings.careersPageDesc')}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 p-3 rounded-xl bg-white border border-stone-200 mb-3">
                            <Globe className="w-4 h-4 text-stone-400 flex-shrink-0" />
                            <code className="text-xs text-stone-700 flex-1 truncate">/careers</code>
                            <a
                              href="/careers"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-bold text-brand-600 hover:text-brand-700 flex-shrink-0 flex items-center gap-1"
                            >
                              {t('settings.open')} <ChevronRight className="w-3 h-3" />
                            </a>
                          </div>
                          <p className="text-xs font-semibold text-stone-600 mb-2">{t('settings.embedSnippet')}</p>
                          <div className="rounded-xl bg-stone-900 text-stone-100 p-3 relative mb-1">
                            <pre className="text-[11px] leading-relaxed whitespace-pre-wrap break-all pr-16">{`<script src="${appOrigin || 'https://your-app'}/careers-chatbot.js" data-company="${companySlug || 'your-slug'}" async></script>`}</pre>
                            <button
                              type="button"
                              onClick={() => {
                                const snippet = `<script src="${appOrigin || window.location.origin}/careers-chatbot.js" data-company="${companySlug || 'your-slug'}" async></script>`;
                                void navigator.clipboard.writeText(snippet).then(() => {
                                  setEmbedCopied(true);
                                  toast.success(t('settings.toast.copied'), t('settings.toast.embedCopied'));
                                  setTimeout(() => setEmbedCopied(false), 2000);
                                });
                              }}
                              className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold"
                            >
                              <ClipboardCopy className="w-3 h-3" />
                              {embedCopied ? t('settings.copied') : t('settings.copy')}
                            </button>
                          </div>

                          <div className="mt-5 pt-5 border-t border-brand-200/60">
                            <p className="text-sm font-bold text-stone-800 mb-1">{t('settings.faqTitle')}</p>
                            <p className="text-xs text-stone-500 mb-3">
                              {t('settings.faqDesc')}
                            </p>
                            <div className="space-y-3">
                              {careersFaq.map((item, idx) => (
                                <div key={idx} className="rounded-xl border border-stone-200 bg-white p-4 space-y-3 shadow-sm">
                                  <input
                                    type="text"
                                    placeholder={t('settings.faqQuestion')}
                                    value={item.q}
                                    onChange={(e) =>
                                      setCareersFaq((prev) =>
                                        prev.map((row, i) => (i === idx ? { ...row, q: e.target.value } : row)),
                                      )
                                    }
                                    className="input-ats"
                                  />
                                  <textarea
                                    placeholder={t('settings.faqAnswer')}
                                    value={item.a}
                                    rows={2}
                                    onChange={(e) =>
                                      setCareersFaq((prev) =>
                                        prev.map((row, i) => (i === idx ? { ...row, a: e.target.value } : row)),
                                      )
                                    }
                                    className="input-ats resize-none"
                                  />
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      placeholder={t('settings.faqKeywords')}
                                      value={item.keywords}
                                      onChange={(e) =>
                                        setCareersFaq((prev) =>
                                          prev.map((row, i) =>
                                            i === idx ? { ...row, keywords: e.target.value } : row,
                                          ),
                                        )
                                      }
                                      className="input-ats flex-1"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setCareersFaq((prev) => prev.filter((_, i) => i !== idx))}
                                      className="px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 flex-shrink-0"
                                    >
                                      {t('settings.faqRemove')}
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="flex flex-wrap gap-2 mt-3">
                              <button
                                type="button"
                                onClick={() => setCareersFaq((prev) => [...prev, { q: '', a: '', keywords: '' }])}
                                className="px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-white"
                              >
                                {t('settings.faqAdd')}
                              </button>
                              <button
                                type="button"
                                disabled={faqSaving || !canManageCompany}
                                onClick={async () => {
                                  setFaqSaving(true);
                                  try {
                                    const payload = careersFaq
                                      .filter((f) => f.q.trim() && f.a.trim())
                                      .map((f) => ({
                                        q: f.q.trim(),
                                        a: f.a.trim(),
                                        keywords: f.keywords
                                          .split(',')
                                          .map((k) => k.trim())
                                          .filter(Boolean),
                                      }));
                                    const res = await fetch('/api/company', {
                                      method: 'PATCH',
                                      credentials: 'include',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ careersFaq: payload }),
                                    });
                                    if (!res.ok) {
                                      const d = await res.json().catch(() => ({}));
                                      throw new Error(d.error || t('settings.toast.saveFailed'));
                                    }
                                    toast.success(t('settings.toast.faqSaved'), t('settings.toast.faqSavedDesc'));
                                  } catch (e: unknown) {
                                    toast.error(t('settings.toast.faqError'), e instanceof Error ? e.message : t('settings.toast.failed'));
                                  } finally {
                                    setFaqSaving(false);
                                  }
                                }}
                                className="px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold disabled:opacity-50 hover:bg-brand-700"
                              >
                                {faqSaving ? t('common.saving') : t('settings.faqSave')}
                              </button>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* BILLING */}
                {tab === 'billing' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-stone-200/80 bg-white px-5 py-4 sm:px-6 shadow-[var(--shadow-card)]">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-xl bg-brand-50 border border-brand-100">
                          <CreditCard className="w-4.5 h-4.5 text-brand-600" />
                        </div>
                        <div>
                          <h2 className="text-base font-bold text-stone-900">{t('settings.billingTitle')}</h2>
                          <p className="text-xs text-stone-500 mt-0.5">
                            {t('settings.billingDesc')}
                          </p>
                        </div>
                      </div>
                    </div>
                    <BillingSettings />
                  </div>
                )}

                {/* API KEYS */}
                {tab === 'api-keys' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-stone-200/80 bg-white px-5 py-4 sm:px-6 shadow-[var(--shadow-card)]">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-xl bg-brand-50 border border-brand-100">
                          <Key className="w-4.5 h-4.5 text-brand-600" />
                        </div>
                        <div>
                          <h2 className="text-base font-bold text-stone-900">{t('settings.apiKeysTitle')}</h2>
                          <p className="text-xs text-stone-500 mt-0.5">
                            {t('settings.apiKeysDesc')}
                          </p>
                        </div>
                      </div>
                    </div>
                    <ApiKeyManager />
                  </div>
                )}

                {/* INTEGRATIONS */}
                {tab === 'integrations' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-[var(--shadow-card)]">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-brand-500/25 flex-shrink-0">
                            <Zap className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h2 className="text-base font-bold text-stone-900">{t('settings.integrationsTitle')}</h2>
                            <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">
                              {t('settings.integrationsDesc')}
                            </p>
                          </div>
                        </div>
                        <Link
                          href="/dashboard/integrations"
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-500/20 flex-shrink-0"
                        >
                          {t('settings.openMarketplace')}
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>

                    <HrmsSyncCard />
                    <IntegrationsManager returnUrl="/dashboard/settings?tab=integrations" />
                  </div>
                )}

                {/* DANGER ZONE */}
                {tab === 'danger' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-red-200/70 bg-gradient-to-br from-red-50/80 via-white to-white p-6 sm:p-8 shadow-[var(--shadow-card)]">
                      {sectionHd(
                        <AlertTriangle className="w-4.5 h-4.5 text-red-600" />,
                        t('settings.dangerTitle'),
                        t('settings.dangerDesc'),
                      )}
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 rounded-xl bg-white border border-amber-200/80 shadow-sm">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-stone-900">{t('settings.signOutOther')}</p>
                            <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">
                              {t('settings.signOutOtherDesc')}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={signingOutAll}
                            onClick={() => setSignOutModalOpen(true)}
                            className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 transition-colors disabled:opacity-60"
                          >
                            {signingOutAll ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <LogOut className="w-4 h-4" />
                            )}
                            {t('settings.signOutEverywhere')}
                          </button>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 rounded-xl bg-white border border-red-200 shadow-sm">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-stone-900">{t('settings.deleteAccount')}</p>
                            <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">
                              {t('settings.deleteAccountDesc')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setDeleteModalOpen(true)}
                            className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 transition-colors"
                          >
                            <AlertTriangle className="w-4 h-4" />
                            {t('settings.requestDeletion')}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      <ConfirmModal
        open={signOutModalOpen}
        title={t('settings.modal.signOutTitle')}
        description={t('settings.modal.signOutDesc')}
        confirmLabel={t('settings.modal.signOutConfirm')}
        cancelLabel={t('common.cancel')}
        variant="warning"
        loading={signingOutAll}
        onClose={() => setSignOutModalOpen(false)}
        onConfirm={() => {
          void handleSignOutEverywhere().finally(() => setSignOutModalOpen(false));
        }}
      />

      <ConfirmModal
        open={revokeSessionsModalOpen}
        title={t('settings.modal.revokeTitle')}
        description={t('settings.modal.revokeDesc')}
        confirmLabel={t('settings.modal.revokeConfirm')}
        cancelLabel={t('common.cancel')}
        variant="warning"
        loading={revokingSessions}
        onClose={() => setRevokeSessionsModalOpen(false)}
        onConfirm={() => {
          void handleRevokeOtherSessions().finally(() => setRevokeSessionsModalOpen(false));
        }}
      />

      <ConfirmModal
        open={disableMfaModalOpen}
        title={t('settings.modal.disableMfaTitle')}
        description={t('settings.modal.disableMfaDesc')}
        confirmLabel={t('settings.modal.disableMfaConfirm')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        loading={mfaBusy}
        onClose={() => setDisableMfaModalOpen(false)}
        onConfirm={() => {
          void handleMfaDisable().finally(() => setDisableMfaModalOpen(false));
        }}
      />

      <ConfirmModal
        open={deleteModalOpen}
        title={t('settings.modal.deleteTitle')}
        description={t('settings.modal.deleteDesc')}
        confirmLabel={t('settings.modal.deleteConfirm')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={() => {
          setDeleteModalOpen(false);
          toast.info(
            t('settings.toast.contactSupport'),
            t('settings.toast.contactSupportDesc'),
          );
        }}
      />
    </PageShell>
  );
}
