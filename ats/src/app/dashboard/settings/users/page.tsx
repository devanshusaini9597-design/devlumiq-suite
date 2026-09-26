'use client';

import { useState, useEffect, useCallback, useMemo, type ElementType } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Plus,
  Shield,
  Search,
  X,
  Loader2,
  AlertTriangle,
  UserCheck,
  UserX,
  Crown,
  Eye,
  Briefcase,
  UserCog,
  RefreshCw,
  Mail,
  MoreVertical,
  Clock,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';
import { useLocale } from '@/components/providers/LocaleProvider';
import { ROLE_DISPLAY_NAMES, ROLE_DESCRIPTIONS, ROLES, Role, INVITABLE_ROLES } from '@/lib/roles';

const ASSIGNABLE_ROLES = [...INVITABLE_ROLES] as Role[];
const PAGE_SIZE = 12;

const thClass =
  'text-left py-3 px-3 text-xs font-bold text-stone-600 uppercase tracking-wider border border-stone-200 bg-stone-50 whitespace-nowrap';
const tdClass = 'py-3 px-3 text-sm border border-stone-200 align-middle';

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

function normalizeUser(raw: Partial<UserRow> & { id: string; name: string; email: string; role: Role }): UserRow {
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    role: raw.role,
    isActive: raw.isActive !== false,
    lastLoginAt: raw.lastLoginAt ?? null,
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

const ROLE_STYLE: Record<Role, { bg: string; text: string; icon: ElementType }> = {
  SUPER_ADMIN: { bg: 'bg-teal-100', text: 'text-teal-700', icon: Crown },
  OWNER: { bg: 'bg-amber-100', text: 'text-amber-800', icon: Crown },
  ADMIN: { bg: 'bg-red-100', text: 'text-red-700', icon: Crown },
  RECRUITER: { bg: 'bg-brand-100', text: 'text-brand-700', icon: Briefcase },
  HIRING_MANAGER: { bg: 'bg-violet-100', text: 'text-violet-700', icon: UserCog },
  INTERVIEWER: { bg: 'bg-amber-100', text: 'text-amber-700', icon: UserCheck },
  VIEWER: { bg: 'bg-stone-100', text: 'text-stone-600', icon: Eye },
};

function isProtectedRole(role: Role) {
  return role === 'OWNER' || role === 'SUPER_ADMIN';
}

function RoleBadge({ role }: { role: Role }) {
  const style = ROLE_STYLE[role] || ROLE_STYLE.VIEWER;
  const Icon = style.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${style.bg} ${style.text}`}>
      <Icon className="w-3 h-3" />
      {ROLE_DISPLAY_NAMES[role]}
    </span>
  );
}

function InviteModal({
  onClose,
  onCreated,
  canInviteAdmin,
}: {
  onClose: () => void;
  onCreated: (u: UserRow) => void;
  canInviteAdmin: boolean;
}) {
  const { t } = useLocale();
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('RECRUITER');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const roleOptions = useMemo(
    () =>
      ASSIGNABLE_ROLES.filter((r) => canInviteAdmin || r !== 'ADMIN').map((r) => {
        const Icon = ROLE_STYLE[r].icon;
        return {
          value: r,
          label: ROLE_DISPLAY_NAMES[r],
          description: ROLE_DESCRIPTIONS[r],
          icon: <Icon className="w-3.5 h-3.5" />,
        };
      }),
    [canInviteAdmin],
  );

  const submit = async () => {
    setError('');
    if (!name.trim()) return setError(t('users.nameRequired'));
    if (!email.trim()) return setError(t('users.emailRequired'));
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!emailOk) return setError('Enter a valid email address');
    setSaving(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase(), role }),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(data.error ?? t('users.failedCreate'));
      const user = normalizeUser(data.user);
      toast.success('Invitation sent', `${user.email} can set up their account from the email link.`);
      onCreated(user);
      onClose();
    } catch {
      setError(t('users.networkError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-stone-100 overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-brand-50 rounded-xl border border-brand-100">
              <Users className="w-4 h-4 text-brand-600" />
            </div>
            <div>
              <h2 className="font-bold text-stone-900">{t('users.inviteTitle')}</h2>
              <p className="text-[11px] text-stone-500">Secure setup link — password set by the invitee</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-stone-100 transition-colors" aria-label="Close">
            <X className="w-4 h-4 text-stone-500" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">{t('users.fullName')}</label>
            <input
              className="input-ats"
              placeholder="Jane Smith"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">{t('users.emailAddress')}</label>
            <input
              className="input-ats"
              type="email"
              placeholder="jane@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">{t('users.role')}</label>
            <PremiumSelect
              value={role}
              onChange={(v) => setRole(v as Role)}
              options={roleOptions}
              placeholder="Select a role…"
            />
            <p className="mt-1.5 text-xs text-stone-500 leading-relaxed">{ROLE_DESCRIPTIONS[role]}</p>
          </div>
          <p className="text-xs text-stone-500 bg-stone-50 border border-stone-100 rounded-xl px-3.5 py-2.5 leading-relaxed">
            {t('users.inviteNote')}
          </p>
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-stone-100 bg-stone-50/60">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 hover:bg-white transition-colors"
          >
            {t('users.cancel')}
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold shadow-sm shadow-brand-500/20 hover:bg-brand-700 disabled:opacity-60 transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {saving ? t('users.creating') : t('users.inviteUser')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function RoleSelect({
  userId,
  current,
  onUpdated,
  canAssignAdmin,
}: {
  userId: string;
  current: Role;
  onUpdated: (role: Role) => void;
  canAssignAdmin: boolean;
}) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const options = useMemo(() => {
    const base = ASSIGNABLE_ROLES.filter((r) => canAssignAdmin || r !== 'ADMIN' || r === current);
    const values = new Set(base);
    if (!values.has(current) && !isProtectedRole(current)) {
      base.unshift(current);
    }
    return base.map((r) => {
      const Icon = ROLE_STYLE[r].icon;
      return {
        value: r,
        label: ROLE_DISPLAY_NAMES[r],
        description: ROLE_DESCRIPTIONS[r],
        icon: <Icon className="w-3.5 h-3.5" />,
      };
    });
  }, [canAssignAdmin, current]);

  const change = async (role: string) => {
    if (role === current) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error('Role update failed', data.error || 'Could not change role.');
        return;
      }
      onUpdated((data.user?.role as Role) || (role as Role));
      toast.success('Role updated', `Now ${ROLE_DISPLAY_NAMES[role as Role]}.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-[168px] max-w-[220px]">
      <PremiumSelect
        value={current}
        onChange={(v) => void change(v)}
        options={options}
        disabled={saving}
        placeholder="Select role"
      />
    </div>
  );
}

