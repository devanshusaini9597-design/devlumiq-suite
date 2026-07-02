'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Users, Building2, BarChart2, ShieldAlert, ShieldCheck,
  Search, RefreshCw, AlertTriangle, CheckCircle2, Crown,
  Briefcase, UserCheck, TrendingUp, Ban, Trash2,
  ChevronLeft, ChevronRight, LogIn, Loader2, PenSquare,
  ToggleLeft, ToggleRight, X, Settings2,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import { useLocale } from '@/components/providers/LocaleProvider';

const ALL_MODULES = [
  { key: 'PREMIUM_AI',        label: 'AI Features',         desc: 'Resume parsing, smart scoring, AI search' },
  { key: 'BACKGROUND_CHECKS', label: 'Background Checks',   desc: 'Checkr integration (requires API key)' },
  { key: 'ESIGNATURE',        label: 'E-Signature',         desc: 'DocuSign integration (requires API key)' },
  { key: 'ASSESSMENTS',       label: 'Assessments',         desc: 'Candidate skills assessments' },
  { key: 'REFERRALS',         label: 'Referral Programme',  desc: 'Employee referral tracking' },
  { key: 'ANALYTICS',         label: 'Analytics & Reports', desc: 'Reports and pipeline analytics' },
  { key: 'JOB_BOARDS',        label: 'Job Board Posting',   desc: 'Premium job board integrations' },
  { key: 'WHATSAPP',          label: 'WhatsApp',            desc: 'WhatsApp candidate messaging' },
] as const;

interface Tenant {
  id: string;
  name: string;
  slug: string;
  website: string | null;
  logoUrl: string | null;
  isPublished: boolean;
  isSuspended: boolean;
  suspendedAt: string | null;
  createdAt: string;
  plan: string;
  subscriptionStatus: string;
  users: number;
  jobs: number;
  candidates: number;
}

interface PlatformStats {
  overview: {
    totalTenants: number;
    activeTenants: number;
    suspendedTenants: number;
    newTenantsLast30d: number;
    newTenantsLast7d: number;
    totalUsers: number;
    totalJobs: number;
    totalCandidates: number;
  };
  planDistribution: Record<string, number>;
  recentTenants: Tenant[];
}

const PLAN_COLORS: Record<string, string> = {
  FREE: 'bg-gray-100 text-gray-700',
  STARTER: 'bg-blue-100 text-blue-700',
  PRO: 'bg-purple-100 text-purple-700',
  ENTERPRISE: 'bg-amber-100 text-amber-700',
};

