'use client';

/**
 * Training — full-stack catalog wired to /api/hrms/training.
 *
 * - Programs grid (live data) with filters & search.
 * - HR can create/edit/delete programs.
 * - Click program → drawer with enrolment list.
 * - Enroll an employee, mark mandatory.
 * - Per-enrollment progress slider, score, certificate URL, rating + feedback.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GraduationCap, Plus, Clock, Star, PlayCircle, Users, BookOpen, CheckCircle2,
  Edit2, Trash2, Loader2, ChevronLeft, ChevronRight, Award, ChevronRight as ChevronArrow,
  Search, X, ChevronDown, Check,
} from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Avatar, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, Toolbar, cx, type PillTone,
} from '@/components/hrms/ui';
import { HrmsRole } from '@/lib/hrms-db';
import {
  api, emitAudit, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, toastSuccess,
  type ApiListResponse, type ApiItemResponse,
} from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type ProgramCategory = 'TECHNICAL' | 'SOFT_SKILLS' | 'COMPLIANCE' | 'LEADERSHIP' | 'ONBOARDING' | 'OTHER';
type ProgramStatus = 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
type DeliveryMode = 'ONLINE' | 'IN_PERSON' | 'BLENDED' | 'SELF_PACED';
type EnrollmentStatus = 'ENROLLED' | 'IN_PROGRESS' | 'COMPLETED' | 'DROPPED' | 'NO_SHOW';

interface ProgramItem {
  id: string;
  title: string;
  description?: string | null;
  category: ProgramCategory;
  deliveryMode: DeliveryMode;
  duration: number;
  provider: string;
  providerName?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  status: ProgramStatus;
  maxParticipants?: number | null;
  costPerEmployee?: number | null;
  objectives: string[];
  prerequisites?: string[] | null;
  materials?: string[] | null;
  _count: { enrollments: number };
  enrollmentStats: { status: string; count: number }[];
  completionRate: number;
}

interface ProgramListResponse extends ApiListResponse<ProgramItem> {
  stats?: {
    total: number;
    totalEnrollments: number;
    completedEnrollments: number;
    avgRating: number;
    overallCompletionRate: string;
    statusBreakdown: { status: string; count: number }[];
    categoryBreakdown: { category: string; count: number }[];
  };
}

interface EnrollmentItem {
  id: string;
  trainingId: string;
  employeeId: string;
  enrolledAt: string;
  mandatory: boolean;
  status: EnrollmentStatus;
  progressPercentage: number;
  completionDate?: string | null;
  assessmentScore?: number | null;
  passed: boolean;
  certificateUrl?: string | null;
  rating?: number | null;
  feedback?: string | null;
  training: { id: string; title: string; category: string; duration: number };
  employee: {
    id: string; firstName: string; lastName: string; employeeCode: string; email: string;
    department?: { id: string; name: string; code: string } | null;
    designation?: { id: string; title: string } | null;
  };
}

interface EnrollmentListResponse extends ApiListResponse<EnrollmentItem> {}

interface LookupEmployee {
  id: string; firstName: string; lastName: string; employeeCode: string;
  department?: { name: string } | null;
}
interface LookupsResp { data: { employees: LookupEmployee[] }; }

const STATUS_TONE: Record<ProgramStatus, PillTone> = {
  DRAFT: 'stone', SCHEDULED: 'sky', ACTIVE: 'violet', COMPLETED: 'emerald', CANCELLED: 'rose',
};

const ENROLL_TONE: Record<EnrollmentStatus, PillTone> = {
  ENROLLED: 'sky', IN_PROGRESS: 'violet', COMPLETED: 'emerald', DROPPED: 'amber', NO_SHOW: 'rose',
};

const CATEGORY_TONE: Record<ProgramCategory, { tone: PillTone; grad: string }> = {
  TECHNICAL:   { tone: 'sky',     grad: 'from-sky-500 to-indigo-600' },
  SOFT_SKILLS: { tone: 'violet',  grad: 'from-violet-500 to-fuchsia-600' },
  COMPLIANCE:  { tone: 'rose',    grad: 'from-pink-500 to-rose-600' },
  LEADERSHIP:  { tone: 'amber',   grad: 'from-amber-500 to-orange-600' },
  ONBOARDING:  { tone: 'emerald', grad: 'from-emerald-500 to-green-600' },
  OTHER:       { tone: 'stone',   grad: 'from-stone-400 to-stone-600' },
};

const PER_PAGE_OPTIONS = [12, 24, 48];

const todayISO = () => new Date().toISOString().slice(0, 10);

interface ProgramDraft {
  title: string; description: string;
  category: ProgramCategory; deliveryMode: DeliveryMode;
  duration: string; provider: string; providerName: string;
  startDate: string; endDate: string;
  maxParticipants: string; costPerEmployee: string;
  objectives: string;
  status: ProgramStatus;
}

const EMPTY_PROGRAM: ProgramDraft = {
  title: '', description: '',
  category: 'TECHNICAL', deliveryMode: 'SELF_PACED',
  duration: '4', provider: 'INTERNAL', providerName: '',
  startDate: '', endDate: '',
  maxParticipants: '', costPerEmployee: '',
  objectives: '',
  status: 'DRAFT',
};

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function TrainingPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  const [items, setItems] = useState<ProgramItem[]>([]);
  const [stats, setStats] = useState<ProgramListResponse['stats'] | null>(null);
  const [employees, setEmployees] = useState<LookupEmployee[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProgramCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProgramStatus>('all');

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(12);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ProgramItem | null>(null);
  const [editDraft, setEditDraft] = useState<ProgramDraft | null>(null);
  const [deleting, setDeleting] = useState<ProgramItem | null>(null);

  const [createDraft, setCreateDraft] = useState<ProgramDraft>(EMPTY_PROGRAM);

  // Drawer for selected program enrollments
  const [openProgram, setOpenProgram] = useState<ProgramItem | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
  const [enrollEmployeeId, setEnrollEmployeeId] = useState('');
  const [enrollMandatory, setEnrollMandatory] = useState(false);

  // Init
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setRole(getActiveRole());
    const cached = getCurrentEmployeeId();
    if (cached) setCurrentUserId(cached);
    else void fetchCurrentEmployee().then((me) => { if (me?.id) setCurrentUserId(me.id); });
    (async () => {
      try {
        const r = await api.get<LookupsResp>('/api/hrms/lookups');
        setEmployees(r.data.employees ?? []);
      } catch (err) {
        toastError('Could not load employees', (err as Error).message);
      }
    })();
  }, []);

  const fetchPrograms = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<ProgramListResponse>('/api/hrms/training', {
        page, limit: perPage,
        category: categoryFilter === 'all' ? undefined : categoryFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: query.trim() || undefined,
        includeStats: 'true',
      });
      setItems(r.data);
      setStats(r.stats ?? null);
      setTotalPages(r.pagination?.totalPages ?? 1);
      setTotal(r.pagination?.total ?? (r.data ?? []).length);
    } catch (err) {
      toastError('Failed to load programs', (err as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, perPage, categoryFilter, statusFilter, query]);

  useEffect(() => { fetchPrograms(); }, [fetchPrograms]);
  useEffect(() => { setPage(1); }, [categoryFilter, statusFilter, query, perPage]);

  const isHR = role === 'HR_ADMIN' || role === 'HR_MANAGER' || role === 'SUPER_ADMIN';

  // Programs CRUD
  function programDraftToBody(d: ProgramDraft) {
    return {
      title: d.title,
      description: d.description || null,
      category: d.category,
      deliveryMode: d.deliveryMode,
      duration: parseFloat(d.duration || '0'),
      provider: d.provider,
      providerName: d.providerName || null,
      startDate: d.startDate || null,
      endDate: d.endDate || null,
      maxParticipants: d.maxParticipants ? parseInt(d.maxParticipants, 10) : null,
      costPerEmployee: d.costPerEmployee ? parseFloat(d.costPerEmployee) : null,
      objectives: d.objectives.split('\n').map((s) => s.trim()).filter(Boolean),
      status: d.status,
    };
  }

  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!createDraft.title) { toastError('Title required'); return; }
    setSaving(true);
    try {
      await api.post<ApiItemResponse<ProgramItem>>('/api/hrms/training', programDraftToBody(createDraft));
      toastSuccess('Program created', createDraft.title);
      emitAudit({ action: 'CREATE', module: 'Training', entityType: 'TrainingProgram', description: `Created program ${createDraft.title}` });
      setCreating(false);
      setCreateDraft(EMPTY_PROGRAM);
      await fetchPrograms();
    } catch (err) {
      toastError('Create failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function openEdit(p: ProgramItem) {
    setEditing(p);
    setEditDraft({
      title: p.title,
      description: p.description ?? '',
      category: p.category,
      deliveryMode: p.deliveryMode,
      duration: String(p.duration),
      provider: p.provider,
      providerName: p.providerName ?? '',
      startDate: p.startDate ? p.startDate.slice(0, 10) : '',
      endDate: p.endDate ? p.endDate.slice(0, 10) : '',
      maxParticipants: p.maxParticipants ? String(p.maxParticipants) : '',
      costPerEmployee: p.costPerEmployee ? String(p.costPerEmployee) : '',
      objectives: (p.objectives ?? []).join('\n'),
      status: p.status,
    });
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !editDraft) return;
    setSaving(true);
    try {
      await api.patch<ApiItemResponse<ProgramItem>>(
        `/api/hrms/training/${editing.id}?type=program`,
        programDraftToBody(editDraft),
      );
      toastSuccess('Program updated', editing.title);
      emitAudit({ action: 'UPDATE', module: 'Training', entityType: 'TrainingProgram', entityId: editing.id, description: `Updated program ${editing.title}` });
      setEditing(null);
      setEditDraft(null);
      await fetchPrograms();
    } catch (err) {
      toastError('Update failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function submitDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/training/${deleting.id}?type=program`);
      toastSuccess('Program removed', deleting.title);
      emitAudit({ action: 'DELETE', module: 'Training', entityType: 'TrainingProgram', entityId: deleting.id, description: `Deleted program ${deleting.title}` });
      setDeleting(null);
      await fetchPrograms();
    } catch (err) {
      toastError('Delete failed', (err as Error).message);
    }
  }

  // Enrollment drawer
  const fetchEnrollments = useCallback(async (program: ProgramItem) => {
    setEnrollmentsLoading(true);
    try {
      const r = await api.get<EnrollmentListResponse>('/api/hrms/training', {
        type: 'enrollments', limit: 100,
      });
      setEnrollments((r.data ?? []).filter((en) => en.trainingId === program.id));
    } catch (err) {
      toastError('Failed to load enrollments', (err as Error).message);
      setEnrollments([]);
    } finally {
      setEnrollmentsLoading(false);
    }
  }, []);

  function openProgramDrawer(p: ProgramItem) {
    setOpenProgram(p);
    setEnrollEmployeeId('');
    setEnrollMandatory(false);
    void fetchEnrollments(p);
  }

  async function submitEnroll() {
    if (!openProgram || !enrollEmployeeId) {
      toastError('Pick an employee');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/hrms/training', {
        type: 'enrollment',
        trainingId: openProgram.id,
        employeeId: enrollEmployeeId,
        mandatory: enrollMandatory,
        enrolledBy: currentUserId,
      });
      toastSuccess('Employee enrolled');
      emitAudit({ action: 'CREATE', module: 'Training', entityType: 'TrainingEnrollment', description: `Enrolled employee in ${openProgram?.title ?? 'program'}` });
      setEnrollEmployeeId('');
      setEnrollMandatory(false);
      await fetchEnrollments(openProgram);
      await fetchPrograms();
    } catch (err) {
      toastError('Enroll failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function patchEnrollment(en: EnrollmentItem, body: Record<string, unknown>) {
    try {
      const r = await api.patch<ApiItemResponse<EnrollmentItem>>(
        `/api/hrms/training/${en.id}?type=enrollment`,
        body,
      );
      setEnrollments((prev) => prev.map((x) => (x.id === en.id ? { ...x, ...r.data } : x)));
    } catch (err) {
      toastError('Update failed', (err as Error).message);
    }
  }

  async function removeEnrollment(en: EnrollmentItem) {
    try {
      await api.delete(`/api/hrms/training/${en.id}?type=enrollment`);
      setEnrollments((prev) => prev.filter((x) => x.id !== en.id));
      toastSuccess('Enrollment removed');
      if (openProgram) void fetchPrograms();
    } catch (err) {
      toastError('Delete failed', (err as Error).message);
    }
  }

  const categories: ProgramCategory[] = ['TECHNICAL', 'SOFT_SKILLS', 'COMPLIANCE', 'LEADERSHIP', 'ONBOARDING', 'OTHER'];
  const statuses: ProgramStatus[] = ['DRAFT', 'SCHEDULED', 'ACTIVE', 'COMPLETED', 'CANCELLED'];

  const paginationPages = useMemo(() => {
    const pages: (number | '…')[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push('…');
      for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
      if (page < totalPages - 2) pages.push('…');
      pages.push(totalPages);
    }
    return pages;
  }, [page, totalPages]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('training.eyebrow')}
        title={t('training.title')}
        description={t('training.description')}
        icon={GraduationCap}
        accent="violet"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Training' }]}
        actions={isHR ? <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Add program</Button> : null}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total programs" value={stats?.total ?? total} icon={BookOpen} accent="violet" />
        <StatCard label="Total enrollments" value={stats?.totalEnrollments ?? 0} icon={Users} accent="sky" />
        <StatCard label="Avg rating" value={(stats?.avgRating ?? 0).toFixed(1)} icon={Star} accent="amber" hint="Out of 5" />
        <StatCard label="Completion rate" value={`${stats?.overallCompletionRate ?? '0'}%`} icon={CheckCircle2} accent="emerald" />
      </div>

      <SectionCard padding="sm">
        <div className="space-y-3">
          <Toolbar query={query} onQueryChange={setQuery} placeholder="Search programs or providers…" />

          {/* Category chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-stone-200">
            <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wide shrink-0 mr-1">Category</span>
            {(['all', ...categories] as const).map((c) => (
              <button
                key={c}
                onClick={() => setCategoryFilter(c as 'all' | ProgramCategory)}
                className={cx(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-150 whitespace-nowrap shrink-0',
                  categoryFilter === c
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300 hover:text-brand-600',
                )}
              >
                {c === 'all' ? 'All categories' : prettyStatus(c)}
              </button>
            ))}
          </div>

          {/* Status chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-stone-200">
            <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wide shrink-0 mr-1">Status</span>
            {(['all', ...statuses] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s as 'all' | ProgramStatus)}
                className={cx(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-150 whitespace-nowrap shrink-0',
                  statusFilter === s
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300 hover:text-brand-600',
                )}
              >
                {s === 'all' ? 'All statuses' : prettyStatus(s)}
              </button>
            ))}
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title={`${total} program${total === 1 ? '' : 's'}`}
        description={loading ? 'Loading…' : `Page ${page} of ${totalPages}`}
        padding="md"
      >
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No programs match"
            description={query || categoryFilter !== 'all' || statusFilter !== 'all'
              ? 'Try clearing filters or widening your search.'
              : 'Add your first training program to get started.'}
            action={isHR ? <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Add program</Button> : undefined}
          />
        ) : (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <AnimatePresence>
                {items.map((p) => (
                  <ProgramCard
                    key={p.id} program={p}
                    isHR={isHR}
                    onOpen={() => openProgramDrawer(p)}
                    onEdit={() => openEdit(p)}
                    onDelete={() => setDeleting(p)}
                  />
                ))}
              </AnimatePresence>
            </div>

            {/* Pagination footer */}
            <div className="mt-5 pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <span>{`${(page - 1) * perPage + 1}–${Math.min(page * perPage, total)} of ${total.toLocaleString()}`}</span>
                <span className="text-stone-300">·</span>
                <label className="flex items-center gap-1 cursor-pointer">
                  <span>Per page</span>
                  <select
                    value={perPage}
                    onChange={(e) => setPerPage(Number(e.target.value))}
                    className="border border-stone-200 rounded-lg px-2 py-1 text-xs font-semibold bg-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 cursor-pointer"
                  >
                    {PER_PAGE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </label>
              </div>
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1 || loading}
                    className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-white hover:border-brand-400 hover:text-brand-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {paginationPages.map((p, idx) =>
                    p === '…' ? (
                      <span key={`e-${idx}`} className="px-2 py-1 text-xs text-stone-400 select-none">…</span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => setPage(p as number)}
                        className={cx(
                          'min-w-[32px] h-8 px-2 rounded-lg text-xs font-semibold border transition-all duration-150',
                          page === p
                            ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20'
                            : 'bg-white text-stone-600 border-stone-200 hover:border-brand-400 hover:text-brand-600',
                        )}
                      >
                        {p}
                      </button>
                    )
                  )}
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages || loading}
                    className="p-1.5 rounded-lg border border-stone-200 text-stone-500 hover:bg-white hover:border-brand-400 hover:text-brand-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </SectionCard>

      {/* Create program */}
      <Modal open={creating} onClose={() => setCreating(false)} title="Add training program"
        icon={Plus} accent="violet" size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitCreate} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating</> : 'Create'}
            </Button>
          </>
        }
      >
        <ProgramForm draft={createDraft} setDraft={setCreateDraft} onSubmit={submitCreate} />
      </Modal>

      {/* Edit program */}
      <Modal open={!!editing} onClose={() => { setEditing(null); setEditDraft(null); }}
        title={editing ? `Edit · ${editing.title}` : 'Edit program'}
        icon={Edit2} accent="violet" size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setEditing(null); setEditDraft(null); }} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitEdit} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving</> : 'Save'}
            </Button>
          </>
        }
      >
        {editDraft && <ProgramForm draft={editDraft} setDraft={setEditDraft as (d: ProgramDraft) => void} onSubmit={submitEdit} />}
      </Modal>

      {/* Program drawer (enrollments) */}
      <Modal open={!!openProgram} onClose={() => setOpenProgram(null)}
        title={openProgram ? openProgram.title : 'Program'}
        description={openProgram ? `${prettyStatus(openProgram.category)} · ${prettyStatus(openProgram.deliveryMode)} · ${openProgram.duration}h` : undefined}
        icon={GraduationCap} accent="violet" size="lg"
        footer={<Button variant="secondary" onClick={() => setOpenProgram(null)}>Close</Button>}
      >
        {openProgram && (
          <div className="space-y-5">
            {openProgram.description && <p className="text-sm text-stone-600">{openProgram.description}</p>}

            {openProgram.objectives.length > 0 && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">Objectives</p>
                <ul className="space-y-1">
                  {openProgram.objectives.map((o, i) => (
                    <li key={i} className="text-sm text-stone-700 flex gap-2">
                      <ChevronArrow className="w-4 h-4 text-violet-500 flex-shrink-0 mt-0.5" />
                      <span>{o}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {isHR && (
              <SectionCard title="Enroll an employee" padding="sm">
                <div className="grid sm:grid-cols-[1fr_auto_auto] gap-2 items-end">
                  <Field label="Employee">
                    <SearchableSelect
                      value={enrollEmployeeId}
                      onChange={setEnrollEmployeeId}
                      options={employees}
                      getKey={(e) => e.id}
                      getLabel={(e) => `${e.firstName} ${e.lastName} · ${e.employeeCode}`}
                      getSearchText={(e) => `${e.firstName} ${e.lastName} ${e.employeeCode} ${e.department?.name ?? ''}`}
                      placeholder="Search & select employee…"
                    />
                  </Field>
                  <label className="inline-flex items-center gap-2 text-sm font-semibold text-stone-700 pb-2">
                    <input type="checkbox" checked={enrollMandatory}
                      onChange={(e) => setEnrollMandatory(e.target.checked)}
                      className="rounded border-stone-300 text-violet-600 focus:ring-violet-500/30" />
                    Mandatory
                  </label>
                  <Button variant="primary" icon={PlayCircle} onClick={submitEnroll} disabled={saving}>Enroll</Button>
                </div>
              </SectionCard>
            )}

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">
                Enrollments {enrollments.length > 0 && `· ${enrollments.length}`}
              </p>
              {enrollmentsLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
                </div>
              ) : enrollments.length === 0 ? (
                <p className="text-sm text-stone-500 text-center py-6">No enrollments yet.</p>
              ) : (
                <ul className="space-y-2">
                  {enrollments.map((en) => (
                    <EnrollmentRow
                      key={en.id} enrollment={en}
                      isHR={isHR}
                      isOwner={en.employeeId === currentUserId}
                      onChange={(body) => patchEnrollment(en, body)}
                      onRemove={() => removeEnrollment(en)}
                    />
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={submitDelete}
        title={deleting ? `Delete program "${deleting.title}"?` : 'Delete program?'}
        description="This permanently removes the program and its enrollments."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function ProgramCard({
  program, isHR, onOpen, onEdit, onDelete,
}: {
  program: ProgramItem;
  isHR: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const tone = CATEGORY_TONE[program.category];
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm hover:shadow-md hover:border-stone-300 transition-all flex flex-col"
    >
      <div className={cx('h-20 bg-gradient-to-br relative', tone.grad)}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.3),transparent)]" />
        <GraduationCap className="absolute right-3 top-3 w-10 h-10 text-white/40" />
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center gap-1.5 flex-wrap mb-2">
          <Pill tone={tone.tone}>{prettyStatus(program.category)}</Pill>
          <Pill tone={STATUS_TONE[program.status]}>{prettyStatus(program.status)}</Pill>
        </div>
        <h3 className="font-bold text-stone-900 leading-tight">{program.title}</h3>
        <p className="text-[11px] text-stone-500 mt-0.5 truncate">
          by {program.providerName ?? prettyStatus(program.provider)}
        </p>
        <div className="mt-3 flex items-center gap-3 text-[11px] text-stone-500 flex-wrap">
          <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {program.duration}h</span>
          <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {program._count.enrollments}</span>
          <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> {program.completionRate}%</span>
        </div>
        <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
          <span className="text-[11px] text-stone-500 truncate shrink">{prettyStatus(program.deliveryMode)}</span>
          <div className="flex items-center gap-0.5 shrink-0">
            <Button variant="ghost" size="sm" icon={PlayCircle} onClick={onOpen}>Open</Button>
            {isHR && (
              <button
                onClick={onEdit}
                title="Edit"
                className="p-1.5 rounded-lg text-stone-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            )}
            {isHR && (
              <button
                onClick={onDelete}
                title="Delete"
                className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}

function ProgramForm({ draft, setDraft, onSubmit }: { draft: ProgramDraft; setDraft: (d: ProgramDraft) => void; onSubmit: (e: React.FormEvent) => void }) {
  const categories: ProgramCategory[] = ['TECHNICAL', 'SOFT_SKILLS', 'COMPLIANCE', 'LEADERSHIP', 'ONBOARDING', 'OTHER'];
  const statuses: ProgramStatus[] = ['DRAFT', 'SCHEDULED', 'ACTIVE', 'COMPLETED', 'CANCELLED'];
  const modes: DeliveryMode[] = ['ONLINE', 'IN_PERSON', 'BLENDED', 'SELF_PACED'];

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="Title" required>
        <input value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          className={inputClass} placeholder="e.g. Advanced TypeScript" required />
      </Field>
      <Field label="Description">
        <textarea rows={2} value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          className={inputClass} />
      </Field>
      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Category">
          <SearchableSelect<string>
            value={draft.category}
            onChange={(v) => setDraft({ ...draft, category: v as ProgramCategory })}
            options={categories}
            getKey={(c) => c}
            getLabel={(c) => prettyStatus(c)}
            getSearchText={(c) => prettyStatus(c)}
            placeholder="Select category…"
          />
        </Field>
        <Field label="Delivery">
          <SearchableSelect<string>
            value={draft.deliveryMode}
            onChange={(v) => setDraft({ ...draft, deliveryMode: v as DeliveryMode })}
            options={modes}
            getKey={(m) => m}
            getLabel={(m) => prettyStatus(m)}
            getSearchText={(m) => prettyStatus(m)}
            placeholder="Select delivery…"
          />
        </Field>
        <Field label="Status">
          <SearchableSelect<string>
            value={draft.status}
            onChange={(v) => setDraft({ ...draft, status: v as ProgramStatus })}
            options={statuses}
            getKey={(s) => s}
            getLabel={(s) => prettyStatus(s)}
            getSearchText={(s) => prettyStatus(s)}
            placeholder="Select status…"
          />
        </Field>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Duration (hours)" required>
          <input type="number" min="0" step="0.5" value={draft.duration}
            onChange={(e) => setDraft({ ...draft, duration: e.target.value })} className={inputClass} required />
        </Field>
        <Field label="Provider">
          <SearchableSelect<string>
            value={draft.provider}
            onChange={(v) => setDraft({ ...draft, provider: v })}
            options={['INTERNAL', 'EXTERNAL']}
            getKey={(p) => p}
            getLabel={(p) => prettyStatus(p)}
            getSearchText={(p) => prettyStatus(p)}
            placeholder="Select provider…"
          />
        </Field>
        <Field label="Provider name">
          <input value={draft.providerName}
            onChange={(e) => setDraft({ ...draft, providerName: e.target.value })}
            className={inputClass} placeholder="e.g. Reforge" />
        </Field>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Start date"><input type="date" value={draft.startDate}
          onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} className={inputClass} /></Field>
        <Field label="End date"><input type="date" value={draft.endDate}
          onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} className={inputClass} /></Field>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Max participants">
          <input type="number" min="0" value={draft.maxParticipants}
            onChange={(e) => setDraft({ ...draft, maxParticipants: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Cost per employee (₹)">
          <input type="number" min="0" step="0.01" value={draft.costPerEmployee}
            onChange={(e) => setDraft({ ...draft, costPerEmployee: e.target.value })} className={inputClass} />
        </Field>
      </div>
      <Field label="Objectives" hint="One per line">
        <textarea rows={3} value={draft.objectives}
          onChange={(e) => setDraft({ ...draft, objectives: e.target.value })}
          className={inputClass}
          placeholder={'Master generics & utility types\nApply patterns in real codebases\nWrite type-safe APIs'} />
      </Field>
    </form>
  );
}

function EnrollmentRow({
  enrollment, isHR, isOwner, onChange, onRemove,
}: {
  enrollment: EnrollmentItem;
  isHR: boolean;
  isOwner: boolean;
  onChange: (body: Record<string, unknown>) => void;
  onRemove: () => void;
}) {
  const [pct, setPct]         = useState(enrollment.progressPercentage);
  const [score, setScore]     = useState(enrollment.assessmentScore ?? '');
  const [cert, setCert]       = useState(enrollment.certificateUrl ?? '');
  const [rating, setRating]   = useState(enrollment.rating ?? '');
  const [feedback, setFeedback] = useState(enrollment.feedback ?? '');
  const [enrolStatus, setEnrolStatus] = useState<EnrollmentStatus>(enrollment.status);

  const canEditProgress = isHR || isOwner;
  const canEditScore    = isHR;
  const canEditFeedback = isOwner;

  const enrollStatuses: EnrollmentStatus[] = ['ENROLLED', 'IN_PROGRESS', 'COMPLETED', 'DROPPED', 'NO_SHOW'];

  return (
    <li className="rounded-xl border border-stone-200 bg-stone-50/40 px-4 py-3 space-y-3">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Avatar name={`${enrollment.employee.firstName} ${enrollment.employee.lastName}`} size={36} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <p className="font-semibold text-stone-900 text-sm">
              {enrollment.employee.firstName} {enrollment.employee.lastName}
            </p>
            <Pill tone={ENROLL_TONE[enrolStatus]}>{prettyStatus(enrolStatus)}</Pill>
            {enrollment.mandatory && <Pill tone="rose">Mandatory</Pill>}
            {enrollment.passed && <Pill tone="emerald" icon={Award}>Passed</Pill>}
          </div>
          <p className="text-[11px] text-stone-400 mt-0.5">
            {enrollment.employee.employeeCode} · enrolled {new Date(enrollment.enrolledAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })}
          </p>
        </div>
        {(isHR || isOwner) && (
          <button
            onClick={onRemove}
            title="Remove enrollment"
            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Progress slider */}
      <div>
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="font-semibold text-stone-600">Progress</span>
          <span className="font-mono font-bold text-stone-900 tabular-nums">{Math.round(pct)}%</span>
        </div>
        <input type="range" min={0} max={100} step={1}
          value={pct}
          onChange={(e) => setPct(parseInt(e.target.value, 10))}
          onMouseUp={() => canEditProgress && pct !== enrollment.progressPercentage && onChange({ progressPercentage: pct })}
          onTouchEnd={() => canEditProgress && pct !== enrollment.progressPercentage && onChange({ progressPercentage: pct })}
          className="w-full accent-violet-600"
          disabled={!canEditProgress}
        />
      </div>

      {/* Score · Status · Rating */}
      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Score (0–100)">
          <input type="number" min="0" max="100" step="0.5"
            value={score} onChange={(e) => setScore(e.target.value)}
            onBlur={() => canEditScore && onChange({ assessmentScore: score === '' ? null : parseFloat(String(score)), passed: score !== '' && parseFloat(String(score)) >= 60 })}
            className={inputClass}
            disabled={!canEditScore}
            placeholder="—" />
        </Field>
        <Field label="Status">
          <SearchableSelect<string>
            value={enrolStatus}
            onChange={(v) => {
              setEnrolStatus(v as EnrollmentStatus);
              if (isHR) onChange({ status: v });
            }}
            options={enrollStatuses}
            getKey={(s) => s}
            getLabel={(s) => prettyStatus(s)}
            getSearchText={(s) => prettyStatus(s)}
            placeholder="Status…"
            disabled={!isHR}
          />
        </Field>
        <Field label="Rating (1–5)">
          <input type="number" min="1" max="5" step="0.5"
            value={rating} onChange={(e) => setRating(e.target.value)}
            onBlur={() => canEditFeedback && onChange({ rating: rating === '' ? null : parseFloat(String(rating)) })}
            className={inputClass}
            disabled={!canEditFeedback}
            placeholder="—" />
        </Field>
      </div>

      {/* Certificate URL */}
      <Field label="Certificate URL">
        <input value={cert} onChange={(e) => setCert(e.target.value)}
          onBlur={() => canEditScore && cert !== (enrollment.certificateUrl ?? '') && onChange({ certificateUrl: cert || null, certificateIssuedAt: cert ? new Date().toISOString() : null })}
          className={inputClass}
          disabled={!canEditScore}
          placeholder="https://…" />
      </Field>

      {/* Feedback (owner only) */}
      {canEditFeedback && (
        <Field label="Your feedback">
          <textarea rows={2} value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            onBlur={() => feedback !== (enrollment.feedback ?? '') && onChange({ feedback })}
            className={inputClass}
            placeholder="What did you think of this program?" />
        </Field>
      )}
    </li>
  );
}

function SearchableSelect<T>({
  value, onChange, options, getKey, getLabel, getSearchText, placeholder = 'Select…', disabled = false,
}: {
  value: string;
  onChange: (v: string) => void;
  options: T[];
  getKey: (o: T) => string;
  getLabel: (o: T) => string;
  getSearchText: (o: T) => string;
  placeholder?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) { setOpen(false); setQ(''); }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const filtered = useMemo(() => {
    if (!q.trim()) return options;
    const needle = q.toLowerCase();
    return options.filter((o) => getSearchText(o).toLowerCase().includes(needle));
  }, [options, q, getSearchText]);

  const selected = options.find((o) => getKey(o) === value);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={cx(
          'w-full inline-flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border bg-white text-sm font-medium text-left transition-colors',
          'border-stone-200 hover:border-stone-300 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15',
          disabled && 'opacity-50 cursor-not-allowed',
        )}
      >
        <span className={cx('truncate', !selected && 'text-stone-400')}>
          {selected ? getLabel(selected) : placeholder}
        </span>
        <ChevronDown className={cx('w-4 h-4 text-stone-400 transition-transform shrink-0', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute left-0 right-0 mt-1 z-50 bg-white border border-stone-200 rounded-xl shadow-lg max-h-72 overflow-hidden flex flex-col"
          >
            <div className="relative p-2 border-b border-stone-100 shrink-0">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Type to search…"
                className="w-full pl-8 pr-2 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-brand-500"
              />
            </div>
            <ul className="overflow-y-auto py-1">
              {filtered.length === 0 ? (
                <li className="px-3 py-3 text-xs text-stone-400 text-center">No matches</li>
              ) : filtered.map((o) => {
                const key = getKey(o);
                const isSel = key === value;
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => { onChange(key); setOpen(false); setQ(''); }}
                      className={cx(
                        'w-full text-left px-3 py-2 text-sm flex items-center justify-between gap-2 transition-colors',
                        isSel ? 'bg-brand-50 text-brand-700 font-semibold' : 'text-stone-700 hover:bg-stone-50',
                      )}
                    >
                      <span className="truncate">{getLabel(o)}</span>
                      {isSel && <Check className="w-4 h-4 shrink-0 text-brand-600" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function prettyStatus(s: string) {
  return s.split('_').map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(' ');
}
