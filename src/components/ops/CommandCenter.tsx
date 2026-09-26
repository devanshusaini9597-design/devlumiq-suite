'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2, Users, Briefcase, UserCheck, TrendingUp, Ban, ShieldCheck,
  Search, RefreshCw, Loader2, LogOut, Layers,
  X, LogIn, ScrollText, RotateCcw, ToggleLeft, ToggleRight,
  Database, AlertTriangle, WifiOff, Link2, KeyRound, Trash2,
  Activity, ChevronRight, Menu, PanelLeftClose,
  CheckCircle2, Download, Columns3, Rows3, CheckSquare,
  Clock, Radio, Gauge, Network, Shield, CalendarClock,
  Command, History, FileKey2, HeartPulse, UserRound, Eye, Tags, UserPlus, Plus,
} from 'lucide-react';
import { OpsThemeProvider, OpsThemeToggle } from '@/components/ops/OpsTheme';
import LicensesPanel from '@/components/ops/LicensesPanel';
import PlanCatalogPanel from '@/components/ops/PlanCatalogPanel';
import OpsHelpTour from '@/components/ops/OpsHelpTour';
import OpsHRail from '@/components/ops/OpsHRail';
import { maybeSendLicenseHeartbeat } from '@/lib/license-heartbeat';
import {
  downloadCsv,
  EntConfirmModal,
  EntEmpty,
  EntSkeleton,
  EntToastStack,
  extractRequestId,
  ImpersonationBanner,
  useEntToasts,
  writeImpersonationSession,
} from '@/components/enterprise/EntKit';
import { PRODUCT_NAME } from '@/lib/product';

interface Connections {
  ats: { ok: boolean; error: string | null; url: string | null };
  hrms: { ok: boolean; error: string | null; url: string | null };
}

interface Stats {
  overview: {
    platformTenants: number;
    platformUsers: number;
    newTenantsLast30d: number;
    atsTenants?: number | null;
    hrmsTenants?: number | null;
    atsJobs: number | null;
    atsCandidates: number | null;
    hrmsEmployees: number | null;
    suspendedTenants: number;
  };
  connections?: Connections;
}

interface Tenant {
  id: string;
  name: string;
  slug: string;
  isSuspended: boolean;
  platformUsers?: number;
  users?: number;
  atsUsers: number | null;
  hrmsUsers: number | null;
  hrmsEmployees: number | null;
  atsJobs: number | null;
  atsCandidates: number | null;
  atsPlan: string;
  hrmsPlan: string;
  hrmsBillingMode?: string | null;
  isDemo?: boolean;
  linked?: { ats: boolean; hrms: boolean };
  primaryContact: { email: string; name: string; source?: string } | null;
  createdAt: string;
}

interface ModuleState { module: string; enabled: boolean; inPlan?: boolean }
interface AppDetail {
  plan: string;
  billingMode?: string;
  subscriptionStatus?: string;
  subscription?: {
    plan: string; status: string; seats: number;
    stripeCustomerId?: string | null; stripeSubId?: string | null;
    currentPeriodEnd?: string | null; cancelAtPeriodEnd?: boolean;
  } | null;
  usage?: Record<string, number>;
  limits?: Record<string, number> | null;
  modules?: ModuleState[];
}
interface TenantDetail {
  tenant: Tenant & { atsOrgId: string | null; hrmsCompanyId: string | null };
  ats: AppDetail | null;
  atsError: string | null;
  hrms: AppDetail | null;
  hrmsError: string | null;
}

interface AuditEntry {
  id: string;
  action: string;
  app: string;
  performedByEmail: string | null;
  targetTenantName: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

interface Operator {
  email: string;
  name: string;
}

type OpsTab = 'overview' | 'tenants' | 'audit' | 'licenses' | 'plans';
type TableDensity = 'comfortable' | 'compact';
type TenantFilter = 'all' | 'active' | 'suspended' | 'demo' | 'ats' | 'hrms';
type ColumnKey = 'contact' | 'usage' | 'plans' | 'status' | 'created';

const PLANS = ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'];

const DENSITY_KEY = 'dlq_ops_table_density';
const COLUMNS_KEY = 'dlq_ops_table_columns';
const FILTER_KEY = 'dlq_ops_tenant_filter';

const DEFAULT_COLUMNS: Record<ColumnKey, boolean> = {
  contact: true,
  usage: true,
  plans: true,
  status: true,
  created: true,
};

const COLUMN_LABELS: Record<ColumnKey, string> = {
  contact: 'Primary contact',
  usage: 'Usage',
  plans: 'Plans',
  status: 'Status',
  created: 'Created',
};

const FILTER_OPTIONS: Array<{ id: TenantFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'suspended', label: 'Suspended' },
  { id: 'demo', label: 'Demo' },
  { id: 'ats', label: 'ATS' },
  { id: 'hrms', label: 'HRMS' },
];

function readDensity(): TableDensity {
  if (typeof window === 'undefined') return 'comfortable';
  try {
    const v = localStorage.getItem(DENSITY_KEY);
    return v === 'compact' ? 'compact' : 'comfortable';
  } catch {
    return 'comfortable';
  }
}

function readColumns(): Record<ColumnKey, boolean> {
  if (typeof window === 'undefined') return { ...DEFAULT_COLUMNS };
  try {
    const raw = localStorage.getItem(COLUMNS_KEY);
    if (!raw) return { ...DEFAULT_COLUMNS };
    const parsed = JSON.parse(raw) as Partial<Record<ColumnKey, boolean>>;
    return {
      contact: parsed.contact !== false,
      usage: parsed.usage !== false,
      plans: parsed.plans !== false,
      status: parsed.status !== false,
      created: parsed.created !== false,
    };
  } catch {
    return { ...DEFAULT_COLUMNS };
  }
}

function readFilter(): TenantFilter {
  if (typeof window === 'undefined') return 'all';
  try {
    const v = localStorage.getItem(FILTER_KEY);
    if (v === 'active' || v === 'suspended' || v === 'demo' || v === 'ats' || v === 'hrms') return v;
    return 'all';
  } catch {
    return 'all';
  }
}

const MODULE_META: Record<string, { label: string; desc: string }> = {
  PREMIUM_AI: { label: 'AI Features', desc: 'Resume parsing, scoring, and smart search' },
  BACKGROUND_CHECKS: { label: 'Background Checks', desc: 'Third-party screening integrations' },
  ESIGNATURE: { label: 'E-Signature', desc: 'Offer letters and document signing' },
  ASSESSMENTS: { label: 'Assessments', desc: 'Skills tests and candidate evaluations' },
  REFERRALS: { label: 'Referrals', desc: 'Employee referral programme' },
  ANALYTICS: { label: 'Analytics', desc: 'Pipeline reports and insights' },
  JOB_BOARDS: { label: 'Job Boards', desc: 'Premium job board posting' },
  WHATSAPP: { label: 'WhatsApp', desc: 'Candidate messaging via WhatsApp' },
  payroll: { label: 'Payroll', desc: 'Payroll runs, payslips, and tax records' },
  training: { label: 'Training', desc: 'Learning paths and course tracking' },
  assets: { label: 'Assets', desc: 'Company asset inventory and assignment' },
  onboarding: { label: 'Onboarding', desc: 'New-hire checklists and workflows' },
  performance: { label: 'Performance', desc: 'Reviews, goals, and appraisals' },
  compensation: { label: 'Compensation', desc: 'Salary bands and compensation planning' },
  recruitment: { label: 'Recruitment', desc: 'Internal recruiting workflows' },
  surveys: { label: 'Surveys', desc: 'Engagement and pulse surveys' },
  analytics: { label: 'Analytics', desc: 'HR analytics dashboards' },
  audit_logs: { label: 'Audit Logs', desc: 'Compliance and activity history' },
  doc_templates: { label: 'Doc Templates', desc: 'HR document templates' },
  sso: { label: 'SSO', desc: 'Enterprise single sign-on' },
};

const NAV_ITEMS: Array<{
  id: OpsTab;
  label: string;
  icon: typeof Command;
  tour?: string;
  description: string;
}> = [
  { id: 'overview', label: 'Command Center', icon: Command, description: 'Overview' },
  { id: 'tenants', label: 'Organizations', icon: Building2, tour: 'tenants', description: 'Directory' },
  { id: 'plans', label: 'Plans', icon: Tags, tour: 'tab-plans', description: 'Catalog' },
  { id: 'licenses', label: 'Licensing', icon: FileKey2, tour: 'tab-licenses', description: 'Entitlements' },
  { id: 'audit', label: 'Audit trail', icon: History, tour: 'audit', description: 'Activity' },
];

function moduleMeta(key: string) {
  return MODULE_META[key] || {
    label: key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    desc: 'Add-on module for this application',
  };
}

function fmt(v: number | null | undefined) {
  if (v === null || v === undefined) return '—';
  if (v < 0 || v >= 99999) return 'Not capped';
  return v.toLocaleString();
}

