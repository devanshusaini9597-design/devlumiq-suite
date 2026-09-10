'use client';

/**
 * Users & Roles — wired to /api/hrms/settings/users.
 * SUPER_ADMIN / HR_ADMIN can change roles + employment status; soft-delete via DELETE.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield, Users, UserCheck, CheckCircle2, Crown, UserCog,
  Trash2, Edit3, Lock, Unlock, ChevronLeft, ChevronRight, RefreshCw, Wallet,
  ChevronDown, AlertCircle, KeyRound, Copy, ExternalLink, Briefcase,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Toolbar, Pill, Button, Avatar, EmptyState, Skeleton,
  Modal, Field, inputClass, ConfirmDialog, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, toastError, toastSuccess } from '@/lib/hrms-api';
import { useDragScroll } from '@/hooks/useDragScroll';
import { useLocale } from '@/components/providers/LocaleProvider';

type UserRole =
  | 'SUPER_ADMIN'
  | 'OWNER'
  | 'HR_ADMIN'
  | 'HR_MANAGER'
  | 'PAYROLL_ADMIN'
  | 'MANAGER'
  | 'RECRUITER'
  | 'EMPLOYEE';

type EmploymentStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'TERMINATED'
  | 'PROBATION'
  | 'ON_LEAVE'
  | 'SUSPENDED';

interface UserRow {
  id: string;
  employeeCode: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  employmentStatus: EmploymentStatus;
  employmentType: string;
  workLocation: string;
  dateOfJoining: string;
  updatedAt: string;
  department: { id: string; name: string; code: string } | null;
  designation: { id: string; title: string; level: number } | null;
}

interface UsersStats {
  total: number;
  active: number;
  terminated: number;
  admins: number;
  byRole: { role: string; count: number }[];
}

const ROLE_META: Record<UserRole, { label: string; icon: typeof Crown; bg: string; text: string; ringColor: string }> = {
  SUPER_ADMIN: { label: 'Super Admin',   icon: Crown,    bg: 'bg-violet-100', text: 'text-violet-700', ringColor: 'ring-violet-300' },
  OWNER:       { label: 'Owner',         icon: Crown,    bg: 'bg-amber-100',  text: 'text-amber-800',  ringColor: 'ring-amber-300'  },
  HR_ADMIN:    { label: 'HR Admin',      icon: Shield,   bg: 'bg-brand-100',  text: 'text-brand-700',  ringColor: 'ring-brand-300'  },
  HR_MANAGER:  { label: 'HR Manager',    icon: UserCheck,bg: 'bg-sky-100',    text: 'text-sky-700',    ringColor: 'ring-sky-300'    },
  PAYROLL_ADMIN:{ label:'Payroll Admin', icon: Wallet,   bg: 'bg-emerald-100',text: 'text-emerald-700',ringColor: 'ring-emerald-300'},
  MANAGER:     { label: 'Manager',       icon: UserCog,  bg: 'bg-amber-100',  text: 'text-amber-700',  ringColor: 'ring-amber-300'  },
  RECRUITER:   { label: 'Recruiter',     icon: Briefcase,bg: 'bg-cyan-100',   text: 'text-cyan-700',   ringColor: 'ring-cyan-300'   },
  EMPLOYEE:    { label: 'Employee',      icon: Users,    bg: 'bg-stone-100',  text: 'text-stone-600',  ringColor: 'ring-stone-300'  },
};

const STATUS_META: Record<EmploymentStatus, { label: string; tone: PillTone }> = {
  ACTIVE:     { label: 'Active',       tone: 'emerald' },
  PROBATION:  { label: 'On Probation', tone: 'sky'     },
  ON_LEAVE:   { label: 'On Leave',     tone: 'amber'   },
  INACTIVE:   { label: 'Inactive',     tone: 'stone'   },
  SUSPENDED:  { label: 'Suspended',    tone: 'rose'    },
  TERMINATED: { label: 'Terminated',   tone: 'rose'    },
};

const ROLE_FILTERS: Array<'All' | UserRole> = ['All', 'SUPER_ADMIN', 'OWNER', 'HR_ADMIN', 'HR_MANAGER', 'PAYROLL_ADMIN', 'MANAGER', 'RECRUITER', 'EMPLOYEE'];
const STATUS_FILTERS: Array<'All' | EmploymentStatus> = ['All', 'ACTIVE', 'PROBATION', 'ON_LEAVE', 'INACTIVE', 'SUSPENDED', 'TERMINATED'];
const PER_PAGE_OPTIONS = [10, 25, 50, 100];

export default function UsersSettingsPage() {
  const { t } = useLocale();
  const [users, setUsers]         = useState<UserRow[]>([]);
  const [stats, setStats]         = useState<UsersStats | null>(null);
  const [pagination, setPagination] = useState<{ total: number; page: number; limit: number; totalPages: number } | null>(null);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [page, setPage]           = useState(1);
  const [perPage, setPerPage]     = useState(25);
  const [query, setQuery]         = useState('');
  const [roleFilter, setRoleFilter]     = useState<'All' | UserRole>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | EmploymentStatus>('All');
  const [editing, setEditing]     = useState<UserRow | null>(null);
  const [deleting, setDeleting]   = useState<UserRow | null>(null);
  const [resetLink, setResetLink] = useState<string | null>(null);
  const [activeRole, setActiveRole] = useState<string | null>(null);

  const tableRef = useDragScroll<HTMLDivElement>();

  const canEdit   = useMemo(() => activeRole === 'SUPER_ADMIN' || activeRole === 'OWNER' || activeRole === 'HR_ADMIN', [activeRole]);
  const canDelete = activeRole === 'SUPER_ADMIN';

  useEffect(() => { setActiveRole(getActiveRole()); }, []);
  useEffect(() => { setPage(1); }, [query, roleFilter, statusFilter, perPage]);

  const fetchUsers = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await api.get<{
        data: UserRow[];
        pagination: { total: number; page: number; limit: number; totalPages: number };
        stats?: UsersStats;
      }>('/api/hrms/settings/users', {
        page,
        limit: perPage,
        search: query || undefined,
        roleFilter: roleFilter !== 'All' ? roleFilter : undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        includeStats: 'true',
      });
      setUsers(res.data ?? []);
      setPagination(res.pagination ?? { total: 0, page: 1, limit: 20, totalPages: 1 });
      if (res.stats) setStats(res.stats);
    } catch (e) {
      const msg = (e as Error).message || 'Failed to load users';
      setError(msg);
      toastError('Users', msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, perPage, query, roleFilter, statusFilter]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleSaveEdit = async (next: { role: UserRole; employmentStatus: EmploymentStatus }) => {
    if (!editing) return;
    try {
      await api.patch(`/api/hrms/settings/users/${editing.id}`, next);
      toastSuccess('User updated', `${editing.name}'s role and status saved.`);
      setEditing(null);
      fetchUsers();
    } catch (e) {
      toastError('Update failed', (e as Error).message);
    }
  };

  const handleToggleStatus = async (u: UserRow) => {
    if (!canEdit) { toastError('Permission denied', 'Only HR Admin / Super Admin can change status.'); return; }
    const next: EmploymentStatus = u.employmentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await api.patch(`/api/hrms/settings/users/${u.id}`, { employmentStatus: next });
      toastSuccess('Status changed', `${u.name} is now ${STATUS_META[next].label}.`);
      fetchUsers();
    } catch (e) {
      toastError('Update failed', (e as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/settings/users/${deleting.id}`);
      toastSuccess('User deactivated', `${deleting.name} has been terminated.`);
      setDeleting(null);
      fetchUsers();
    } catch (e) {
      toastError('Failed', (e as Error).message);
    }
  };

  const handleResetPassword = async (u: UserRow) => {
    if (!canEdit) { toastError('Permission denied', 'Only HR Admin / Super Admin can generate reset links.'); return; }
    try {
      const res = await api.patch<{ resetUrl?: string }>(`/api/hrms/settings/users/${u.id}`, { action: 'reset-password' });
      if (res.resetUrl) setResetLink(res.resetUrl);
      else toastSuccess('Reset link sent', `Password reset link generated for ${u.name}.`);
    } catch (e) {
      toastError('Reset failed', (e as Error).message);
    }
  };

  const headerStats = stats
    ? [
        { label: 'Total users',  value: stats.total      },
        { label: 'Active',       value: stats.active     },
        { label: 'Admins',       value: stats.admins     },
        { label: 'Terminated',   value: stats.terminated },
      ]
    : [
        { label: 'Total users', value: '—' },
        { label: 'Active',      value: '—' },
        { label: 'Admins',      value: '—' },
        { label: 'Terminated',  value: '—' },
      ];

  const roleCounts: Record<string, number> = {};
  stats?.byRole.forEach((b) => { roleCounts[b.role] = b.count; });

  const paginationPages = useMemo(() => {
    if (!pagination) return [];
    const total = pagination.totalPages;
    const cur   = pagination.page;
    const pages: (number | '…')[] = [];
    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (cur > 3)  pages.push('…');
      for (let i = Math.max(2, cur - 1); i <= Math.min(total - 1, cur + 1); i++) pages.push(i);
      if (cur < total - 2) pages.push('…');
      pages.push(total);
    }
    return pages;
  }, [pagination]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('settingsUsers.eyebrow')}
        title={t('settingsUsers.title')}
        description={t('settingsUsers.description')}
        icon={Shield}
        accent="violet"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Settings', href: '/hrms/settings' },
          { label: 'Users & Roles' },
        ]}
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={fetchUsers} disabled={refreshing}>
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
        stats={headerStats}
      />

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Super Admin"  value={roleCounts.SUPER_ADMIN ?? 0}  icon={Crown}    accent="violet"  hint="Owners" />
        <StatCard label="HR Roles"     value={(roleCounts.HR_ADMIN ?? 0) + (roleCounts.HR_MANAGER ?? 0)} icon={Shield} accent="brand" hint="HR Admin + HR Manager" />
        <StatCard label="Managers"     value={roleCounts.MANAGER ?? 0}     icon={UserCog}  accent="amber"   hint="People managers" />
        <StatCard label="Employees"    value={roleCounts.EMPLOYEE ?? 0}    icon={Users}    accent="sky"     hint="Standard accounts" />
      </div>

      {/* Filters */}
      <SectionCard padding="sm">
        <div className="space-y-3">
          <Toolbar query={query} onQueryChange={setQuery} placeholder="Search by name, email, employee code…" />

          {/* Role chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-stone-200">
            <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wide shrink-0 mr-1">Role</span>
            {ROLE_FILTERS.map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={cx(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-150 whitespace-nowrap shrink-0',
                  roleFilter === r
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300 hover:text-brand-600',
                )}
              >
                {r === 'All' ? 'All roles' : ROLE_META[r as UserRole].label}
              </button>
            ))}
          </div>

          {/* Status chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-stone-200">
            <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wide shrink-0 mr-1">Status</span>
            {STATUS_FILTERS.map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cx(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-150 whitespace-nowrap shrink-0',
                  statusFilter === s
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300 hover:text-brand-600',
                )}
              >
                {s === 'All' ? 'All statuses' : STATUS_META[s as EmploymentStatus].label}
              </button>
            ))}
          </div>
        </div>
      </SectionCard>

      {/* Table */}
      <SectionCard
        title={pagination ? `${pagination.total.toLocaleString()} users` : 'Users'}
        description={pagination ? `Page ${pagination.page} of ${pagination.totalPages || 1}` : undefined}
        padding="none"
        className="overflow-hidden"
      >
        {/* Loading / error / empty — rendered before the always-mounted table wrapper */}
        {loading && (
          <div className="p-5 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
          </div>
        )}
        {!loading && error && (
          <EmptyState icon={AlertCircle} title="Couldn't load users" description={error}
            action={<Button variant="secondary" icon={RefreshCw} onClick={fetchUsers}>Retry</Button>}
          />
        )}
        {!loading && !error && users.length === 0 && (
          <EmptyState icon={Users} title="No users found" description="Try adjusting your search or filters." />
        )}

        {/* ── Desktop table — ref always in DOM so drag-scroll listeners attach on mount ── */}
        <div
          ref={tableRef}
          className={cx(
            'overflow-x-auto scrollbar-thin scrollbar-thumb-stone-200 cursor-grab active:cursor-grabbing',
            loading || error || users.length === 0 ? 'hidden' : 'hidden md:block',
          )}
        >
          <table className="w-full min-w-[860px]">
            <thead className="bg-stone-50/80 border-b border-stone-100">
              <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-stone-500">
                <th className="px-5 py-3.5 w-[280px]">User</th>
                <th className="px-5 py-3.5 w-[140px]">Role</th>
                <th className="px-5 py-3.5 w-[160px]">Department</th>
                <th className="px-5 py-3.5 w-[120px]">Status</th>
                <th className="px-5 py-3.5 w-[120px]">Last updated</th>
                <th className="px-5 py-3.5 w-[200px] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100/80">
              <AnimatePresence>
                {users.map((u, i) => {
                  const meta    = ROLE_META[u.role]              ?? ROLE_META.EMPLOYEE;
                  const sMeta   = STATUS_META[u.employmentStatus] ?? STATUS_META.INACTIVE;
                  const RoleIcon = meta.icon;
                  return (
                    <motion.tr
                      key={u.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: Math.min(i * 0.02, 0.3) }}
                      className="hover:bg-brand-50/30 transition-colors duration-150"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={u.name} size={36} />
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-900 text-sm truncate leading-tight">{u.name}</p>
                            <p className="text-xs text-stone-400 truncate mt-0.5">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={cx(
                          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ring-1',
                          meta.bg, meta.text, meta.ringColor,
                        )}>
                          <RoleIcon className="w-3 h-3" />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-sm text-stone-600">{u.department?.name || <span className="text-stone-400">—</span>}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <Pill tone={sMeta.tone}>{sMeta.label}</Pill>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-xs text-stone-400 font-mono tabular-nums">
                          {new Date(u.updatedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setEditing(u)}
                            disabled={!canEdit}
                            title="Edit role / status"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            onClick={() => handleToggleStatus(u)}
                            disabled={!canEdit}
                            title={u.employmentStatus === 'ACTIVE' ? 'Suspend user' : 'Activate user'}
                            className={cx(
                              'inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed',
                              u.employmentStatus === 'ACTIVE'
                                ? 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                                : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100',
                            )}
                          >
                            {u.employmentStatus === 'ACTIVE'
                              ? <><Lock className="w-3.5 h-3.5" /> Suspend</>
                              : <><Unlock className="w-3.5 h-3.5" /> Activate</>}
                          </button>
                          <button
                            onClick={() => handleResetPassword(u)}
                            disabled={!canEdit}
                            title="Generate password reset link"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <KeyRound className="w-3.5 h-3.5" /> Reset
                          </button>
                          <button
                            onClick={() => setDeleting(u)}
                            disabled={!canDelete}
                            title="Terminate (deactivate)"
                            className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>

        {/* ── Mobile cards ── */}
        {!loading && !error && users.length > 0 && (
          <div className="md:hidden divide-y divide-stone-100">
            {users.map((u) => {
              const meta    = ROLE_META[u.role]              ?? ROLE_META.EMPLOYEE;
              const sMeta   = STATUS_META[u.employmentStatus] ?? STATUS_META.INACTIVE;
              const RoleIcon = meta.icon;
              return (
                <div key={u.id} className="p-4 hover:bg-stone-50/60 transition-colors">
                  <div className="flex items-start gap-3">
                    <Avatar name={u.name} size={40} />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-stone-900 truncate">{u.name}</p>
                      <p className="text-xs text-stone-400 truncate mt-0.5">{u.email}</p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className={cx(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ring-1',
                          meta.bg, meta.text, meta.ringColor,
                        )}>
                          <RoleIcon className="w-3 h-3" />
                          {meta.label}
                        </span>
                        <Pill tone={sMeta.tone}>{sMeta.label}</Pill>
                      </div>
                      {u.department && (
                        <p className="text-[11px] text-stone-400 mt-1">{u.department.name}</p>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-end gap-1.5 flex-wrap">
                    <button
                      onClick={() => setEditing(u)}
                      disabled={!canEdit}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => handleToggleStatus(u)}
                      disabled={!canEdit}
                      className={cx(
                        'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed',
                        u.employmentStatus === 'ACTIVE'
                          ? 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                          : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100',
                      )}
                    >
                      {u.employmentStatus === 'ACTIVE'
                        ? <><Lock className="w-3.5 h-3.5" /> Suspend</>
                        : <><Unlock className="w-3.5 h-3.5" /> Activate</>}
                    </button>
                    <button
                      onClick={() => handleResetPassword(u)}
                      disabled={!canEdit}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Reset pwd
                    </button>
                    <button
                      onClick={() => setDeleting(u)}
                      disabled={!canDelete}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Deactivate
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Pagination footer ── */}
        {pagination && pagination.totalPages >= 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-t border-stone-100 bg-stone-50/60">
            <div className="flex items-center gap-2 text-xs text-stone-500">
              <span>
                {pagination.total === 0
                  ? 'No results'
                  : `${(pagination.page - 1) * pagination.limit + 1}–${Math.min(pagination.page * pagination.limit, pagination.total)} of ${pagination.total.toLocaleString()}`}
              </span>
              <span className="text-stone-300">·</span>
              <label className="flex items-center gap-1 cursor-pointer">
                <span>Per page</span>
                <select
                  value={perPage}
                  onChange={(e) => setPerPage(Number(e.target.value))}
                  className="border border-stone-200 rounded-lg px-2 py-1 text-xs font-semibold bg-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 cursor-pointer"
                >
                  {PER_PAGE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={pagination.page <= 1}
                  className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-white hover:border-brand-400 hover:text-brand-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {paginationPages.map((p, idx) =>
                  p === '…' ? (
                    <span key={`ellipsis-${idx}`} className="px-2 py-1 text-xs text-stone-400 select-none">…</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setPage(p as number)}
                      className={cx(
                        'min-w-[32px] h-8 px-2 rounded-lg text-xs font-semibold border transition-all duration-150',
                        pagination.page === p
                          ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20'
                          : 'bg-white text-stone-600 border-stone-200 hover:border-brand-400 hover:text-brand-600',
                      )}
                    >
                      {p}
                    </button>
                  )
                )}

                <button
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  disabled={pagination.page >= pagination.totalPages}
                  className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-white hover:border-brand-400 hover:text-brand-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </SectionCard>

      <EditUserModal
        user={editing}
        onClose={() => setEditing(null)}
        onSave={handleSaveEdit}
        canGrantSuperAdmin={activeRole === 'SUPER_ADMIN'}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title={`Deactivate ${deleting?.name ?? 'user'}?`}
        description="The user's employment status will be set to TERMINATED. They'll no longer be able to access the workspace."
        confirmLabel="Deactivate"
        destructive
      />

      <Modal
        open={!!resetLink}
        onClose={() => setResetLink(null)}
        title="Password reset link"
        description="Share this link with the user so they can set a new password. It expires in 24 hours."
        icon={KeyRound}
        accent="violet"
        footer={
          <Button variant="secondary" onClick={() => setResetLink(null)}>Close</Button>
        }
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2 p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs font-mono text-stone-700 break-all">
            {resetLink}
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              icon={Copy}
              onClick={() => { navigator.clipboard.writeText(resetLink ?? ''); toastSuccess('Copied', 'Reset link copied to clipboard.'); }}
            >
              Copy link
            </Button>
            <Button
              variant="ghost"
              icon={ExternalLink}
              onClick={() => window.open(resetLink ?? '', '_blank')}
            >
              Open
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ─── Edit User Modal ──────────────────────────────────────────────────────── */
const ROLES_ORDERED: UserRole[] = ['EMPLOYEE', 'MANAGER', 'PAYROLL_ADMIN', 'HR_MANAGER', 'RECRUITER', 'HR_ADMIN', 'OWNER', 'SUPER_ADMIN'];
const STATUSES_ORDERED: EmploymentStatus[] = ['ACTIVE', 'PROBATION', 'ON_LEAVE', 'INACTIVE', 'SUSPENDED', 'TERMINATED'];

function StyledSelect<T extends string>({
  value,
  onChange,
  options,
  disabled,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; disabled?: boolean }[];
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={cx(
          'w-full flex items-center justify-between gap-2',
          'px-3 py-2.5 rounded-lg border text-sm font-medium text-left',
          'bg-white border-stone-200 text-stone-800',
          'hover:border-brand-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15',
          'transition-all duration-150',
          open && 'border-brand-500 ring-2 ring-brand-500/15',
          disabled && 'opacity-50 cursor-not-allowed',
        )}
      >
        <span>{selected?.label ?? '—'}</span>
        <ChevronDown className={cx('w-4 h-4 text-stone-400 transition-transform duration-200', open && 'rotate-180')} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.12 }}
            className="absolute z-50 mt-1.5 w-full bg-white border border-stone-200 rounded-xl shadow-lg shadow-stone-200/60 overflow-hidden"
          >
            {options.map((opt) => (
              <li key={opt.value}>
                <button
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => { if (!opt.disabled) { onChange(opt.value); setOpen(false); } }}
                  className={cx(
                    'w-full text-left px-3 py-2.5 text-sm font-medium flex items-center gap-2 transition-colors duration-100',
                    opt.disabled  && 'opacity-40 cursor-not-allowed text-stone-400',
                    !opt.disabled && opt.value === value
                      ? 'bg-brand-600 text-white'
                      : !opt.disabled && 'text-stone-700 hover:bg-brand-50 hover:text-brand-700',
                  )}
                >
                  {opt.value === value && !opt.disabled && (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className={opt.value !== value || opt.disabled ? 'pl-5' : ''}>{opt.label}</span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function EditUserModal({
  user, onClose, onSave, canGrantSuperAdmin,
}: {
  user: UserRow | null;
  onClose: () => void;
  onSave: (v: { role: UserRole; employmentStatus: EmploymentStatus }) => void;
  canGrantSuperAdmin: boolean;
}) {
  const [role,   setRole]   = useState<UserRole>('EMPLOYEE');
  const [status, setStatus] = useState<EmploymentStatus>('ACTIVE');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) { setRole(user.role); setStatus(user.employmentStatus); }
  }, [user]);

  const handleSave = async () => {
    setSaving(true);
    await onSave({ role, employmentStatus: status });
    setSaving(false);
  };

  const roleOptions = ROLES_ORDERED.map((r) => ({
    value: r,
    label: ROLE_META[r].label,
    disabled: r === 'SUPER_ADMIN' && !canGrantSuperAdmin,
  }));

  const statusOptions = STATUSES_ORDERED.map((s) => ({
    value: s,
    label: STATUS_META[s].label,
  }));

  return (
    <Modal
      open={!!user}
      onClose={onClose}
      title={user ? `Edit ${user.name}` : 'Edit user'}
      description="Change the user's role and employment status."
      icon={Edit3}
      accent="violet"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button variant="primary" icon={CheckCircle2} onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {user && (
          <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl border border-stone-100">
            <Avatar name={user.name} size={40} />
            <div className="min-w-0">
              <p className="font-semibold text-stone-900 text-sm truncate">{user.name}</p>
              <p className="text-xs text-stone-400 truncate">{user.email}</p>
            </div>
          </div>
        )}

        <Field label="System Role" required>
          <StyledSelect<UserRole>
            value={role}
            onChange={setRole}
            options={roleOptions}
          />
        </Field>

        <Field label="Employment Status" required>
          <StyledSelect<EmploymentStatus>
            value={status}
            onChange={setStatus}
            options={statusOptions}
          />
        </Field>

        {!canGrantSuperAdmin && (
          <p className="flex items-start gap-1.5 text-[11px] text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
            <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            Only an existing Super Admin can grant the Super Admin role.
          </p>
        )}
      </div>
    </Modal>
  );
}
