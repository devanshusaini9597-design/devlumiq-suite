'use client';

/**
 * My Documents — employee self-service view of personal HR documents.
 * Role-aware sections:
 *  - All roles : stats, expiry alert, recently added, upcoming renewals, doc list, quick links
 *  - MANAGER / HR : additional team document health section (side fetch, non-blocking)
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FolderOpen, FileText, FileSpreadsheet, FileArchive, Lock, Download,
  Search, AlertTriangle, ShieldCheck, Clock, BadgeCheck,
  ChevronRight, GraduationCap, Sparkles, Package, TrendingUp, Users, X,
} from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, EmptyState, Skeleton, Button,
  LinkButton, cx, inputClass, type PillTone,
} from '@/components/hrms/ui';
import {
  api, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, type ApiListResponse,
} from '@/lib/hrms-api';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
type DocCategory = 'HR_POLICY' | 'CONTRACT' | 'CERTIFICATE' | 'ID' | 'PAYSLIP' | 'TAX' | 'OTHER';

interface DocumentItem {
  id: string;
  employeeId: string;
  name: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  category: DocCategory;
  tags: string[];
  confidential: boolean;
  accessibleBy: string[];
  uploadedBy: string;
  uploadedAt: string;
  expiresAt?: string | null;
  version: number;
}

const CATEGORY_LABEL: Record<DocCategory, string> = {
  HR_POLICY: 'HR Policy',
  CONTRACT: 'Contract',
  CERTIFICATE: 'Certificate',
  ID: 'ID document',
  PAYSLIP: 'Payslip',
  TAX: 'Tax form',
  OTHER: 'Other',
};

const CATEGORY_TONE: Record<DocCategory, PillTone> = {
  HR_POLICY: 'sky',
  CONTRACT: 'violet',
  CERTIFICATE: 'emerald',
  ID: 'amber',
  PAYSLIP: 'brand',
  TAX: 'rose',
  OTHER: 'stone',
};

const CATEGORY_ICON: Record<DocCategory, typeof FileText> = {
  HR_POLICY: FileText,
  CONTRACT: FileText,
  CERTIFICATE: BadgeCheck,
  ID: FileText,
  PAYSLIP: FileSpreadsheet,
  TAX: FileArchive,
  OTHER: FileText,
};

const ALL_CATEGORIES: Array<DocCategory | 'ALL'> = [
  'ALL', 'CONTRACT', 'CERTIFICATE', 'ID', 'PAYSLIP', 'TAX', 'HR_POLICY', 'OTHER',
];

const MANAGER_HR_ROLES: HrmsRole[] = ['MANAGER', 'HR_MANAGER', 'HR_ADMIN', 'SUPER_ADMIN'];

function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtSize(bytes: number) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function daysUntil(iso?: string | null): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export default function MyDocumentsPage() {
  const { t } = useLocale();
  const [role, setRole]             = useState<HrmsRole | null>(null);
  const [employeeId, setEmployeeId] = useState<string | null>(null);

  const [items, setItems]   = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState<string | null>(null);

  const [category, setCategory] = useState<DocCategory | 'ALL'>('ALL');
  const [query, setQuery]       = useState('');

  const [teamDocItems, setTeamDocItems] = useState<DocumentItem[]>([]);
  const [sideLoading, setSideLoading]   = useState(false);

  useEffect(() => {
    const r = getActiveRole();
    setRole(r);
    const cached = getCurrentEmployeeId();
    if (cached) setEmployeeId(cached);
    fetchCurrentEmployee().then((emp) => { if (emp?.id) setEmployeeId(emp.id); });
  }, []);

  const load = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    setError(null);
    try {
      const json = await api.get<ApiListResponse<DocumentItem>>('/api/hrms/documents', {
        employeeId,
        limit: 100,
      });
      setItems((json.data ?? []).filter((d) => d.employeeId === employeeId));
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load documents';
      setError(msg);
      toastError('Failed to load documents', msg);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  const loadSideData = useCallback(async () => {
    if (!employeeId || !role) return;
    if (!MANAGER_HR_ROLES.includes(role)) return;
    setSideLoading(true);
    try {
      const json = await api.get<ApiListResponse<DocumentItem>>('/api/hrms/documents', {
        limit: 200,
      });
      setTeamDocItems((json.data ?? []).filter((d) => d.employeeId !== employeeId));
    } catch {
      // non-critical — team health section simply won't render
    } finally {
      setSideLoading(false);
    }
  }, [employeeId, role]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadSideData(); }, [loadSideData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((d) => {
      const matchC = category === 'ALL' || d.category === category;
      const matchQ = !q
        || d.name.toLowerCase().includes(q)
        || d.tags.some((t) => t.toLowerCase().includes(q));
      return matchC && matchQ;
    });
  }, [items, category, query]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: items.length };
    items.forEach((d) => { c[d.category] = (c[d.category] || 0) + 1; });
    return c;
  }, [items]);

  const expiring       = useMemo(() => items.filter((d) => { const x = daysUntil(d.expiresAt); return x !== null && x >= 0 && x <= 60; }).length, [items]);
  const expired        = useMemo(() => items.filter((d) => { const x = daysUntil(d.expiresAt); return x !== null && x < 0; }).length, [items]);
  const confidentialCt = useMemo(() => items.filter((d) => d.confidential).length, [items]);

  const recentlyAdded = useMemo(() =>
    items
      .filter((d) => Math.floor((Date.now() - new Date(d.uploadedAt).getTime()) / 86400000) <= 30)
      .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()),
  [items]);

  const upcomingRenewals = useMemo(() =>
    items
      .filter((d) => { const x = daysUntil(d.expiresAt); return x !== null && x >= 0 && x <= 90; })
      .sort((a, b) => new Date(a.expiresAt!).getTime() - new Date(b.expiresAt!).getTime()),
  [items]);

  const teamStats = useMemo(() => {
    if (teamDocItems.length === 0) return null;
    const now = Date.now();
    const affected = new Set<string>();
    let exp60 = 0, expiredCt = 0;
    teamDocItems.forEach((d) => {
      if (!d.expiresAt) return;
      const ms = new Date(d.expiresAt).getTime() - now;
      if (ms < 0) { expiredCt++; affected.add(d.employeeId); }
      else if (ms < 60 * 24 * 60 * 60 * 1000) { exp60++; affected.add(d.employeeId); }
    });
    return { total: teamDocItems.length, expiring: exp60, expired: expiredCt, affectedCount: affected.size };
  }, [teamDocItems]);

  const isManagerOrHR = role ? MANAGER_HR_ROLES.includes(role) : false;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">

      <PageHeader
        eyebrow={t('documentsMy.eyebrow')}
        title={t('documentsMy.title')}
        description={t('documentsMy.description')}
        icon={FolderOpen}
        accent="amber"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Documents' },
          { label: 'Mine' },
        ]}
      />

      {/* ── Stats ──────────────────────────────────────────────────────── */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard label="Total documents" value={items.length}   icon={FolderOpen}    accent="amber"  hint="All categories" />
          <StatCard label="Confidential"    value={confidentialCt} icon={Lock}          accent="violet" hint="Restricted to you" />
          <StatCard label="Expiring soon"   value={expiring}       icon={Clock}         accent="sky"    hint="Within 60 days" />
          <StatCard label="Expired"         value={expired}        icon={AlertTriangle} accent="rose"   hint="Action required" />
        </div>
      )}

      {/* ── Expiry alert ───────────────────────────────────────────────── */}
      {!loading && (expiring > 0 || expired > 0) && (
        <div className={cx(
          'rounded-2xl border p-4 flex items-start gap-3',
          expired > 0 ? 'bg-rose-50/80 border-rose-200' : 'bg-amber-50/80 border-amber-200',
        )}>
          <AlertTriangle className={cx('w-5 h-5 flex-shrink-0 mt-0.5', expired > 0 ? 'text-rose-500' : 'text-amber-500')} />
          <div className="min-w-0 flex-1">
            <p className={cx('font-bold text-sm', expired > 0 ? 'text-rose-800' : 'text-amber-800')}>
              {expired > 0
                ? `${expired} document${expired > 1 ? 's have' : ' has'} expired`
                : `${expiring} document${expiring > 1 ? 's are' : ' is'} expiring within 60 days`}
            </p>
            <p className={cx('text-xs mt-0.5', expired > 0 ? 'text-rose-600' : 'text-amber-600')}>
              {expired > 0
                ? 'These documents have passed their expiry date — contact HR to renew.'
                : 'Check with HR to renew these before they expire.'}
            </p>
          </div>
        </div>
      )}

      {/* ── Team document health (Manager / HR) ────────────────────────── */}
      {isManagerOrHR && (
        sideLoading ? (
          <SectionCard title="Team document health">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
            </div>
          </SectionCard>
        ) : teamStats ? (
          <SectionCard
            title="Team document health"
            description="Document status across all employees you manage"
            actions={
              <LinkButton href="/hrms/documents" variant="ghost" size="sm" iconRight={ChevronRight}>
                Manage all
              </LinkButton>
            }
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <StatCard label="Team docs"          value={teamStats.total}        icon={FolderOpen}    accent="amber" />
              <StatCard label="Employees affected" value={teamStats.affectedCount} icon={Users}         accent={teamStats.affectedCount > 0 ? 'rose' : 'stone'} />
              <StatCard label="Expiring (60 days)" value={teamStats.expiring}     icon={Clock}         accent={teamStats.expiring > 0 ? 'amber' : 'stone'} />
              <StatCard label="Expired (team)"     value={teamStats.expired}      icon={AlertTriangle} accent={teamStats.expired > 0 ? 'rose' : 'stone'} />
            </div>
            {teamStats.affectedCount > 0 && (
              <div className="mt-4 flex items-center gap-3 p-3 rounded-xl bg-rose-50/80 border border-rose-200/60">
                <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                <p className="text-sm font-semibold text-rose-800 flex-1 min-w-0">
                  {teamStats.affectedCount} employee{teamStats.affectedCount > 1 ? 's have' : ' has'} documents requiring attention.
                </p>
                <LinkButton href="/hrms/documents" variant="ghost" size="sm" iconRight={ChevronRight}>
                  View
                </LinkButton>
              </div>
            )}
          </SectionCard>
        ) : null
      )}

      {/* ── Recently added ─────────────────────────────────────────────── */}
      {!loading && recentlyAdded.length > 0 && (
        <SectionCard title="Recently added" description="Documents shared with you in the last 30 days">
          <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-stone-200">
            {recentlyAdded.map((doc) => {
              const Icon = CATEGORY_ICON[doc.category] ?? FileText;
              return (
                <a
                  key={doc.id}
                  href={doc.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex-shrink-0 w-44 rounded-2xl border border-stone-200/50 bg-white/80 backdrop-blur-sm p-3 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
                >
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-sm">
                    <Icon className="w-4 h-4" />
                  </span>
                  <p className="mt-2 text-xs font-bold text-stone-900 line-clamp-2 leading-tight">{doc.name}</p>
                  <p className="text-[10px] text-stone-400 mt-1">{fmtDate(doc.uploadedAt)}</p>
                  {doc.confidential && (
                    <span className="mt-1.5 inline-flex items-center gap-0.5 text-[9px] font-bold uppercase text-violet-700">
                      <Lock className="w-2.5 h-2.5" /> Confidential
                    </span>
                  )}
                </a>
              );
            })}
          </div>
        </SectionCard>
      )}

      {/* ── Upcoming renewals ──────────────────────────────────────────── */}
      {!loading && upcomingRenewals.length > 0 && (
        <SectionCard
          title={`Upcoming renewals (${upcomingRenewals.length})`}
          description="Documents expiring within 90 days — contact HR to initiate renewal"
        >
          <ul className="divide-y divide-stone-100">
            {upcomingRenewals.map((doc) => {
              const x = daysUntil(doc.expiresAt)!;
              const isUrgent = x <= 14;
              const Icon = CATEGORY_ICON[doc.category] ?? FileText;
              return (
                <li key={doc.id} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
                  <span className={cx(
                    'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 border',
                    isUrgent ? 'bg-rose-50 border-rose-200 text-rose-600' : 'bg-amber-50 border-amber-200 text-amber-600',
                  )}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-stone-900 truncate">{doc.name}</p>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      {CATEGORY_LABEL[doc.category]} · Expires {fmtDate(doc.expiresAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Pill tone={isUrgent ? 'rose' : 'amber'}>
                      {x === 0 ? 'Today' : `${x}d left`}
                    </Pill>
                    {doc.confidential && <Pill tone="violet">Private</Pill>}
                  </div>
                </li>
              );
            })}
          </ul>
        </SectionCard>
      )}

      {/* ── Toolbar ────────────────────────────────────────────────────── */}
      <SectionCard padding="sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search documents or tags…"
              className={cx(inputClass, 'pl-9 pr-8')}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ALL_CATEGORIES.map((c) => {
              const label = c === 'ALL' ? 'All' : CATEGORY_LABEL[c];
              const count = counts[c] ?? 0;
              return (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={cx(
                    'whitespace-nowrap px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all',
                    category === c
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/25'
                      : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50 hover:border-stone-300 hover:shadow-sm',
                  )}
                >
                  {label}
                  <span className={cx(
                    'ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold',
                    category === c ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-500',
                  )}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </SectionCard>

      {/* ── Document list ──────────────────────────────────────────────── */}
      <SectionCard
        title={filtered.length === items.length
          ? `${filtered.length} document${filtered.length === 1 ? '' : 's'}`
          : `${filtered.length} of ${items.length} documents`}
        padding="md"
      >
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
          </div>
        ) : error ? (
          <EmptyState
            icon={AlertTriangle}
            title="Couldn't load your documents"
            description={error}
            action={<Button variant="primary" onClick={load}>Try again</Button>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="No documents found"
            description={query || category !== 'ALL' ? 'Try adjusting your filters or search term.' : 'When HR shares documents with you they will appear here.'}
            action={(query || category !== 'ALL') ? (
              <Button variant="ghost" onClick={() => { setQuery(''); setCategory('ALL'); }}>Clear filters</Button>
            ) : undefined}
          />
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((d) => <DocCard key={d.id} doc={d} />)}
          </ul>
        )}
      </SectionCard>

      {/* ── Quick links ────────────────────────────────────────────────── */}
      <SectionCard title="Related" description="Jump to other self-service modules">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Onboarding tasks', href: '/hrms/onboarding/tasks', icon: Sparkles,      bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200/60' },
            { label: 'My training',      href: '/hrms/training/my',       icon: GraduationCap, bg: 'bg-violet-50',  text: 'text-violet-600',  border: 'border-violet-200/60' },
            { label: 'My assets',        href: '/hrms/assets/my',         icon: Package,       bg: 'bg-sky-50',     text: 'text-sky-600',     border: 'border-sky-200/60'  },
            { label: 'Performance',      href: '/hrms/performance',        icon: TrendingUp,    bg: 'bg-brand-50',   text: 'text-brand-600',   border: 'border-brand-200/60' },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={cx(
                'flex flex-col items-center gap-2 p-4 rounded-xl border bg-white/80 backdrop-blur-sm text-center',
                'hover:shadow-md hover:-translate-y-0.5 transition-all duration-200',
                link.border,
              )}
            >
              <span className={cx('w-10 h-10 rounded-xl flex items-center justify-center', link.bg)}>
                <link.icon className={cx('w-5 h-5', link.text)} />
              </span>
              <span className="text-sm font-semibold text-stone-800">{link.label}</span>
            </a>
          ))}
        </div>
      </SectionCard>

    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function DocCard({ doc }: { doc: DocumentItem }) {
  const Icon = CATEGORY_ICON[doc.category] || FileText;
  const x = daysUntil(doc.expiresAt);
  const isExpired = x !== null && x < 0;
  const isExpiring = x !== null && x >= 0 && x <= 60;

  return (
    <li className="group relative overflow-hidden rounded-2xl border border-stone-200/50 bg-white/80 backdrop-blur-sm p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-stone-300 transition-all duration-300">
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-sm flex-shrink-0">
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-stone-900 truncate">{doc.name}</h3>
            {doc.confidential && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-violet-700 bg-violet-50 border border-violet-200 px-1.5 py-0.5 rounded-full">
                <Lock className="w-3 h-3" /> Conf
              </span>
            )}
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            <Pill tone={CATEGORY_TONE[doc.category]}>{CATEGORY_LABEL[doc.category]}</Pill>
            <span className="ml-2 font-mono">{fmtSize(doc.fileSize)}</span>
            <span className="ml-2">v{doc.version}</span>
          </p>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
        <div>
          <dt className="font-semibold uppercase tracking-wider text-stone-400">Uploaded</dt>
          <dd className="text-stone-700">{fmtDate(doc.uploadedAt)}</dd>
        </div>
        <div>
          <dt className="font-semibold uppercase tracking-wider text-stone-400">Expires</dt>
          <dd className={cx(
            'text-stone-700',
            isExpired && 'text-rose-700 font-bold',
            isExpiring && 'text-amber-700 font-bold'
          )}>
            {fmtDate(doc.expiresAt)}
            {isExpired && <span className="ml-1">(expired)</span>}
            {isExpiring && <span className="ml-1">({x}d)</span>}
          </dd>
        </div>
      </dl>

      {doc.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {doc.tags.slice(0, 4).map((t) => (
            <span key={t} className="text-[10px] font-medium px-1.5 py-0.5 bg-stone-100 text-stone-600 rounded">
              {t}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-2">
        <Pill tone="emerald" icon={ShieldCheck}>Shared with you</Pill>
        <a
          href={doc.fileUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-br from-brand-600 to-teal-600 text-white shadow-sm shadow-brand-500/25 hover:shadow-md hover:shadow-brand-500/30 transition"
        >
          <Download className="w-3.5 h-3.5" />
          Open
        </a>
      </div>
    </li>
  );
}
