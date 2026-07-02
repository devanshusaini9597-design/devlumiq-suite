'use client';

/**
 * Reports — wired to /api/hrms/reports.
 * Catalog comes from server (role-scoped). Run streams JSON; Export downloads CSV.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileBarChart2, Users, Clock, Calendar, Wallet, Award, Briefcase, Shield,
  Download, Play, Star, StarOff, RefreshCw, X, TrendingUp, AlertCircle,
} from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Toolbar, EmptyState, Skeleton,
  Modal, cx,
} from '@/components/hrms/ui';
import { api, getActiveRole, toastError, toastSuccess } from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

type ReportCategory =
  | 'Workforce' | 'Attendance' | 'Leave' | 'Payroll' | 'Performance' | 'Recruitment' | 'Compliance';

interface ReportDef {
  id: string;
  title: string;
  description: string;
  category: ReportCategory;
  icon: keyof typeof ICON_MAP;
  cadence: string;
  formats: ('CSV' | 'XLSX' | 'PDF')[];
  rolesAllowed: string[];
}

interface ReportStats {
  standardCount: number;
  headcount: number;
  leavesPending: number;
  latestPayroll: { name: string; status: string } | null;
}

interface RunResult {
  columns: string[];
  rows: (string | number | null)[][];
  meta?: Record<string, unknown>;
}

const ICON_MAP = {
  Users, Clock, Calendar, Wallet, Award, Briefcase, Shield,
} as const;

const CATEGORIES: ReportCategory[] = [
  'Workforce', 'Attendance', 'Leave', 'Payroll', 'Performance', 'Recruitment', 'Compliance',
];

const CATEGORY_TONE: Record<ReportCategory, 'violet' | 'brand' | 'amber' | 'emerald' | 'rose' | 'sky' | 'stone'> = {
  Workforce: 'violet',
  Attendance: 'brand',
  Leave: 'amber',
  Payroll: 'emerald',
  Performance: 'rose',
  Recruitment: 'sky',
  Compliance: 'stone',
};

const CATEGORY_GRADIENT: Record<ReportCategory, string> = {
  Workforce: 'from-violet-500 to-fuchsia-600',
  Attendance: 'from-brand-500 to-teal-600',
  Leave: 'from-amber-500 to-orange-600',
  Payroll: 'from-emerald-500 to-green-600',
  Performance: 'from-pink-500 to-rose-600',
  Recruitment: 'from-sky-500 to-indigo-600',
  Compliance: 'from-stone-500 to-stone-700',
};

const CATEGORY_ACTIVE_BG: Record<ReportCategory | 'All', string> = {
  All:         'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20',
  Workforce:   'bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-500/20',
  Attendance:  'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20',
  Leave:       'bg-amber-600 text-white border-amber-600 shadow-sm shadow-amber-500/20',
  Payroll:     'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-500/20',
  Performance: 'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-500/20',
  Recruitment: 'bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-500/20',
  Compliance:  'bg-stone-700 text-white border-stone-700 shadow-sm shadow-stone-500/20',
};

export default function ReportsPage() {
  const { t } = useLocale();
  const [catalog, setCatalog] = useState<ReportDef[]>([]);
  const [stats, setStats] = useState<ReportStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ReportCategory | 'All'>('All');
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [running, setRunning] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<{ def: ReportDef; result: RunResult } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raw = localStorage.getItem('hrms_report_favs');
    if (raw) {
      try { setFavorites(new Set(JSON.parse(raw) as string[])); } catch {}
    }
  }, []);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('hrms_report_favs', JSON.stringify([...favorites]));
  }, [favorites]);

  const fetchCatalog = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await api.get<{ data: ReportDef[]; stats?: ReportStats }>(
        '/api/hrms/reports',
        { includeStats: 'true' },
      );
      setCatalog(res.data ?? []);
      if (res.stats) setStats(res.stats);
    } catch (e) {
      const msg = (e as Error).message || 'Failed to load reports';
      setError(msg);
      toastError('Reports', msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchCatalog(); }, [fetchCatalog]);

  const toggleFav = (id: string) =>
    setFavorites((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((r) => {
      if (category !== 'All' && r.category !== category) return false;
      if (!q) return true;
      return r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q);
    });
  }, [catalog, query, category]);

  const favList = filtered.filter((r) => favorites.has(r.id));
  const rest = filtered.filter((r) => !favorites.has(r.id));

  const runReport = async (def: ReportDef) => {
    setRunning(def.id);
    try {
      const res = await api.get<{ data: { def: ReportDef; result: RunResult } }>(
        '/api/hrms/reports',
        { id: def.id },
      );
      const result = res.data?.result ?? { rows: [] };
      setPreviewing({ def, result });
      toastSuccess('Report ready', `${def.title} loaded ${(result.rows ?? []).length} rows.`);
    } catch (e) {
      toastError('Run failed', (e as Error).message);
    } finally {
      setRunning(null);
    }
  };

  const exportReport = async (def: ReportDef) => {
    setExporting(def.id);
    try {
      const role = getActiveRole();
      const url = `/api/hrms/reports?id=${encodeURIComponent(def.id)}&format=csv${role ? `&role=${role}` : ''}`;
      const res = await fetch(url, { method: 'GET' });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Export failed (${res.status})`);
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${def.id}-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
      toastSuccess('Exported', `${def.title}.csv downloaded.`);
    } catch (e) {
      toastError('Export failed', (e as Error).message);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('reports.eyebrow')}
        title={t('reports.title')}
        description={t('reports.description')}
        icon={FileBarChart2}
        accent="sky"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Reports' }]}
        actions={
          <Button variant="secondary" size="md" icon={RefreshCw} onClick={fetchCatalog} disabled={refreshing}>
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      />

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total reports"     value={stats?.standardCount ?? '—'}          icon={FileBarChart2} accent="sky"     hint="Role-scoped catalog" />
        <StatCard label="Active headcount"  value={stats?.headcount ?? '—'}              icon={Users}         accent="violet"  hint="Across all departments" />
        <StatCard label="Pending leaves"    value={stats?.leavesPending ?? '—'}          icon={Calendar}      accent="amber"   hint="Awaiting approval" />
        <StatCard label="Latest payroll"    value={stats?.latestPayroll?.status || '—'}  icon={Wallet}        accent="emerald" hint={stats?.latestPayroll?.name || 'No runs yet'} />
      </div>

      {/* Filter bar */}
      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder="Search reports by name or description…" />
        <div className="flex items-center gap-1 mt-3 overflow-x-auto -mx-1 px-1 pb-1 scrollbar-thin scrollbar-thumb-brand-400 scrollbar-track-transparent">
          {(['All', ...CATEGORIES] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c as typeof category)}
              className={cx(
                'px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap border transition-all duration-200',
                c === category
                  ? CATEGORY_ACTIVE_BG[c as ReportCategory | 'All']
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50 hover:border-stone-300',
              )}
            >{c}</button>
          ))}
        </div>
      </SectionCard>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <SectionCard padding="md">
          <EmptyState
            icon={AlertCircle}
            title="Couldn't load reports"
            description={error}
            action={<Button variant="primary" icon={RefreshCw} onClick={fetchCatalog}>Retry</Button>}
          />
        </SectionCard>
      ) : (
        <>
          {favList.length > 0 && (
            <>
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                <h2 className="text-sm font-bold text-stone-700 uppercase tracking-wider">Your favourites</h2>
                <span className="text-xs text-stone-400 font-medium">· {favList.length} pinned</span>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {favList.map((r, i) => (
                  <ReportCard
                    key={r.id}
                    report={r}
                    favorite
                    running={running === r.id}
                    exporting={exporting === r.id}
                    index={i}
                    onToggleFav={() => toggleFav(r.id)}
                    onRun={() => runReport(r)}
                    onExport={() => exportReport(r)}
                  />
                ))}
              </div>
            </>
          )}

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-stone-500" />
              <h2 className="text-sm font-bold text-stone-700 uppercase tracking-wider">
                {category === 'All' ? 'All reports' : `${category} reports`}
              </h2>
              <span className="text-xs text-stone-400 font-medium">· {rest.length} available</span>
            </div>
          </div>

          {rest.length === 0 ? (
            <SectionCard padding="md">
              <EmptyState
                icon={FileBarChart2}
                title="No reports match your filters"
                description="Try a different category or clear your search to see the full library."
              />
            </SectionCard>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {rest.map((r, i) => (
                <ReportCard
                  key={r.id}
                  report={r}
                  favorite={false}
                  running={running === r.id}
                  exporting={exporting === r.id}
                  index={i}
                  onToggleFav={() => toggleFav(r.id)}
                  onRun={() => runReport(r)}
                  onExport={() => exportReport(r)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <ReportPreviewModal
        preview={previewing}
        onClose={() => setPreviewing(null)}
        onExport={() => previewing && exportReport(previewing.def)}
        exporting={!!(previewing && exporting === previewing.def.id)}
      />
    </div>
  );
}

function ReportCard({
  report, favorite, running, exporting, index, onToggleFav, onRun, onExport,
}: {
  report: ReportDef;
  favorite: boolean;
  running: boolean;
  exporting: boolean;
  index: number;
  onToggleFav: () => void;
  onRun: () => void;
  onExport: () => void;
}) {
  const Icon = ICON_MAP[report.icon] ?? Users;
  const tone = CATEGORY_TONE[report.category];
  const grad = CATEGORY_GRADIENT[report.category];

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.25 }}
      className={cx(
        'group relative flex flex-col rounded-2xl border bg-white/80 backdrop-blur-sm shadow-sm',
        'hover:shadow-lg hover:shadow-stone-200/60 hover:-translate-y-0.5 transition-all duration-300',
        favorite ? 'border-amber-200/70 bg-amber-50/30' : 'border-stone-200/60',
      )}
    >
      {/* Gradient top stripe */}
      <div className={cx('h-1 w-full rounded-t-2xl bg-gradient-to-r', grad)} />

      <div className="flex flex-col flex-1 p-4 sm:p-5">
        {/* Header row */}
        <div className="flex items-start gap-3 mb-3">
          <div className={cx(
            'w-11 h-11 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-sm flex-shrink-0',
            'group-hover:scale-105 transition-transform duration-300',
            grad,
          )}>
            <Icon className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-1">
              <h3 className="font-bold text-stone-900 text-sm sm:text-[15px] leading-snug">{report.title}</h3>
              <button
                onClick={onToggleFav}
                className={cx(
                  'flex-shrink-0 p-1.5 rounded-lg transition-all duration-200',
                  favorite
                    ? 'text-amber-500 bg-amber-50 hover:bg-amber-100'
                    : 'text-stone-300 hover:text-amber-500 hover:bg-amber-50',
                )}
                aria-label={favorite ? 'Remove from favourites' : 'Add to favourites'}
              >
                {favorite
                  ? <Star className="w-3.5 h-3.5 fill-amber-400" />
                  : <StarOff className="w-3.5 h-3.5" />}
              </button>
            </div>
            <p className="text-xs text-stone-500 mt-0.5 leading-relaxed line-clamp-2">{report.description}</p>
          </div>
        </div>

        {/* Badges */}
        <div className="flex items-center flex-wrap gap-1.5 mb-auto">
          <Pill tone={tone}>{report.category}</Pill>
          <Pill tone="stone">{report.cadence}</Pill>
          {report.formats.map((f) => (
            <span key={f} className="text-[10px] font-bold uppercase tracking-wider text-stone-400 border border-stone-200 rounded px-1.5 py-0.5">{f}</span>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-stone-100">
          <Button
            size="sm"
            variant="primary"
            icon={running ? undefined : Play}
            onClick={onRun}
            disabled={running || exporting}
            className="flex-1"
          >
            {running ? (
              <span className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                Running…
              </span>
            ) : 'Run report'}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={Download}
            onClick={onExport}
            disabled={running || exporting}
            className="flex-shrink-0"
          >
            {exporting ? '…' : 'CSV'}
          </Button>
        </div>
      </div>
    </motion.article>
  );
}

function ReportPreviewModal({
  preview, onClose, onExport, exporting,
}: {
  preview: { def: ReportDef; result: RunResult } | null;
  onClose: () => void;
  onExport: () => void;
  exporting: boolean;
}) {
  const tableRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);

  function onMouseDown(e: React.MouseEvent) {
    if (!tableRef.current) return;
    isDragging.current = true;
    startX.current = e.pageX - tableRef.current.offsetLeft;
    scrollLeft.current = tableRef.current.scrollLeft;
    tableRef.current.style.cursor = 'grabbing';
  }
  function onMouseMove(e: React.MouseEvent) {
    if (!isDragging.current || !tableRef.current) return;
    e.preventDefault();
    const x = e.pageX - tableRef.current.offsetLeft;
    tableRef.current.scrollLeft = scrollLeft.current - (x - startX.current);
  }
  function onMouseUp() {
    isDragging.current = false;
    if (tableRef.current) tableRef.current.style.cursor = 'grab';
  }

  return (
    <Modal
      open={!!preview}
      onClose={onClose}
      title={preview?.def.title ?? 'Report'}
      description={preview?.def.description}
      icon={FileBarChart2}
      accent="sky"
      size="lg"
      footer={
        <>
          <Button variant="secondary" icon={X} onClick={onClose}>Close</Button>
          <Button variant="primary" icon={Download} onClick={onExport} disabled={exporting}>
            {exporting ? 'Exporting…' : 'Export CSV'}
          </Button>
        </>
      }
    >
      {preview && (
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-xs text-stone-500">
              Showing first <span className="font-semibold text-stone-700">{Math.min(preview.result.rows.length, 100)}</span> of{' '}
              <span className="font-semibold text-stone-700">{preview.result.rows.length}</span> rows
              {preview.result.meta && Object.keys(preview.result.meta).length > 0 && (
                <span className="ml-2 italic text-stone-400">
                  {Object.entries(preview.result.meta).map(([k, v]) => `${k}: ${String(v)}`).join(' · ')}
                </span>
              )}
            </p>
            <Pill tone="sky">{preview.def.category}</Pill>
          </div>
          <div
            ref={tableRef}
            className="overflow-auto max-h-[58vh] rounded-xl border border-stone-200 scrollbar-thin scrollbar-thumb-stone-200 scrollbar-track-transparent cursor-grab select-none"
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
          >
            <table className="w-full text-xs min-w-max">
              <thead className="bg-stone-50 sticky top-0 z-10 border-b border-stone-200">
                <tr>
                  {preview.result.columns.map((c) => (
                    <th key={c} className="text-left px-3 py-2.5 font-bold text-stone-600 uppercase tracking-wider whitespace-nowrap">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.result.rows.slice(0, 100).map((row, i) => (
                  <tr key={i} className={cx('hover:bg-brand-50/30 transition-colors', i % 2 === 0 ? 'bg-white' : 'bg-stone-50/60')}>
                    {row.map((cell, j) => (
                      <td key={j} className="px-3 py-2 text-stone-700 whitespace-nowrap font-mono border-b border-stone-100">
                        {cell === null || cell === undefined ? <span className="text-stone-300">—</span> : String(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
                {preview.result.rows.length === 0 && (
                  <tr>
                    <td className="px-3 py-8 text-center text-stone-400" colSpan={preview.result.columns.length || 1}>
                      No rows returned for this report
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
}