export default function SuperAdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { success: showSuccess, error: showError } = useToast();
  const { t } = useLocale();

  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Module toggle panel
  const [modulePanelTenant, setModulePanelTenant] = useState<Tenant | null>(null);
  const [moduleStates, setModuleStates] = useState<Record<string, boolean>>({});
  const [modulesLoading, setModulesLoading] = useState(false);

  // Guard: only SUPER_ADMIN
  useEffect(() => {
    if (!authLoading && user && (user.role as string) !== 'SUPER_ADMIN') {
      router.replace('/dashboard');
    }
  }, [user, authLoading, router]);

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

  useEffect(() => { fetchStats(); }, [fetchStats]);
  useEffect(() => { fetchTenants(); }, [fetchTenants]);

  const handleSuspend = async (tenant: Tenant) => {
    const action = tenant.isSuspended ? 'reinstate' : 'suspend';
    if (!confirm(`${action === 'suspend' ? 'Suspend' : 'Reinstate'} tenant "${tenant.name}"?`)) return;
    setActionLoading(tenant.id + '-suspend');
    try {
      const res = await fetch(`/api/super-admin/tenants/${tenant.id}/suspend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ suspend: !tenant.isSuspended }),
      });
      const data = await res.json();
      if (res.ok) {
        showSuccess(data.message);
        fetchTenants();
        fetchStats();
      } else {
        showError(data.error ?? 'Failed');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleImpersonate = async (tenant: Tenant) => {
    if (!confirm(`Impersonate admin of "${tenant.name}"? You'll be logged in as their first ADMIN user for 15 minutes.`)) return;
    setActionLoading(tenant.id + '-impersonate');
    try {
      const res = await fetch(`/api/super-admin/tenants/${tenant.id}/impersonate`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        showSuccess(`Impersonating ${data.asUser.email}...`);
        window.location.href = data.redirectUrl;
      } else {
        showError(data.error ?? 'Failed');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (tenant: Tenant) => {
    if (!confirm(`PERMANENTLY DELETE tenant "${tenant.name}" and ALL their data? This cannot be undone.`)) return;
    if (!confirm('Are you absolutely sure? Type the tenant name to confirm.')) return;
    setActionLoading(tenant.id + '-delete');
    try {
      const res = await fetch(`/api/super-admin/tenants/${tenant.id}`, { method: 'DELETE' });
      if (res.ok) {
        showSuccess(`Tenant "${tenant.name}" deleted.`);
        fetchTenants();
        fetchStats();
      } else {
        const data = await res.json();
        showError(data.error ?? 'Failed');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const openModulePanel = async (tenant: Tenant) => {
    setModulePanelTenant(tenant);
    setModulesLoading(true);
    try {
      const res = await fetch(`/api/super-admin/tenants/${tenant.id}/modules`);
      if (res.ok) {
        const data = await res.json();
        const map: Record<string, boolean> = {};
        for (const m of data.modules ?? []) map[m.module] = m.enabled;
        setModuleStates(map);
      }
    } finally {
      setModulesLoading(false);
    }
  };

  const toggleModule = async (mod: string, enabled: boolean) => {
    if (!modulePanelTenant) return;
    // Optimistic update
    setModuleStates((prev) => ({ ...prev, [mod]: enabled }));
    try {
      const res = await fetch(`/api/super-admin/tenants/${modulePanelTenant.id}/modules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ module: mod, enabled }),
      });
      if (!res.ok) {
        // Revert on failure
        setModuleStates((prev) => ({ ...prev, [mod]: !enabled }));
        showError('Failed to update module');
      } else {
        showSuccess(`${mod} ${enabled ? 'enabled' : 'disabled'} for ${modulePanelTenant.name}`);
      }
    } catch {
      setModuleStates((prev) => ({ ...prev, [mod]: !enabled }));
      showError('Network error');
    }
  };

  if (authLoading || !user) return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
    </div>
  );

  if ((user?.role as string) !== 'SUPER_ADMIN') return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center">
              <Crown className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Super Admin</h1>
              <p className="text-xs text-gray-500">Platform management — all tenants</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/super-admin/blog"
              className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1.5"
            >
              <PenSquare className="w-4 h-4" /> Manage Blog
            </Link>
            <button
              onClick={() => router.push('/dashboard')}
              className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
            >
              ← Back to My Dashboard
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Platform Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Tenants', value: stats.overview.totalTenants, icon: Building2, color: 'text-teal-600', bg: 'bg-teal-50' },
              { label: 'Active', value: stats.overview.activeTenants, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
              { label: 'Suspended', value: stats.overview.suspendedTenants, icon: ShieldAlert, color: 'text-red-600', bg: 'bg-red-50' },
              { label: 'New (30d)', value: stats.overview.newTenantsLast30d, icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: 'Total Users', value: stats.overview.totalUsers, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50' },
              { label: 'Total Jobs', value: stats.overview.totalJobs, icon: Briefcase, color: 'text-orange-600', bg: 'bg-orange-50' },
              { label: 'Candidates', value: stats.overview.totalCandidates, icon: UserCheck, color: 'text-cyan-600', bg: 'bg-cyan-50' },
              { label: 'New (7d)', value: stats.overview.newTenantsLast7d, icon: BarChart2, color: 'text-indigo-600', bg: 'bg-indigo-50' },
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
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Plan Distribution</h2>
            <div className="grid grid-cols-4 gap-4">
              {['FREE', 'STARTER', 'PRO', 'ENTERPRISE'].map((plan) => (
                <div key={plan} className="text-center">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${PLAN_COLORS[plan]}`}>
                    {plan}
                  </span>
                  <p className="text-2xl font-bold text-gray-900 mt-2">
                    {stats.planDistribution[plan] ?? 0}
                  </p>
                  <p className="text-xs text-gray-400">tenants</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tenant List */}
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-gray-700">All Tenants</h2>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search tenants..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/30 w-56"
                />
              </div>
              <button onClick={fetchTenants} className="p-2 hover:bg-gray-100 rounded-xl">
                <RefreshCw className="w-4 h-4 text-gray-500" />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/50">
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Tenant</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Plan</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Users</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Jobs</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Candidates</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Joined</th>
                    <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {tenants.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-gray-400">No tenants found</td>
                    </tr>
                  ) : tenants.map((tenant) => (
                    <tr key={tenant.id} className={`hover:bg-gray-50/50 ${tenant.isSuspended ? 'opacity-60' : ''}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {tenant.logoUrl ? (
                            <img src={tenant.logoUrl} alt="" className="w-8 h-8 rounded-lg object-cover" />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center text-white text-xs font-bold">
                              {tenant.name[0]?.toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-gray-900">{tenant.name}</p>
                            <p className="text-xs text-gray-400">{tenant.slug}</p>
                            <p
                              className="text-[10px] font-mono text-gray-300 mt-0.5 cursor-pointer hover:text-gray-500 select-all"
                              title="Click to select · paste this ID into HRMS Super Admin → Link ATS Org"
                            >
                              {tenant.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${PLAN_COLORS[tenant.plan] ?? 'bg-gray-100 text-gray-600'}`}>
                          {tenant.plan}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-gray-700">{tenant.users}</td>
                      <td className="px-4 py-4 text-gray-700">{tenant.jobs}</td>
                      <td className="px-4 py-4 text-gray-700">{tenant.candidates}</td>
                      <td className="px-4 py-4">
                        {tenant.isSuspended ? (
                          <span className="flex items-center gap-1 text-red-600 text-xs font-medium">
                            <ShieldAlert className="w-3.5 h-3.5" /> Suspended
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-green-600 text-xs font-medium">
                            <ShieldCheck className="w-3.5 h-3.5" /> Active
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-gray-500 text-xs">
                        {new Date(tenant.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1">
                          {/* Modules */}
                          <button
                            title="Toggle modules"
                            onClick={() => openModulePanel(tenant)}
                            className="p-1.5 hover:bg-teal-50 rounded-lg text-teal-600"
                          >
                            <Settings2 className="w-4 h-4" />
                          </button>
                          {/* Impersonate */}
                          <button
                            title="Impersonate"
                            disabled={actionLoading === tenant.id + '-impersonate'}
                            onClick={() => handleImpersonate(tenant)}
                            className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-600 disabled:opacity-50"
                          >
                            {actionLoading === tenant.id + '-impersonate'
                              ? <Loader2 className="w-4 h-4 animate-spin" />
                              : <LogIn className="w-4 h-4" />}
                          </button>
                          {/* Suspend / Reinstate */}
                          <button
                            title={tenant.isSuspended ? 'Reinstate' : 'Suspend'}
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
                            title="Delete tenant"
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
              <p className="text-sm text-gray-500">Page {page} of {totalPages}</p>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="p-1.5 hover:bg-gray-100 rounded-lg disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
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
          <span>You are in Super Admin mode. All actions are permanent and affect real tenant data. Proceed with caution.</span>
        </div>
      </div>

      {/* Module Toggle Panel — slide-in from right */}
      {modulePanelTenant && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={() => setModulePanelTenant(null)}
          />
          {/* Panel */}
          <div className="relative w-full max-w-md bg-white shadow-2xl flex flex-col h-full overflow-hidden">
            {/* Panel Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
              <div>
                <h2 className="text-base font-bold text-gray-900">Module Access</h2>
                <p className="text-xs text-gray-500 mt-0.5">{modulePanelTenant.name}</p>
              </div>
              <button
                onClick={() => setModulePanelTenant(null)}
                className="p-2 hover:bg-gray-200 rounded-lg text-gray-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Panel Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
              {modulesLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
                </div>
              ) : (
                ALL_MODULES.map(({ key, label, desc }) => {
                  const isOn = moduleStates[key] ?? true; // opt-out default
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-4 p-4 rounded-xl border border-gray-100 hover:border-gray-200 bg-white"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900">{label}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
                      </div>
                      <button
                        onClick={() => toggleModule(key, !isOn)}
                        className={`flex-shrink-0 transition-colors ${isOn ? 'text-teal-600' : 'text-gray-300'}`}
                        title={isOn ? 'Click to disable' : 'Click to enable'}
                      >
                        {isOn
                          ? <ToggleRight className="w-8 h-8" />
                          : <ToggleLeft className="w-8 h-8" />
                        }
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Panel Footer */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50">
              <p className="text-xs text-gray-400">
                Changes take effect immediately. Disabled modules hide from the tenant&apos;s dashboard but data is preserved.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
