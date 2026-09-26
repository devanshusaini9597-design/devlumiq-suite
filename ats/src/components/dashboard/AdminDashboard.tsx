'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Users, Shield, Activity, Crown, RefreshCw, UserCheck,
  UserX, Edit2, LogIn, Settings, BarChart3, Briefcase,
  TrendingUp, AlertTriangle, ArrowRight,
  ChevronRight, Sparkles
} from 'lucide-react';
import Link from 'next/link';
import EnterpriseHiringPanels, { type EnterpriseSummary } from '@/components/dashboard/EnterpriseHiringPanels';

interface UserRow { id: string; name: string; email: string; role: string; isActive: boolean; lastLoginAt: string | null; createdAt: string }
interface LogEntry { id: string; action: string; metadata: Record<string, unknown>; createdAt: string; user: { name: string; email: string; role: string } }

const ROLE_META: Record<string, { label: string; badge: string; barFrom: string; barTo: string }> = {
  ADMIN:          { label: 'Admin',          badge: 'bg-violet-100 text-violet-700 border-violet-200', barFrom: 'from-violet-500', barTo: 'to-violet-300' },
  RECRUITER:      { label: 'Recruiter',      badge: 'bg-brand-100 text-brand-700 border-brand-200',  barFrom: 'from-brand-500',  barTo: 'to-brand-300' },
  HIRING_MANAGER: { label: 'Hiring Manager', badge: 'bg-amber-100 text-amber-700 border-amber-200',  barFrom: 'from-amber-500',  barTo: 'to-amber-300' },
  INTERVIEWER:    { label: 'Interviewer',    badge: 'bg-sky-100 text-sky-700 border-sky-200',        barFrom: 'from-sky-500',    barTo: 'to-sky-300' },
  VIEWER:         { label: 'Viewer',         badge: 'bg-stone-100 text-stone-600 border-stone-200',  barFrom: 'from-stone-500',  barTo: 'to-stone-300' },
};

const ACTION_CONFIG: Record<string, { icon: React.ElementType; bg: string; text: string; label: string }> = {
  login:            { icon: LogIn,       bg: 'bg-emerald-50', text: 'text-emerald-600', label: 'Signed in' },
  logout:           { icon: LogIn,       bg: 'bg-stone-100',  text: 'text-stone-500',   label: 'Signed out' },
  role_change:      { icon: Crown,       bg: 'bg-violet-50',  text: 'text-violet-600',  label: 'Role changed' },
  user_deactivated: { icon: UserX,       bg: 'bg-red-50',     text: 'text-red-600',     label: 'Deactivated' },
  user_activated:   { icon: UserCheck,   bg: 'bg-emerald-50', text: 'text-emerald-600', label: 'Activated' },
  profile_update:   { icon: Edit2,       bg: 'bg-brand-50',   text: 'text-brand-600',   label: 'Profile updated' },
  settings_change:  { icon: Settings,    bg: 'bg-amber-50',   text: 'text-amber-600',   label: 'Settings changed' },
};
const DEFAULT_ACTION = { icon: Activity, bg: 'bg-stone-100', text: 'text-stone-500', label: 'Activity' };

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };
const fadeUp = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] } } };

