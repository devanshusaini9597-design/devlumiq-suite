'use client';

import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Puzzle, Shield, FileSignature, MessageSquare, Share2,
  Zap, CheckCircle, X, ExternalLink, Link2, ChevronRight,
  Search, Database, Webhook, Code2, Clock, Layers, Sparkles,
  Crown, CheckCheck, RefreshCw, Plus, AlertCircle,
  Activity, Wifi, Loader2,
} from 'lucide-react';
import { useLocale } from '@/components/providers/LocaleProvider';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import StatCard from '@/components/ui/StatCard';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { useIntegrationsDashboard } from '@/hooks/useIntegrationsDashboard';
import IntegrationCard from '@/components/dashboard/IntegrationCard';
import ActivityFeed from '@/components/dashboard/ActivityFeed';
import HealthMatrix from '@/components/dashboard/HealthMatrix';
import DataFlowDiagram from '@/components/dashboard/DataFlowDiagram';
import ConnectionTestModal from '@/components/dashboard/ConnectionTestModal';
import IntegrationsManager from '@/components/dashboard/IntegrationsManager';
import HrmsSyncCard from '@/components/dashboard/HrmsSyncCard';

/* ------------------------------------------------------------------ */
/*  Category definitions                                               */
/* ------------------------------------------------------------------ */

const CATEGORY_DEFS = [
  { id: 'all', name: 'All Integrations', icon: Layers },
  { id: 'hr', name: 'HR & Verification', icon: Shield },
  { id: 'jobboards', name: 'Job Boards', icon: Share2 },
  { id: 'productivity', name: 'Productivity', icon: Zap },
  { id: 'communication', name: 'Communication', icon: MessageSquare },
  { id: 'developer', name: 'Developer', icon: Code2 },
] as const;

