'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users, Building2, ShieldAlert, ShieldCheck,
  Search, RefreshCw, AlertTriangle, CheckCircle2, Crown,
  UserCheck, TrendingUp, Ban, Trash2,
  ChevronLeft, ChevronRight, LogIn, Loader2, BarChart2,
  Link2, Link2Off, X,
} from 'lucide-react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useToast } from '@/components/ui/Toast';

interface Tenant {
  id: string;
  name: string;
  slug: string;
  isDemo: boolean;
  isSuspended: boolean;
  suspendedAt: string | null;
  createdAt: string;
  plan: string;
  subscriptionStatus: string;
  maxEmployees: number;
  users: number;
  employees: number;
  atsOrgId: string | null;
}

interface PlatformStats {
  overview: {
    totalTenants: number;
    activeTenants: number;
    suspendedTenants: number;
    newTenantsLast30d: number;
    newTenantsLast7d: number;
    totalUsers: number;
    totalEmployees: number;
    mrr?: number;
    arr?: number;
    churnRate30d?: number;
    canceledLast30d?: number;
    pastDueCount?: number;
    payingTenants?: number;
  };
  planDistribution: Record<string, number>;
  mrrByPlan?: Record<string, number>;
  recentTenants: Tenant[];
}

interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

const PLAN_COLORS: Record<string, string> = {
  FREE: 'bg-gray-100 text-gray-700',
  STARTER: 'bg-blue-100 text-blue-700',
  PRO: 'bg-violet-100 text-violet-700',
  ENTERPRISE: 'bg-amber-100 text-amber-700',
};

