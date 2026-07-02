'use client';

/**
 * Onboarding — full-stack joiner pipeline wired to /api/hrms/onboarding.
 *
 * Features:
 *  - Real-time list, role-scoped (HR sees all, manager sees team, employee self).
 *  - Status filter chips, search.
 *  - Add onboarding modal (HR-only) with default checklist preset.
 *  - Click joiner → drawer with editable checklist (toggle PENDING / IN_PROGRESS / COMPLETED).
 *  - Server auto-recomputes progress on every checklist save.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Plus, ChevronLeft, ChevronRight, CheckCircle2, Clock4, AlertCircle, Circle,
  User, Users, Laptop, Briefcase, Wallet, Calendar, Edit2, Trash2,
  Loader2, X, ListChecks, FileText, Search,
} from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Avatar, Modal, Field,
  inputClass, ConfirmDialog, EmptyState, Skeleton, Combobox, cx, type PillTone,
} from '@/components/hrms/ui';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import {
  api, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, toastSuccess,
  type ApiListResponse, type ApiItemResponse,
} from '@/lib/hrms-api';
import { useDragScroll } from '@/hooks/useDragScroll';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type OnboardingStatus =
  | 'NOT_STARTED' | 'DOCUMENTS_PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE';

type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

interface ChecklistTask {
  id: string;
  category: string;
  title: string;
  status: TaskStatus;
  assignedTo: string;
  attachmentRequired?: boolean;
  notes?: string;
}

interface OnboardingItem {
  id: string;
  employeeId: string;
  status: OnboardingStatus;
  checklist: ChecklistTask[];
  startDate: string;
  targetCompletionDate: string;
  actualCompletionDate?: string | null;
  hrPartnerId: string;
  buddyId?: string | null;
  orientationScheduled: boolean;
  orientationDate?: string | null;
  orientationCompleted: boolean;
  completedTasks: number;
  totalTasks: number;
  progressPercentage: number;
  notes?: string | null;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    dateOfJoining: string;
    workLocation?: string;
    department?: { id: string; name: string; code: string } | null;
    designation?: { id: string; title: string; level: number } | null;
    manager?: { id: string; firstName: string; lastName: string; employeeCode: string } | null;
  };
}

interface OnboardingListResponse extends ApiListResponse<OnboardingItem> {
  stats?: {
    total: number;
    avgProgress: number;
    completed: number;
    inFlight: number;
    overdue: number;
    statusBreakdown: { status: string; count: number }[];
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

interface LookupsResp { data: { employees: LookupEmployee[]; managers: LookupEmployee[] }; }

const STATUS_TONE: Record<OnboardingStatus, PillTone> = {
  NOT_STARTED: 'stone',
  DOCUMENTS_PENDING: 'amber',
  IN_PROGRESS: 'sky',
  COMPLETED: 'emerald',
  OVERDUE: 'rose',
};

const TASK_TONE: Record<TaskStatus, PillTone> = {
  PENDING: 'stone',
  IN_PROGRESS: 'sky',
  COMPLETED: 'emerald',
};

const PAGE_SIZE = 20;

const todayISO = () => new Date().toISOString().slice(0, 10);
const futureISO = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const DEFAULT_CHECKLIST: ChecklistTask[] = [
  { id: '1', category: 'DOCUMENTS', title: 'Submit ID proof & address proof', status: 'PENDING', assignedTo: 'Joiner', attachmentRequired: true },
  { id: '2', category: 'DOCUMENTS', title: 'Sign offer letter & NDA', status: 'PENDING', assignedTo: 'Joiner', attachmentRequired: true },
  { id: '3', category: 'IT_SETUP', title: 'Laptop & accessories provisioning', status: 'PENDING', assignedTo: 'IT Team' },
  { id: '4', category: 'IT_SETUP', title: 'Email, Slack & SSO setup', status: 'PENDING', assignedTo: 'IT Team' },
  { id: '5', category: 'HR_FORMALITIES', title: 'Bank & PF nomination forms', status: 'PENDING', assignedTo: 'HR', attachmentRequired: true },
  { id: '6', category: 'HR_FORMALITIES', title: 'Insurance enrollment', status: 'PENDING', assignedTo: 'HR' },
  { id: '7', category: 'TRAINING', title: 'Attend HR orientation', status: 'PENDING', assignedTo: 'Joiner' },
  { id: '8', category: 'TRAINING', title: 'Complete mandatory compliance modules', status: 'PENDING', assignedTo: 'Joiner' },
  { id: '9', category: 'INTRODUCTION', title: 'Meet buddy & manager 1:1', status: 'PENDING', assignedTo: 'Manager' },
  { id: '10', category: 'INTRODUCTION', title: 'Team intro & first project briefing', status: 'PENDING', assignedTo: 'Manager' },
];

interface CreateDraft {
  employeeId: string;
  startDate: string;
  targetCompletionDate: string;
  hrPartnerId: string;
  buddyId: string;
  status: OnboardingStatus;
  notes: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  const [items, setItems] = useState<OnboardingItem[]>([]);
  const [stats, setStats] = useState<OnboardingListResponse['stats'] | null>(null);
  const [employees, setEmployees] = useState<LookupEmployee[]>([]);
  const [managers, setManagers] = useState<LookupEmployee[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OnboardingStatus>('all');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<OnboardingItem | null>(null);
  const [editChecklist, setEditChecklist] = useState<ChecklistTask[]>([]);
  const [editNotes, setEditNotes] = useState('');
  const [deleting, setDeleting] = useState<OnboardingItem | null>(null);
  const filterScrollRef = useDragScroll<HTMLDivElement>();

  const [createDraft, setCreateDraft] = useState<CreateDraft>({
    employeeId: '',
    startDate: todayISO(),
    targetCompletionDate: futureISO(30),
    hrPartnerId: '',
    buddyId: '',
    status: 'IN_PROGRESS',
    notes: '',
  });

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
        setManagers(r.data.managers ?? []);
      } catch (err) {
        toastError('Could not load employees', (err as Error).message);
      }
    })();
  }, []);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<OnboardingListResponse>('/api/hrms/onboarding', {
        page, limit: PAGE_SIZE, currentUserId,
        status: statusFilter === 'all' ? undefined : statusFilter,
        includeStats: 'true',
        search: query.trim() || undefined,
      });
      setItems(r.data);
      setStats(r.stats ?? null);
      setTotalPages(r.pagination?.totalPages ?? 1);
      setTotal(r.pagination?.total ?? (r.data ?? []).length);
    } catch (err) {
      toastError('Failed to load onboarding', (err as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, currentUserId, statusFilter, query]);

  useEffect(() => { fetchList(); }, [fetchList]);
  useEffect(() => { setPage(1); }, [statusFilter, query]);

  // `isHR` mirrors the original semantic — anyone allowed to create / edit /
  // delete onboarding records (i.e. holds MANAGE_ONBOARDING). This keeps the
  // CTA gating in lock-step with `HRMS_ROLE_PERMISSIONS` rather than
  // hard-coding role names that can drift.
  const isHR = hasHrmsPermission(role, 'MANAGE_ONBOARDING');

  const upcomingOrientations = useMemo(() =>
    isHR
      ? items
          .filter((o) => {
            if (!o.orientationScheduled || !o.orientationDate) return false;
            const d = Math.ceil((new Date(o.orientationDate).getTime() - Date.now()) / 86400000);
            return d >= 0 && d <= 14;
          })
          .sort((a, b) => new Date(a.orientationDate!).getTime() - new Date(b.orientationDate!).getTime())
      : [],
    [items, isHR]
  );

  // Create
  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!createDraft.employeeId || !createDraft.hrPartnerId) {
      toastError('Missing fields', 'Pick a joiner and an HR partner');
      return;
    }
    setSaving(true);
    try {
      await api.post<ApiItemResponse<OnboardingItem>>('/api/hrms/onboarding', {
        employeeId: createDraft.employeeId,
        startDate: createDraft.startDate,
        targetCompletionDate: createDraft.targetCompletionDate,
        hrPartnerId: createDraft.hrPartnerId,
        buddyId: createDraft.buddyId || null,
        status: createDraft.status,
        notes: createDraft.notes || null,
        checklist: DEFAULT_CHECKLIST,
        orientationScheduled: false,
        orientationCompleted: false,
      });
      toastSuccess('Onboarding created');
      setCreating(false);
      setCreateDraft({
        employeeId: '', startDate: todayISO(), targetCompletionDate: futureISO(30),
        hrPartnerId: '', buddyId: '', status: 'IN_PROGRESS', notes: '',
      });
      await fetchList();
    } catch (err) {
      toastError('Create failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  // Open editor
  function openEditor(o: OnboardingItem) {
    setEditing(o);
    setEditChecklist((o.checklist ?? []).map((t) => ({ ...t })));
    setEditNotes(o.notes ?? '');
  }

  function setTask(idx: number, patch: Partial<ChecklistTask>) {
    setEditChecklist((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  }

  function removeTask(idx: number) {
    setEditChecklist((prev) => prev.filter((_, i) => i !== idx));
  }

  function addTask() {
    setEditChecklist((prev) => [
      ...prev,
      { id: `n${prev.length + 1}`, category: 'OTHER', title: '', status: 'PENDING', assignedTo: 'HR' },
    ]);
  }

  async function saveEditor() {
    if (!editing) return;
    setSaving(true);
    try {
      const url = `/api/hrms/onboarding/${editing.id}`;
      await api.patch<ApiItemResponse<OnboardingItem>>(url, {
        checklist: editChecklist,
        notes: editNotes,
      });
      toastSuccess('Onboarding saved', `${editing.employee.firstName} ${editing.employee.lastName}`);
      setEditing(null);
      await fetchList();
    } catch (err) {
      toastError('Save failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function submitDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/onboarding/${deleting.id}`);
      toastSuccess('Onboarding removed');
      setDeleting(null);
      await fetchList();
    } catch (err) {
      toastError('Delete failed', (err as Error).message);
    }
  }

  const filterStatuses: OnboardingStatus[] = ['NOT_STARTED', 'DOCUMENTS_PENDING', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE'];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('onboarding.eyebrow')}
        title={t('onboarding.title')}
        description={t('onboarding.description')}
        icon={Sparkles}
        accent="emerald"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Onboarding' }]}
        actions={
          isHR ? (
            <Button variant="primary" size="md" icon={Plus} onClick={() => setCreating(true)}>
              New onboarding
            </Button>
          ) : null
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Tracked" value={stats?.total ?? total} icon={Users} accent="emerald" hint="Across visible scope" />
        <StatCard label="Avg progress" value={`${Math.round(stats?.avgProgress ?? 0)}%`} icon={ListChecks} accent="sky" />
        <StatCard label="Completed" value={stats?.completed ?? 0} icon={CheckCircle2} accent="brand" />
        <StatCard label="Overdue" value={stats?.overdue ?? 0} icon={AlertCircle} accent={(stats?.overdue ?? 0) > 0 ? 'rose' : 'stone'} />
      </div>

      <SectionCard padding="sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, code or department…"
              className={cx(inputClass, 'pl-9')}
            />
          </div>
          <div
            ref={filterScrollRef}
            className="flex flex-nowrap gap-1 overflow-x-auto -mx-1 px-1 scrollbar-hide cursor-grab active:cursor-grabbing"
          >
            <FilterChip active={statusFilter === 'all'} onClick={() => setStatusFilter('all')}>All</FilterChip>
            {filterStatuses.map((s) => (
              <FilterChip key={s} active={statusFilter === s} onClick={() => setStatusFilter(s)}>
                {prettyStatus(s)}
              </FilterChip>
            ))}
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title={`${total} joiner${total === 1 ? '' : 's'}`}
        description={loading ? 'Loading…' : `Showing page ${page} of ${totalPages}`}
        padding="md"
        actions={
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" icon={ChevronLeft} disabled={page === 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</Button>
            <Button variant="ghost" size="sm" iconRight={ChevronRight} disabled={page >= totalPages || loading} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</Button>
          </div>
        }
      >
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No joiners yet"
            description="Create your first onboarding plan to get started."
            action={isHR ? <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>New onboarding</Button> : undefined}
          />
        ) : (
          <ul className="grid gap-3 sm:gap-4">
            <AnimatePresence>
              {items.map((o) => <JoinerCard key={o.id} item={o} onOpen={() => openEditor(o)} onDelete={isHR ? () => setDeleting(o) : undefined} />)}
            </AnimatePresence>
          </ul>
        )}
      </SectionCard>

      {/* Upcoming orientations — HR only, next 14 days */}
      {upcomingOrientations.length > 0 && (
        <SectionCard
          title="Upcoming orientations"
          description="Joiners with a scheduled orientation in the next 14 days"
          actions={<Pill tone="sky" icon={Calendar}>{upcomingOrientations.length} scheduled</Pill>}
        >
          <ul className="space-y-2">
            {upcomingOrientations.map((o) => {
              const name = `${o.employee.firstName} ${o.employee.lastName}`;
              const dLeft = Math.ceil((new Date(o.orientationDate!).getTime() - Date.now()) / 86400000);
              return (
                <li
                  key={o.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-sky-200/60 bg-sky-50/60 backdrop-blur-sm hover:shadow-sm transition-all cursor-pointer"
                  onClick={() => openEditor(o)}
                >
                  <Avatar name={name} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-stone-900 truncate">{name}</p>
                    <p className="text-[11px] text-stone-500 truncate">
                      {o.employee.designation?.title ?? ''} · {o.employee.department?.name ?? ''}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
                    <Pill tone="sky">
                      {new Date(o.orientationDate!).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </Pill>
                    <span className="text-[10px] text-stone-400">in {dLeft}d</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </SectionCard>
      )}

      {/* Create modal */}
      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="New onboarding"
        description="Spin up a default 10-step checklist for a joiner. You can edit each task afterwards."
        icon={Plus}
        accent="emerald"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitCreate} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating</> : 'Create'}
            </Button>
          </>
        }
      >
        <form onSubmit={submitCreate} className="space-y-4">
          <Field label="Joiner" required>
            <Combobox
              value={createDraft.employeeId}
              onChange={(v) => setCreateDraft({ ...createDraft, employeeId: v })}
              options={employees.map((emp) => ({
                value: emp.id,
                label: `${emp.firstName} ${emp.lastName}`,
                description: `${emp.employeeCode}${emp.department ? ' · ' + emp.department.name : ''}`,
              }))}
              placeholder="Search employee…"
            />
          </Field>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="HR partner" required>
              <Combobox
                value={createDraft.hrPartnerId}
                onChange={(v) => setCreateDraft({ ...createDraft, hrPartnerId: v })}
                options={managers.map((m) => ({
                  value: m.id,
                  label: `${m.firstName} ${m.lastName}`,
                  description: m.employeeCode,
                }))}
                placeholder="Search HR partner…"
              />
            </Field>
            <Field label="Buddy">
              <Combobox
                value={createDraft.buddyId ?? ''}
                onChange={(v) => setCreateDraft({ ...createDraft, buddyId: v })}
                options={[
                  { value: '', label: 'No buddy' },
                  ...employees.map((emp) => ({
                    value: emp.id,
                    label: `${emp.firstName} ${emp.lastName}`,
                    description: emp.employeeCode,
                  })),
                ]}
                placeholder="Search buddy…"
              />
            </Field>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Start date" required>
              <input type="date" value={createDraft.startDate}
                onChange={(e) => setCreateDraft({ ...createDraft, startDate: e.target.value })}
                className={inputClass} required />
            </Field>
            <Field label="Target completion" required>
              <input type="date" value={createDraft.targetCompletionDate}
                onChange={(e) => setCreateDraft({ ...createDraft, targetCompletionDate: e.target.value })}
                className={inputClass} required />
            </Field>
            <Field label="Status">
              <Combobox
                value={createDraft.status}
                onChange={(v) => setCreateDraft({ ...createDraft, status: (v || 'IN_PROGRESS') as OnboardingStatus })}
                options={filterStatuses.map((s) => ({ value: s, label: prettyStatus(s) }))}
                ariaLabel="Select onboarding status"
              />
            </Field>
          </div>
          <Field label="Notes">
            <textarea
              rows={3}
              value={createDraft.notes}
              onChange={(e) => setCreateDraft({ ...createDraft, notes: e.target.value })}
              className={cx(inputClass, 'resize-none min-h-[80px]')}
              placeholder="Anything HR or the joiner should know about this plan…"
            />
          </Field>
        </form>
      </Modal>

      {/* Edit modal (checklist editor) */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing ? `${editing.employee.firstName} ${editing.employee.lastName}` : 'Onboarding'}
        description={editing ? `${editing.employee.designation?.title ?? ''} · ${editing.employee.department?.name ?? ''}` : undefined}
        icon={Edit2}
        accent="emerald"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={saving}>Close</Button>
            {(isHR || (editing && editing.employeeId === currentUserId)) && (
              <Button variant="primary" onClick={saveEditor} disabled={saving}>
                {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving</> : 'Save changes'}
              </Button>
            )}
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <SummaryTile label="Status" value={prettyStatus(editing.status)} tone={STATUS_TONE[editing.status]} />
              <SummaryTile label="Progress" value={`${Math.round(editing.progressPercentage)}%`} tone="sky" />
              <SummaryTile label="Start" value={new Date(editing.startDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} tone="stone" />
              <SummaryTile label="Target" value={new Date(editing.targetCompletionDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} tone="stone" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Checklist</p>
                {isHR && <Button size="sm" variant="ghost" icon={Plus} onClick={addTask}>Add task</Button>}
              </div>
              <ul className="space-y-2">
                {editChecklist.map((t, idx) => (
                  <li key={t.id ?? idx} className="rounded-xl border border-stone-200/50 bg-white/80 backdrop-blur-sm px-3 py-2.5 transition-all hover:shadow-sm">
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 mt-1">
                        {t.status === 'COMPLETED' ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> :
                         t.status === 'IN_PROGRESS' ? <Clock4 className="w-4 h-4 text-sky-500" /> :
                         <Circle className="w-4 h-4 text-stone-300" />}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <input
                          value={t.title}
                          onChange={(e) => setTask(idx, { title: e.target.value })}
                          disabled={!isHR}
                          className={cx(
                            'w-full bg-transparent text-sm font-semibold text-stone-900 outline-none',
                            t.status === 'COMPLETED' && 'line-through text-stone-500',
                          )}
                          placeholder="Task title"
                        />
                        <div className="flex items-center flex-wrap gap-1.5">
                          {isHR ? (
                            <input
                              value={t.category}
                              onChange={(e) => setTask(idx, { category: e.target.value })}
                              className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border border-stone-200 bg-white"
                            />
                          ) : (
                            <Pill tone="violet">{t.category}</Pill>
                          )}
                          {isHR ? (
                            <input
                              value={t.assignedTo}
                              onChange={(e) => setTask(idx, { assignedTo: e.target.value })}
                              className="text-[11px] px-2 py-0.5 rounded border border-stone-200 bg-white"
                              placeholder="Assignee"
                            />
                          ) : (
                            <Pill tone="stone">{t.assignedTo}</Pill>
                          )}
                          <div className="flex items-center flex-wrap gap-1">
                            {(['PENDING', 'IN_PROGRESS', 'COMPLETED'] as TaskStatus[]).map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => setTask(idx, { status: s })}
                                className={cx(
                                  'px-2 py-0.5 text-[10px] font-bold rounded-full border transition-all whitespace-nowrap',
                                  t.status === s
                                    ? s === 'COMPLETED' ? 'bg-emerald-500 text-white border-emerald-500'
                                      : s === 'IN_PROGRESS' ? 'bg-sky-500 text-white border-sky-500'
                                      : 'bg-stone-500 text-white border-stone-500'
                                    : 'bg-white text-stone-500 border-stone-200 hover:border-stone-300 hover:bg-stone-50',
                                )}
                              >
                                {prettyStatus(s)}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                      {isHR && (
                        <button
                          type="button"
                          onClick={() => removeTask(idx)}
                          className="p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                          aria-label="Remove task"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              {editChecklist.length === 0 && (
                <p className="text-sm text-stone-500 text-center py-4">No tasks yet. {isHR && 'Click "Add task" to start.'}</p>
              )}
            </div>

            <Field label="Notes">
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className={cx(inputClass, 'resize-none min-h-[80px]')}
                placeholder="Internal notes…"
              />
            </Field>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={submitDelete}
        title={deleting ? `Delete onboarding for ${deleting.employee.firstName} ${deleting.employee.lastName}?` : 'Delete onboarding?'}
        description="This permanently removes the joiner's onboarding record and checklist."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function JoinerCard({ item, onOpen, onDelete }: { item: OnboardingItem; onOpen: () => void; onDelete?: () => void }) {
  const name = `${item.employee.firstName} ${item.employee.lastName}`;
  const dept = item.employee.department?.name ?? '';
  const designation = item.employee.designation?.title ?? '';
  const today = new Date();
  const target = new Date(item.targetCompletionDate);
  const daysLeft = Math.ceil((target.getTime() - today.getTime()) / 86400000);
  const dueLabel = item.status === 'COMPLETED' ? 'Completed' : daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : daysLeft === 0 ? 'Due today' : `${daysLeft}d left`;
  const dueTone: PillTone = item.status === 'COMPLETED' ? 'emerald' : daysLeft < 0 ? 'rose' : daysLeft <= 3 ? 'amber' : 'stone';

  return (
    <motion.li layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      onClick={onOpen}
      className="group rounded-2xl border border-stone-200/50 bg-white/80 backdrop-blur-sm shadow-sm p-4 sm:p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
    >
      <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
        <Avatar name={name} size={36} />
        <div className="flex-1 min-w-0 w-full">
          <div className="flex flex-col gap-2">
            <div>
              <h3 className="font-bold text-stone-900">{name}</h3>
              <p className="text-[11px] text-stone-500">{designation} · {dept} · {item.employee.employeeCode}</p>
            </div>
            <div className="flex items-center flex-wrap gap-1.5">
              <Pill tone={STATUS_TONE[item.status]}>{prettyStatus(item.status)}</Pill>
              <Pill tone={dueTone}>{dueLabel}</Pill>
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="font-semibold text-stone-500 uppercase tracking-wider">
                {item.completedTasks} / {item.totalTasks} tasks
              </span>
              <span className="font-mono font-bold text-stone-900">{Math.round(item.progressPercentage)}%</span>
            </div>
            <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${item.progressPercentage}%` }}
                transition={{ duration: 0.6 }}
                className={cx(
                  'h-full rounded-full',
                  item.status === 'COMPLETED' ? 'bg-gradient-to-r from-brand-500 to-teal-600' :
                  item.status === 'OVERDUE' ? 'bg-gradient-to-r from-rose-500 to-pink-600' :
                  'bg-gradient-to-r from-emerald-500 to-sky-500',
                )}
              />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-end">
            {onDelete && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className="p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                aria-label="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.li>
  );
}

function SummaryTile({ label, value, tone }: { label: string; value: string; tone: PillTone }) {
  return (
    <div className="rounded-lg border border-stone-200/50 bg-stone-50/60 backdrop-blur-sm px-3 py-2">
      <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">{label}</p>
      <div className="mt-0.5"><Pill tone={tone}>{value}</Pill></div>
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'px-3 py-1.5 text-xs font-semibold rounded-lg border transition whitespace-nowrap',
        active ? 'bg-brand-600 text-white border-brand-600'
               : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50 hover:border-stone-300',
      )}
    >
      {children}
    </button>
  );
}

function prettyStatus(s: string) {
  return s.split('_').map((p) => p.charAt(0) + p.slice(1).toLowerCase()).join(' ');
}