function formatTimeAgo(dateStr: string | null): string {
  if (!dateStr) return 'Never';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function GlobalHealthDot({
  health,
}: {
  health: 'healthy' | 'degraded' | 'down' | 'unknown';
}) {
  const colors = {
    healthy: 'bg-emerald-500',
    degraded: 'bg-amber-500',
    down: 'bg-red-500',
    unknown: 'bg-stone-300',
  };
  return (
    <span className="relative flex h-2.5 w-2.5">
      {health === 'healthy' && (
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
      )}
      <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${colors[health]}`} />
    </span>
  );
}

export default function IntegrationsPage() {
  const { t } = useLocale();
  const { hasPermission, loading: authLoading } = useAuth();
  const canManage = hasPermission('MANAGE_INTEGRATIONS');
  const {
    stats,
    integrations,
    recentActivity,
    webhookStats,
    loading,
    refreshing,
    error,
    refreshAll,
    testConnection,
    disconnectIntegration,
    getSettingsHref,
  } = useIntegrationsDashboard();

  const [activeCategory, setActiveCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [disconnectConfirm, setDisconnectConfirm] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);
  const [testProvider, setTestProvider] = useState<{ id: string; name: string } | null>(null);
  const [showSetup, setShowSetup] = useState(false);

  /* ---- Derived data ---- */

  const globalHealth = useMemo(() => {
    const connected = integrations.filter((i) => i.status === 'connected');
    if (connected.length === 0) return 'unknown' as const;
    if (connected.some((i) => i.health === 'down')) return 'down' as const;
    if (connected.some((i) => i.health === 'degraded')) return 'degraded' as const;
    return 'healthy' as const;
  }, [integrations]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: integrations.length };
    for (const cat of CATEGORY_DEFS) {
      if (cat.id === 'all') continue;
      counts[cat.id] = integrations.filter((i) => i.category === cat.id).length;
    }
    return counts;
  }, [integrations]);

  const categoryHasError = useMemo(() => {
    const errs: Record<string, boolean> = {};
    for (const cat of CATEGORY_DEFS) {
      if (cat.id === 'all') continue;
      errs[cat.id] = integrations.some(
        (i) =>
          i.category === cat.id &&
          i.status === 'connected' &&
          (i.health === 'degraded' || i.health === 'down'),
      );
    }
    return errs;
  }, [integrations]);

  const filteredIntegrations = useMemo(() => {
    return integrations.filter((i) => {
      const matchesCategory = activeCategory === 'all' || i.category === activeCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        i.name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.features.some((f) => f.toLowerCase().includes(q));
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'CONNECTED' && i.status === 'connected') ||
        (statusFilter === 'AVAILABLE' && i.status !== 'connected') ||
        (statusFilter === 'ERROR' &&
          (i.status === 'error' || i.health === 'down' || i.health === 'degraded'));
      return matchesCategory && matchesSearch && matchesStatus;
    });
  }, [integrations, activeCategory, searchQuery, statusFilter]);

  const categoryOptions = useMemo(
    () =>
      CATEGORY_DEFS.map((c) => {
        const Icon = c.icon;
        return {
          value: c.id,
          label: c.name,
          icon: <Icon className="w-3.5 h-3.5" />,
        };
      }),
    [],
  );

  const connectedCount = stats?.connected ?? 0;
  const jobBoardsConnected = stats?.byCategory?.jobboards ?? 0;
  const automationActive =
    (stats?.byCategory?.productivity ?? 0) + (stats?.byCategory?.communication ?? 0);
  const premiumConnected = integrations.filter(
    (i) => i.premium && i.status === 'connected',
  ).length;
  const recommendedNext = useMemo(() => {
    const disconnected = integrations.filter((i) => i.status === 'disconnected');
    const popular = disconnected.find((i) => i.popular);
    return popular || disconnected[0] || null;
  }, [integrations]);

  /* ---- Handlers ---- */

  const handleDisconnectRequest = useCallback((id: string) => {
    setDisconnectConfirm(id);
  }, []);

  const handleDisconnectConfirm = useCallback(async () => {
    if (!disconnectConfirm) return;
    const id = disconnectConfirm;
    setDisconnecting(true);
    try {
      await disconnectIntegration(id);
    } catch {
      /* hook already manages optimistic state */
    } finally {
      setDisconnecting(false);
      setDisconnectConfirm(null);
    }
  }, [disconnectConfirm, disconnectIntegration]);

  const handleTestConnection = useCallback((id: string) => {
    const int = integrations.find((i) => i.id === id);
    setTestProvider({ id, name: int?.name || id });
  }, [integrations]);

  const runTest = useCallback(
    () => testConnection(testProvider!.id),
    [testConnection, testProvider],
  );

  /* ---- Loading skeleton ---- */

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-stone-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">Loading…</span>
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <div className="p-4 bg-red-50 rounded-2xl border border-red-100">
          <Shield className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-lg font-bold text-stone-900">Access restricted</h2>
        <p className="text-stone-500 text-sm max-w-sm">
          Integrations require organisation admin permission. Contact your owner if you need access.
        </p>
      </div>
    );
  }

  if (loading && integrations.length === 0) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <PageShell>
          <PageHeader
            icon={Puzzle}
            title={t('integrations.title') || 'Integrations'}
            subtitle={t('integrations.subtitle') || 'Connect tools to supercharge your hiring'}
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card-ats-bordered p-4 h-20 animate-pulse bg-stone-100" />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-stone-200 h-64 animate-pulse bg-stone-50" />
            ))}
          </div>
        </PageShell>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <PageShell>
        {/* ── A. Enhanced PageHeader ── */}
        <PageHeader
          icon={Puzzle}
          title={t('integrations.title') || 'Integrations'}
          subtitle={t('integrations.subtitle') || 'Connect tools to supercharge your hiring'}
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {/* Live connected count with pulse */}
            <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <span className="text-sm font-bold text-emerald-700">
                {connectedCount} {t('integrations.connected') || 'Connected'}
              </span>
            </div>

            {/* Global health indicator */}
            <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-xl border border-stone-200">
              <GlobalHealthDot health={globalHealth} />
              <span className="text-xs font-semibold text-stone-600 capitalize">{globalHealth}</span>
            </div>

            {/* Last sync + auto-refresh */}
            {stats?.lastSyncAt && (
              <div className="flex items-center gap-1.5 px-3 py-2 bg-stone-50 rounded-xl border border-stone-200 text-xs text-stone-500">
                <Clock className="w-3.5 h-3.5" />
                Synced {formatTimeAgo(stats.lastSyncAt)}
              </div>
            )}

            {/* Refresh All */}
            <button
              onClick={() => refreshAll()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 rounded-xl text-xs font-semibold text-stone-600 hover:border-brand-300 hover:text-brand-600 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => {
                setShowSetup(true);
                setTimeout(() => {
                  document.getElementById('integration-setup')?.scrollIntoView({ behavior: 'smooth' });
                }, 50);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-700 transition-colors shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Configure
            </button>
          </div>
        </PageHeader>

        {/* Error banner */}
        {error && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>Failed to load live data: {error}. Showing cached results.</span>
            <button
              onClick={() => refreshAll()}
              className="ml-auto text-xs font-semibold underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* ── B. Dynamic Stats Dashboard (6 cards) ── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard
            label="Active Integrations"
            value={connectedCount}
            icon={CheckCircle}
            iconClassName="text-emerald-600 bg-emerald-50"
            trend={connectedCount > 2 ? 12 : null}
            trendLabel="vs last month"
            sub={`${stats?.totalIntegrations ?? 14} available`}
          />
          <StatCard
            label="Job Boards"
            value={jobBoardsConnected}
            icon={Share2}
            iconClassName="text-sky-600 bg-sky-50"
            sub={`${(stats?.totalDataFlowIn ?? 0).toLocaleString()} records in`}
          />
          <StatCard
            label="Automation Active"
            value={automationActive}
            icon={Zap}
            iconClassName="text-brand-600 bg-brand-50"
            sub={`${(stats?.totalEventsToday ?? 0).toLocaleString()} events today`}
          />
          <StatCard
            label="Premium"
            value={premiumConnected}
            icon={Crown}
            iconClassName="text-amber-600 bg-amber-50"
            sub={
              premiumConnected > 0
                ? `${Math.round((premiumConnected / Math.max(1, integrations.filter((i) => i.premium).length)) * 100)}% of premium`
                : 'None connected'
            }
          />
          <StatCard
            label="Webhook Deliveries"
            value={webhookStats?.deliveriesLast24h ?? 0}
            icon={Webhook}
            iconClassName="text-violet-600 bg-violet-50"
            sub={
              webhookStats
                ? `${webhookStats.failureRate}% failure · ${webhookStats.activeEndpoints} active`
                : 'Loading…'
            }
          />
          <StatCard
            label="API Calls Today"
            value={stats?.totalEventsToday ?? 0}
            icon={Activity}
            iconClassName="text-indigo-600 bg-indigo-50"
            sub={`${webhookStats?.activeEndpoints ?? 0} endpoints live`}
          />
        </div>

        {/* ── C. Filters (PremiumSelect) ── */}
        <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-[var(--shadow-card)]">
          <div className="p-4 sm:p-5 flex flex-col lg:flex-row flex-wrap items-stretch lg:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search integrations by name, feature…"
                className="w-full pl-11 pr-10 py-3 rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium text-stone-900 placeholder:text-stone-400 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md hover:bg-stone-100 text-stone-400 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="w-full sm:w-52">
              <PremiumSelect
                value={activeCategory}
                onChange={setActiveCategory}
                options={categoryOptions}
                placeholder="All categories"
              />
            </div>
            <div className="w-full sm:w-44">
              <PremiumSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: 'ALL', label: 'All statuses' },
                  { value: 'CONNECTED', label: 'Connected', icon: <CheckCircle className="w-3.5 h-3.5" /> },
                  { value: 'AVAILABLE', label: 'Available', icon: <Plus className="w-3.5 h-3.5" /> },
                  { value: 'ERROR', label: 'Needs attention', icon: <AlertCircle className="w-3.5 h-3.5" /> },
                ]}
                placeholder="All statuses"
              />
            </div>
          </div>
          <div className="px-4 sm:px-5 pb-4 flex flex-wrap gap-2">
            {CATEGORY_DEFS.filter((c) => c.id !== 'all').map((category) => {
              const count = categoryCounts[category.id] ?? 0;
              const hasError = categoryHasError[category.id];
              const active = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setActiveCategory(active ? 'all' : category.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-brand-50 text-brand-700 border-brand-200'
                      : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-brand-200'
                  }`}
                >
                  {category.name.split(' ')[0]}
                  <span className="tabular-nums opacity-70">{count}</span>
                  {hasError && <span className="w-1.5 h-1.5 rounded-full bg-red-500" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3">
          <Link
            href="/dashboard/premium/jobboards"
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm font-medium text-stone-700 hover:border-brand-300 hover:text-brand-600 transition-colors"
          >
            <Share2 className="w-4 h-4" />
            Job Board Posting
            <ChevronRight className="w-4 h-4" />
          </Link>
          <Link
            href="/dashboard/background-checks"
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm font-medium text-stone-700 hover:border-brand-300 hover:text-brand-600 transition-colors"
          >
            <Shield className="w-4 h-4" />
            Background Checks
            <ChevronRight className="w-4 h-4" />
          </Link>
          <Link
            href="/dashboard/esignature"
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm font-medium text-stone-700 hover:border-brand-300 hover:text-brand-600 transition-colors"
          >
            <FileSignature className="w-4 h-4" />
            E-Signatures
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* ── D. Enterprise Integration Cards ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {filteredIntegrations.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="col-span-full py-16 text-center"
              >
                <Search className="w-12 h-12 text-stone-300 mx-auto mb-4" />
                <p className="text-stone-500 font-medium">No integrations found</p>
                <p className="text-sm text-stone-400 mt-1">Try a different search term or category</p>
              </motion.div>
            )}
            {filteredIntegrations.map((integration, index) => (
              <IntegrationCard
                key={integration.id}
                integration={integration}
                settingsHref={getSettingsHref(integration.id)}
                onDisconnect={handleDisconnectRequest}
                onTestConnection={handleTestConnection}
                index={index}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* ── E. Live Activity Feed + F. Health Matrix ── */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <ActivityFeed initialEntries={recentActivity} autoRefreshMs={30_000} />
          <HealthMatrix integrations={integrations} getSettingsHref={getSettingsHref} />
        </div>

        {/* ── H. Data Flow Visualization ── */}
        {stats && <DataFlowDiagram integrations={integrations} stats={stats} />}

        {/* ── G. Webhook & API Statistics Panel ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-6 rounded-2xl bg-gradient-to-br from-stone-900 to-stone-800 text-white"
        >
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-white/10 backdrop-blur">
                <Code2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold">Developer API & Webhooks</h3>
                <p className="text-sm text-stone-400 mt-1">
                  Build custom integrations with our REST API and real-time webhooks
                </p>
                <div className="flex items-center gap-4 mt-3 text-xs text-stone-400">
                  <span className="flex items-center gap-1">
                    <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                    REST API
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Webhooks
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                    BYOK vault
                  </span>
                </div>
              </div>
            </div>

            {/* Live webhook stats */}
            {webhookStats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-lg font-bold tabular-nums">{webhookStats.totalEndpoints}</p>
                  <p className="text-[10px] text-stone-400 mt-0.5">Total Endpoints</p>
                </div>
                <div className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-lg font-bold tabular-nums text-emerald-400">{webhookStats.activeEndpoints}</p>
                  <p className="text-[10px] text-stone-400 mt-0.5">Active</p>
                </div>
                <div className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-lg font-bold tabular-nums">{webhookStats.deliveriesLast24h}</p>
                  <p className="text-[10px] text-stone-400 mt-0.5">Deliveries 24h</p>
                </div>
                <div className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10">
                  <p className={`text-lg font-bold tabular-nums ${webhookStats.failureRate > 2 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {webhookStats.failureRate}%
                  </p>
                  <p className="text-[10px] text-stone-400 mt-0.5">Failure Rate</p>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-2 mt-5">
            <Link
              href="/dashboard/settings/webhooks"
              className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-medium transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Webhooks
            </Link>
            <Link
              href="/dashboard/settings?tab=api-keys"
              className="flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 rounded-xl text-sm font-medium transition-colors"
            >
              <Database className="w-4 h-4" />
              API Keys
            </Link>
          </div>
        </motion.div>

        {/* ── I. Integration Tips (dynamic) ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center mb-3">
              <Link2 className="w-5 h-5 text-blue-600" />
            </div>
            <h4 className="font-semibold text-stone-900 mb-1">
              {connectedCount > 3 ? 'Auto-Sync Active' : 'Enable Auto-Sync'}
            </h4>
            <p className="text-sm text-stone-500">
              {connectedCount > 3
                ? `${connectedCount} integrations syncing automatically — ${(stats?.totalEventsToday ?? 0).toLocaleString()} events processed today.`
                : 'Connect more tools to unlock automatic data sync. No manual data entry needed.'}
            </p>
          </div>

          <div className="p-5 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center mb-3">
              {recommendedNext ? (
                <Sparkles className="w-5 h-5 text-emerald-600" />
              ) : (
                <Shield className="w-5 h-5 text-emerald-600" />
              )}
            </div>
            <h4 className="font-semibold text-stone-900 mb-1">
              {recommendedNext ? 'Recommended Next' : 'Fully Connected'}
            </h4>
            <p className="text-sm text-stone-500">
              {recommendedNext ? (
                <>
                  Connect <span className="font-semibold text-emerald-700">{recommendedNext.name}</span>
                  {' '}— {recommendedNext.setupTime} setup. {recommendedNext.popular ? 'Popular choice.' : ''}
                </>
              ) : (
                'All available integrations are connected. Enterprise security with OAuth 2.0 and encrypted tokens.'
              )}
            </p>
            {recommendedNext && (
              <Link
                href={getSettingsHref(recommendedNext.id)}
                className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Configure now <ChevronRight className="w-3 h-3" />
              </Link>
            )}
          </div>

          <div className="p-5 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100">
            <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center mb-3">
              <Wifi className="w-5 h-5 text-amber-600" />
            </div>
            <h4 className="font-semibold text-stone-900 mb-1">Security Compliance</h4>
            <p className="text-sm text-stone-500">
              {globalHealth === 'healthy'
                ? 'All connected integrations healthy. Tokens encrypted at rest. OAuth 2.0 where supported.'
                : globalHealth === 'degraded'
                  ? 'Some integrations need attention. Review the health matrix above and re-authorize if needed.'
                  : 'Connect integrations to enable enterprise-grade security monitoring.'}
            </p>
          </div>
        </div>

        {/* ── Setup & connect (OAuth / API keys) ── */}
        <div id="integration-setup" className="space-y-4 scroll-mt-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-stone-900">Connect &amp; configure</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                OAuth one-click connect or paste API credentials. Tokens stay encrypted for this organisation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSetup((v) => !v)}
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              {showSetup ? 'Hide setup' : 'Show setup'}
            </button>
          </div>
          {(showSetup || connectedCount === 0) && (
            <div className="space-y-4">
              <HrmsSyncCard />
              <IntegrationsManager returnUrl="/dashboard/integrations" />
            </div>
          )}
        </div>

        {/* Disconnect Confirm Modal */}
        <ConfirmModal
          open={!!disconnectConfirm}
          title={`Disconnect ${integrations.find((i) => i.id === disconnectConfirm)?.name ?? 'integration'}?`}
          description="This will deactivate the integration and stop syncing for this organisation. You can reconnect later."
          confirmLabel="Disconnect"
          cancelLabel="Cancel"
          variant="danger"
          loading={disconnecting}
          onClose={() => setDisconnectConfirm(null)}
          onConfirm={() => {
            void handleDisconnectConfirm();
          }}
        />

        {/* Connection Test Modal */}
        <ConnectionTestModal
          isOpen={!!testProvider}
          providerName={testProvider?.name || ''}
          onClose={() => setTestProvider(null)}
          onTest={runTest}
        />
      </PageShell>
    </motion.div>
  );
}
