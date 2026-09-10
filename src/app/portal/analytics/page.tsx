'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, Briefcase, Server, ShieldCheck, Users, Zap } from 'lucide-react';
import {
  PortalLoading,
  PortalNoticeModal,
  PortalShell,
  usePortalSession,
} from '@/components/portal/PortalShell';
import { EntSkeleton } from '@/components/enterprise/EntKit';
import { usePortalT } from '@/lib/portal-i18n';

interface WorkspaceSlice {
  health?: { platform: string; ats: string; hrms: string };
  plan?: { display: string };
  seats?: { used: number; limit: number | null };
  metrics?: { openJobs: number; candidates: number; employees: number; users: number };
  integrations?: { connectedCount: number; total: number };
  activity?: Array<{ id: string; label: string; at: string }>;
}

interface GatewayStats {
  totalRequests?: number;
  successRate?: number;
  avgResponseTime?: number;
  requestsByApp?: Record<string, number>;
}

function healthTone(status: string): 'ok' | 'warn' | 'muted' | 'danger' {
  if (status === 'healthy') return 'ok';
  if (status === 'degraded') return 'warn';
  if (status === 'unlinked') return 'muted';
  return 'danger';
}

export default function PortalAnalyticsPage() {
  const { session, loading: sessionLoading, logout } = usePortalSession();
  const pt = usePortalT();
  const [loading, setLoading] = useState(true);
  const [workspace, setWorkspace] = useState<WorkspaceSlice | null>(null);
  const [stats, setStats] = useState<GatewayStats | null>(null);
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);

  const load = useCallback(async (tenantId: string | null) => {
    setLoading(true);
    try {
      const tid = tenantId ? encodeURIComponent(tenantId) : '';
      const [wsRes, statsRes] = await Promise.all([
        fetch('/api/platform/workspace'),
        fetch(`/api/platform/gateway?action=stats&hours=24${tid ? `&tenantId=${tid}` : ''}`),
      ]);
      const wsData = await wsRes.json().catch(() => ({}));
      const statsData = await statsRes.json().catch(() => ({}));
      setWorkspace(wsData.workspace || null);
      setStats(statsData);
    } catch {
      setNotice({
        title: 'Unable to load analytics',
        body: 'Workspace insights could not be loaded. Please refresh and try again.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) void load(session.tenantId);
  }, [session, load]);

  if (sessionLoading || !session) return <PortalLoading />;

  const total = stats?.totalRequests ?? 0;
  const successPct =
    typeof stats?.successRate === 'number'
      ? Math.round(stats.successRate * (stats.successRate <= 1 ? 100 : 1))
      : total === 0
        ? 100
        : 0;
  const avgMs = Math.round(stats?.avgResponseTime ?? 0);

  const cards = [
    {
      label: 'Open jobs',
      value: workspace?.metrics?.openJobs ?? 0,
      icon: Briefcase,
      hint: 'Live from ATS',
    },
    {
      label: 'Candidates',
      value: workspace?.metrics?.candidates ?? 0,
      icon: Users,
      hint: 'Live from ATS',
    },
    {
      label: 'Employees',
      value: workspace?.metrics?.employees ?? 0,
      icon: Activity,
      hint: 'Live from HRMS',
    },
    {
      label: 'Integrations',
      value: workspace?.integrations?.connectedCount ?? 0,
      icon: Zap,
      hint: `of ${workspace?.integrations?.total ?? 0} catalog`,
    },
    {
      label: 'Plan',
      value: workspace?.plan?.display || 'FREE',
      icon: Server,
      hint:
        workspace?.seats?.limit != null
          ? `${workspace.seats.used} / ${workspace.seats.limit} seats`
          : `${workspace?.seats?.used ?? 0} seats in use`,
    },
    {
      label: 'API success (24h)',
      value: `${successPct}%`,
      icon: ShieldCheck,
      hint: `${total} gateway requests · ${avgMs} ms avg`,
    },
  ];

  return (
    <PortalShell
      title={pt('analytics.title')}
      subtitle={pt('analytics.subtitle')}
      session={session}
      onLogout={logout}
    >
      <PortalNoticeModal
        open={!!notice}
        title={notice?.title || ''}
        body={notice?.body || ''}
        onClose={() => setNotice(null)}
      />

      {loading ? (
        <EntSkeleton rows={8} />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {[
              { label: 'Platform', status: workspace?.health?.platform || 'unknown' },
              { label: 'ATS', status: workspace?.health?.ats || 'unknown' },
              { label: 'HRMS', status: workspace?.health?.hrms || 'unknown' },
            ].map((h) => (
              <span key={h.label} className={`ws-status-pill ws-status-${healthTone(h.status)}`}>
                {h.label}: {h.status}
              </span>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
            {cards.map(({ label, value, icon: Icon, hint }) => (
              <div key={label} className="ws-card ws-kpi">
                <div className="flex items-center justify-between mb-3">
                  <span className="ws-badge ws-badge-accent">{label}</span>
                  <div className="ws-icon-tile">
                    <Icon className="w-4 h-4" style={{ color: 'var(--ws-accent-strong)' }} />
                  </div>
                </div>
                <p className="ws-kpi-value tabular-nums">{value}</p>
                <p className="text-xs mt-1.5" style={{ color: 'var(--ws-fg-subtle)' }}>{hint}</p>
              </div>
            ))}
          </div>

          <div className="ws-card p-5">
            <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--ws-fg)' }}>
              Recent integration activity
            </h3>
            {(workspace?.activity || []).length === 0 ? (
              <p className="text-xs leading-relaxed" style={{ color: 'var(--ws-fg-muted)' }}>
                No integration sync events yet. Connect systems from ATS or HRMS — activity appears
                here automatically.
              </p>
            ) : (
              <ul className="space-y-2">
                {(workspace?.activity || []).map((item) => (
                  <li key={item.id} className="ws-list-row items-start">
                    <span className="text-sm capitalize flex-1 min-w-0" style={{ color: 'var(--ws-fg-muted)' }}>
                      {item.label}
                    </span>
                    <span className="text-[11px] whitespace-nowrap" style={{ color: 'var(--ws-fg-subtle)' }}>
                      {new Date(item.at).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </PortalShell>
  );
}