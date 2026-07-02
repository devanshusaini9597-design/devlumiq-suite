'use client';

/**
 * Performance Reviews — full-stack CRUD wired to /api/hrms/performance.
 * Search, status / cycle / type filters, pagination, create / edit / delete modals.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardList, Plus, Calendar, Users as UsersIcon, Star, ChevronLeft, ChevronRight,
  TrendingUp, AlertTriangle, Download, Sparkles, Edit2, Trash2, Eye, Loader2,
  CheckCircle2, Clock, Search,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, Avatar, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, cx, type PillTone, Combobox,
} from '@/components/hrms/ui';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import {
  api, emitAudit, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, toastSuccess,
  type ApiListResponse, type ApiItemResponse,
} from '@/lib/hrms-api';
import { useDragScroll } from '@/hooks/useDragScroll';
import { fmtCurrency } from '@/lib/hrms-format';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type ReviewStatus = 'SCHEDULED' | 'SELF_REVIEW' | 'MANAGER_REVIEW' | 'CALIBRATION' | 'COMPLETED' | 'CLOSED';
type ReviewType = 'SELF' | 'MANAGER' | '360' | 'PEER' | 'GOAL_BASED';

interface EmployeeRef {
  id: string;
  employeeCode?: string;
  firstName: string;
  lastName: string;
  email?: string;
  department?: { id: string; name: string; code: string } | null;
  designation?: { id?: string; title: string; level?: number } | null;
}

interface ReviewItem {
  id: string;
  employeeId: string;
  reviewerId: string;
  reviewCycle: string;
  reviewType: ReviewType;
  reviewPeriodStart: string;
  reviewPeriodEnd: string;
  dueDate: string;
  completedDate?: string | null;
  status: ReviewStatus;
  overallRating?: number | null;
  ratingScale: number;
  competencies: any[];
  strengths: string[];
  developmentAreas: string[];
  selfComments?: string | null;
  managerComments?: string | null;
  employeeComments?: string | null;
  calibratedRating?: number | null;
  promotionRecommended?: boolean | null;
  salaryIncrement?: number | null;
  bonus?: number | null;
  employee: EmployeeRef;
  reviewer: EmployeeRef;
}

interface ReviewListResponse extends ApiListResponse<ReviewItem> {
  filters?: {
    reviewCycles?: string[];
    reviewTypes?: ReviewType[];
    statuses?: ReviewStatus[];
  };
  stats?: {
    total: number;
    statusBreakdown: { status: string; count: number }[];
    ratingStats: { average: number; min: number; max: number };
    overdueReviews: number;
  };
}

interface LookupEmployee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  email?: string;
  designation?: { title: string } | null;
  department?: { name: string } | null;
}

interface LookupsResp {
  data: { employees: LookupEmployee[] };
}

const STATUS_TONE: Record<ReviewStatus, PillTone> = {
  SCHEDULED: 'stone',
  SELF_REVIEW: 'amber',
  MANAGER_REVIEW: 'sky',
  CALIBRATION: 'violet',
  COMPLETED: 'emerald',
  CLOSED: 'brand',
};

const TYPE_TONE: Record<ReviewType, PillTone> = {
  SELF: 'sky',
  MANAGER: 'violet',
  '360': 'brand',
  PEER: 'amber',
  GOAL_BASED: 'emerald',
};

const PAGE_SIZE = 20;

// ─────────────────────────────────────────────────────────────────────────────
// Drafts
// ─────────────────────────────────────────────────────────────────────────────

interface CreateDraft {
  employeeId: string;
  reviewerId: string;
  reviewCycle: string;
  reviewType: ReviewType;
  reviewPeriodStart: string;
  reviewPeriodEnd: string;
  dueDate: string;
  ratingScale: number;
  status: ReviewStatus;
}

const todayISO = () => new Date().toISOString().slice(0, 10);
const futureISO = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const EMPTY_CREATE: CreateDraft = {
  employeeId: '',
  reviewerId: '',
  reviewCycle: 'Q2 2025',
  reviewType: 'MANAGER',
  reviewPeriodStart: todayISO().slice(0, 7) + '-01',
  reviewPeriodEnd: todayISO(),
  dueDate: futureISO(30),
  ratingScale: 5,
  status: 'SCHEDULED',
};

interface EditDraft {
  status: ReviewStatus;
  overallRating: string;
  selfComments: string;
  managerComments: string;
  strengthsText: string;          // newline-delimited
  developmentAreasText: string;   // newline-delimited
  calibratedRating: string;
  promotionRecommended: boolean;
  salaryIncrement: string;
  bonus: string;
  dueDate: string;
}

function emptyEditDraft(r: ReviewItem): EditDraft {
  return {
    status: r.status,
    overallRating: r.overallRating != null ? String(r.overallRating) : '',
    selfComments: r.selfComments ?? '',
    managerComments: r.managerComments ?? '',
    strengthsText: (r.strengths ?? []).join('\n'),
    developmentAreasText: (r.developmentAreas ?? []).join('\n'),
    calibratedRating: r.calibratedRating != null ? String(r.calibratedRating) : '',
    promotionRecommended: !!r.promotionRecommended,
    salaryIncrement: r.salaryIncrement != null ? String(r.salaryIncrement) : '',
    bonus: r.bonus != null ? String(r.bonus) : '',
    dueDate: r.dueDate.slice(0, 10),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function PerformanceReviewsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  const [items, setItems] = useState<ReviewItem[]>([]);
  const [stats, setStats] = useState<ReviewListResponse['stats'] | null>(null);
  const [filters, setFilters] = useState<ReviewListResponse['filters'] | null>(null);
  const [employees, setEmployees] = useState<LookupEmployee[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ReviewStatus>('all');
  const [cycleFilter, setCycleFilter] = useState<'all' | string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ReviewType>('all');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ReviewItem | null>(null);
  const [viewing, setViewing] = useState<ReviewItem | null>(null);
  const [deleting, setDeleting] = useState<ReviewItem | null>(null);

  const [createDraft, setCreateDraft] = useState<CreateDraft>(EMPTY_CREATE);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);

  const dragRef = useDragScroll<HTMLDivElement>();

  // ── Init: role + currentUserId + lookups ──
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

  // ── Fetch list whenever filters/page change ──
  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<ReviewListResponse>('/api/hrms/performance', {
        page,
        limit: PAGE_SIZE,
        status: statusFilter === 'all' ? undefined : statusFilter,
        reviewCycle: cycleFilter === 'all' ? undefined : cycleFilter,
        reviewType: typeFilter === 'all' ? undefined : typeFilter,
        includeStats: 'true',
      });
      // client-side query trim against employee/reviewer/cycle
      const q = query.trim().toLowerCase();
      const data = q
        ? (r.data ?? []).filter((x) =>
            `${x.employee.firstName} ${x.employee.lastName}`.toLowerCase().includes(q) ||
            `${x.reviewer.firstName} ${x.reviewer.lastName}`.toLowerCase().includes(q) ||
            x.reviewCycle.toLowerCase().includes(q) ||
            (x.employee.employeeCode ?? '').toLowerCase().includes(q),
          )
        : r.data;
      setItems(data);
      setStats(r.stats ?? null);
      setFilters(r.filters ?? null);
      setTotalPages(r.pagination?.totalPages ?? 1);
      setTotal(r.pagination?.total ?? data.length);
    } catch (err) {
      toastError('Failed to load reviews', (err as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, cycleFilter, typeFilter, query]);

  useEffect(() => { fetchList(); }, [fetchList]);
  useEffect(() => { setPage(1); }, [statusFilter, cycleFilter, typeFilter, query]);

  // ── Export CSV ──
  async function exportCSV() {
    try {
      const r = await api.get<ReviewListResponse>('/api/hrms/performance', {
        page: 1, limit: 1000,
        status: statusFilter === 'all' ? undefined : statusFilter,
        reviewCycle: cycleFilter === 'all' ? undefined : cycleFilter,
        reviewType: typeFilter === 'all' ? undefined : typeFilter,
      });
      const rows = r.data;
      const cols = ['Employee', 'Code', 'Department', 'Reviewer', 'Cycle', 'Type', 'Status', 'Rating', 'Due Date'];
      const csv = [
        cols.join(','),
        ...rows.map((x) => [
          `"${x.employee.firstName} ${x.employee.lastName}"`,
          x.employee.employeeCode ?? '',
          `"${x.employee.department?.name ?? ''}"`,
          `"${x.reviewer.firstName} ${x.reviewer.lastName}"`,
          `"${x.reviewCycle}"`,
          x.reviewType, x.status,
          x.overallRating ?? '',
          x.dueDate.slice(0, 10),
        ].join(',')),
      ].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `performance-reviews-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toastSuccess('Exported', `${rows.length} reviews downloaded`);
    } catch (err) {
      toastError('Export failed', (err as Error).message);
    }
  }

  // ── Permissions ──
  const canCreate = role === 'MANAGER' || role === 'HR_ADMIN' || role === 'HR_MANAGER' || role === 'SUPER_ADMIN';
  const canEdit   = role === 'MANAGER' || role === 'HR_ADMIN' || role === 'HR_MANAGER' || role === 'SUPER_ADMIN';
  const canDelete = role === 'HR_ADMIN' || role === 'HR_MANAGER' || role === 'SUPER_ADMIN';
  const isHrRole  = role === 'HR_ADMIN' || role === 'HR_MANAGER' || role === 'SUPER_ADMIN';

  // ── Submit handlers ──
  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!createDraft.employeeId || !createDraft.reviewerId) {
      toastError('Missing fields', 'Pick an employee and a reviewer');
      return;
    }
    setSaving(true);
    try {
      await api.post<ApiItemResponse<ReviewItem>>('/api/hrms/performance', {
        ...createDraft,
        ratingScale: Number(createDraft.ratingScale),
      });
      toastSuccess('Review created', `${createDraft.reviewCycle} · ${createDraft.reviewType}`);
      emitAudit({ action: 'CREATE', module: 'Performance', entityType: 'PerformanceReview', description: `Created review ${createDraft.reviewCycle}` });
      setCreating(false);
      setCreateDraft(EMPTY_CREATE);
      await fetchList();
    } catch (err) {
      toastError('Create failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !editDraft) return;
    setSaving(true);
    try {
      const body: Record<string, any> = {
        status: editDraft.status,
        selfComments: editDraft.selfComments || null,
        managerComments: editDraft.managerComments || null,
        strengths: editDraft.strengthsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        developmentAreas: editDraft.developmentAreasText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        dueDate: editDraft.dueDate,
        promotionRecommended: editDraft.promotionRecommended,
      };
      if (editDraft.overallRating.trim() !== '') body.overallRating = parseFloat(editDraft.overallRating);
      else body.overallRating = null;
      if (editDraft.calibratedRating.trim() !== '') body.calibratedRating = parseFloat(editDraft.calibratedRating);
      else body.calibratedRating = null;
      if (editDraft.salaryIncrement.trim() !== '') body.salaryIncrement = parseFloat(editDraft.salaryIncrement);
      else body.salaryIncrement = null;
      if (editDraft.bonus.trim() !== '') body.bonus = parseFloat(editDraft.bonus);
      else body.bonus = null;
      if (editDraft.status === 'COMPLETED' || editDraft.status === 'CLOSED') {
        body.completedDate = todayISO();
      }
      const url = `/api/hrms/performance/${editing.id}`;
      await api.patch<ApiItemResponse<ReviewItem>>(url, body);
      toastSuccess('Review updated', `${editing.employee.firstName} ${editing.employee.lastName}`);
      emitAudit({ action: 'UPDATE', module: 'Performance', entityType: 'PerformanceReview', entityId: editing.id, description: `Updated review for ${editing.employee.firstName} ${editing.employee.lastName}` });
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
      await api.delete(`/api/hrms/performance/${deleting.id}`);
      toastSuccess('Review deleted');
      emitAudit({ action: 'DELETE', module: 'Performance', entityType: 'PerformanceReview', entityId: deleting.id, description: 'Deleted performance review' });
      setDeleting(null);
      await fetchList();
    } catch (err) {
      toastError('Delete failed', (err as Error).message);
    }
  }

  // ── Derived ──
  const completionPct = stats?.total
    ? Math.round(
        (stats.statusBreakdown
          .filter((s) => s.status === 'COMPLETED' || s.status === 'CLOSED')
          .reduce((a, b) => a + b.count, 0) /
          stats.total) * 100,
      )
    : 0;
  const submittedCount = stats?.statusBreakdown
    .filter((s) => s.status !== 'SCHEDULED' && s.status !== 'SELF_REVIEW')
    .reduce((a, b) => a + b.count, 0) ?? 0;
  const avgRating = stats?.ratingStats.average ?? 0;
  const overdueCount = stats?.overdueReviews ?? 0;

  const cyclesAvailable = filters?.reviewCycles ?? [];
  const statusesAvailable: ReviewStatus[] =
    (filters?.statuses as ReviewStatus[]) ??
    ['SCHEDULED', 'SELF_REVIEW', 'MANAGER_REVIEW', 'CALIBRATION', 'COMPLETED', 'CLOSED'];

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('performanceReviews.eyebrow')}
        title={t('performanceReviews.title')}
        description={t('performanceReviews.description')}
        icon={ClipboardList}
        accent="rose"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Performance', href: '/hrms/performance' },
          { label: 'Reviews' },
        ]}
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={exportCSV}>Export</Button>
            {canCreate && (
              <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
                New review
              </Button>
            )}
          </>
        }
      />

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total reviews" value={total}        icon={UsersIcon}     accent="sky"     hint={`${cyclesAvailable.length} cycles`} />
        <StatCard label="Submitted"     value={submittedCount} icon={ClipboardList} accent="brand" hint="Past self-review stage" />
        <StatCard label="Avg rating"    value={avgRating ? avgRating.toFixed(1) : '—'} icon={Star} accent="amber" hint={avgRating ? 'Across calibrated reviews' : 'No ratings yet'} />
        <StatCard label="Overdue"       value={overdueCount}  icon={AlertTriangle} accent={overdueCount > 0 ? 'rose' : 'emerald'} hint={overdueCount > 0 ? 'Past due date' : 'On track'} />
      </div>

      {/* Filter bar */}
      <SectionCard padding="sm">
        <div className="space-y-2.5">
          {/* Row 1: search + compact Combobox filters — stacks on mobile */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1 min-w-0 w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search employee, reviewer or cycle…"
                className={cx(inputClass, 'pl-9')}
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="flex-1 sm:flex-none sm:w-44">
                <Combobox
                  value={cycleFilter}
                  onChange={(v) => setCycleFilter(v || 'all')}
                  options={[
                    { value: 'all', label: 'All cycles' },
                    ...cyclesAvailable.map((c) => ({ value: c, label: c })),
                  ]}
                  placeholder="All cycles"
                  ariaLabel="Filter by review cycle"
                />
              </div>
              <div className="flex-1 sm:flex-none sm:w-40">
                <Combobox
                  value={typeFilter}
                  onChange={(v) => setTypeFilter((v || 'all') as 'all' | ReviewType)}
                  options={[
                    { value: 'all', label: 'All types' },
                    ...(['SELF', 'MANAGER', '360', 'PEER', 'GOAL_BASED'] as ReviewType[]).map((t) => ({ value: t, label: prettyStatus(t) })),
                  ]}
                  placeholder="All types"
                  ariaLabel="Filter by review type"
                />
              </div>
            </div>
          </div>
          {/* Row 2: status chips — horizontal scroll */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
            <FilterChip active={statusFilter === 'all'} onClick={() => setStatusFilter('all')}>All</FilterChip>
            {statusesAvailable.map((s) => (
              <FilterChip key={s} active={statusFilter === s} onClick={() => setStatusFilter(s)}>
                {prettyStatus(s)}
              </FilterChip>
            ))}
          </div>
        </div>
      </SectionCard>

      {/* Table */}
      <SectionCard
        title={`${total} reviews`}
        description={loading ? 'Loading…' : `Showing page ${page} of ${totalPages}`}
        padding="none"
        actions={
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" disabled={page === 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} icon={ChevronLeft}>Prev</Button>
            <Button variant="ghost" size="sm" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)} iconRight={ChevronRight}>Next</Button>
          </div>
        }
      >
        {loading ? (
          <div className="p-4 sm:p-5 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No reviews match"
            description="Try widening your filters or create a new review."
            action={canCreate ? <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>New review</Button> : undefined}
          />
        ) : (
          <>
            {/* Desktop table */}
            <div ref={dragRef} className="hidden md:block overflow-x-auto scrollbar-thin scrollbar-thumb-stone-200 scrollbar-track-transparent cursor-grab [&.is-dragging]:cursor-grabbing">
              <table className="min-w-full text-sm">
                <thead className="bg-stone-50/60 text-[11px] uppercase tracking-wider text-stone-500">
                  <tr>
                    <Th>Employee</Th>
                    <Th>Cycle / type</Th>
                    <Th>Reviewer</Th>
                    <Th>Rating</Th>
                    <Th>Status</Th>
                    <Th>Due</Th>
                    <th className="px-3 py-3" />
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {items.map((r) => (
                      <motion.tr
                        key={r.id}
                        layout
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="border-t border-stone-100 odd:bg-stone-50/40 hover:bg-brand-50/30 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Avatar name={`${r.employee.firstName} ${r.employee.lastName}`} size={30} />
                            <div className="min-w-0">
                              <p className="font-semibold text-stone-900 truncate">
                                {r.employee.firstName} {r.employee.lastName}
                              </p>
                              <p className="text-[11px] text-stone-500 truncate">
                                {r.employee.designation?.title ?? '—'} · {r.employee.department?.name ?? '—'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-stone-900">{r.reviewCycle}</p>
                          <Pill tone={TYPE_TONE[r.reviewType]}>{prettyStatus(r.reviewType)}</Pill>
                        </td>
                        <td className="px-4 py-3 text-stone-600">
                          <div className="flex items-center gap-2">
                            <Avatar name={`${r.reviewer.firstName} ${r.reviewer.lastName}`} size={24} />
                            <span className="truncate">{r.reviewer.firstName} {r.reviewer.lastName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {r.overallRating != null ? (
                            <span className="inline-flex items-center gap-1 font-bold text-stone-900">
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                              {r.overallRating.toFixed(1)}
                            </span>
                          ) : <span className="text-stone-400">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <Pill tone={STATUS_TONE[r.status]}>{prettyStatus(r.status)}</Pill>
                        </td>
                        <td className="px-4 py-3 text-stone-500 font-mono text-xs">
                          {new Date(r.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button variant="ghost" size="sm" icon={Eye} onClick={() => setViewing(r)}>View</Button>
                            {canEdit && (
                              <Button variant="ghost" size="sm" icon={Edit2} onClick={() => { setEditing(r); setEditDraft(emptyEditDraft(r)); }}>Edit</Button>
                            )}
                            {role === 'EMPLOYEE' && r.employeeId === currentUserId && r.status === 'SELF_REVIEW' && (
                              <Button variant="ghost" size="sm" icon={Edit2} onClick={() => { setEditing(r); setEditDraft(emptyEditDraft(r)); }}>Self-review</Button>
                            )}
                            {canDelete && (
                              <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(r)}>Delete</Button>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>

            {/* Mobile card list */}
            <ul className="md:hidden divide-y divide-stone-100">
              {items.map((r) => (
                <li key={r.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={`${r.employee.firstName} ${r.employee.lastName}`} size={36} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-stone-900 truncate">
                          {r.employee.firstName} {r.employee.lastName}
                        </p>
                        <Pill tone={STATUS_TONE[r.status]}>{prettyStatus(r.status)}</Pill>
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5 truncate">
                        {r.reviewCycle} · {prettyStatus(r.reviewType)} · Reviewer {r.reviewer.firstName} {r.reviewer.lastName}
                      </p>
                      <div className="mt-2 flex items-center gap-3 text-xs">
                        {r.overallRating != null && (
                          <span className="inline-flex items-center gap-1 font-bold text-stone-900">
                            <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                            {r.overallRating.toFixed(1)}
                          </span>
                        )}
                        <span className="text-stone-400 font-mono">
                          Due {new Date(r.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <Button variant="ghost" size="sm" icon={Eye} onClick={() => setViewing(r)}>View</Button>
                        {canEdit && (
                          <Button variant="ghost" size="sm" icon={Edit2} onClick={() => { setEditing(r); setEditDraft(emptyEditDraft(r)); }}>Edit</Button>
                        )}
                        {role === 'EMPLOYEE' && r.employeeId === currentUserId && r.status === 'SELF_REVIEW' && (
                          <Button variant="ghost" size="sm" icon={Edit2} onClick={() => { setEditing(r); setEditDraft(emptyEditDraft(r)); }}>Self-review</Button>
                        )}
                        {canDelete && <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(r)}>Delete</Button>}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {/* Numbered pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-stone-100">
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
          </>
        )}
      </SectionCard>

      {/* Create modal */}
      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Create review"
        description="Schedule a review for an employee within a specific cycle."
        icon={Plus}
        accent="rose"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitCreate} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating</> : 'Create review'}
            </Button>
          </>
        }
      >
        <form onSubmit={submitCreate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Employee" required>
              <Combobox
                value={createDraft.employeeId}
                onChange={(v) => setCreateDraft({ ...createDraft, employeeId: v })}
                placeholder="Select employee…"
                options={employees.map((emp) => ({
                  value: emp.id,
                  label: `${emp.firstName} ${emp.lastName}`,
                  description: `${emp.employeeCode}${emp.department ? ' · ' + emp.department.name : ''}${emp.designation ? ' · ' + emp.designation.title : ''}`,
                }))}
                ariaLabel="Select employee"
              />
            </Field>
            <Field label="Reviewer" required>
              <Combobox
                value={createDraft.reviewerId}
                onChange={(v) => setCreateDraft({ ...createDraft, reviewerId: v })}
                placeholder="Select reviewer…"
                options={employees.map((emp) => ({
                  value: emp.id,
                  label: `${emp.firstName} ${emp.lastName}`,
                  description: emp.designation?.title ?? '',
                }))}
                ariaLabel="Select reviewer"
              />
            </Field>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Cycle" required hint="e.g. Q2 2025 or Annual 2025">
              <input
                value={createDraft.reviewCycle}
                onChange={(e) => setCreateDraft({ ...createDraft, reviewCycle: e.target.value })}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Type" required>
              <Combobox
                value={createDraft.reviewType}
                onChange={(v) => setCreateDraft({ ...createDraft, reviewType: v as ReviewType })}
                options={(['MANAGER','SELF','360','PEER','GOAL_BASED'] as ReviewType[]).map((t) => ({ value: t, label: prettyStatus(t) }))}
                ariaLabel="Select review type"
              />
            </Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Period start" required>
              <input
                type="date"
                value={createDraft.reviewPeriodStart}
                onChange={(e) => setCreateDraft({ ...createDraft, reviewPeriodStart: e.target.value })}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Period end" required>
              <input
                type="date"
                value={createDraft.reviewPeriodEnd}
                onChange={(e) => setCreateDraft({ ...createDraft, reviewPeriodEnd: e.target.value })}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Due date" required>
              <input
                type="date"
                value={createDraft.dueDate}
                onChange={(e) => setCreateDraft({ ...createDraft, dueDate: e.target.value })}
                className={inputClass}
                required
              />
            </Field>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Rating scale" required hint="Typically 5 (1-5) or 10 (1-10)">
              <input
                type="number"
                min={1}
                max={10}
                value={createDraft.ratingScale}
                onChange={(e) => setCreateDraft({ ...createDraft, ratingScale: parseInt(e.target.value) || 5 })}
                className={inputClass}
              />
            </Field>
            <Field label="Status">
              <Combobox
                value={createDraft.status}
                onChange={(v) => setCreateDraft({ ...createDraft, status: v as ReviewStatus })}
                options={(['SCHEDULED','SELF_REVIEW','MANAGER_REVIEW','CALIBRATION'] as ReviewStatus[]).map((s) => ({ value: s, label: prettyStatus(s) }))}
                ariaLabel="Select status"
              />
            </Field>
          </div>
        </form>
      </Modal>

      {/* Edit modal */}
      <Modal
        open={!!editing}
        onClose={() => { setEditing(null); setEditDraft(null); }}
        title={editing ? `Edit · ${editing.employee.firstName} ${editing.employee.lastName}` : 'Edit review'}
        description={editing ? `${editing.reviewCycle} · ${prettyStatus(editing.reviewType)}` : undefined}
        icon={Edit2}
        accent="rose"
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
            {role === 'EMPLOYEE' && (
              <div className="rounded-xl bg-brand-50 border border-brand-200 px-3 py-2 text-xs text-brand-700 font-medium">
                Submit your self-assessment below. Your manager will complete the rest of the review.
              </div>
            )}
            {role !== 'EMPLOYEE' && (
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Status">
                  <Combobox
                    value={editDraft.status}
                    onChange={(v) => setEditDraft({ ...editDraft, status: v as ReviewStatus })}
                    options={(['SCHEDULED','SELF_REVIEW','MANAGER_REVIEW','CALIBRATION','COMPLETED','CLOSED'] as ReviewStatus[]).map((s) => ({ value: s, label: prettyStatus(s) }))}
                    ariaLabel="Select status"
                  />
                </Field>
                <Field label="Due date">
                  <input
                    type="date"
                    value={editDraft.dueDate}
                    onChange={(e) => setEditDraft({ ...editDraft, dueDate: e.target.value })}
                    className={inputClass}
                  />
                </Field>
              </div>
            )}
            {role !== 'EMPLOYEE' && (
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Overall rating" hint={`On a scale of 1–${editing.ratingScale}`}>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={editing.ratingScale}
                    value={editDraft.overallRating}
                    onChange={(e) => setEditDraft({ ...editDraft, overallRating: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                {isHrRole && (
                  <Field label="Calibrated rating" hint="HR-only — overrides overall">
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={editing.ratingScale}
                      value={editDraft.calibratedRating}
                      onChange={(e) => setEditDraft({ ...editDraft, calibratedRating: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                )}
              </div>
            )}
            <Field label="Self comments" hint="Visible to manager and HR">
              <textarea
                rows={3}
                value={editDraft.selfComments}
                onChange={(e) => setEditDraft({ ...editDraft, selfComments: e.target.value })}
                className={cx(inputClass, 'resize-none min-h-[90px]')}
              />
            </Field>
            {role !== 'EMPLOYEE' && (
              <Field label="Manager comments">
                <textarea
                  rows={3}
                  value={editDraft.managerComments}
                  onChange={(e) => setEditDraft({ ...editDraft, managerComments: e.target.value })}
                  className={cx(inputClass, 'resize-none min-h-[90px]')}
                />
              </Field>
            )}
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Strengths" hint="One per line">
                <textarea
                  rows={3}
                  value={editDraft.strengthsText}
                  onChange={(e) => setEditDraft({ ...editDraft, strengthsText: e.target.value })}
                  className={cx(inputClass, 'resize-none min-h-[90px]')}
                />
              </Field>
              <Field label="Development areas" hint="One per line">
                <textarea
                  rows={3}
                  value={editDraft.developmentAreasText}
                  onChange={(e) => setEditDraft({ ...editDraft, developmentAreasText: e.target.value })}
                  className={cx(inputClass, 'resize-none min-h-[90px]')}
                />
              </Field>
            </div>
            {isHrRole && (
              <div className="rounded-xl border border-stone-100 bg-stone-50/60 p-3 sm:p-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <p className="text-sm font-bold text-stone-900">Outcomes</p>
                    <p className="text-[11px] text-stone-500">HR-only fields. Recorded once review is closed.</p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700">
                    <input
                      type="checkbox"
                      checked={editDraft.promotionRecommended}
                      onChange={(e) => setEditDraft({ ...editDraft, promotionRecommended: e.target.checked })}
                      className="rounded border-stone-300 text-brand-600 focus:ring-brand-500/30"
                    />
                    Promotion recommended
                  </label>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 mt-3">
                  <Field label="Salary increment %" hint="0 if not applicable">
                    <input
                      type="number"
                      step="0.1"
                      value={editDraft.salaryIncrement}
                      onChange={(e) => setEditDraft({ ...editDraft, salaryIncrement: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Bonus (₹)">
                    <input
                      type="number"
                      step="1000"
                      value={editDraft.bonus}
                      onChange={(e) => setEditDraft({ ...editDraft, bonus: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                </div>
              </div>
            )}
          </form>
        )}
      </Modal>

      {/* View modal */}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.employee.firstName} ${viewing.employee.lastName} · ${viewing.reviewCycle}` : 'Review'}
        description={viewing ? `${prettyStatus(viewing.reviewType)} · Reviewer ${viewing.reviewer.firstName} ${viewing.reviewer.lastName}` : undefined}
        icon={Eye}
        accent="rose"
        size="lg"
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={STATUS_TONE[viewing.status]}>{prettyStatus(viewing.status)}</Pill>
              <Pill tone={TYPE_TONE[viewing.reviewType]}>{prettyStatus(viewing.reviewType)}</Pill>
              {viewing.overallRating != null && (
                <Pill tone="amber" icon={Star}>{viewing.overallRating.toFixed(1)} / {viewing.ratingScale}</Pill>
              )}
              {viewing.calibratedRating != null && (
                <Pill tone="violet" icon={Sparkles}>Calibrated {viewing.calibratedRating.toFixed(1)}</Pill>
              )}
              <Pill tone="stone" icon={Calendar}>
                Due {new Date(viewing.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
              </Pill>
            </div>

            <DetailBlock title="Self comments">{viewing.selfComments || '—'}</DetailBlock>
            {(role !== 'EMPLOYEE' || viewing.status === 'COMPLETED' || viewing.status === 'CLOSED') && (
              <DetailBlock title="Manager comments">{viewing.managerComments || '—'}</DetailBlock>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <DetailList title="Strengths" items={viewing.strengths ?? []} tone="emerald" />
              <DetailList title="Development areas" items={viewing.developmentAreas ?? []} tone="amber" />
            </div>

            {viewing.competencies?.length ? (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">Competencies</p>
                <ul className="space-y-1.5">
                  {viewing.competencies.map((c: any, idx: number) => (
                    <li key={idx} className="flex items-center justify-between text-sm rounded-lg border border-stone-100 px-3 py-1.5">
                      <span className="text-stone-700 font-semibold truncate">{c.name ?? `Competency ${idx + 1}`}</span>
                      {c.rating != null && (
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-stone-900">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                          {Number(c.rating).toFixed(1)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {role !== 'EMPLOYEE' && (viewing.salaryIncrement != null || viewing.bonus != null || viewing.promotionRecommended) && (
              <div className="rounded-xl border border-stone-100 bg-stone-50/60 p-3 sm:p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">Outcomes</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <Outcome label="Increment" value={viewing.salaryIncrement != null ? `${viewing.salaryIncrement}%` : '—'} />
                  <Outcome label="Bonus" value={viewing.bonus != null ? fmtCurrency(viewing.bonus) : '—'} />
                  <Outcome label="Promotion" value={viewing.promotionRecommended ? 'Yes' : 'No'} />
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={submitDelete}
        title={deleting ? `Delete review for ${deleting.employee.firstName} ${deleting.employee.lastName}?` : 'Delete review?'}
        description="This permanently removes the review. This action cannot be undone."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponents
// ─────────────────────────────────────────────────────────────────────────────

function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-4 py-3 text-left font-semibold">{children}</th>;
}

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

function DetailBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">{title}</p>
      <p className="text-sm text-stone-700 whitespace-pre-wrap leading-relaxed">{children}</p>
    </div>
  );
}

function DetailList({ title, items, tone }: { title: string; items: string[]; tone: PillTone }) {
  if (!items.length) return <DetailBlock title={title}>—</DetailBlock>;
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">{title}</p>
      <ul className="space-y-1.5">
        {items.map((s, i) => (
          <li key={i}>
            <Pill tone={tone}>{s}</Pill>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Outcome({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white border border-stone-100 px-2 py-1.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">{label}</p>
      <p className="text-sm font-bold font-mono text-stone-900">{value}</p>
    </div>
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
    .map((p) => (p === '360' ? '360°' : p.charAt(0) + p.slice(1).toLowerCase()))
    .join(' ');
}
