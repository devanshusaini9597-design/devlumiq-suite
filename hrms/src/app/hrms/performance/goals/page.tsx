'use client';

/**
 * Goals & OKRs — full-stack tracker wired to /api/hrms/performance/goals.
 * Add / edit / delete + per-goal progress updates with milestone toggles.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Target, Plus, Flag, CheckCircle2, AlertTriangle, TrendingUp, Download,
  Edit2, Trash2, Loader2, ChevronLeft, ChevronRight, ListChecks, Search,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, Avatar, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, cx, type PillTone, Combobox,
} from '@/components/hrms/ui';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import {
  api, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, toastSuccess,
  type ApiListResponse, type ApiItemResponse,
} from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type GoalCategory = 'ORGANIZATIONAL' | 'DEPARTMENTAL' | 'INDIVIDUAL' | 'DEVELOPMENT';
type GoalStatus = 'DRAFT' | 'APPROVED' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED';

interface Milestone {
  id?: string;
  title: string;
  dueDate?: string | null;
  completed: boolean;
}

interface GoalItem {
  id: string;
  employeeId: string;
  assignedBy: string;
  title: string;
  description?: string | null;
  category: GoalCategory;
  targetValue: number;
  unit: string;
  currentValue: number;
  startDate: string;
  endDate: string;
  status: GoalStatus;
  progressPercentage: number;
  milestones: Milestone[];
  lastUpdatedAt?: string | null;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode?: string;
    department?: { id: string; name: string; code: string } | null;
    designation?: { title: string } | null;
  };
}

interface GoalListResponse extends ApiListResponse<GoalItem> {
  filters?: { categories?: GoalCategory[]; statuses?: GoalStatus[] };
  stats?: {
    total: number;
    avgProgress: number;
    completed: number;
    atRisk: number;
    statusBreakdown: { status: string; count: number }[];
    categoryBreakdown: { category: string; count: number }[];
  };
}

interface LookupEmployee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  designation?: { title: string } | null;
  department?: { name: string } | null;
}

interface LookupsResp { data: { employees: LookupEmployee[] }; }

const STATUS_TONE: Record<GoalStatus, PillTone> = {
  DRAFT: 'stone',
  APPROVED: 'sky',
  ACTIVE: 'violet',
  ON_HOLD: 'amber',
  COMPLETED: 'emerald',
  CANCELLED: 'rose',
};

const CATEGORY_TONE: Record<GoalCategory, PillTone> = {
  ORGANIZATIONAL: 'violet',
  DEPARTMENTAL: 'sky',
  INDIVIDUAL: 'stone',
  DEVELOPMENT: 'emerald',
};

const PAGE_SIZE = 20;

// ─────────────────────────────────────────────────────────────────────────────
// Drafts
// ─────────────────────────────────────────────────────────────────────────────

interface CreateDraft {
  employeeId: string;
  title: string;
  description: string;
  category: GoalCategory;
  targetValue: string;
  currentValue: string;
  unit: string;
  startDate: string;
  endDate: string;
  status: GoalStatus;
  milestonesText: string; // newline-delimited "title|dueDate" entries
}

const todayISO = () => new Date().toISOString().slice(0, 10);
const futureISO = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const EMPTY_CREATE: CreateDraft = {
  employeeId: '',
  title: '',
  description: '',
  category: 'INDIVIDUAL',
  targetValue: '100',
  currentValue: '0',
  unit: 'percentage',
  startDate: todayISO(),
  endDate: futureISO(90),
  status: 'ACTIVE',
  milestonesText: '',
};

interface EditDraft {
  title: string;
  description: string;
  category: GoalCategory;
  targetValue: string;
  currentValue: string;
  unit: string;
  startDate: string;
  endDate: string;
  status: GoalStatus;
  progressPercentage: string;
  milestones: Milestone[];
}

function emptyEditDraft(g: GoalItem): EditDraft {
  return {
    title: g.title,
    description: g.description ?? '',
    category: g.category,
    targetValue: String(g.targetValue),
    currentValue: String(g.currentValue),
    unit: g.unit,
    startDate: g.startDate.slice(0, 10),
    endDate: g.endDate.slice(0, 10),
    status: g.status,
    progressPercentage: String(Math.round(g.progressPercentage)),
    milestones: (g.milestones ?? []).map((m) => ({
      id: m.id,
      title: m.title,
      dueDate: m.dueDate ? m.dueDate.slice(0, 10) : '',
      completed: !!m.completed,
    })),
  };
}

function parseMilestonesText(text: string): Milestone[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => {
      const [title, dueDate] = line.split('|').map((s) => s.trim());
      return {
        id: `m${idx + 1}`,
        title: title || `Milestone ${idx + 1}`,
        dueDate: dueDate || null,
        completed: false,
      };
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function GoalsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  const [items, setItems] = useState<GoalItem[]>([]);
  const [stats, setStats] = useState<GoalListResponse['stats'] | null>(null);
  const [employees, setEmployees] = useState<LookupEmployee[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | GoalStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | GoalCategory>('all');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<GoalItem | null>(null);
  const [deleting, setDeleting] = useState<GoalItem | null>(null);

  const [createDraft, setCreateDraft] = useState<CreateDraft>(EMPTY_CREATE);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);

  // Init
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setRole(getActiveRole());
    const cached = getCurrentEmployeeId();
    if (cached) setCurrentUserId(cached);
    else {
      void fetchCurrentEmployee().then((me) => {
        if (me?.id) setCurrentUserId(me.id);
      });
    }
    (async () => {
      try {
        const r = await api.get<LookupsResp>('/api/hrms/lookups');
        setEmployees(r.data.employees ?? []);
      } catch (err) {
        toastError('Could not load employees', (err as Error).message);
      }
    })();
  }, []);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<GoalListResponse>('/api/hrms/performance/goals', {
        page,
        limit: PAGE_SIZE,
        currentUserId,
        status: statusFilter === 'all' ? undefined : statusFilter,
        category: categoryFilter === 'all' ? undefined : categoryFilter,
        includeStats: 'true',
      });
      const q = query.trim().toLowerCase();
      const data = q
        ? (r.data ?? []).filter((g) =>
            g.title.toLowerCase().includes(q) ||
            (g.description ?? '').toLowerCase().includes(q) ||
            `${g.employee.firstName} ${g.employee.lastName}`.toLowerCase().includes(q),
          )
        : r.data;
      setItems(data);
      setStats(r.stats ?? null);
      setTotalPages(r.pagination?.totalPages ?? 1);
      setTotal(r.pagination?.total ?? data.length);
    } catch (err) {
      toastError('Failed to load goals', (err as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, currentUserId, statusFilter, categoryFilter, query]);

  useEffect(() => { fetchList(); }, [fetchList]);
  useEffect(() => { setPage(1); }, [statusFilter, categoryFilter, query]);

  async function exportCSV() {
    try {
      const r = await api.get<GoalListResponse>('/api/hrms/performance/goals', {
        page: 1, limit: 1000, currentUserId,
        status: statusFilter === 'all' ? undefined : statusFilter,
        category: categoryFilter === 'all' ? undefined : categoryFilter,
        includeStats: 'true',
      });
      const rows = r.data;
      const cols = ['Employee', 'Title', 'Category', 'Status', 'Progress', 'Target', 'Current', 'Unit', 'Start', 'End'];
      const csv = [
        cols.join(','),
        ...rows.map((g) => [
          `"${g.employee.firstName} ${g.employee.lastName}"`,
          `"${g.title}"`,
          g.category, g.status,
          `${Math.round(g.progressPercentage)}%`,
          g.targetValue, g.currentValue, g.unit,
          g.startDate.slice(0, 10),
          g.endDate.slice(0, 10),
        ].join(',')),
      ].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `goals-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toastSuccess('Exported', `${rows.length} goals downloaded`);
    } catch (err) {
      toastError('Export failed', (err as Error).message);
    }
  }

  const canCreate = role === 'MANAGER' || role === 'HR_ADMIN' || role === 'HR_MANAGER' || role === 'SUPER_ADMIN';
  const canDelete = role === 'MANAGER' || role === 'HR_ADMIN' || role === 'HR_MANAGER' || role === 'SUPER_ADMIN';

  // Create
  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!createDraft.employeeId || !createDraft.title) {
      toastError('Missing fields', 'Pick an owner and provide a title');
      return;
    }
    setSaving(true);
    try {
      await api.post<ApiItemResponse<GoalItem>>('/api/hrms/performance/goals', {
        employeeId: createDraft.employeeId,
        assignedBy: currentUserId || createDraft.employeeId,
        title: createDraft.title,
        description: createDraft.description || null,
        category: createDraft.category,
        targetValue: parseFloat(createDraft.targetValue),
        currentValue: parseFloat(createDraft.currentValue || '0'),
        unit: createDraft.unit || 'percentage',
        startDate: createDraft.startDate,
        endDate: createDraft.endDate,
        status: createDraft.status,
        milestones: parseMilestonesText(createDraft.milestonesText),
      });
      toastSuccess('Goal created', createDraft.title);
      setCreating(false);
      setCreateDraft(EMPTY_CREATE);
      await fetchList();
    } catch (err) {
      toastError('Create failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  // Edit
  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !editDraft) return;
    setSaving(true);
    try {
      const body = {
        title: editDraft.title,
        description: editDraft.description || null,
        category: editDraft.category,
        targetValue: parseFloat(editDraft.targetValue),
        currentValue: parseFloat(editDraft.currentValue || '0'),
        unit: editDraft.unit || 'percentage',
        startDate: editDraft.startDate,
        endDate: editDraft.endDate,
        status: editDraft.status,
        progressPercentage: Math.max(0, Math.min(100, parseFloat(editDraft.progressPercentage || '0'))),
        milestones: editDraft.milestones,
      };
      const url = `/api/hrms/performance/goals/${editing.id}`;
      await api.patch<ApiItemResponse<GoalItem>>(url, body);
      toastSuccess('Goal updated', editing.title);
      setEditing(null);
      setEditDraft(null);
      await fetchList();
    } catch (err) {
      toastError('Update failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function submitDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/performance/goals/${deleting.id}`);
      toastSuccess('Goal deleted', deleting.title);
      setDeleting(null);
      await fetchList();
    } catch (err) {
      toastError('Delete failed', (err as Error).message);
    }
  }

  // Quick progress nudge from list — optimistic update.
  async function nudgeProgress(g: GoalItem, delta: number) {
    const next = Math.max(0, Math.min(100, Math.round(g.progressPercentage + delta)));
    if (next === g.progressPercentage) return;
    setItems((prev) => prev.map((x) => (x.id === g.id ? { ...x, progressPercentage: next } : x)));
    try {
      await api.patch<ApiItemResponse<GoalItem>>(
        `/api/hrms/performance/goals/${g.id}`,
        { progressPercentage: next },
      );
    } catch (err) {
      toastError('Could not update progress', (err as Error).message);
      await fetchList();
    }
  }

  const avg = stats?.avgProgress ?? 0;
  const completed = stats?.completed ?? 0;
  const atRisk = stats?.atRisk ?? 0;

  const statuses: GoalStatus[] = ['DRAFT', 'APPROVED', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED'];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('performanceGoals.eyebrow')}
        title={t('performanceGoals.title')}
        description={t('performanceGoals.description')}
        icon={Target}
        accent="violet"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Performance', href: '/hrms/performance' },
          { label: 'Goals' },
        ]}
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={exportCSV}>Export</Button>
            {canCreate && (
              <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Add goal</Button>
            )}
          </>
        }
      />

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Tracked"      value={total}            icon={Target}        accent="violet"  hint="All goals visible to you" />
        <StatCard label="Avg progress" value={`${avg.toFixed(0)}%`} icon={TrendingUp}  accent="emerald" hint="Across your scope" />
        <StatCard label="Completed"    value={completed}        icon={CheckCircle2}  accent="brand"   hint="Status = COMPLETED" />
        <StatCard label="At risk"      value={atRisk}           icon={AlertTriangle} accent={atRisk > 0 ? 'amber' : 'emerald'} hint={atRisk > 0 ? 'End date passed, not done' : 'On track'} />
      </div>

      {/* Filter bar */}
      <SectionCard padding="sm">
        <div className="space-y-2.5">
          {/* Row 1: search + category Combobox — stacks on mobile */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1 min-w-0 w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search goals or owners…"
                className={cx(inputClass, 'pl-9')}
              />
            </div>
            <div className="w-full sm:w-48 flex-shrink-0">
              <Combobox
                value={categoryFilter}
                onChange={(v) => setCategoryFilter((v || 'all') as 'all' | GoalCategory)}
                options={[
                  { value: 'all', label: 'All categories' },
                  ...(['ORGANIZATIONAL', 'DEPARTMENTAL', 'INDIVIDUAL', 'DEVELOPMENT'] as GoalCategory[]).map((c) => ({ value: c, label: prettyStatus(c) })),
                ]}
                placeholder="All categories"
                ariaLabel="Filter by goal category"
              />
            </div>
          </div>
          {/* Row 2: status chips — horizontal scroll */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
            <FilterChip active={statusFilter === 'all'} onClick={() => setStatusFilter('all')}>All</FilterChip>
            {statuses.map((s) => (
              <FilterChip key={s} active={statusFilter === s} onClick={() => setStatusFilter(s)}>
                {prettyStatus(s)}
              </FilterChip>
            ))}
          </div>
        </div>
      </SectionCard>

      {/* List */}
      <SectionCard
        title={`${total} goals`}
        description={loading ? 'Loading…' : `Showing page ${page} of ${totalPages}`}
        padding="md"
        actions={
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" disabled={page === 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} icon={ChevronLeft}>Prev</Button>
            <Button variant="ghost" size="sm" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)} iconRight={ChevronRight}>Next</Button>
          </div>
        }
      >
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No goals match"
            description="Try widening filters or add the first goal."
            action={canCreate ? <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Add goal</Button> : undefined}
          />
        ) : (
          <div className="grid gap-3 sm:gap-4">
            <AnimatePresence>
              {items.map((g) => {
                const completedMs = (g.milestones ?? []).filter((m) => m.completed).length;
                const totalMs = (g.milestones ?? []).length;
                return (
                  <motion.article
                    key={g.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="group rounded-2xl border border-stone-200/50 bg-white/80 backdrop-blur-sm shadow-sm p-4 sm:p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <header className="flex items-start gap-3 sm:gap-4">
                      <div className={cx(
                        'w-11 h-11 rounded-xl flex items-center justify-center text-white flex-shrink-0 shadow-sm',
                        g.status === 'COMPLETED' ? 'bg-gradient-to-br from-brand-500 to-teal-600' :
                        g.status === 'ACTIVE' ? 'bg-gradient-to-br from-violet-500 to-fuchsia-600' :
                        g.status === 'ON_HOLD' ? 'bg-gradient-to-br from-amber-500 to-orange-600' :
                        g.status === 'CANCELLED' ? 'bg-gradient-to-br from-rose-500 to-pink-600' :
                                                    'bg-gradient-to-br from-stone-400 to-stone-600',
                      )}>
                        {g.status === 'COMPLETED' ? <CheckCircle2 className="w-5 h-5" /> : <Flag className="w-5 h-5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="min-w-0">
                            <h3 className="font-bold text-stone-900 text-[15px] leading-tight truncate">{g.title}</h3>
                            <div className="mt-1 flex items-center flex-wrap gap-1.5 text-[11px] text-stone-500">
                              <Avatar name={`${g.employee.firstName} ${g.employee.lastName}`} size={20} />
                              <span className="font-semibold text-stone-700 truncate">
                                {g.employee.firstName} {g.employee.lastName}
                              </span>
                              <span>·</span>
                              <span className="truncate">{g.employee.department?.name ?? ''}</span>
                              <span>·</span>
                              <span className="font-mono">
                                {new Date(g.startDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} → {new Date(g.endDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Pill tone={CATEGORY_TONE[g.category]}>{prettyStatus(g.category)}</Pill>
                            <Pill tone={STATUS_TONE[g.status]}>{prettyStatus(g.status)}</Pill>
                          </div>
                        </div>
                        {g.description && (
                          <p className="text-xs text-stone-600 mt-2 leading-relaxed">{g.description}</p>
                        )}
                        {/* progress */}
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="font-semibold text-stone-500 uppercase tracking-wider">
                              {g.currentValue} / {g.targetValue} {g.unit}
                            </span>
                            <span className="font-mono font-bold text-stone-900">{Math.round(g.progressPercentage)}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${g.progressPercentage}%` }}
                              transition={{ duration: 0.6 }}
                              className={cx(
                                'h-full rounded-full',
                                g.status === 'COMPLETED' ? 'bg-gradient-to-r from-brand-500 to-teal-600' :
                                g.status === 'ACTIVE' ? 'bg-gradient-to-r from-violet-500 to-fuchsia-600' :
                                g.status === 'ON_HOLD' ? 'bg-gradient-to-r from-amber-500 to-orange-600' :
                                                          'bg-gradient-to-r from-stone-400 to-stone-600',
                              )}
                            />
                          </div>
                        </div>
                        {totalMs > 0 && (
                          <div className="mt-3 flex items-center gap-2 text-[11px] text-stone-500">
                            <ListChecks className="w-3.5 h-3.5" />
                            <span className="font-semibold">{completedMs} / {totalMs} milestones</span>
                          </div>
                        )}
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <Button variant="ghost" size="sm" onClick={() => nudgeProgress(g, -10)} disabled={g.progressPercentage <= 0}>−10%</Button>
                          <Button variant="ghost" size="sm" onClick={() => nudgeProgress(g, +10)} disabled={g.progressPercentage >= 100}>+10%</Button>
                          <Button variant="ghost" size="sm" icon={Edit2} onClick={() => { setEditing(g); setEditDraft(emptyEditDraft(g)); }}>Edit</Button>
                          {canDelete && (
                            <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(g)}>Delete</Button>
                          )}
                        </div>
                      </div>
                    </header>
                  </motion.article>
                );
              })}
            </AnimatePresence>
            {/* Numbered pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-3 border-t border-stone-100">
                <p className="text-xs text-stone-500">
                  {Math.min((page - 1) * PAGE_SIZE + 1, total)}–{Math.min(page * PAGE_SIZE, total)} of {total}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    disabled={page === 1 || loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed text-stone-600 transition"
                  ><ChevronLeft className="w-4 h-4" /></button>
                  {paginationRange(page, totalPages).map((pg, i) =>
                    pg === -1 ? (
                      <span key={`ellipsis-${i}`} className="px-1 text-stone-400 text-xs">…</span>
                    ) : (
                      <button
                        key={pg}
                        onClick={() => setPage(pg)}
                        disabled={loading}
                        className={cx(
                          'min-w-[32px] h-8 px-2 rounded-lg text-xs font-semibold transition',
                          pg === page ? 'bg-brand-600 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100',
                        )}
                      >{pg}</button>
                    ),
                  )}
                  <button
                    disabled={page >= totalPages || loading}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed text-stone-600 transition"
                  ><ChevronRight className="w-4 h-4" /></button>
                </div>
              </div>
            )}
          </div>
        )}
      </SectionCard>

      {/* Create modal */}
      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Add goal"
        description="Create a new goal for an employee."
        icon={Plus}
        accent="violet"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitCreate} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating</> : 'Create goal'}
            </Button>
          </>
        }
      >
        <form onSubmit={submitCreate} className="space-y-4">
          <Field label="Owner" required>
            <Combobox
              value={createDraft.employeeId}
              onChange={(v) => setCreateDraft({ ...createDraft, employeeId: v })}
              placeholder="Select employee…"
              options={employees.map((emp) => ({
                value: emp.id,
                label: `${emp.firstName} ${emp.lastName}`,
                description: `${emp.employeeCode}${emp.department ? ' · ' + emp.department.name : ''}${emp.designation ? ' · ' + emp.designation.title : ''}`,
              }))}
              ariaLabel="Select goal owner"
            />
          </Field>
          <Field label="Title" required>
            <input
              value={createDraft.title}
              onChange={(e) => setCreateDraft({ ...createDraft, title: e.target.value })}
              className={inputClass}
              placeholder="e.g. Grow ARR by 35% YoY"
              required
            />
          </Field>
          <Field label="Description">
            <textarea
              rows={2}
              value={createDraft.description}
              onChange={(e) => setCreateDraft({ ...createDraft, description: e.target.value })}
              className={cx(inputClass, 'resize-none min-h-[80px]')}
            />
          </Field>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Category" required>
              <Combobox
                value={createDraft.category}
                onChange={(v) => setCreateDraft({ ...createDraft, category: v as GoalCategory })}
                options={(['ORGANIZATIONAL','DEPARTMENTAL','INDIVIDUAL','DEVELOPMENT'] as GoalCategory[]).map((c) => ({ value: c, label: prettyStatus(c) }))}
                ariaLabel="Select category"
              />
            </Field>
            <Field label="Status">
              <Combobox
                value={createDraft.status}
                onChange={(v) => setCreateDraft({ ...createDraft, status: v as GoalStatus })}
                options={statuses.map((s) => ({ value: s, label: prettyStatus(s) }))}
                ariaLabel="Select status"
              />
            </Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Target value" required>
              <input
                type="number"
                value={createDraft.targetValue}
                onChange={(e) => setCreateDraft({ ...createDraft, targetValue: e.target.value })}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Current value">
              <input
                type="number"
                value={createDraft.currentValue}
                onChange={(e) => setCreateDraft({ ...createDraft, currentValue: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Unit" required hint="percentage, count, score, ₹…">
              <input
                value={createDraft.unit}
                onChange={(e) => setCreateDraft({ ...createDraft, unit: e.target.value })}
                className={inputClass}
                required
              />
            </Field>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Start date" required>
              <input
                type="date"
                value={createDraft.startDate}
                onChange={(e) => setCreateDraft({ ...createDraft, startDate: e.target.value })}
                className={inputClass}
                required
              />
            </Field>
            <Field label="End date" required>
              <input
                type="date"
                value={createDraft.endDate}
                onChange={(e) => setCreateDraft({ ...createDraft, endDate: e.target.value })}
                className={inputClass}
                required
              />
            </Field>
          </div>
          <Field label="Milestones" hint="One per line. Format: Title | YYYY-MM-DD (date optional)">
            <textarea
              rows={3}
              value={createDraft.milestonesText}
              onChange={(e) => setCreateDraft({ ...createDraft, milestonesText: e.target.value })}
              className={cx(inputClass, 'resize-none min-h-[90px]')}
              placeholder={'Kickoff & alignment | 2025-05-30\nMid-cycle checkpoint | 2025-07-15\nFinal review | 2025-09-30'}
            />
          </Field>
        </form>
      </Modal>

      {/* Edit modal */}
      <Modal
        open={!!editing}
        onClose={() => { setEditing(null); setEditDraft(null); }}
        title={editing ? `Edit · ${editing.title}` : 'Edit goal'}
        icon={Edit2}
        accent="violet"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setEditing(null); setEditDraft(null); }} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitEdit} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving</> : 'Save changes'}
            </Button>
          </>
        }
      >
        {editing && editDraft && (
          <form onSubmit={submitEdit} className="space-y-4">
            <Field label="Title" required>
              <input
                value={editDraft.title}
                onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Description">
              <textarea
                rows={2}
                value={editDraft.description}
                onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
                className={cx(inputClass, 'resize-none min-h-[80px]')}
              />
            </Field>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Category">
                <Combobox
                  value={editDraft.category}
                  onChange={(v) => setEditDraft({ ...editDraft, category: v as GoalCategory })}
                  options={(['ORGANIZATIONAL','DEPARTMENTAL','INDIVIDUAL','DEVELOPMENT'] as GoalCategory[]).map((c) => ({ value: c, label: prettyStatus(c) }))}
                  ariaLabel="Select category"
                />
              </Field>
              <Field label="Status">
                <Combobox
                  value={editDraft.status}
                  onChange={(v) => setEditDraft({ ...editDraft, status: v as GoalStatus })}
                  options={statuses.map((s) => ({ value: s, label: prettyStatus(s) }))}
                  ariaLabel="Select status"
                />
              </Field>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <Field label="Target">
                <input
                  type="number"
                  value={editDraft.targetValue}
                  onChange={(e) => setEditDraft({ ...editDraft, targetValue: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="Current">
                <input
                  type="number"
                  value={editDraft.currentValue}
                  onChange={(e) => setEditDraft({ ...editDraft, currentValue: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="Unit">
                <input
                  value={editDraft.unit}
                  onChange={(e) => setEditDraft({ ...editDraft, unit: e.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Start date">
                <input
                  type="date"
                  value={editDraft.startDate}
                  onChange={(e) => setEditDraft({ ...editDraft, startDate: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="End date">
                <input
                  type="date"
                  value={editDraft.endDate}
                  onChange={(e) => setEditDraft({ ...editDraft, endDate: e.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label={`Progress · ${editDraft.progressPercentage}%`}>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={editDraft.progressPercentage}
                onChange={(e) => setEditDraft({ ...editDraft, progressPercentage: e.target.value })}
                className="w-full accent-violet-600"
              />
            </Field>

            {editDraft.milestones.length > 0 && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">Milestones</p>
                <ul className="space-y-2">
                  {editDraft.milestones.map((m, idx) => (
                    <li key={idx} className="flex items-center gap-2 rounded-lg border border-stone-100 px-3 py-2">
                      <input
                        type="checkbox"
                        checked={m.completed}
                        onChange={(e) => {
                          const next = [...editDraft.milestones];
                          next[idx] = { ...m, completed: e.target.checked };
                          setEditDraft({ ...editDraft, milestones: next });
                        }}
                        className="rounded border-stone-300 text-violet-600 focus:ring-violet-500/30"
                      />
                      <input
                        value={m.title}
                        onChange={(e) => {
                          const next = [...editDraft.milestones];
                          next[idx] = { ...m, title: e.target.value };
                          setEditDraft({ ...editDraft, milestones: next });
                        }}
                        className="flex-1 min-w-0 bg-transparent text-sm font-medium text-stone-800 outline-none"
                      />
                      <input
                        type="date"
                        value={m.dueDate ?? ''}
                        onChange={(e) => {
                          const next = [...editDraft.milestones];
                          next[idx] = { ...m, dueDate: e.target.value || null };
                          setEditDraft({ ...editDraft, milestones: next });
                        }}
                        className="text-xs px-2 py-1 rounded border border-stone-200 bg-white text-stone-700"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = editDraft.milestones.filter((_, i) => i !== idx);
                          setEditDraft({ ...editDraft, milestones: next });
                        }}
                        className="p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                        aria-label="Remove milestone"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Plus}
                  className="mt-2"
                  onClick={() =>
                    setEditDraft({
                      ...editDraft,
                      milestones: [
                        ...editDraft.milestones,
                        { id: `m${editDraft.milestones.length + 1}`, title: '', dueDate: '', completed: false },
                      ],
                    })
                  }
                >
                  Add milestone
                </Button>
              </div>
            )}
            {editDraft.milestones.length === 0 && (
              <Button
                variant="ghost"
                size="sm"
                icon={Plus}
                onClick={() =>
                  setEditDraft({
                    ...editDraft,
                    milestones: [{ id: 'm1', title: '', dueDate: '', completed: false }],
                  })
                }
              >
                Add milestone
              </Button>
            )}
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={submitDelete}
        title={deleting ? `Delete goal "${deleting.title}"?` : 'Delete goal?'}
        description="This will permanently remove the goal and its milestones."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponents
// ─────────────────────────────────────────────────────────────────────────────

function FilterChip({
  active, onClick, children,
}: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'px-3 py-1.5 text-xs font-semibold rounded-lg border transition whitespace-nowrap',
        active
          ? 'bg-brand-600 text-white border-brand-600'
          : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50 hover:border-stone-300',
      )}
    >
      {children}
    </button>
  );
}

function paginationRange(current: number, total: number): number[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, -1, total];
  if (current >= total - 3) return [1, -1, total - 4, total - 3, total - 2, total - 1, total];
  return [1, -1, current - 1, current, current + 1, -1, total];
}

function prettyStatus(s: string) {
  return s
    .split('_')
    .map((p) => p.charAt(0) + p.slice(1).toLowerCase())
    .join(' ');
}