export default function AdminDashboard() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [summary, setSummary] = useState<EnterpriseSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [uRes, lRes, sRes] = await Promise.all([
        fetch('/api/users', { credentials: 'include', cache: 'no-store' }),
        fetch('/api/audit-logs?limit=8', { credentials: 'include', cache: 'no-store' }),
        fetch('/api/dashboard/summary', { credentials: 'include', cache: 'no-store' }),
      ]);
      if (uRes.ok) { const d = await uRes.json(); setUsers(d.users ?? []); }
      if (lRes.ok) { const d = await lRes.json(); setLogs(d.logs ?? []); }
      if (sRes.ok) { const d = await sRes.json(); setSummary(d); setRefreshKey((k) => k + 1); }
      setLastRefreshed(new Date());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(() => load(true), 15000);
    return () => clearInterval(id);
  }, [load]);

  const roleCount = (role: string) => users.filter(u => u.role === role).length;
  const activeCount = users.filter(u => u.isActive).length;
  const inactiveCount = users.length - activeCount;

  const statCards = [
    { label: 'Total Users', value: String(users.length), icon: Users, href: '/dashboard/settings/users', sub: `${activeCount} active · ${inactiveCount} inactive`, gradient: 'bg-gradient-to-br from-violet-50 to-purple-100', blob: 'bg-violet-300', iconBg: 'bg-violet-100', iconColor: 'text-violet-600' },
    { label: 'Open Positions', value: String(summary?.openPositions ?? 0), icon: Briefcase, href: '/dashboard/jobs', sub: 'Active jobs posted', gradient: 'bg-gradient-to-br from-teal-50 to-emerald-100', blob: 'bg-teal-200', iconBg: 'bg-teal-100', iconColor: 'text-teal-600' },
    { label: 'Candidates', value: String(summary?.totalCandidates ?? 0), icon: TrendingUp, href: '/dashboard/candidates', sub: `${summary?.thisMonthHires ?? 0} hires this month`, gradient: 'bg-gradient-to-br from-blue-50 to-indigo-100', blob: 'bg-indigo-300', iconBg: 'bg-blue-100', iconColor: 'text-blue-600' },
    { label: 'Hire Rate', value: `${summary?.conversionRate ?? 0}%`, icon: BarChart3, href: '/dashboard/analytics', sub: `TTH ${summary?.avgTimeToHire ? `${summary.avgTimeToHire}d` : '—'} · Offer ${summary?.offerAcceptanceRate ?? 0}%`, gradient: 'bg-gradient-to-br from-amber-50 to-orange-100', blob: 'bg-amber-200', iconBg: 'bg-amber-100', iconColor: 'text-amber-600' },
  ];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-5 sm:space-y-7 w-full min-w-0 max-w-full overflow-x-hidden">
      <motion.div variants={fadeUp} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-50 via-white to-brand-50/40 border border-stone-200/80 p-6 sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-violet-200/30 via-transparent to-transparent" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-violet-300/20 rounded-full blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-medium text-stone-500 uppercase tracking-widest">Live · Auto-refresh 15s</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-stone-900 tracking-tight">Admin Console</h1>
            <p className="text-sm text-stone-500 mt-1.5 truncate">Organisation health · <span className="text-stone-700 font-medium">{lastRefreshed.toLocaleTimeString()}</span></p>
          </div>
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <Link href="/dashboard/settings/users" className="flex items-center gap-2 px-4 py-2.5 bg-violet-600 text-white rounded-xl text-sm font-semibold hover:bg-violet-700 transition-all shadow-lg shadow-violet-500/20">
              <Users className="w-4 h-4" />Manage Users
            </Link>
            <button onClick={() => load()} disabled={loading} className="p-2.5 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 transition-all text-stone-500 disabled:opacity-40 shadow-sm">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 min-w-0">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href} className="block min-w-0">
              <motion.div
                variants={fadeUp}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                whileHover={{ y: -3, scale: 1.01 }}
                className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 ${card.gradient} cursor-pointer transition-all duration-300 min-w-0 h-full`}
              >
                <div className={`absolute -top-6 -right-6 w-28 h-28 rounded-full ${card.blob} opacity-35 blur-sm pointer-events-none`} />
                <div className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${card.iconBg} flex items-center justify-center mb-2 sm:mb-3 shadow-sm`}>
                  <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${card.iconColor}`} />
                </div>
                <p className="text-xl sm:text-2xl font-extrabold text-stone-800 tabular-nums tracking-tight leading-none break-all">{card.value}</p>
                <p className="text-[11px] sm:text-sm font-medium text-stone-500 mt-0.5 leading-tight break-words">{card.label}</p>
                <p className="text-[10px] sm:text-xs text-stone-400 mt-1 break-words">{card.sub}</p>
              </motion.div>
            </Link>
          );
        })}
      </div>

      <motion.div variants={fadeUp} className="min-w-0">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-brand-600" />
          <h2 className="text-sm font-bold text-stone-800 uppercase tracking-wider">Hiring Intelligence</h2>
        </div>
        <EnterpriseHiringPanels data={summary} refreshKey={refreshKey} />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-w-0">
        <motion.div variants={fadeUp} className="lg:col-span-2 rounded-2xl bg-white border border-stone-200/80 shadow-sm p-6 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between mb-6 gap-2 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-violet-100 flex items-center justify-center flex-shrink-0">
                <Shield className="w-4 h-4 text-violet-600" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-stone-900 break-words">Team Roles</h2>
                <p className="text-xs text-stone-500 break-words">Role distribution across {users.length} members</p>
              </div>
            </div>
            <Link href="/dashboard/settings/users" className="flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700 transition-colors flex-shrink-0">
              View all <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {(['ADMIN','RECRUITER','HIRING_MANAGER','INTERVIEWER','VIEWER'] as const).map(role => {
              const count = roleCount(role);
              const pct = users.length > 0 ? Math.round((count / users.length) * 100) : 0;
              const meta = ROLE_META[role];
              return (
                <div key={role} className="group flex items-center gap-4 p-2.5 -mx-2 rounded-xl hover:bg-stone-50 transition-colors min-w-0">
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase border ${meta.badge} w-[110px] text-center flex-shrink-0`}>
                    {meta.label}
                  </span>
                  <div className="flex-1 h-2 bg-stone-100 rounded-full overflow-hidden min-w-0">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
                      className={`h-full rounded-full bg-gradient-to-r ${meta.barFrom} ${meta.barTo}`} />
                  </div>
                  <span className="text-sm font-bold text-stone-700 w-8 text-right flex-shrink-0">{count}</span>
                  <span className="text-xs text-stone-400 w-9 flex-shrink-0">{pct}%</span>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-5 border-t border-stone-100">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Recently Added</p>
            </div>
            <div className="space-y-2">
              {users.slice(0, 5).map((u, idx) => {
                const meta = ROLE_META[u.role];
                const avatarGrad = ['from-violet-500 to-purple-600','from-brand-500 to-teal-600','from-sky-500 to-blue-500','from-amber-500 to-orange-500','from-stone-500 to-stone-400'][idx % 5];
                return (
                  <div key={u.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-stone-50 transition-colors group min-w-0">
                    <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${avatarGrad} flex items-center justify-center text-white text-[11px] font-bold flex-shrink-0 shadow-sm`}>
                      {u.name.slice(0,2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-stone-800 break-words">{u.name}</p>
                      <p className="text-xs text-stone-400 truncate">{u.email}</p>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex-shrink-0 ${meta?.badge ?? ROLE_META.VIEWER.badge}`}>{meta?.label ?? u.role}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>

        <motion.div variants={fadeUp} className="rounded-2xl bg-white border border-stone-200/80 shadow-sm p-6 min-w-0 overflow-hidden">
          <div className="flex items-center gap-3 mb-6 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-100 flex items-center justify-center flex-shrink-0">
              <Activity className="w-4 h-4 text-brand-600" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-stone-900 break-words">Audit Activity</h2>
              <p className="text-xs text-stone-500 break-words">Recent system events</p>
            </div>
          </div>

          {logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center mb-3">
                <Activity className="w-5 h-5 text-stone-400" />
              </div>
              <p className="text-sm text-stone-500 font-medium">No activity yet</p>
            </div>
          ) : (
            <div className="relative space-y-0">
              <div className="absolute left-[15px] top-2 bottom-2 w-px bg-gradient-to-b from-stone-200 via-stone-200 to-transparent" />
              {logs.map((log) => {
                const cfg = ACTION_CONFIG[log.action] ?? DEFAULT_ACTION;
                const Icon = cfg.icon;
                const time = new Date(log.createdAt);
                return (
                  <div key={log.id} className="relative flex items-start gap-3.5 pb-5 last:pb-0 min-w-0">
                    <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center ${cfg.bg} ring-2 ring-white shadow-sm flex-shrink-0 mt-0.5`}>
                      <Icon className={`w-3.5 h-3.5 ${cfg.text}`} />
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <p className="text-sm font-semibold text-stone-800 break-words">{log.user.name}</p>
                      <p className="text-xs text-stone-500 mt-0.5 truncate">{cfg.label}</p>
                      <p className="text-[10px] font-medium text-stone-400 mt-1.5">
                        {time.toLocaleDateString([], { month: 'short', day: 'numeric' })} · {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-stone-100">
            <Link href="/dashboard/settings/audit-log" className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl text-xs font-semibold text-stone-600 bg-stone-50 hover:bg-stone-100 border border-stone-200 transition-colors">
              View Full Audit Log <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