function prettyLabel(value: string) {
  return value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function usageLabel(key: string) {
  const map: Record<string, string> = {
    users: 'Users',
    activeUsers: 'Active users',
    jobs: 'Jobs',
    candidates: 'Candidates',
    employees: 'People',
  };
  return map[key] || prettyLabel(key.replace(/([A-Z])/g, ' $1'));
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'OP';
}

function relativeTime(date: Date | null) {
  if (!date) return 'Awaiting first refresh';
  const seconds = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (seconds < 8) return 'Updated just now';
  if (seconds < 60) return `Updated ${seconds}s ago`;
  if (seconds < 3600) return `Updated ${Math.floor(seconds / 60)}m ago`;
  return `Updated ${Math.floor(seconds / 3600)}h ago`;
}

function greetingFor(now: Date) {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function CommandCenterInner() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [tenantPage, setTenantPage] = useState(1);
  const [tenantTotalPages, setTenantTotalPages] = useState(1);
  const [tenantTotal, setTenantTotal] = useState(0);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [actionId, setActionId] = useState('');
  const [tab, setTab] = useState<OpsTab>('overview');
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [licenseStatus, setLicenseStatus] = useState<{
    mode?: string;
    vendorMode?: boolean;
    status?: string;
    summary?: { activeLicenses?: number; installs?: number };
    message?: string;
    keyPrefix?: string;
    label?: string;
  } | null>(null);

  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<TenantDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState('');

  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditQuery, setAuditQuery] = useState('');
  const [auditApp, setAuditApp] = useState<'all' | string>('all');

  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    body: string;
    confirmLabel: string;
    tone?: 'danger' | 'default';
    requireText?: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const { toasts, pushToast, dismissToast } = useEntToasts();

  const [host, setHost] = useState('');
  const [tableDensity, setTableDensity] = useState<TableDensity>('comfortable');
  const [columnPrefs, setColumnPrefs] = useState<Record<ColumnKey, boolean>>({ ...DEFAULT_COLUMNS });
  const [tenantFilter, setTenantFilter] = useState<TenantFilter>('all');
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [prefsReady, setPrefsReady] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [nowTick, setNowTick] = useState(() => new Date());
  const [silentRefreshing, setSilentRefreshing] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createdSecret, setCreatedSecret] = useState<{ email: string; password?: string; name: string } | null>(null);
  const [createForm, setCreateForm] = useState({
    companyName: '',
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    generatePassword: true,
    atsPlan: 'FREE',
    hrmsPlan: 'FREE',
  });

  useEffect(() => {
    setHost(window.location.host);
    setTableDensity(readDensity());
    setColumnPrefs(readColumns());
    setTenantFilter(readFilter());
    setPrefsReady(true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (!openId) {
      root.classList.remove('ops-drawer-open');
      return;
    }
    const prevHtml = root.style.overflow;
    const prevBody = document.body.style.overflow;
    root.classList.add('ops-drawer-open');
    root.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      root.classList.remove('ops-drawer-open');
      root.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
    };
  }, [openId]);

  useEffect(() => {
    if (!prefsReady) return;
    try { localStorage.setItem(DENSITY_KEY, tableDensity); } catch { /* ignore */ }
  }, [tableDensity, prefsReady]);

  useEffect(() => {
    if (!prefsReady) return;
    try { localStorage.setItem(COLUMNS_KEY, JSON.stringify(columnPrefs)); } catch { /* ignore */ }
  }, [columnPrefs, prefsReady]);

  useEffect(() => {
    if (!prefsReady) return;
    try { localStorage.setItem(FILTER_KEY, tenantFilter); } catch { /* ignore */ }
  }, [tenantFilter, prefsReady]);

  useEffect(() => {
    setSelectedIds(new Set());
  }, [tenantPage, debouncedSearch, tenantFilter]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 280);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setTenantPage(1);
  }, [debouncedSearch]);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    const silent = !!opts?.silent;
    if (silent) setSilentRefreshing(true);
    else setLoading(true);
    try {
      const sessionRes = await fetch('/api/platform/session');
      const session = await sessionRes.json();
      if (!session.authenticated || session.user.role !== 'SUPER_ADMIN') {
        router.replace('/login?redirect=/super-admin&role=operator');
        return;
      }
      setOperator({ email: session.user.email, name: session.user.name });
      const [statsRes, tenantsRes, licRes] = await Promise.all([
        fetch('/api/platform/super-admin/stats', { cache: 'no-store' }),
        fetch(`/api/platform/super-admin/tenants?search=${encodeURIComponent(debouncedSearch)}&page=${tenantPage}&limit=25`, { cache: 'no-store' }),
        fetch('/api/platform/license/status', { cache: 'no-store' }),
      ]);
      if (statsRes.ok) setStats(await statsRes.json());
      if (tenantsRes.ok) {
        const data = await tenantsRes.json();
        setTenants(data.tenants);
        if (data.pagination) {
          setTenantPage(data.pagination.page || tenantPage);
          setTenantTotalPages(data.pagination.totalPages || 1);
          setTenantTotal(data.pagination.total || 0);
        }
      }
      if (licRes.ok) setLicenseStatus(await licRes.json());
      setLastUpdated(new Date());
      void maybeSendLicenseHeartbeat({
        operatorEmail: session.user.email,
        force: false,
      });
    } finally {
      if (silent) setSilentRefreshing(false);
      else setLoading(false);
    }
  }, [router, debouncedSearch, tenantPage]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const clock = window.setInterval(() => setNowTick(new Date()), 1000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    const poll = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      void load({ silent: true });
    }, 30000);
    return () => window.clearInterval(poll);
  }, [load]);

  const loadAudit = useCallback(async () => {
    setAuditLoading(true);
    try {
      const res = await fetch('/api/platform/super-admin/audit?limit=100', { cache: 'no-store' });
      if (res.ok) setAudit((await res.json()).entries);
    } finally {
      setAuditLoading(false);
    }
  }, []);

  useEffect(() => { if (tab === 'audit') void loadAudit(); }, [tab, loadAudit]);

  useEffect(() => {
    if (tab !== 'overview' || audit.length > 0) return;
    void (async () => {
      try {
        const res = await fetch('/api/platform/super-admin/audit?limit=5', { cache: 'no-store' });
        if (res.ok) setAudit((await res.json()).entries);
      } catch {
        /* ignore */
      }
    })();
  }, [tab, audit.length]);

  useEffect(() => {
    const poll = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      if (tab === 'audit' || tab === 'overview') void loadAudit();
    }, 30000);
    return () => window.clearInterval(poll);
  }, [tab, loadAudit]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 5000);
  };

  const navigateTab = (next: OpsTab) => {
    setTab(next);
    setSidebarOpen(false);
  };

  const runSuspend = async (tenant: Tenant, suspend: boolean) => {
    setActionId(tenant.id);
    try {
      const res = await fetch('/api/platform/super-admin/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: tenant.id, suspend }),
      });
      const reqId = extractRequestId(res);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        pushToast(data.error || 'Action failed', { tone: 'danger', requestId: reqId || data.requestId });
        return;
      }
      pushToast(data.message || (suspend ? `Suspended ${tenant.name}` : `Reinstated ${tenant.name}`), {
        tone: 'ok',
        requestId: reqId || data.requestId,
      });
      await load();
      if (openId === tenant.id) await openTenant(tenant.id);
    } finally {
      setActionId('');
    }
  };

  const requestSuspend = (tenant: Tenant) => {
    const suspend = !tenant.isSuspended;
    setConfirmAction({
      title: suspend ? 'Suspend organization' : 'Reinstate organization',
      body: `${suspend ? 'Suspend' : 'Reinstate'} "${tenant.name}" across ATS and HRMS on this installation? Suspended organizations cannot sign in. Codester buyers on separate installs are not affected.`,
      confirmLabel: suspend ? 'Suspend' : 'Reinstate',
      tone: suspend ? 'danger' : 'default',
      requireText: suspend ? (tenant.slug || tenant.name) : undefined,
      onConfirm: async () => { await runSuspend(tenant, suspend); },
    });
  };

  const runDelete = async (tenant: Tenant) => {
    setActionId(tenant.id);
    try {
      const res = await fetch(`/api/platform/super-admin/tenants/${tenant.id}`, { method: 'DELETE' });
      const reqId = extractRequestId(res);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        pushToast(data.error || 'Delete failed', { tone: 'danger', requestId: reqId || data.requestId });
        return;
      }
      pushToast(data.message || `Deleted ${tenant.name}`, {
        tone: 'ok',
        requestId: reqId || data.requestId,
      });
      if (data.warnings?.length) {
        pushToast(data.warnings.join(' · '), { tone: 'warn', title: 'Partial warnings', requestId: reqId });
      }
      if (openId === tenant.id) {
        setOpenId(null);
        setDetail(null);
      }
      await load();
    } finally {
      setActionId('');
    }
  };

  const requestDelete = (tenant: Tenant) => {
    setConfirmAction({
      title: 'Delete organization',
      body: `Permanently remove "${tenant.name}" from this installation? The organization will be archived in ATS/HRMS and removed from the Command Center. This does not affect Codester customers on their own installs.`,
      confirmLabel: 'Delete permanently',
      tone: 'danger',
      requireText: tenant.slug || tenant.name,
      onConfirm: async () => { await runDelete(tenant); },
    });
  };

  const filteredTenants = useMemo(() => {
    return tenants.filter((t) => {
      switch (tenantFilter) {
        case 'active': return !t.isSuspended;
        case 'suspended': return t.isSuspended;
        case 'demo': return !!t.isDemo;
        case 'ats': return !!t.linked?.ats;
        case 'hrms': return !!t.linked?.hrms;
        default: return true;
      }
    });
  }, [tenants, tenantFilter]);

  const allPageSelected = filteredTenants.length > 0 && filteredTenants.every((t) => selectedIds.has(t.id));
  const somePageSelected = filteredTenants.some((t) => selectedIds.has(t.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        filteredTenants.forEach((t) => next.delete(t.id));
      } else {
        filteredTenants.forEach((t) => next.add(t.id));
      }
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  const runBulkLifecycle = async (suspend: boolean) => {
    const targets = tenants.filter((t) => selectedIds.has(t.id));
    if (!targets.length) return;
    setBulkBusy(true);
    let ok = 0;
    let failed = 0;
    try {
      for (const tenant of targets) {
        try {
          const res = await fetch('/api/platform/super-admin/tenants', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tenantId: tenant.id, suspend }),
          });
          if (res.ok) ok += 1;
          else failed += 1;
        } catch {
          failed += 1;
        }
      }
      const verb = suspend ? 'Suspended' : 'Reinstated';
      if (failed === 0) {
        pushToast(`${verb} ${ok} organization${ok === 1 ? '' : 's'}`, { tone: 'ok', title: 'Bulk action complete' });
      } else {
        pushToast(`${verb} ${ok}, failed ${failed}`, {
          tone: ok > 0 ? 'warn' : 'danger',
          title: 'Bulk action finished',
        });
      }
      clearSelection();
      await load();
      if (openId && targets.some((t) => t.id === openId)) await openTenant(openId);
    } finally {
      setBulkBusy(false);
    }
  };

  const requestBulkSuspend = () => {
    const count = selectedIds.size;
    if (!count) return;
    setConfirmAction({
      title: 'Bulk suspend organizations',
      body: `Suspend ${count} selected organization${count === 1 ? '' : 's'} across ATS and HRMS on this installation? Suspended organizations cannot sign in.`,
      confirmLabel: 'Suspend selected',
      tone: 'danger',
      requireText: 'SUSPEND',
      onConfirm: async () => { await runBulkLifecycle(true); },
    });
  };

  const requestBulkReinstate = () => {
    const count = selectedIds.size;
    if (!count) return;
    setConfirmAction({
      title: 'Bulk reinstate organizations',
      body: `Reinstate ${count} selected organization${count === 1 ? '' : 's'} across ATS and HRMS on this installation?`,
      confirmLabel: 'Reinstate selected',
      tone: 'default',
      onConfirm: async () => { await runBulkLifecycle(false); },
    });
  };

  const toggleColumn = (key: ColumnKey) => {
    setColumnPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const exportAuditCsv = () => {
    if (!audit.length) {
      flash('No audit entries to export');
      return;
    }
    downloadCsv(
      `operator-audit-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        ['id', 'action', 'app', 'tenant', 'performed_by', 'created_at'],
        ...audit.map((e) => [
          e.id,
          e.action,
          e.app,
          e.targetTenantName || '',
          e.performedByEmail || 'system',
          e.createdAt,
        ]),
      ],
    );
    pushToast(`Exported ${audit.length} audit rows`, { tone: 'ok', title: 'Audit export' });
  };

  const syncRegistry = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/platform/super-admin/sync-registry', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        flash(`Registry synced — ${data.created} added, ${data.updated} updated${data.atsError ? ` · ATS: ${data.atsError}` : ''}${data.hrmsError ? ` · HRMS: ${data.hrmsError}` : ''}`);
        await load();
      } else {
        flash(data.error || 'Sync failed');
      }
    } finally {
      setSyncing(false);
    }
  };

  const openCreateTenant = () => {
    setCreateError('');
    setCreatedSecret(null);
    setCreateForm({
      companyName: '',
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      generatePassword: true,
      atsPlan: 'FREE',
      hrmsPlan: 'FREE',
    });
    setCreateOpen(true);
  };

  const submitCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setCreateBusy(true);
    try {
      const res = await fetch('/api/platform/super-admin/tenants/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: createForm.companyName,
          firstName: createForm.firstName,
          lastName: createForm.lastName,
          email: createForm.email,
          password: createForm.generatePassword ? '' : createForm.password,
          atsPlan: createForm.atsPlan,
          hrmsPlan: createForm.hrmsPlan,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCreateError(data.error || 'Could not create organization.');
        return;
      }
      setCreatedSecret({
        email: data.adminEmail || createForm.email,
        password: data.temporaryPassword,
        name: createForm.companyName,
      });
      pushToast(`${createForm.companyName} is live in ATS and HRMS`, { tone: 'ok', title: 'Tenant created' });
      await load();
      if (data.tenantId) void openTenant(data.tenantId);
    } finally {
      setCreateBusy(false);
    }
  };

  const openTenant = async (id: string) => {
    setOpenId(id);
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/platform/super-admin/tenants/${id}`);
      if (res.ok) setDetail(await res.json());
      else flash('Could not load organization details');
    } finally {
      setDetailLoading(false);
    }
  };

  const impersonate = async (app: 'ATS' | 'HRMS') => {
    if (!openId) return;
    setBusy(`imp-${app}`);
    try {
      const res = await fetch(`/api/platform/super-admin/tenants/${openId}/impersonate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ app }),
      });
      const reqId = extractRequestId(res);
      const data = await res.json();
      if (res.ok && data.redirectUrl) {
        const tenantName = detail?.tenant.name || tenants.find((t) => t.id === openId)?.name || 'Organization';
        writeImpersonationSession({
          tenantId: openId,
          tenantName,
          app,
          asUser: data.asUser || null,
          startedAt: new Date().toISOString(),
          redirectUrl: data.redirectUrl,
        });
        window.open(data.redirectUrl, '_blank', 'noopener');
        pushToast(`You are viewing as ${tenantName} (${app}) — use Exit banner when done`, {
          title: 'Impersonation started',
          tone: 'warn',
          requestId: reqId,
        });
      } else {
        pushToast(data.error || 'Impersonation failed', { tone: 'danger', requestId: reqId });
      }
    } finally {
      setBusy('');
    }
  };

  const setPlan = async (app: 'ATS' | 'HRMS', plan: string) => {
    if (!openId) return;
    setBusy(`plan-${app}`);
    try {
      const res = await fetch(`/api/platform/super-admin/tenants/${openId}/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ app, plan }),
      });
      const data = await res.json();
      if (res.ok) { flash(`${app} plan set to ${plan}`); await openTenant(openId); await load(); }
      else flash(data.error || 'Plan change failed');
    } finally {
      setBusy('');
    }
  };

  const toggleModule = async (app: 'ATS' | 'HRMS', module: string, enabled: boolean) => {
    if (!openId) return;
    setBusy(`mod-${app}-${module}`);
    try {
      const res = await fetch(`/api/platform/super-admin/tenants/${openId}/modules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ app, module, enabled }),
      });
      const data = await res.json();
      if (res.ok) await openTenant(openId);
      else flash(data.error || 'Module toggle failed');
    } finally {
      setBusy('');
    }
  };

  const logout = async () => {
    setConfirmAction({
      title: 'Sign out',
      body: 'End your operator session and return to the sign-in page? Unsaved changes on this page will not be kept.',
      confirmLabel: 'Sign out',
      tone: 'default',
      onConfirm: async () => {
        await fetch('/api/platform/logout', { method: 'POST' });
        router.replace('/login?redirect=/super-admin&role=operator');
      },
    });
  };

  const ov = stats?.overview;
  const conn = stats?.connections;
  const envLabel = process.env.NODE_ENV === 'production' ? 'Production' : 'Development';
  const activeNav = NAV_ITEMS.find((n) => n.id === tab) || NAV_ITEMS[0];

  const connectionSummary = useMemo(() => {
    const atsOk = conn?.ats?.ok;
    const hrmsOk = conn?.hrms?.ok;
    if (atsOk === undefined && hrmsOk === undefined) return { label: 'Checking…', tone: 'muted' as const };
    if (atsOk && hrmsOk) return { label: 'Operational', tone: 'ok' as const };
    if (atsOk || hrmsOk) return { label: 'Partial connectivity', tone: 'warn' as const };
    return { label: 'Apps unreachable', tone: 'danger' as const };
  }, [conn]);

  const recentAuditPreview = audit.slice(0, 5);
  const auditApps = useMemo(() => {
    const set = new Set(audit.map((e) => e.app).filter(Boolean));
    return Array.from(set).sort();
  }, [audit]);
  const filteredAudit = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    return audit.filter((e) => {
      if (auditApp !== 'all' && e.app !== auditApp) return false;
      if (!q) return true;
      return [e.action, e.app, e.targetTenantName, e.performedByEmail]
        .some((v) => (v || '').toLowerCase().includes(q));
    });
  }, [audit, auditQuery, auditApp]);

  const renderKpiGrid = () => (
    <div className="ops-metric-grid" data-tour="metrics">
      {[
        { label: 'Organizations', source: 'Registry', value: fmt(ov?.platformTenants), icon: Building2, bar: 'ops-kpi-bar-teal' },
        { label: 'Workspace users', source: 'Identity', value: fmt(ov?.platformUsers), icon: UserRound, bar: 'ops-kpi-bar-sky' },
        { label: 'Open roles', source: 'ATS', value: fmt(ov?.atsJobs), icon: Briefcase, offline: !!(conn?.ats && !conn.ats.ok), bar: 'ops-kpi-bar-indigo' },
        { label: 'Workforce', source: 'HRMS', value: fmt(ov?.hrmsEmployees), icon: UserCheck, offline: !!(conn?.hrms && !conn.hrms.ok), bar: 'ops-kpi-bar-violet' },
      ].map((s) => (
        <div key={s.label} className={`ops-card ops-kpi ops-metric-card ops-lift ${s.bar}`}>
          <div className="flex items-center justify-between mb-4 gap-2">
            <div className="ops-icon-tile">
              <s.icon className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
            </div>
            <span className={`ops-badge ${s.offline ? 'ops-badge-warn' : 'ops-badge-accent'}`}>
              {s.offline ? 'Unavailable' : s.source}
            </span>
          </div>
          <p className="ops-kpi-value">{loading && !stats ? '…' : s.value}</p>
          <p className="text-xs mt-2 font-medium" style={{ color: 'var(--ops-fg-subtle)' }}>{s.label}</p>
        </div>
      ))}
    </div>
  );

  const renderSecondaryStats = () => (
    <OpsHRail label="Insight cards" className="mb-1">
      {[
        { icon: TrendingUp, value: fmt(ov?.newTenantsLast30d), label: 'New organizations', hint: 'Last 30 days', bar: 'ops-kpi-bar-emerald' },
        { icon: Ban, value: fmt(ov?.suspendedTenants), label: 'Suspended', hint: 'Access restricted', bar: 'ops-kpi-bar-rose' },
        { icon: Layers, value: fmt(ov?.atsCandidates), label: 'Talent pipeline', hint: 'Candidates in ATS', bar: 'ops-kpi-bar-sky' },
        { icon: Gauge, value: fmt(tenantTotal || ov?.platformTenants), label: 'Directory', hint: 'Registry records', bar: 'ops-kpi-bar-indigo' },
        { icon: Shield, value: licenseStatus?.vendorMode ? fmt(licenseStatus.summary?.activeLicenses) : (licenseStatus?.status && licenseStatus.status !== 'NONE' ? licenseStatus.status : 'SaaS'), label: 'Licensing', hint: licenseStatus?.vendorMode ? 'Vendor hub' : 'Install mode', bar: 'ops-kpi-bar-amber' },
        { icon: HeartPulse, value: connectionSummary.tone === 'ok' ? 'Healthy' : connectionSummary.tone === 'warn' ? 'Partial' : connectionSummary.tone === 'danger' ? 'Down' : 'Checking', label: 'Service health', hint: 'ATS and HRMS', bar: 'ops-kpi-bar-teal' },
      ].map((s) => (
        <div key={s.label} className={`ops-card ops-posture-item ops-lift ${s.bar}`}>
          <div className="ops-icon-tile">
            <s.icon className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-semibold tabular-nums tracking-tight" style={{ color: 'var(--ops-fg)' }}>
              {loading && !stats ? '…' : s.value}
            </p>
            <p className="text-[12px] font-medium mt-0.5" style={{ color: 'var(--ops-fg)' }}>{s.label}</p>
            <p className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--ops-fg-subtle)' }}>{s.hint}</p>
          </div>
        </div>
      ))}
    </OpsHRail>
  );

  const renderRegistryCoverage = () => {
    const platform = ov?.platformTenants ?? 0;
    const atsOrgs = ov?.atsTenants;
    const hrmsOrgs = ov?.hrmsTenants;
    const linkedAts = tenants.filter((t) => t.linked?.ats).length;
    const linkedHrms = tenants.filter((t) => t.linked?.hrms).length;
    const atsGap = typeof atsOrgs === 'number' ? Math.max(0, atsOrgs - platform) : null;
    const hrmsGap = typeof hrmsOrgs === 'number' ? Math.max(0, hrmsOrgs - platform) : null;
    const needsSync = (atsGap ?? 0) > 0 || (hrmsGap ?? 0) > 0;

    const rows = [
      {
        icon: Building2,
        product: 'Platform registry',
        count: fmt(ov?.platformTenants),
        note: 'Authoritative tenant records on this control plane',
        tone: 'ok' as const,
      },
      {
        icon: Briefcase,
        product: 'ATS organizations',
        count: conn?.ats && !conn.ats.ok ? '—' : fmt(atsOrgs),
        note: atsGap && atsGap > 0
          ? `${atsGap} ATS companies are not in the registry yet`
          : `${linkedAts} directory rows on this page are ATS-linked`,
        tone: atsGap && atsGap > 0 ? 'warn' as const : 'ok' as const,
      },
      {
        icon: Users,
        product: 'HRMS companies',
        count: conn?.hrms && !conn.hrms.ok ? '—' : fmt(hrmsOrgs),
        note: hrmsGap && hrmsGap > 0
          ? `${hrmsGap} HRMS companies are not in the registry yet`
          : `${linkedHrms} directory rows on this page are HRMS-linked`,
        tone: hrmsGap && hrmsGap > 0 ? 'warn' as const : 'ok' as const,
      },
    ];

    return (
      <div className="ops-card p-5">
        <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
          <div>
            <h3 className="ops-panel-title">Registry coverage</h3>
            <p className="ops-panel-sub">
              Compare the platform directory with live ATS and HRMS tenant inventories
            </p>
          </div>
          {needsSync ? (
            <button type="button" onClick={syncRegistry} disabled={syncing} className="ops-btn ops-btn-primary">
              {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
              Import missing tenants
            </button>
          ) : (
            <span className="ops-badge ops-badge-ok">Aligned</span>
          )}
        </div>
        <div className="grid md:grid-cols-3 gap-3">
          {rows.map((row) => (
            <div key={row.product} className="ops-conn-card ops-lift">
              <div className="flex items-start justify-between gap-2">
                <div className="ops-icon-tile">
                  <row.icon className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                </div>
                <span className={`ops-badge ${row.tone === 'warn' ? 'ops-badge-warn' : 'ops-badge-ok'}`}>
                  {row.tone === 'warn' ? 'Drift' : 'Live'}
                </span>
              </div>
              <p className="ops-kpi-value mt-3">{loading && !stats ? '…' : row.count}</p>
              <p className="text-sm font-semibold mt-1" style={{ color: 'var(--ops-fg)' }}>{row.product}</p>
              <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--ops-fg-subtle)' }}>{row.note}</p>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderTenantsPanel = () => (
    <div className="ops-card ops-card-static overflow-hidden" data-tour="tenants">
      <div className="ops-dir-toolbar">
        <div className="ops-dir-search">
          <Search className="w-4 h-4" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, slug, or email"
            className="ops-search"
            aria-label="Search organizations"
          />
        </div>
        <div className="ops-dir-toolbar-row">
          <div className="ops-seg" role="toolbar" aria-label="Filters">
            {FILTER_OPTIONS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={tenantFilter === f.id ? 'is-on' : ''}
                onClick={() => setTenantFilter(f.id)}
                aria-pressed={tenantFilter === f.id}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="ops-btn ops-btn-primary" onClick={openCreateTenant}>
              <Plus className="w-3.5 h-3.5" />
              Create organization
            </button>
            <div className="ops-seg">
              <button
                type="button"
                className={tableDensity === 'comfortable' ? 'is-on' : ''}
                onClick={() => setTableDensity('comfortable')}
                aria-pressed={tableDensity === 'comfortable'}
                title="Comfortable rows"
              >
                <Rows3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                className={tableDensity === 'compact' ? 'is-on' : ''}
                onClick={() => setTableDensity('compact')}
                aria-pressed={tableDensity === 'compact'}
                title="Compact rows"
              >
                <Rows3 className="w-3 h-3" />
              </button>
            </div>
            <div className="relative">
              <button
                type="button"
                className="ops-btn"
                onClick={() => setColumnsOpen((v) => !v)}
                aria-expanded={columnsOpen}
                aria-haspopup="true"
              >
                <Columns3 className="w-3.5 h-3.5" />
                Columns
              </button>
              {columnsOpen && (
                <>
                  <button type="button" className="fixed inset-0 z-10 cursor-default" aria-label="Close columns menu" onClick={() => setColumnsOpen(false)} />
                  <div
                    className="absolute right-0 top-full mt-1 z-20 min-w-[11rem] rounded-lg border p-2 shadow-lg"
                    style={{ background: 'var(--ops-bg-elevated)', borderColor: 'var(--ops-border)' }}
                    role="menu"
                  >
                    {(Object.keys(COLUMN_LABELS) as ColumnKey[]).map((key) => (
                      <label
                        key={key}
                        className="flex items-center gap-2 px-2 py-1.5 text-xs rounded cursor-pointer"
                        style={{ color: 'var(--ops-fg)' }}
                      >
                        <input
                          type="checkbox"
                          checked={columnPrefs[key]}
                          onChange={() => toggleColumn(key)}
                        />
                        {COLUMN_LABELS[key]}
                      </label>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {selectedIds.size > 0 && (
        <div
          className="mx-4 sm:mx-5 mb-3 flex items-center gap-2 flex-wrap rounded-lg border px-3 py-2"
          style={{ borderColor: 'var(--ops-border)', background: 'var(--ops-accent-soft)' }}
        >
          <CheckSquare className="w-4 h-4 shrink-0" style={{ color: 'var(--ops-accent-strong)' }} />
          <span className="text-xs font-medium" style={{ color: 'var(--ops-fg)' }}>
            {selectedIds.size} selected
          </span>
          <div className="flex items-center gap-1.5 ml-auto flex-wrap">
            <button type="button" className="ops-btn ops-btn-danger" disabled={bulkBusy} onClick={requestBulkSuspend}>
              {bulkBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Ban className="w-3.5 h-3.5" />}
              Bulk Suspend
            </button>
            <button type="button" className="ops-btn" disabled={bulkBusy} onClick={requestBulkReinstate}>
              {bulkBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
              Bulk Reinstate
            </button>
            <button type="button" className="ops-btn" disabled={bulkBusy} onClick={clearSelection}>
              Clear selection
            </button>
          </div>
        </div>
      )}

      {loading && tenants.length === 0 ? (
        <EntSkeleton rows={8} className="p-6" />
      ) : tenants.length === 0 ? (
        <div className="px-6 py-16 text-center max-w-lg mx-auto">
          <div className="ops-empty-icon mx-auto mb-4">
            <Building2 className="w-6 h-6" style={{ color: 'var(--ops-accent-strong)' }} />
          </div>
          <h4 className="text-sm font-semibold mb-2" style={{ color: 'var(--ops-fg)' }}>No organizations registered yet</h4>
          <p className="text-xs mb-6 leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
            Live ATS/HRMS activity may still appear from connected applications. Create a customer here, or they can self-register at /register.
          </p>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <button type="button" onClick={openCreateTenant} className="ops-btn ops-btn-primary">
              <UserPlus className="w-3.5 h-3.5" />
              Create organization
            </button>
            <button type="button" onClick={syncRegistry} disabled={syncing} className="ops-btn">
              {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
              Sync registry
            </button>
            <a href="/register" className="ops-btn">
              <Link2 className="w-3.5 h-3.5" /> Open /register
            </a>
          </div>
        </div>
      ) : filteredTenants.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm" style={{ color: 'var(--ops-fg-subtle)' }}>
            No organizations match this filter on the current page.
          </p>
          <button type="button" className="ops-btn mt-3" onClick={() => setTenantFilter('all')}>
            Show all
          </button>
        </div>
      ) : (
        <OpsHRail plain className={tableDensity === 'compact' ? 'ops-table-density-compact' : ''}>
          <table className="ops-table">
            <thead>
              <tr>
                <th className="w-10" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = somePageSelected && !allPageSelected;
                    }}
                    onChange={toggleSelectAllPage}
                    aria-label="Select all on page"
                  />
                </th>
                <th>Organization</th>
                {columnPrefs.contact && <th>Contact</th>}
                {columnPrefs.plans && <th>ATS plan</th>}
                {columnPrefs.plans && <th>HRMS plan</th>}
                {columnPrefs.usage && <th className="ops-num">Users</th>}
                {columnPrefs.usage && <th className="ops-num">Jobs</th>}
                {columnPrefs.usage && <th className="ops-num">People</th>}
                {columnPrefs.status && <th>Status</th>}
                {columnPrefs.created && <th>Created</th>}
                <th className="ops-num">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTenants.map((t) => {
                const selected = selectedIds.has(t.id);
                return (
                  <tr
                    key={t.id}
                    className={`ops-table-row ${openId === t.id ? 'is-selected' : ''}`}
                    onClick={() => openTenant(t.id)}
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleSelect(t.id)}
                        aria-label={`Select ${t.name}`}
                      />
                    </td>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="ops-avatar shrink-0">{initials(t.name)}</div>
                        <div className="min-w-0">
                          <p className="ops-dir-name">
                            {t.name}
                            {t.isDemo ? ' · Demo' : ''}
                          </p>
                          <p className="ops-dir-slug" title={t.slug}>{t.slug}</p>
                        </div>
                      </div>
                    </td>
                    {columnPrefs.contact && (
                      <td>
                        {t.primaryContact ? (
                          <div className="min-w-0">
                            <p className="ops-dir-name">{t.primaryContact.name || 'Admin'}</p>
                            <p className="ops-dir-email" title={t.primaryContact.email}>{t.primaryContact.email}</p>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--ops-fg-subtle)' }}>—</span>
                        )}
                      </td>
                    )}
                    {columnPrefs.plans && <td>{prettyLabel(t.atsPlan)}</td>}
                    {columnPrefs.plans && <td>{prettyLabel(t.hrmsPlan)}</td>}
                    {columnPrefs.usage && <td className="ops-num">{fmt(t.atsUsers)}</td>}
                    {columnPrefs.usage && <td className="ops-num">{fmt(t.atsJobs)}</td>}
                    {columnPrefs.usage && <td className="ops-num">{fmt(t.hrmsEmployees)}</td>}
                    {columnPrefs.status && (
                      <td>
                        {t.isSuspended
                          ? <span className="ops-badge ops-badge-danger">Suspended</span>
                          : <span className="ops-badge ops-badge-ok">Active</span>}
                      </td>
                    )}
                    {columnPrefs.created && (
                      <td style={{ color: 'var(--ops-fg-subtle)', whiteSpace: 'nowrap' }}>
                        {new Date(t.createdAt).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                    )}
                    <td className="ops-num" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" onClick={() => openTenant(t.id)} className="ops-icon-btn" title="Open details">
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => requestSuspend(t)} disabled={actionId === t.id} className="ops-icon-btn" title={t.isSuspended ? 'Reinstate' : 'Suspend'}>
                          {actionId === t.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : t.isSuspended ? <RotateCcw className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => requestDelete(t)}
                          disabled={actionId === t.id}
                          className="ops-icon-btn"
                          title="Delete organization"
                          aria-label={`Delete ${t.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </OpsHRail>
      )}
      {tenants.length > 0 && (
        <div className="ops-panel-head" style={{ borderTop: '1px solid var(--ops-border)' }}>
          <p className="text-xs" style={{ color: 'var(--ops-fg-subtle)' }}>
            {tenantTotal.toLocaleString()} organizations · page {tenantPage} of {tenantTotalPages}
            {tenantFilter !== 'all' && ` · ${filteredTenants.length} shown`}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="ops-btn"
              disabled={tenantPage <= 1 || loading}
              onClick={() => setTenantPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="ops-btn"
              disabled={tenantPage >= tenantTotalPages || loading}
              onClick={() => setTenantPage((p) => Math.min(tenantTotalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const renderAuditPanel = () => (
    <div className="ops-card ops-card-static overflow-hidden" data-tour="audit">
      <div className="ops-dir-toolbar">
        <div className="ops-dir-search">
          <Search className="w-4 h-4" />
          <input
            value={auditQuery}
            onChange={(e) => setAuditQuery(e.target.value)}
            placeholder="Search action, organization, or operator"
            className="ops-search"
            aria-label="Search audit trail"
          />
        </div>
        <div className="ops-dir-toolbar-row">
          <div className="ops-seg" role="toolbar" aria-label="Application filter">
            <button type="button" className={auditApp === 'all' ? 'is-on' : ''} onClick={() => setAuditApp('all')}>
              All
            </button>
            {auditApps.map((app) => (
              <button
                key={app}
                type="button"
                className={auditApp === app ? 'is-on' : ''}
                onClick={() => setAuditApp(app)}
              >
                {app}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportAuditCsv}
              className="ops-btn"
              disabled={!filteredAudit.length}
              aria-label="Export audit CSV"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
            <button type="button" onClick={() => void loadAudit()} className="ops-icon-btn" aria-label="Refresh audit log">
              <RefreshCw className={`w-3.5 h-3.5 ${auditLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>
      {auditLoading && audit.length === 0 ? (
        <EntSkeleton rows={6} />
      ) : audit.length === 0 ? (
        <EntEmpty
          icon={<ScrollText className="w-5 h-5" />}
          title="No audit entries yet"
          body="Plan changes, suspensions, impersonation, and registry sync will appear here."
          action={
            <button type="button" className="ops-btn" onClick={() => void loadAudit()}>
              Refresh
            </button>
          }
        />
      ) : filteredAudit.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm" style={{ color: 'var(--ops-fg-subtle)' }}>No entries match this search.</p>
        </div>
      ) : (
        <OpsHRail plain>
          <table className="ops-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Action</th>
                <th>Application</th>
                <th>Organization</th>
                <th>Operator</th>
              </tr>
            </thead>
            <tbody>
              {filteredAudit.map((e) => (
                <tr key={e.id}>
                  <td style={{ whiteSpace: 'nowrap', color: 'var(--ops-fg-subtle)' }}>
                    {new Date(e.createdAt).toLocaleString(undefined, {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td>{prettyLabel(e.action.replace(/[.:]/g, '_'))}</td>
                  <td>{e.app}</td>
                  <td>{e.targetTenantName || '—'}</td>
                  <td>{e.performedByEmail || 'System'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </OpsHRail>
      )}
    </div>
  );

  const renderOverview = () => {
    const pulseTone = connectionSummary.tone === 'ok' ? '' : connectionSummary.tone === 'warn' ? 'is-warn' : connectionSummary.tone === 'danger' ? 'is-danger' : '';
    return (
      <div className="space-y-5">
        <section className="ops-hero ops-cc-hero">
          <div className="relative z-[1]">
            <p className="ops-kicker">Platform control plane</p>
            <h2 className="ops-hero-title">
              {greetingFor(nowTick)}, {operator?.name?.split(' ')[0] || 'Operator'}
            </h2>
            <p className="ops-hero-sub">
              Monitor health, tenants, and licensing. Metrics refresh automatically from ATS, HRMS, and the registry.
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-5">
              <button type="button" onClick={syncRegistry} disabled={syncing} className="ops-btn ops-btn-primary" data-tour="sync">
                {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
                Synchronize registry
              </button>
              <button type="button" className="ops-btn" onClick={() => void load()}>
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh telemetry
              </button>
              <button type="button" className="ops-btn" onClick={() => navigateTab('tenants')}>
                <Building2 className="w-3.5 h-3.5" />
                Open directory
              </button>
            </div>
          </div>
          <div className="ops-cc-meta relative z-[1]">
            <div className="ops-cc-meta-item">
              <span><Radio className="w-3 h-3" /> Fabric status</span>
              <strong className={`ops-conn-health ns-status-${connectionSummary.tone}`}>
                  <span className={`ops-live-dot ${pulseTone}`} />
                {connectionSummary.label}
              </strong>
            </div>
            <div className="ops-cc-meta-item">
              <span><Clock className="w-3 h-3" /> Local time</span>
              <strong>{nowTick.toLocaleTimeString()}</strong>
            </div>
            <div className="ops-cc-meta-item">
              <span><CalendarClock className="w-3 h-3" /> Telemetry</span>
              <strong>{silentRefreshing ? 'Refreshing…' : relativeTime(lastUpdated)}</strong>
            </div>
            <div className="ops-cc-meta-item">
              <span><ShieldCheck className="w-3 h-3" /> Environment</span>
              <strong>{envLabel}</strong>
            </div>
          </div>
        </section>

        {renderKpiGrid()}
        {renderSecondaryStats()}
        {renderRegistryCoverage()}

        <div className="grid lg:grid-cols-3 gap-4">
          <div className="ops-card p-5 lg:col-span-2">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="ops-panel-title">Application fabric</h3>
                <p className="ops-panel-sub">Live connectivity to hiring and people-operations services</p>
              </div>
              <div className="ops-icon-tile">
                <Network className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {([
                { key: 'ats' as const, label: 'Applicant Tracking', detail: 'Requisitions, pipeline, and talent operations' },
                { key: 'hrms' as const, label: 'Human Resources', detail: 'Workforce, payroll-adjacent, and people records' },
              ]).map((app) => {
                const c = conn?.[app.key];
                const ok = c?.ok;
                return (
                  <div key={app.key} className="ops-conn-card">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="ops-icon-tile">
                          {app.key === 'ats'
                            ? <Briefcase className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                            : <Users className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>{app.label}</p>
                          <p className="text-[11px] mt-0.5" style={{ color: 'var(--ops-fg-subtle)' }}>{app.detail}</p>
                        </div>
                      </div>
                      {ok === undefined ? (
                        <span className="ops-badge">Checking</span>
                      ) : ok ? (
                        <span className="ops-badge ops-badge-ok">Connected</span>
                      ) : (
                        <span className="ops-badge ops-badge-warn">Unreachable</span>
                      )}
                    </div>
                    <p className="text-xs mt-4 break-all font-mono" style={{ color: 'var(--ops-fg-muted)' }}>
                      {c?.url || 'Endpoint is not configured'}
                    </p>
                    {c && !c.ok && c.error && (
                      <p className="text-xs mt-2 flex items-start gap-1.5" style={{ color: 'var(--ops-warn)' }}>
                        <WifiOff className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{c.error}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="ops-card p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="ops-panel-title">License administration</h3>
                <p className="ops-panel-sub">Entitlement and install authority</p>
              </div>
              <div className="ops-icon-tile">
                <KeyRound className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
              </div>
            </div>
            {licenseStatus?.vendorMode ? (
              <div className="space-y-3">
                <span className="ops-badge ops-badge-accent">Vendor hub</span>
                <p className="text-3xl font-semibold tabular-nums tracking-tight" style={{ color: 'var(--ops-fg)' }}>
                  {licenseStatus.summary?.activeLicenses ?? 0}
                </p>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                  Active client licenses. {licenseStatus.summary?.installs ?? 0} installations are reporting heartbeats.
                </p>
                <button type="button" className="ops-btn w-full justify-center mt-2" onClick={() => navigateTab('licenses')}>
                  Administer licenses <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : licenseStatus?.status && licenseStatus.status !== 'NONE' ? (
              <div className="space-y-3">
                <span className={`ops-badge ${
                  licenseStatus.status === 'ACTIVE' ? 'ops-badge-ok'
                    : licenseStatus.status === 'REVOKED' || licenseStatus.status === 'INVALID' ? 'ops-badge-danger'
                      : 'ops-badge-warn'
                }`}>
                  {licenseStatus.status}
                </span>
                <p className="text-sm font-medium" style={{ color: 'var(--ops-fg)' }}>
                  {licenseStatus.label || 'Client entitlement'}
                </p>
                {licenseStatus.keyPrefix && (
                  <p className="text-xs font-mono" style={{ color: 'var(--ops-fg-subtle)' }}>{licenseStatus.keyPrefix}…</p>
                )}
                {licenseStatus.message && (
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>{licenseStatus.message}</p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <span className="ops-badge ops-badge-accent">SaaS control plane</span>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--ops-fg-muted)' }}>
                  This installation is operating as a multi-tenant SaaS environment. Enable vendor mode on a sales hub to issue and govern client license keys.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <div className="ops-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="ops-panel-title">Operator workflows</h3>
                <p className="ops-panel-sub">High-frequency control-plane tasks</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {[
                { label: 'Organization directory', desc: 'Plans, modules, and access', tab: 'tenants' as const, icon: Building2 },
                { label: 'License administration', desc: 'Keys and client installs', tab: 'licenses' as const, icon: KeyRound },
                { label: 'Audit trail', desc: 'Privileged change history', tab: 'audit' as const, icon: ScrollText },
                { label: 'Synchronize registry', desc: 'Import ATS and HRMS tenants', action: 'sync' as const, icon: Database },
              ].map((a) => (
                <button
                  key={a.label}
                  type="button"
                  className="ops-quick-action"
                  onClick={() => {
                    if ('action' in a && a.action === 'sync') void syncRegistry();
                    else if ('tab' in a) navigateTab(a.tab);
                  }}
                >
                  <div className="ops-icon-tile">
                    <a.icon className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                  </div>
                  <div className="min-w-0 text-left">
                    <p className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>{a.label}</p>
                    <p className="text-[11px]" style={{ color: 'var(--ops-fg-subtle)' }}>{a.desc}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0 ml-auto" style={{ color: 'var(--ops-fg-subtle)' }} />
                </button>
              ))}
            </div>
          </div>

          <div className="ops-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="ops-panel-title">Recent privileged activity</h3>
                <p className="ops-panel-sub">Latest operator events across this installation</p>
              </div>
              <button type="button" className="ops-btn" onClick={() => { navigateTab('audit'); void loadAudit(); }}>
                View trail
              </button>
            </div>
            {recentAuditPreview.length === 0 ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--ops-fg-subtle)' }} />
                <p className="text-sm" style={{ color: 'var(--ops-fg)' }}>No privileged activity recorded</p>
                <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-subtle)' }}>Plan changes, impersonation, and registry sync appear here.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentAuditPreview.map((e) => (
                  <div key={e.id} className="ops-mini-audit">
                    <span className="ops-badge font-mono">{e.app}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--ops-fg)' }}>{e.action}</p>
                      <p className="text-[11px] truncate" style={{ color: 'var(--ops-fg-subtle)' }}>
                        {e.targetTenantName ?? 'Platform'} · {new Date(e.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="ops-card overflow-hidden">
          <div className="ops-panel-head">
            <div>
              <h3 className="ops-panel-title">Tenant snapshot</h3>
              <p className="ops-panel-sub">Most recent organizations in the platform registry</p>
            </div>
            <button type="button" className="ops-btn" onClick={() => navigateTab('tenants')}>
              Open full directory <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {tenants.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Building2 className="w-8 h-8 mx-auto mb-3" style={{ color: 'var(--ops-fg-subtle)' }} />
              <p className="text-sm font-medium" style={{ color: 'var(--ops-fg)' }}>No organizations in the registry</p>
              <p className="text-xs mt-1 max-w-md mx-auto" style={{ color: 'var(--ops-fg-subtle)' }}>
                Synchronize the registry to import existing ATS and HRMS companies, or complete a new registration.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="ops-table w-full text-sm">
                <thead>
                  <tr>
                    <th>Organization</th>
                    <th>Primary contact</th>
                    <th>ATS plan</th>
                    <th>HRMS plan</th>
                    <th>Lifecycle</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.slice(0, 8).map((t) => (
                    <tr
                      key={t.id}
                      className="ops-table-row"
                      onClick={() => { navigateTab('tenants'); void openTenant(t.id); }}
                    >
                      <td>
                        <div className="flex items-center gap-3">
                          <span className="ops-avatar">{initials(t.name)}</span>
                          <div className="min-w-0">
                            <p className="font-semibold truncate" style={{ color: 'var(--ops-fg)' }}>{t.name}</p>
                            <p className="text-[11px] truncate" style={{ color: 'var(--ops-fg-subtle)' }}>{t.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: 'var(--ops-fg-muted)' }}>{t.primaryContact?.email || 'Not on file'}</td>
                      <td><span className="ops-badge">{t.atsPlan}</span></td>
                      <td><span className="ops-badge">{t.hrmsPlan}</span></td>
                      <td>
                        {t.isSuspended
                          ? <span className="ops-badge ops-badge-danger">Suspended</span>
                          : <span className="ops-badge ops-badge-ok">Active</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={`ops-layout ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
      <ImpersonationBanner variant="ops" />
      <EntToastStack toasts={toasts} onDismiss={dismissToast} variant="ops" />
      {sidebarOpen && (
        <button
          type="button"
          className="ops-sidebar-backdrop lg:hidden"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`ops-sidebar ${sidebarOpen ? 'is-open' : ''}`} aria-label="Command Center navigation">
        <div className="ops-sidebar-brand">
          <div className="ops-brand-mark shrink-0">
            <ShieldCheck className="w-4 h-4" style={{ color: 'var(--ops-accent)' }} />
          </div>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight" style={{ color: 'var(--ops-fg)' }}>
                {PRODUCT_NAME}
              </p>
              <p className="text-[11px]" style={{ color: 'var(--ops-fg-subtle)' }}>
                Operations
              </p>
            </div>
          )}
          <button
            type="button"
            className="ops-icon-btn hidden lg:inline-flex ml-auto"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <PanelLeftClose className={`w-3.5 h-3.5 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <nav className="ops-sidebar-nav" role="tablist" aria-orientation="vertical">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-tour={item.tour}
                title={sidebarCollapsed ? item.label : undefined}
                className={`ops-nav-item ${active ? 'is-active' : ''}`}
                onClick={() => navigateTab(item.id)}
              >
                <span className="ops-icon-tile" style={{ width: '1.9rem', height: '1.9rem' }}>
                  <Icon className="w-3.5 h-3.5" style={{ color: active ? 'var(--ops-accent-strong)' : 'var(--ops-fg-muted)' }} />
                </span>
                {!sidebarCollapsed && (
                  <span className="ops-nav-copy">
                    <strong>{item.label}</strong>
                    <em>{item.description}</em>
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="ops-sidebar-footer">
          {!sidebarCollapsed && (
            <div className="ops-operator-card">
              <div className="ops-avatar">{operator ? initials(operator.name) : 'OP'}</div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate" style={{ color: 'var(--ops-fg)' }}>
                  {operator?.name || 'Operator'}
                </p>
                <p className="text-[10px] truncate" style={{ color: 'var(--ops-fg-subtle)' }}>
                  {operator?.email || '—'}
                </p>
              </div>
            </div>
          )}
          <div className={`flex items-center gap-1.5 ${sidebarCollapsed ? 'flex-col' : ''}`}>
            <OpsThemeToggle />
            <button type="button" onClick={() => void load()} className="ops-icon-btn" aria-label="Refresh data">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button type="button" onClick={logout} className="ops-icon-btn" aria-label="Sign out">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      <div className="ops-main">
        <header className="ops-topbar">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="ops-icon-btn lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-semibold tracking-tight" style={{ color: 'var(--ops-fg)' }}>
                  {activeNav.label}
                </h1>
                <span className="ops-badge ops-badge-ok hidden sm:inline-flex">
                  <span className={`ops-live-dot ${connectionSummary.tone === 'warn' ? 'is-warn' : connectionSummary.tone === 'danger' ? 'is-danger' : ''}`} />
                  {connectionSummary.label}
                </span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--ops-fg-subtle)' }}>
                {silentRefreshing ? 'Refreshing…' : relativeTime(lastUpdated)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {licenseStatus?.vendorMode && (
              <span className="ops-badge ops-badge-accent hidden md:inline-flex">
                Vendor · {licenseStatus.summary?.activeLicenses ?? 0} licenses
              </span>
            )}
            <button type="button" onClick={syncRegistry} disabled={syncing} className="ops-btn" data-tour="sync">
              {syncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Synchronize</span>
            </button>
            <button type="button" onClick={() => void load()} className="ops-icon-btn" aria-label="Refresh">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button type="button" onClick={logout} className="ops-btn hidden sm:inline-flex">
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>
          </div>
        </header>

        {notice && (
          <div className="ops-content-pad pt-4 pb-0">
            <div className="ops-toast" role="status">
              <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--ops-ok)' }} />
              <p className="text-sm min-w-0" style={{ color: 'var(--ops-fg)' }}>{notice}</p>
              <button type="button" className="ops-icon-btn ml-auto" onClick={() => setNotice(null)} aria-label="Dismiss">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {(conn?.ats && !conn.ats.ok) || (conn?.hrms && !conn.hrms.ok) ? (
          <div className="ops-content-pad pt-4 pb-0 space-y-2">
            {conn?.ats && !conn.ats.ok && (
              <div className="ops-alert ops-alert-warn">
                <WifiOff className="w-4 h-4 mt-0.5 shrink-0" />
                <span><strong>ATS connection unavailable</strong> — {conn.ats.error}</span>
              </div>
            )}
            {conn?.hrms && !conn.hrms.ok && (
              <div className="ops-alert ops-alert-warn">
                <WifiOff className="w-4 h-4 mt-0.5 shrink-0" />
                <span><strong>HRMS connection unavailable</strong> — {conn.hrms.error}</span>
              </div>
            )}
          </div>
        ) : null}

        <main className="ops-content">
          {tab === 'overview' && renderOverview()}
          {tab === 'tenants' && renderTenantsPanel()}
          {tab === 'plans' && <PlanCatalogPanel onFlash={flash} />}
          {tab === 'licenses' && <LicensesPanel onFlash={flash} />}
          {tab === 'audit' && renderAuditPanel()}

          <p className="mt-8 text-[11px] text-center pb-2" style={{ color: 'var(--ops-fg-subtle)' }}>
            Installation scope: {host || 'this domain'}
            {licenseStatus?.vendorMode
              ? ' · Vendor license authority'
              : licenseStatus?.status && licenseStatus.status !== 'NONE'
                ? ` · Client entitlement ${licenseStatus.status}`
                : ' · Multi-tenant SaaS control plane'}
            {' · Telemetry refreshes every 30 seconds'}
          </p>
        </main>
      </div>

      <OpsHelpTour onNavigateTab={navigateTab} />

      {openId && (
        <div className="ops-drawer-root" role="presentation">
          <button
            type="button"
            className="ops-drawer-scrim"
            aria-label="Close organization"
            onClick={() => { setOpenId(null); setDetail(null); }}
          />
          <aside className="ops-drawer" role="dialog" aria-modal="true" aria-labelledby="ops-org-title">
            <div className="ops-drawer-top">
              <div className="min-w-0 flex items-center gap-3">
                <div className="ops-avatar">{detail ? initials(detail.tenant.name) : '…'}</div>
                <div className="min-w-0">
                  <h3 id="ops-org-title" className="font-semibold truncate" style={{ color: 'var(--ops-fg)' }}>
                    {detail?.tenant.name ?? 'Organization'}
                  </h3>
                  <p className="text-xs truncate" style={{ color: 'var(--ops-fg-subtle)' }}>
                    {detail?.tenant.slug ?? 'Loading…'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {detail && (
                  <>
                    <button type="button" onClick={() => requestSuspend(detail.tenant)} className="ops-icon-btn" title={detail.tenant.isSuspended ? 'Reinstate' : 'Suspend'}>
                      {detail.tenant.isSuspended ? <RotateCcw className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                    </button>
                    <button type="button" onClick={() => requestDelete(detail.tenant)} className="ops-icon-btn" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => { setOpenId(null); setDetail(null); }}
                  className="ops-icon-btn"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="ops-drawer-body">
            {detailLoading || !detail ? (
              <div className="p-6">
                <EntSkeleton rows={10} />
              </div>
            ) : (
              <div className="p-5 space-y-5">
                {detail.tenant.isSuspended && (
                  <div className="ops-alert ops-alert-danger">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span className="flex-1">Access is suspended on ATS and HRMS.</span>
                    <button type="button" onClick={() => requestSuspend(detail.tenant)} className="ops-btn">
                      Reinstate
                    </button>
                  </div>
                )}

                <table className="ops-kv">
                  <tbody>
                    <tr>
                      <th>Contact</th>
                      <td>
                        {detail.tenant.primaryContact?.name || 'Not on file'}
                        {detail.tenant.primaryContact?.email ? ` · ${detail.tenant.primaryContact.email}` : ''}
                      </td>
                    </tr>
                    <tr>
                      <th>Status</th>
                      <td>
                        {detail.tenant.isSuspended ? 'Suspended' : 'Active'}
                        {detail.tenant.isDemo ? ' · Demo' : ''}
                      </td>
                    </tr>
                    <tr>
                      <th>Created</th>
                      <td>{new Date(detail.tenant.createdAt).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    </tr>
                  </tbody>
                </table>

                {(['ATS', 'HRMS'] as const).map((app) => {
                  const d = app === 'ATS' ? detail.ats : detail.hrms;
                  const err = app === 'ATS' ? detail.atsError : detail.hrmsError;
                  const linked = app === 'ATS' ? detail.tenant.atsOrgId : detail.tenant.hrmsCompanyId;
                  return (
                    <section key={app} className="ops-drawer-section">
                      <div className="ops-drawer-section-head">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="ops-icon-tile">
                            {app === 'ATS'
                              ? <Briefcase className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />
                              : <Users className="w-4 h-4" style={{ color: 'var(--ops-accent-strong)' }} />}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-semibold text-sm" style={{ color: 'var(--ops-fg)' }}>
                              {app === 'ATS' ? 'Applicant tracking' : 'Human resources'}
                            </h4>
                            <p className="text-[11px]" style={{ color: 'var(--ops-fg-subtle)' }}>
                              {linked ? 'Linked workspace' : 'Not linked'}
                            </p>
                          </div>
                        </div>
                        {linked ? (
                          <button
                            type="button"
                            onClick={() => impersonate(app)}
                            disabled={busy === `imp-${app}` || detail.tenant.isSuspended}
                            className="ops-btn ops-btn-primary"
                          >
                            {busy === `imp-${app}` ? <Loader2 className="w-3 h-3 animate-spin" /> : <LogIn className="w-3 h-3" />}
                            Open as tenant
                          </button>
                        ) : null}
                      </div>

                      {!linked ? (
                        <p className="px-4 py-4 text-sm" style={{ color: 'var(--ops-fg-muted)' }}>
                          No {app} workspace is linked to this organization.
                        </p>
                      ) : err ? (
                        <p className="px-4 py-4 text-sm" style={{ color: 'var(--ops-warn)' }}>{app} is unreachable: {err}</p>
                      ) : d ? (
                        <div>
                          <table className="ops-kv">
                            <tbody>
                              <tr>
                                <th>Plan</th>
                                <td>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <select
                                      value={d.plan}
                                      onChange={(e) => setPlan(app, e.target.value)}
                                      disabled={busy === `plan-${app}`}
                                      className="ops-field"
                                      style={{ width: '11rem' }}
                                    >
                                      {PLANS.map((p) => <option key={p} value={p}>{prettyLabel(p)}</option>)}
                                    </select>
                                    {d.subscription?.status ? prettyLabel(d.subscription.status) : null}
                                  </div>
                                </td>
                              </tr>
                              {d.billingMode && (
                                <tr>
                                  <th>Billing</th>
                                  <td>{prettyLabel(d.billingMode)}</td>
                                </tr>
                              )}
                              {d.subscription?.seats != null && (
                                <tr>
                                  <th>Seats</th>
                                  <td className="tabular-nums">{fmt(d.subscription.seats)}</td>
                                </tr>
                              )}
                              {d.usage && Object.entries(d.usage).map(([k, v]) => (
                                <tr key={k}>
                                  <th>{usageLabel(k)}</th>
                                  <td className="tabular-nums">{fmt(v)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>

                          {d.modules && d.modules.length > 0 && (
                            <table className="ops-mod-table">
                              <thead>
                                <tr>
                                  <th>Module</th>
                                  <th>Coverage</th>
                                  <th>State</th>
                                </tr>
                              </thead>
                              <tbody>
                                {d.modules.map((m) => {
                                  const meta = moduleMeta(m.module);
                                  const on = m.enabled;
                                  return (
                                    <tr key={m.module}>
                                      <td>
                                        <p className="font-semibold" style={{ color: 'var(--ops-fg)' }}>{meta.label}</p>
                                        <p className="text-[11px] mt-0.5" style={{ color: 'var(--ops-fg-subtle)' }}>{meta.desc}</p>
                                      </td>
                                      <td>{m.inPlan === false ? 'Add-on' : 'In plan'}</td>
                                      <td>
                                        <button
                                          type="button"
                                          onClick={() => toggleModule(app, m.module, !m.enabled)}
                                          disabled={busy === `mod-${app}-${m.module}`}
                                          className="ops-btn"
                                          title={on ? 'Disable module' : 'Enable module'}
                                        >
                                          {busy === `mod-${app}-${m.module}`
                                            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            : on
                                              ? <ToggleRight className="w-5 h-5" style={{ color: 'var(--ops-ok)' }} />
                                              : <ToggleLeft className="w-5 h-5" />}
                                          {on ? 'On' : 'Off'}
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          )}
                        </div>
                      ) : null}
                    </section>
                  );
                })}
              </div>
            )}
            </div>
          </aside>
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-black/50"
            aria-label="Close create organization"
            onClick={() => !createBusy && setCreateOpen(false)}
          />
          <div
            className="relative w-full max-w-lg rounded-2xl border shadow-2xl p-5 max-h-[90vh] overflow-y-auto"
            style={{ background: 'var(--ops-bg-elevated)', borderColor: 'var(--ops-border)' }}
            role="dialog"
            aria-labelledby="create-tenant-title"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 id="create-tenant-title" className="text-sm font-semibold" style={{ color: 'var(--ops-fg)' }}>
                  Create organization
                </h3>
                <p className="text-xs mt-1" style={{ color: 'var(--ops-fg-muted)' }}>
                  Provisions a linked ATS + HRMS workspace and a tenant administrator.
                </p>
              </div>
              <button type="button" className="ops-btn" onClick={() => !createBusy && setCreateOpen(false)} aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>

            {createdSecret ? (
              <div className="space-y-3">
                <p className="text-sm" style={{ color: 'var(--ops-fg)' }}>
                  <strong>{createdSecret.name}</strong> is ready. Send the customer:
                </p>
                <ul className="text-xs space-y-1.5 font-mono" style={{ color: 'var(--ops-fg-muted)' }}>
                  <li>Portal: {typeof window !== 'undefined' ? `${window.location.origin}/login` : '/login'}</li>
                  <li>Email: {createdSecret.email}</li>
                  {createdSecret.password ? <li>Temporary password: {createdSecret.password}</li> : <li>Password: the one you set</li>}
                </ul>
                {createdSecret.password && (
                  <p className="text-[11px]" style={{ color: 'var(--ops-fg-subtle)' }}>
                    Copy the temporary password now. They will be asked to change it on first portal login.
                  </p>
                )}
                <button type="button" className="ops-btn ops-btn-primary" onClick={() => setCreateOpen(false)}>
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submitCreateTenant} className="space-y-3">
                <label className="block text-[11px] font-semibold" style={{ color: 'var(--ops-fg-muted)' }}>
                  Company name
                  <input
                    required
                    minLength={2}
                    value={createForm.companyName}
                    onChange={(e) => setCreateForm((f) => ({ ...f, companyName: e.target.value }))}
                    className="ops-search mt-1 w-full"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-[11px] font-semibold" style={{ color: 'var(--ops-fg-muted)' }}>
                    Admin first name
                    <input
                      required
                      value={createForm.firstName}
                      onChange={(e) => setCreateForm((f) => ({ ...f, firstName: e.target.value }))}
                      className="ops-search mt-1 w-full"
                    />
                  </label>
                  <label className="block text-[11px] font-semibold" style={{ color: 'var(--ops-fg-muted)' }}>
                    Admin last name
                    <input
                      required
                      value={createForm.lastName}
                      onChange={(e) => setCreateForm((f) => ({ ...f, lastName: e.target.value }))}
                      className="ops-search mt-1 w-full"
                    />
                  </label>
                </div>
                <label className="block text-[11px] font-semibold" style={{ color: 'var(--ops-fg-muted)' }}>
                  Admin work email
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
                    className="ops-search mt-1 w-full"
                  />
                </label>
                <label className="flex items-center gap-2 text-xs" style={{ color: 'var(--ops-fg)' }}>
                  <input
                    type="checkbox"
                    checked={createForm.generatePassword}
                    onChange={(e) => setCreateForm((f) => ({ ...f, generatePassword: e.target.checked }))}
                  />
                  Generate a temporary password
                </label>
                {!createForm.generatePassword && (
                  <label className="block text-[11px] font-semibold" style={{ color: 'var(--ops-fg-muted)' }}>
                    Admin password
                    <input
                      type="password"
                      minLength={8}
                      required
                      value={createForm.password}
                      onChange={(e) => setCreateForm((f) => ({ ...f, password: e.target.value }))}
                      className="ops-search mt-1 w-full"
                    />
                  </label>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-[11px] font-semibold" style={{ color: 'var(--ops-fg-muted)' }}>
                    ATS plan
                    <select
                      value={createForm.atsPlan}
                      onChange={(e) => setCreateForm((f) => ({ ...f, atsPlan: e.target.value }))}
                      className="ops-search mt-1 w-full"
                    >
                      {PLANS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </label>
                  <label className="block text-[11px] font-semibold" style={{ color: 'var(--ops-fg-muted)' }}>
                    HRMS plan
                    <select
                      value={createForm.hrmsPlan}
                      onChange={(e) => setCreateForm((f) => ({ ...f, hrmsPlan: e.target.value }))}
                      className="ops-search mt-1 w-full"
                    >
                      {PLANS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </label>
                </div>
                {createError && <p className="text-xs" style={{ color: 'var(--ops-danger, #e11d48)' }}>{createError}</p>}
                <div className="flex justify-end gap-2 pt-1">
                  <button type="button" className="ops-btn" disabled={createBusy} onClick={() => setCreateOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="ops-btn ops-btn-primary" disabled={createBusy}>
                    {createBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                    Provision tenant
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <EntConfirmModal
        open={!!confirmAction}
        title={confirmAction?.title || ''}
        body={confirmAction?.body || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Confirm'}
        tone={confirmAction?.tone || 'default'}
        requireText={confirmAction?.requireText}
        busy={confirmBusy}
        variant="ops"
        onCancel={() => !confirmBusy && setConfirmAction(null)}
        onConfirm={async () => {
          if (!confirmAction) return;
          setConfirmBusy(true);
          try {
            await confirmAction.onConfirm();
            setConfirmAction(null);
          } finally {
            setConfirmBusy(false);
          }
        }}
      />
    </div>
  );
}

export default function CommandCenter() {
  return (
    <OpsThemeProvider>
      <CommandCenterInner />
    </OpsThemeProvider>
  );
}