export default function UsersPage() {
  const { user: me, hasPermission, loading: authLoading } = useAuth();
  const { t } = useLocale();
  const toast = useToast();
  const canManage = hasPermission('MANAGE_USERS');
  const canInviteAdmin = me?.role === 'OWNER' || me?.role === 'SUPER_ADMIN';

  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const [showInvite, setShowInvite] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<UserRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/users', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUsers([]);
        setLoadError(data.error || 'Unable to load users for this organisation.');
        return;
      }
      setUsers((data.users ?? []).map((u: UserRow) => normalizeUser(u)));
    } catch {
      setUsers([]);
      setLoadError('Network error while loading users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canManage) void load();
    else setLoading(false);
  }, [load, canManage]);

  useEffect(() => {
    setPage(0);
  }, [search, roleFilter, statusFilter]);

  const toggleActive = async (u: UserRow) => {
    if (u.id === me?.id || isProtectedRole(u.role)) return;
    setTogglingId(u.id);
    try {
      const res = await fetch(`/api/users/${u.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !u.isActive }),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error('Update failed', data.error || 'Could not update user status.');
        return;
      }
      const nextActive = data.user?.isActive ?? !u.isActive;
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, isActive: nextActive } : x)));
      toast.success(
        nextActive ? 'User reactivated' : 'User deactivated',
        nextActive ? `${u.name} can sign in again.` : `${u.name} can no longer sign in.`,
      );
    } finally {
      setTogglingId(null);
      setConfirmToggle(null);
    }
  };

  const resendInvite = async (u: UserRow) => {
    if (u.id === me?.id) return;
    setResendingId(u.id);
    try {
      const res = await fetch(`/api/users/${u.id}/resend-invite`, {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) toast.success('Invite resent', t('users.inviteResent', { email: u.email }));
      else toast.error('Invite', data?.error ?? t('users.failedResend'));
    } finally {
      setResendingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesSearch = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && u.isActive) ||
        (statusFilter === 'INACTIVE' && !u.isActive);
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageData = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const stats = {
    total: users.length,
    active: users.filter((u) => u.isActive).length,
    admins: users.filter((u) => u.role === 'ADMIN' || u.role === 'OWNER' || u.role === 'SUPER_ADMIN').length,
  };

  const roleFilterOptions = useMemo(
    () => [
      { value: 'ALL', label: t('users.allRoles') },
      ...(Object.keys(ROLES) as Role[]).map((r) => {
        const Icon = ROLE_STYLE[r].icon;
        return {
          value: r,
          label: ROLE_DISPLAY_NAMES[r],
          icon: <Icon className="w-3.5 h-3.5" />,
        };
      }),
    ],
    [t],
  );

  const statusFilterOptions = useMemo(
    () => [
      { value: 'ALL', label: 'All statuses' },
      { value: 'ACTIVE', label: t('users.activeStatus'), icon: <UserCheck className="w-3.5 h-3.5" /> },
      { value: 'INACTIVE', label: t('users.inactiveStatus'), icon: <UserX className="w-3.5 h-3.5" /> },
    ],
    [t],
  );

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-stone-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">{t('users.loading')}</span>
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <div className="p-4 bg-red-50 rounded-2xl border border-red-100">
          <Shield className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-lg font-bold text-stone-900">{t('users.accessRestricted')}</h2>
        <p className="text-stone-500 text-sm max-w-sm">{t('users.accessRestrictedDesc')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <PageHeader title={t('users.title')} subtitle={t('users.subtitle')} icon={Users}>
        <button
          type="button"
          onClick={() => setShowInvite(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold shadow-sm shadow-brand-500/20 hover:bg-brand-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          {t('users.inviteUser')}
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          { label: t('users.totalUsers'), value: stats.total, icon: Users, color: 'text-brand-600 bg-brand-50 border-brand-100' },
          { label: t('users.active'), value: stats.active, icon: UserCheck, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
          { label: t('users.admins'), value: stats.admins, icon: Crown, color: 'text-amber-700 bg-amber-50 border-amber-100' },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center gap-3 shadow-[var(--shadow-card)]"
          >
            <div className={`p-2.5 rounded-xl border ${s.color}`}>
              <s.icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 tabular-nums">{s.value}</p>
              <p className="text-xs text-stone-500 font-medium">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {loadError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-[var(--shadow-card)] min-h-[320px]">
        <div className="p-4 sm:p-6 border-b border-stone-100 flex flex-col lg:flex-row flex-wrap items-stretch lg:items-center gap-3">
          <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('users.searchPlaceholder')}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium text-stone-900 placeholder:text-stone-400 transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-44">
              <PremiumSelect
                value={roleFilter}
                onChange={setRoleFilter}
                options={roleFilterOptions}
                placeholder={t('users.allRoles')}
              />
            </div>
            <div className="w-full sm:w-40">
              <PremiumSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={statusFilterOptions}
                placeholder="All statuses"
              />
            </div>
            <button
              type="button"
              onClick={() => void load()}
              className="w-11 h-11 rounded-xl border-2 border-stone-200 hover:border-brand-300 hover:bg-brand-50/50 text-stone-600 flex items-center justify-center transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowInvite(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold shadow-sm shadow-brand-500/20 hover:bg-brand-700 transition-colors lg:hidden"
            >
              <Plus className="w-4 h-4" />
              {t('users.invite')}
            </button>
          </div>
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto p-3 sm:p-4" style={{ WebkitOverflowScrolling: 'touch' }}>
          <table className="w-full border-collapse" style={{ minWidth: '920px' }}>
            <thead>
              <tr>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-brand-600" />
                    {t('users.colUser')}
                  </span>
                </th>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <Shield className="w-3.5 h-3.5 text-brand-600" />
                    {t('users.colRole')}
                  </span>
                </th>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-600" />
                    {t('users.colStatus')}
                  </span>
                </th>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-brand-600" />
                    {t('users.colLastLogin')}
                  </span>
                </th>
                <th className={thClass}>
                  <span className="flex items-center gap-2">
                    <MoreVertical className="w-3.5 h-3.5 text-brand-600" />
                    {t('users.colActions')}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 5 }).map((__, j) => (
                      <td key={j} className={tdClass}>
                        <div className="h-10 rounded-lg bg-stone-50 animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : pageData.length === 0 ? (
                <tr>
                  <td colSpan={5} className={`${tdClass} py-16 text-center`}>
                    <div className="flex flex-col items-center gap-2">
                      <Filter className="w-8 h-8 text-stone-300" />
                      <p className="text-stone-600 font-semibold">
                        {users.length === 0 ? t('users.noFound') : 'No users match your search.'}
                      </p>
                      {users.length === 0 && (
                        <button
                          type="button"
                          onClick={() => setShowInvite(true)}
                          className="mt-2 text-sm font-semibold text-brand-600 hover:underline"
                        >
                          Invite your first teammate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                pageData.map((u) => {
                  const canEditRole = u.id !== me?.id && !isProtectedRole(u.role);
                  const canToggle = u.id !== me?.id && !isProtectedRole(u.role);
                  const canResend = u.id !== me?.id && !u.lastLoginAt && u.isActive;
                  return (
                    <tr key={u.id} className="hover:bg-stone-50/80 transition-colors">
                      <td className={tdClass}>
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                              u.isActive
                                ? 'bg-gradient-to-br from-brand-100 to-teal-100 text-brand-700'
                                : 'bg-stone-100 text-stone-400'
                            }`}
                          >
                            {u.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className={`font-semibold truncate ${u.isActive ? 'text-stone-900' : 'text-stone-400'}`}>
                              {u.name}
                            </p>
                            <p className="text-xs text-stone-400 truncate">{u.email}</p>
                          </div>
                          {u.id === me?.id && (
                            <span className="text-[11px] px-1.5 py-0.5 bg-brand-50 text-brand-700 rounded-lg font-semibold border border-brand-100">
                              {t('users.you')}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className={tdClass}>
                        {canEditRole ? (
                          <RoleSelect
                            userId={u.id}
                            current={u.role}
                            canAssignAdmin={canInviteAdmin}
                            onUpdated={(role) =>
                              setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, role } : x)))
                            }
                          />
                        ) : (
                          <RoleBadge role={u.role} />
                        )}
                      </td>
                      <td className={tdClass}>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                            u.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                              : 'bg-stone-100 text-stone-500 border-stone-200'
                          }`}
                        >
                          {u.isActive ? (
                            <>
                              <UserCheck className="w-3 h-3" />
                              {t('users.activeStatus')}
                            </>
                          ) : (
                            <>
                              <UserX className="w-3 h-3" />
                              {t('users.inactiveStatus')}
                            </>
                          )}
                        </span>
                      </td>
                      <td className={`${tdClass} text-xs text-stone-500 whitespace-nowrap`}>
                        {u.lastLoginAt
                          ? new Date(u.lastLoginAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : t('users.never')}
                      </td>
                      <td className={tdClass}>
                        <div className="flex items-center gap-1.5 relative">
                          {canResend && (
                            <button
                              type="button"
                              onClick={() => void resendInvite(u)}
                              disabled={resendingId === u.id}
                              className="w-9 h-9 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-600 flex items-center justify-center transition-all hover:scale-105 disabled:opacity-40"
                              title="Resend invitation email"
                            >
                              {resendingId === u.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Mail className="w-4 h-4" />
                              )}
                            </button>
                          )}
                          {canToggle && (
                            <button
                              type="button"
                              onClick={() => setConfirmToggle(u)}
                              disabled={togglingId === u.id}
                              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all hover:scale-105 disabled:opacity-40 ${
                                u.isActive
                                  ? 'bg-red-50 hover:bg-red-100 text-red-600'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600'
                              }`}
                              title={u.isActive ? t('users.deactivate') : t('users.reactivate')}
                            >
                              {togglingId === u.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : u.isActive ? (
                                <UserX className="w-4 h-4" />
                              ) : (
                                <UserCheck className="w-4 h-4" />
                              )}
                            </button>
                          )}
                          {!canResend && !canToggle && (
                            <span className="text-xs text-stone-400 px-2">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden p-4 space-y-3">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-stone-50 animate-pulse border border-stone-100" />
            ))
          ) : pageData.length === 0 ? (
            <p className="text-center py-10 text-sm text-stone-500 font-medium">
              {users.length === 0 ? t('users.noFound') : 'No users match your search.'}
            </p>
          ) : (
            pageData.map((u) => {
              const canEditRole = u.id !== me?.id && !isProtectedRole(u.role);
              const canToggle = u.id !== me?.id && !isProtectedRole(u.role);
              const canResend = u.id !== me?.id && !u.lastLoginAt && u.isActive;
              return (
                <div key={u.id} className="rounded-xl border border-stone-200 p-4 space-y-3 bg-white">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${
                        u.isActive
                          ? 'bg-gradient-to-br from-brand-100 to-teal-100 text-brand-700'
                          : 'bg-stone-100 text-stone-400'
                      }`}
                    >
                      {u.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-stone-900 truncate">{u.name}</p>
                      <p className="text-xs text-stone-400 truncate">{u.email}</p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold ${
                        u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {u.isActive ? t('users.activeStatus') : t('users.inactiveStatus')}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-stone-500 mb-1.5">{t('users.role')}</p>
                    {canEditRole ? (
                      <RoleSelect
                        userId={u.id}
                        current={u.role}
                        canAssignAdmin={canInviteAdmin}
                        onUpdated={(role) =>
                          setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, role } : x)))
                        }
                      />
                    ) : (
                      <RoleBadge role={u.role} />
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {canResend && (
                      <button
                        type="button"
                        onClick={() => void resendInvite(u)}
                        disabled={resendingId === u.id}
                        className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center disabled:opacity-40"
                      >
                        {resendingId === u.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                      </button>
                    )}
                    {canToggle && (
                      <button
                        type="button"
                        onClick={() => setConfirmToggle(u)}
                        disabled={togglingId === u.id}
                        className={`w-9 h-9 rounded-lg flex items-center justify-center disabled:opacity-40 ${
                          u.isActive ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
                        }`}
                      >
                        {togglingId === u.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : u.isActive ? (
                          <UserX className="w-4 h-4" />
                        ) : (
                          <UserCheck className="w-4 h-4" />
                        )}
                      </button>
                    )}
                    <p className="text-xs text-stone-400 ml-auto">
                      {t('users.lastLogin')}{' '}
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : t('users.never')}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {!loading && filtered.length > 0 && (
          <div className="px-4 sm:px-6 py-4 border-t border-stone-100 bg-stone-50/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-stone-500">
              {t('users.showingOf', {
                count: String(pageData.length),
                total: String(filtered.length),
              })}
              {filtered.length !== users.length ? ` · ${users.length} total` : ''}
            </p>
            {pageCount > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-600 disabled:opacity-40 hover:bg-white"
                >
                  Previous
                </button>
                <span className="text-xs text-stone-500 tabular-nums">
                  {page + 1} / {pageCount}
                </span>
                <button
                  type="button"
                  disabled={page >= pageCount - 1}
                  onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-600 disabled:opacity-40 hover:bg-white"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <AnimatePresence>
        {showInvite && (
          <InviteModal
            canInviteAdmin={canInviteAdmin}
            onClose={() => setShowInvite(false)}
            onCreated={(u) => {
              setUsers((prev) => [u, ...prev]);
              setPage(0);
            }}
          />
        )}
      </AnimatePresence>

      <ConfirmModal
        open={!!confirmToggle}
        title={confirmToggle?.isActive ? 'Deactivate this user?' : 'Reactivate this user?'}
        description={
          confirmToggle?.isActive
            ? `${confirmToggle.name} will lose access immediately. You can reactivate them later.`
            : `${confirmToggle?.name ?? 'This user'} will be able to sign in again.`
        }
        confirmLabel={confirmToggle?.isActive ? t('users.deactivate') : t('users.reactivate')}
        cancelLabel={t('users.cancel')}
        variant={confirmToggle?.isActive ? 'danger' : 'primary'}
        loading={!!confirmToggle && togglingId === confirmToggle.id}
        onClose={() => setConfirmToggle(null)}
        onConfirm={() => {
          if (confirmToggle) void toggleActive(confirmToggle);
        }}
      />
    </div>
  );
}