export default function HrmsSuperAdminPage() {
  const router = useRouter();
  const { t } = useLocale();
  const { success: showSuccess, error: showError } = useToast();

  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [linkPanelTenant, setLinkPanelTenant] = useState<Tenant | null>(null);
  const [linkAtsOrgId, setLinkAtsOrgId] = useState('');
  const [linkLoading, setLinkLoading] = useState(false);
  const [planOverrideTenant, setPlanOverrideTenant] = useState<Tenant | null>(null);
  const [overridePlan, setOverridePlan] = useState('PRO');
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideUnlimited, setOverrideUnlimited] = useState(true);
  const [overrideLoading, setOverrideLoading] = useState(false);

  // Resolve session via the lightweight whoami endpoint — SUPER_ADMIN
  // accounts have no Employee record, so /api/hrms/me would 404 for them.
  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((data) => setSessionUser(data.user ?? null))
      .catch(() => setSessionUser(null))
      .finally(() => setAuthLoading(false));
  }, []);

  // Guard: only SUPER_ADMIN
  useEffect(() => {
    if (!authLoading && sessionUser && sessionUser.role !== 'SUPER_ADMIN') {
      router.replace('/hrms/dashboard');
    }
    if (!authLoading && !sessionUser) {
      router.replace('/login');
    }
  }, [sessionUser, authLoading, router]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/super-admin/stats');
      if (res.ok) setStats(await res.json());
    } catch { /* ignore */ }
  }, []);

  const fetchTenants = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15', search });
      const res = await fetch(`/api/super-admin/tenants?${params}`);
      if (res.ok) {
        const data = await res.json();
        setTenants(data.tenants);
        setTotalPages(data.pagination.totalPages);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    if (sessionUser?.role === 'SUPER_ADMIN') {
      fetchStats();
      fetchTenants();
    }
  }, [sessionUser, fetchStats, fetchTenants]);

  const handleSuspend = async (tenant: Tenant) => {
    const willSuspend = !tenant.isSuspended;
    const confirmMsg = willSuspend
      ? t('superAdmin.confirmSuspend', { name: tenant.name })
      : t('superAdmin.confirmReinstate', { name: tenant.name });
    if (!confirm(confirmMsg)) return;

    setActionLoading(tenant.id + '-suspend');
    try {
      const res = await fetch(`/api/super-admin/tenants/${tenant.id}/suspend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ suspend: willSuspend }),
      });
      const data = await res.json();
      if (res.ok) {
        showSuccess(data.message);
        fetchTenants();
        fetchStats();
      } else {
        showError(t('superAdmin.failed'), data.error);
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleImpersonate = async (tenant: Tenant) => {
    if (!confirm(t('superAdmin.confirmImpersonate', { name: tenant.name }))) return;
    setActionLoading(tenant.id + '-impersonate');
    try {
      const res = await fetch(`/api/super-admin/tenants/${tenant.id}/impersonate`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        showSuccess(t('superAdmin.impersonating', { email: data.asUser.email }));
        window.location.href = data.bridgeUrl;
      } else {
        showError(t('superAdmin.failed'), data.error);
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (tenant: Tenant) => {
    if (!confirm(t('superAdmin.confirmDelete1', { name: tenant.name }))) return;
    if (!confirm(t('superAdmin.confirmDelete2'))) return;
    setActionLoading(tenant.id + '-delete');
    try {
      const res = await fetch(`/api/super-admin/tenants/${tenant.id}`, { method: 'DELETE' });
      if (res.ok) {
        showSuccess(t('superAdmin.tenantDeleted', { name: tenant.name }));
        fetchTenants();
        fetchStats();
      } else {
        const data = await res.json();
        showError(t('superAdmin.failed'), data.error);
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleLinkOrg = async () => {
    if (!linkPanelTenant || !linkAtsOrgId.trim()) return;
    setLinkLoading(true);
    try {
      const res = await fetch(`/api/super-admin/tenants/${linkPanelTenant.id}/link-ats-org`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ atsOrgId: linkAtsOrgId.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        showSuccess(t('superAdmin.linkAtsOrgSuccess').replace('{name}', linkPanelTenant.name).replace('{orgId}', linkAtsOrgId.trim()));
        setLinkPanelTenant(null);
        setLinkAtsOrgId('');
        fetchTenants();
      } else {
        showError('Link failed', data.error ?? 'Unknown error');
      }
    } finally {
      setLinkLoading(false);
    }
  };

  const handlePlanOverride = async () => {
    if (!planOverrideTenant) return;
    setOverrideLoading(true);
    try {
      const res = await fetch(`/api/super-admin/tenants/${planOverrideTenant.id}/plan`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan: overridePlan,
          reason: overrideReason || undefined,
          grantUnlimited: overrideUnlimited,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showSuccess(data.message ?? `Plan set to ${overridePlan}`);
        setPlanOverrideTenant(null);
        setOverrideReason('');
        setOverrideUnlimited(true);
        fetchTenants();
        fetchStats();
      } else {
        showError('Plan override failed', data.error ?? 'Unknown error');
      }
    } finally {
      setOverrideLoading(false);
    }
  };

  if (authLoading || !sessionUser) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (sessionUser.role !== 'SUPER_ADMIN') return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center">
              <Crown className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">{t('superAdmin.title')}</h1>
              <p className="text-xs text-gray-500">{t('superAdmin.subtitle')}</p>
            </div>
          </div>
          <button
            onClick={() => router.push('/hrms/dashboard')}
            className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
          >
            {t('superAdmin.backToDashboard')}
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Platform Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: t('superAdmin.totalTenants'), value: stats.overview.totalTenants, icon: Building2, color: 'text-violet-600', bg: 'bg-violet-50' },
              { label: t('superAdmin.active'), value: stats.overview.activeTenants, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
              { label: t('superAdmin.suspended'), value: stats.overview.suspendedTenants, icon: ShieldAlert, color: 'text-red-600', bg: 'bg-red-50' },
              { label: t('superAdmin.new30d'), value: stats.overview.newTenantsLast30d, icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: t('superAdmin.totalUsers'), value: stats.overview.totalUsers, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-50' },
              { label: t('superAdmin.totalEmployees'), value: stats.overview.totalEmployees, icon: UserCheck, color: 'text-teal-600', bg: 'bg-teal-50' },
              { label: t('superAdmin.new7d'), value: stats.overview.newTenantsLast7d, icon: BarChart2, color: 'text-amber-600', bg: 'bg-amber-50' },
              { label: 'MRR (ден)', value: stats.overview.mrr ?? 0, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { label: 'Churn 30d %', value: stats.overview.churnRate30d ?? 0, icon: Ban, color: 'text-orange-600', bg: 'bg-orange-50' },
              { label: 'Past due', value: stats.overview.pastDueCount ?? 0, icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
              { label: 'Paying tenants', value: stats.overview.payingTenants ?? 0, icon: Crown, color: 'text-violet-600', bg: 'bg-violet-50' },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center flex-shrink-0`}>
                  <s.icon className={`w-5 h-5 ${s.color}`} />
                </div>
                <div>
                  <p className="text-xs text-gray-500">{s.label}</p>
                  <p className="text-xl font-bold text-gray-900">{s.value.toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Plan Distribution */}
        {stats && (
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">{t('superAdmin.planDistribution')}</h2>
            <div className="grid grid-cols-4 gap-4">
              {['FREE', 'STARTER', 'PRO', 'ENTERPRISE'].map((plan) => (
                <div key={plan} className="text-center">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${PLAN_COLORS[plan]}`}>
                    {plan}
                  </span>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    {stats.planDistribution[plan] ?? 0}
                  </p>
                  <p className="text-xs text-gray-400">{t('superAdmin.tenants')}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tenant List */}
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-gray-700">{t('superAdmin.allTenants')}</h2>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder={t('superAdmin.searchPlaceholder')}
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/30 w-56"
                />
              </div>
              <button onClick={fetchTenants} className="p-2 hover:bg-gray-100 rounded-xl">
                <RefreshCw className="w-4 h-4 text-gray-500" />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-violet-600" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/50">
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('superAdmin.tenant')}</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('superAdmin.plan')}</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('superAdmin.users')}</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('superAdmin.employees')}</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('superAdmin.status')}</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('superAdmin.joined')}</th>
                    <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('superAdmin.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {tenants.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-gray-400">{t('superAdmin.noTenants')}</td>
                    </tr>
                  ) : tenants.map((tenant) => (
                    <tr key={tenant.id} className={`hover:bg-gray-50/50 ${tenant.isSuspended ? 'opacity-60' : ''}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center text-white text-xs font-bold">
                            {tenant.name[0]?.toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{tenant.name}</p>
                            <p className="text-xs text-gray-400">{tenant.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${PLAN_COLORS[tenant.plan] ?? 'bg-gray-100 text-gray-600'}`}>
                          {tenant.plan}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-gray-700">{tenant.users}</td>
                      <td className="px-4 py-4 text-gray-700">{tenant.employees}</td>
                      <td className="px-4 py-4">
                        {tenant.isSuspended ? (
                          <span className="flex items-center gap-1 text-red-600 text-xs font-medium">
                            <ShieldAlert className="w-3.5 h-3.5" /> {t('superAdmin.statusSuspended')}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-green-600 text-xs font-medium">
                            <ShieldCheck className="w-3.5 h-3.5" /> {t('superAdmin.statusActive')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-gray-500 text-xs">
                        {new Date(tenant.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1">
                          {/* Link ATS Org */}
                          <button
                            title={tenant.atsOrgId ? `Linked: ${tenant.atsOrgId}` : 'Link ATS Org'}
                            onClick={() => { setLinkPanelTenant(tenant); setLinkAtsOrgId(tenant.atsOrgId ?? ''); }}
                            className={`p-1.5 rounded-lg ${tenant.atsOrgId ? 'text-teal-600 hover:bg-teal-50' : 'text-gray-400 hover:bg-gray-100'}`}
                          >
                            {tenant.atsOrgId ? <Link2 className="w-4 h-4" /> : <Link2Off className="w-4 h-4" />}
                          </button>
                          {/* Plan override */}
                          <button
                            title="Override plan"
                            onClick={() => {
                              setPlanOverrideTenant(tenant);
                              setOverridePlan(tenant.plan || 'PRO');
                              setOverrideReason('');
                              setOverrideUnlimited(true);
                            }}
                            className="p-1.5 rounded-lg text-violet-600 hover:bg-violet-50"
                          >
                            <Crown className="w-4 h-4" />
                          </button>
                          {/* Impersonate */}
                          <button
                            title={t('superAdmin.impersonate')}
                            disabled={actionLoading === tenant.id + '-impersonate' || tenant.isSuspended}
                            onClick={() => handleImpersonate(tenant)}
                            className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-600 disabled:opacity-50"
                          >
                            {actionLoading === tenant.id + '-impersonate'
                              ? <Loader2 className="w-4 h-4 animate-spin" />
                              : <LogIn className="w-4 h-4" />}
                          </button>
                          {/* Suspend / Reinstate */}
                          <button
                            title={tenant.isSuspended ? t('superAdmin.reinstate') : t('superAdmin.suspend')}
                            disabled={actionLoading === tenant.id + '-suspend'}
                            onClick={() => handleSuspend(tenant)}
                            className={`p-1.5 rounded-lg disabled:opacity-50 ${tenant.isSuspended ? 'hover:bg-green-50 text-green-600' : 'hover:bg-amber-50 text-amber-600'}`}
                          >
                            {actionLoading === tenant.id + '-suspend'
                              ? <Loader2 className="w-4 h-4 animate-spin" />
                              : tenant.isSuspended ? <ShieldCheck className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                          </button>
                          {/* Delete */}
                          <button
                            title={t('superAdmin.delete')}
                            disabled={actionLoading === tenant.id + '-delete'}
                            onClick={() => handleDelete(tenant)}
                            className="p-1.5 hover:bg-red-50 rounded-lg text-red-500 disabled:opacity-50"
                          >
                            {actionLoading === tenant.id + '-delete'
                              ? <Loader2 className="w-4 h-4 animate-spin" />
                              : <Trash2 className="w-4 h-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
              <p className="text-sm text-gray-500">{t('superAdmin.page')} {page} {t('superAdmin.of')} {totalPages}</p>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 hover:bg-gray-100 rounded-lg disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 hover:bg-gray-100 rounded-lg disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Warning footer */}
        <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{t('superAdmin.warningFooter')}</span>
        </div>
      </div>

      {/* Link ATS Org panel */}
      {linkPanelTenant && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-gray-900">{t('superAdmin.linkAtsOrg')}</h2>
                <p className="text-xs text-gray-500 mt-0.5">{linkPanelTenant.name}</p>
              </div>
              <button onClick={() => { setLinkPanelTenant(null); setLinkAtsOrgId(''); }} className="p-1.5 hover:bg-gray-100 rounded-xl">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            {linkPanelTenant.atsOrgId && (
              <div className="flex items-center gap-2 text-xs text-teal-700 bg-teal-50 border border-teal-200 rounded-xl px-3 py-2">
                <Link2 className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{t('superAdmin.linkAtsOrgLinked')} <span className="font-mono font-semibold">{linkPanelTenant.atsOrgId}</span></span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700">{t('superAdmin.linkAtsOrgId')}</label>
              <input
                type="text"
                value={linkAtsOrgId}
                onChange={(e) => setLinkAtsOrgId(e.target.value)}
                placeholder="e.g. clx7abc123def456"
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 font-mono"
              />
              <p className="text-xs text-gray-400">{t('superAdmin.linkAtsOrgHint')}</p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={handleLinkOrg}
                disabled={linkLoading || !linkAtsOrgId.trim()}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl disabled:opacity-50 transition-colors"
              >
                {linkLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                {linkPanelTenant.atsOrgId ? t('superAdmin.linkAtsOrgUpdate') : t('superAdmin.linkAtsOrgLink')}
              </button>
              <button
                onClick={() => { setLinkPanelTenant(null); setLinkAtsOrgId(''); }}
                className="px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
              >
                {t('superAdmin.linkAtsOrgCancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual plan override panel */}
      {planOverrideTenant && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-gray-900">Override plan</h2>
                <p className="text-xs text-gray-500 mt-0.5">{planOverrideTenant.name}</p>
              </div>
              <button
                onClick={() => setPlanOverrideTenant(null)}
                className="p-1.5 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-gray-600">Plan</label>
              <select
                value={overridePlan}
                onChange={(e) => setOverridePlan(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              >
                {['FREE', 'STARTER', 'PRO', 'ENTERPRISE'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <label className="block text-xs font-semibold text-gray-600">Reason (optional)</label>
              <input
                type="text"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Support case / courtesy upgrade"
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
              <label className="flex items-start gap-2 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={overrideUnlimited}
                  onChange={(e) => setOverrideUnlimited(e.target.checked)}
                />
                <span>
                  Grant <strong>SELF_HOSTED unlimited</strong> (Codester / legacy buyer — full modules, no locks)
                </span>
              </label>
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                Without the checkbox, plan is applied as SAAS metering. Logged in platform audit. Never deletes data.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={handlePlanOverride}
                disabled={overrideLoading}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold rounded-xl disabled:opacity-50 transition-colors"
              >
                {overrideLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crown className="w-4 h-4" />}
                Apply override
              </button>
              <button
                onClick={() => setPlanOverrideTenant(null)}
                className="px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
