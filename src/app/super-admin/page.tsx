'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2, Users, Briefcase, UserCheck, TrendingUp, Ban, ShieldCheck,
  Search, RefreshCw, Loader2, LogOut, Crown, BarChart2, Layers,
} from 'lucide-react';

interface Stats {
  overview: {
    platformTenants: number;
    platformUsers: number;
    newTenantsLast30d: number;
    atsJobs: number;
    atsCandidates: number;
    hrmsEmployees: number;
    suspendedTenants: number;
  };
}

interface Tenant {
  id: string;
  name: string;
  slug: string;
  isSuspended: boolean;
  users: number;
  atsPlan: string;
  hrmsPlan: string;
  primaryContact: { email: string; name: string } | null;
  createdAt: string;
}

export default function UnifiedSuperAdminPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionId, setActionId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sessionRes = await fetch('/api/platform/session');
      const session = await sessionRes.json();
      if (!session.authenticated || session.user.role !== 'SUPER_ADMIN') {
        router.replace('/login?redirect=/super-admin');
        return;
      }

      const [statsRes, tenantsRes] = await Promise.all([
        fetch('/api/platform/super-admin/stats'),
        fetch(`/api/platform/super-admin/tenants?search=${encodeURIComponent(search)}`),
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (tenantsRes.ok) {
        const data = await tenantsRes.json();
        setTenants(data.tenants);
      }
    } finally {
      setLoading(false);
    }
  }, [router, search]);

  useEffect(() => { load(); }, [load]);

  const toggleSuspend = async (tenant: Tenant) => {
    const suspend = !tenant.isSuspended;
    if (!confirm(`${suspend ? 'Suspend' : 'Reinstate'} "${tenant.name}" across ATS + HRMS?`)) return;
    setActionId(tenant.id);
    try {
      await fetch('/api/platform/super-admin/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: tenant.id, suspend }),
      });
      await load();
    } finally {
      setActionId('');
    }
  };

  const logout = async () => {
    await fetch('/api/platform/logout', { method: 'POST' });
    router.replace('/login');
  };

  const ov = stats?.overview;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-white/10 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
              <Crown className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Platform Command Center</h1>
              <p className="text-xs text-white/40">Unified Super Admin · ATS + HRMS</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} className="p-2 rounded-lg hover:bg-white/5 text-white/50 hover:text-white transition-colors">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={logout} className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/50 hover:text-white hover:bg-white/5">
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Platform Tenants', value: ov?.platformTenants ?? '—', icon: Building2, color: 'text-blue-400' },
            { label: 'Platform Users', value: ov?.platformUsers ?? '—', icon: Users, color: 'text-violet-400' },
            { label: 'Open Jobs (ATS)', value: ov?.atsJobs ?? '—', icon: Briefcase, color: 'text-teal-400' },
            { label: 'Employees (HRMS)', value: ov?.hrmsEmployees ?? '—', icon: UserCheck, color: 'text-indigo-400' },
          ].map((s) => (
            <div key={s.label} className="p-5 rounded-2xl bg-white/[0.04] border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <s.icon className={`w-5 h-5 ${s.color}`} />
                <BarChart2 className="w-4 h-4 text-white/20" />
              </div>
              <p className="text-2xl font-black">{s.value}</p>
              <p className="text-xs text-white/40 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-4 mb-8">
          <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-4">
            <TrendingUp className="w-8 h-8 text-emerald-400" />
            <div>
              <p className="text-2xl font-bold">{ov?.newTenantsLast30d ?? 0}</p>
              <p className="text-xs text-white/50">New tenants (30 days)</p>
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-4">
            <Ban className="w-8 h-8 text-amber-400" />
            <div>
              <p className="text-2xl font-bold">{ov?.suspendedTenants ?? 0}</p>
              <p className="text-xs text-white/50">Suspended tenants</p>
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center gap-4">
            <Layers className="w-8 h-8 text-brand-400" />
            <div>
              <p className="text-2xl font-bold">{ov?.atsCandidates ?? 0}</p>
              <p className="text-xs text-white/50">Total candidates (ATS)</p>
            </div>
          </div>
        </div>

        {/* Tenant table */}
        <div className="rounded-2xl bg-white/[0.03] border border-white/10 overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 flex-wrap">
            <h2 className="font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-400" /> All Tenants
            </h2>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tenants…"
                className="pl-9 pr-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-white w-56 focus:outline-none focus:ring-1 focus:ring-brand-500/50"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-brand-400" />
            </div>
          ) : tenants.length === 0 ? (
            <p className="text-center py-16 text-white/40 text-sm">No tenants found</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-white/40 border-b border-white/5">
                    <th className="px-6 py-3 font-medium">Organization</th>
                    <th className="px-6 py-3 font-medium">Contact</th>
                    <th className="px-6 py-3 font-medium">Plans</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.map((t) => (
                    <tr key={t.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-white">{t.name}</p>
                        <p className="text-xs text-white/35">{t.users} user{t.users !== 1 ? 's' : ''} · {new Date(t.createdAt).toLocaleDateString()}</p>
                      </td>
                      <td className="px-6 py-4 text-white/60 text-xs">
                        {t.primaryContact?.email ?? '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300 mr-1">ATS {t.atsPlan}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300">HRMS {t.hrmsPlan}</span>
                      </td>
                      <td className="px-6 py-4">
                        {t.isSuspended ? (
                          <span className="text-xs px-2 py-1 rounded-full bg-red-500/15 text-red-300">Suspended</span>
                        ) : (
                          <span className="text-xs px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-300">Active</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => toggleSuspend(t)}
                          disabled={actionId === t.id}
                          className="text-xs px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 disabled:opacity-50"
                        >
                          {actionId === t.id ? <Loader2 className="w-3 h-3 animate-spin inline" /> : t.isSuspended ? 'Reinstate' : 'Suspend'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
