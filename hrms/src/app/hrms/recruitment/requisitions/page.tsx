'use client';

/**
 * Requisitions — full CRUD list, wired to /api/hrms/recruitment/requisitions.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Plus, Edit2, Trash2, Download, Search, Briefcase, MapPin,
  Users, Clock, AlertTriangle, Loader2, ChevronLeft, ChevronRight, RefreshCw,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Toolbar, Pill, Button, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, StatCard, Combobox, cx, type PillTone,
} from '@/components/hrms/ui';
import { Pagination } from '@/components/hrms/Pagination';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { api, emitAudit, getActiveRole, toastError, toastSuccess } from '@/lib/hrms-api';
import { fmtCompact } from '@/lib/hrms-format';
import { useSavedState } from '@/hooks/useSavedFilter';
import { ChipRow, chipClass } from '@/components/hrms/ChipRow';
import { useLocale } from '@/components/providers/LocaleProvider';

type RequisitionStatus = 'DRAFT' | 'OPEN' | 'ON_HOLD' | 'FILLED' | 'CLOSED' | 'CANCELLED';
type RequisitionPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP';

interface Requisition {
  id: string;
  title: string;
  code: string;
  departmentId: string;
  departmentName: string;
  designationTitle?: string | null;
  hiringManagerName?: string | null;
  recruiterName?: string | null;
  location: string;
  employmentType: EmploymentType;
  experienceMin: number;
  experienceMax: number;
  salaryMin: number;
  salaryMax: number;
  vacancies: number;
  filled: number;
  status: RequisitionStatus;
  priority: RequisitionPriority;
  description: string;
  skills: string[];
  postedDate: string;
  targetCloseDate?: string | null;
  pipeline?: { applied: number; screening: number; interview: number; offer: number; hired: number };
}

interface ReqStats { total: number; open: number; onHold: number; filled: number; urgent: number; vacancies: number; active: number; }

interface ApiList { data: Requisition[]; stats: ReqStats }
interface ApiItem { data: Requisition }

const STATUS_TONE: Record<RequisitionStatus, PillTone> = {
  DRAFT: 'stone', OPEN: 'emerald', ON_HOLD: 'amber',
  FILLED: 'sky', CLOSED: 'stone', CANCELLED: 'rose',
};
const PRIORITY_TONE: Record<RequisitionPriority, PillTone> = {
  LOW: 'stone', MEDIUM: 'sky', HIGH: 'amber', URGENT: 'rose',
};
const PRIORITY_BORDER: Record<RequisitionPriority, string> = {
  LOW: 'border-l-stone-300',
  MEDIUM: 'border-l-sky-400',
  HIGH: 'border-l-amber-500',
  URGENT: 'border-l-rose-500',
};
const PRIORITY_URGENTBG: Record<RequisitionPriority, string> = {
  LOW: '', MEDIUM: '', HIGH: '', URGENT: 'bg-rose-50/40',
};

interface Draft {
  title: string; code: string; departmentName: string; designationTitle: string;
  hiringManagerName: string; recruiterName: string;
  location: string; employmentType: EmploymentType;
  experienceMin: number; experienceMax: number;
  salaryMin: number; salaryMax: number;
  vacancies: number; status: RequisitionStatus; priority: RequisitionPriority;
  description: string; skills: string;
  targetCloseDate: string;
}
const EMPTY: Draft = {
  title: '', code: '', departmentName: '', designationTitle: '',
  hiringManagerName: '', recruiterName: '',
  location: 'Remote', employmentType: 'FULL_TIME',
  experienceMin: 0, experienceMax: 5,
  salaryMin: 0, salaryMax: 0,
  vacancies: 1, status: 'OPEN', priority: 'MEDIUM',
  description: '', skills: '',
  targetCloseDate: '',
};

const fmtSalary = (n?: number | null) => n != null ? fmtCompact(n) : '—';

export default function RequisitionsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [items, setItems] = useState<Requisition[]>([]);
  const [stats, setStats] = useState<ReqStats>({ total: 0, open: 0, onHold: 0, filled: 0, urgent: 0, vacancies: 0, active: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [query, setQuery] = useSavedState<string>('requisitions:query', '');
  const [status, setStatus] = useSavedState<'all' | RequisitionStatus>('requisitions:status', 'all');
  const [priority, setPriority] = useSavedState<'all' | RequisitionPriority>('requisitions:priority', 'all');

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Requisition | null>(null);
  const [deleting, setDeleting] = useState<Requisition | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);

  // Pagination (client-side over the filtered list)
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  useEffect(() => { setPage(1); }, [query, status, priority]);

  const [lookups, setLookups] = useState<{ departments: { id: string; name: string }[]; designations: { id: string; title: string; code?: string | null }[]; managers: { id: string; firstName: string; lastName: string; employeeCode?: string | null }[] }>({ departments: [], designations: [], managers: [] });

  const router = useRouter();

  useEffect(() => {
    const r = getActiveRole();
    setRole(r);
    if (r && !hasHrmsPermission(r, 'VIEW_RECRUITMENT')) {
      router.replace('/hrms/dashboard');
    }
  }, [router]);

  useEffect(() => {
    api.get('/api/hrms/lookups')
      .then((r: any) => {
        setLookups({
          departments: r.data?.departments || [],
          designations: r.data?.designations || [],
          managers: r.data?.managers || [],
        });
      })
      .catch(() => { /* silent */ });
  }, []);

  const canManage = hasHrmsPermission(role, 'MANAGE_REQUISITIONS');

  const fetchList = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const r = await api.get<ApiList>('/api/hrms/recruitment/requisitions', {
        search: query || undefined,
        status: status === 'all' ? undefined : status,
        priority: priority === 'all' ? undefined : priority,
      });
      setItems(r.data);
      setStats(r.stats);
    } catch (err) {
      toastError('Failed to load requisitions', (err as Error).message);
      setFetchError((err as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [query, status, priority]);

  useEffect(() => { fetchList(); }, [fetchList]);

  function openCreate() { setDraft(EMPTY); setCreating(true); }
  function openEdit(r: Requisition) {
    setDraft({
      title: r.title, code: r.code, departmentName: r.departmentName,
      designationTitle: r.designationTitle ?? '',
      hiringManagerName: r.hiringManagerName ?? '',
      recruiterName: r.recruiterName ?? '',
      location: r.location, employmentType: r.employmentType,
      experienceMin: r.experienceMin, experienceMax: r.experienceMax,
      salaryMin: r.salaryMin, salaryMax: r.salaryMax,
      vacancies: r.vacancies, status: r.status, priority: r.priority,
      description: r.description, skills: r.skills.join(', '),
      targetCloseDate: r.targetCloseDate ? r.targetCloseDate.slice(0, 10) : '',
    });
    setEditing(r);
  }

  async function submit() {
    if (!draft.title.trim() || !draft.departmentName.trim()) {
      toastError('Title and department are required');
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title: draft.title.trim(),
        code: draft.code.trim() || undefined,
        departmentName: draft.departmentName.trim(),
        designationTitle: draft.designationTitle.trim() || null,
        hiringManagerName: draft.hiringManagerName.trim() || null,
        recruiterName: draft.recruiterName.trim() || null,
        location: draft.location.trim() || 'Remote',
        employmentType: draft.employmentType,
        experienceMin: Number(draft.experienceMin) || 0,
        experienceMax: Number(draft.experienceMax) || 0,
        salaryMin: Number(draft.salaryMin) || 0,
        salaryMax: Number(draft.salaryMax) || 0,
        vacancies: Math.max(1, Number(draft.vacancies) || 1),
        status: draft.status,
        priority: draft.priority,
        description: draft.description.trim(),
        skills: draft.skills.split(',').map((s) => s.trim()).filter(Boolean),
        targetCloseDate: draft.targetCloseDate || null,
      };
      if (editing) {
        await api.patch<ApiItem>(`/api/hrms/recruitment/requisitions/${editing.id}`, payload);
        toastSuccess('Requisition updated', draft.title);
        emitAudit({ action: 'UPDATE', module: 'Recruitment', entityType: 'Requisition', entityId: editing.id, description: `Updated requisition ${draft.title}` });
        setEditing(null);
      } else {
        await api.post<ApiItem>('/api/hrms/recruitment/requisitions', payload);
        toastSuccess('Requisition created', draft.title);
        emitAudit({ action: 'CREATE', module: 'Recruitment', entityType: 'Requisition', description: `Created requisition ${draft.title}` });
        setCreating(false);
      }
      setDraft(EMPTY);
      await fetchList();
    } catch (err) {
      toastError(editing ? 'Update failed' : 'Create failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/recruitment/requisitions/${deleting.id}`);
      toastSuccess('Requisition deleted', deleting.title);
      emitAudit({ action: 'DELETE', module: 'Recruitment', entityType: 'Requisition', entityId: deleting.id, description: `Deleted requisition ${deleting.title}` });
      setDeleting(null);
      await fetchList();
    } catch (err) {
      toastError('Delete failed', (err as Error).message);
    }
  }

  function exportCsv() {
    const headers = ['Code', 'Title', 'Department', 'Location', 'Status', 'Priority', 'Vacancies', 'Filled', 'Posted'];
    const lines = items.map((r) => [
      r.code, r.title, r.departmentName, r.location, r.status, r.priority,
      r.vacancies, r.filled, new Date(r.postedDate).toISOString().slice(0, 10),
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `requisitions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const statuses: Array<'all' | RequisitionStatus> = ['all', 'OPEN', 'ON_HOLD', 'FILLED', 'CLOSED', 'DRAFT', 'CANCELLED'];
  const priorities: Array<'all' | RequisitionPriority> = ['all', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'];

  const deptOptions = useMemo(() => lookups.departments.map((d) => ({ value: d.name, label: d.name })), [lookups.departments]);
  const desigOptions = useMemo(() => lookups.designations.map((d) => ({ value: d.title, label: `${d.title}${d.code ? ` (${d.code})` : ''}` })), [lookups.designations]);
  const managerOptions = useMemo(() => lookups.managers.map((m) => ({ value: `${m.firstName} ${m.lastName}`, label: `${m.firstName} ${m.lastName}${m.employeeCode ? ` · ${m.employeeCode}` : ''}` })), [lookups.managers]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('recruitmentRequisitions.eyebrow')}
        title={t('recruitmentRequisitions.title')}
        description={t('recruitmentRequisitions.description')}
        icon={FileText}
        accent="brand"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Recruitment', href: '/hrms/recruitment' },
          { label: 'Requisitions' },
        ]}
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={exportCsv} disabled={!items.length}>Export</Button>
            {canManage && <Button variant="primary" icon={Plus} onClick={openCreate}>New requisition</Button>}
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Active reqs" value={stats.active} icon={Briefcase} accent="brand" hint={`${stats.open} open + ${stats.onHold} on hold`} />
        <StatCard label="Vacancies"   value={stats.vacancies} icon={Users}    accent="brand"  hint="Across all open reqs" />
        <StatCard label="Urgent"       value={stats.urgent}    icon={AlertTriangle} accent="rose" hint="Highest priority" />
        <StatCard label="Filled"       value={stats.filled}    icon={Clock}    accent="emerald" hint="Closed positions" />
      </div>

      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder="Search by title, code, location, skill…" />
        <div className="flex flex-col gap-2 pt-3 border-t border-stone-100 mt-3">
          <ChipRow>
            {statuses.map((s) => (
              <button key={s} onClick={() => setStatus(s)} className={chipClass(status === s)}>
                {s === 'all' ? 'All status' : s.replace('_', ' ')}
              </button>
            ))}
          </ChipRow>
          <ChipRow>
            {priorities.map((p) => (
              <button key={p} onClick={() => setPriority(p)} className={chipClass(priority === p)}>
                {p === 'all' ? 'All priority' : p}
              </button>
            ))}
          </ChipRow>
        </div>
      </SectionCard>

      {fetchError && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold">Failed to load requisitions</p>
            <p className="text-xs text-rose-600 mt-0.5">{fetchError}</p>
          </div>
          <button
            onClick={() => void fetchList()}
            className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 bg-white text-rose-700 text-xs font-semibold hover:bg-rose-50 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </motion.div>
      )}

      <SectionCard
        title={`${items.length} requisition${items.length !== 1 ? 's' : ''}`}
        description={loading ? 'Loading…' : 'Click a row to edit'}
        padding="none"
      >
        {loading ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Search}
              title="No requisitions found"
              description={query || status !== 'all' || priority !== 'all'
                ? 'Adjust filters to see more.'
                : 'Open a new requisition to start hiring.'}
              action={canManage ? <Button variant="primary" icon={Plus} onClick={openCreate}>New requisition</Button> : undefined}
            />
          </div>
        ) : (
          <>
          <div className="p-3 sm:p-4 space-y-2.5">
            <AnimatePresence>
              {items.slice((page - 1) * pageSize, page * pageSize).map((r, i) => {
                const fillPct = r.vacancies > 0 ? Math.min(100, (r.filled / r.vacancies) * 100) : 0;
                return (
                  <motion.div
                    key={r.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.22 }}
                    className={cx(
                      'rounded-2xl border border-stone-200/60 border-l-4 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-start gap-4',
                      'hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group',
                      PRIORITY_BORDER[r.priority],
                      PRIORITY_URGENTBG[r.priority],
                    )}
                  >
                    <div className="flex-1 min-w-0">
                      {/* Title row */}
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-stone-900">{r.title}</p>
                        <span className="text-[11px] font-mono bg-stone-100 text-stone-500 px-1.5 py-0.5 rounded">{r.code}</span>
                        <Pill tone={STATUS_TONE[r.status]}>{r.status.replace('_', ' ')}</Pill>
                        <Pill tone={PRIORITY_TONE[r.priority]}>{r.priority}</Pill>
                      </div>

                      {/* Meta row */}
                      <p className="mt-1 text-sm text-stone-500">
                        {r.departmentName}{r.designationTitle ? ` · ${r.designationTitle}` : ''} · <span className="inline-flex items-center gap-0.5"><MapPin className="w-3 h-3" />{r.location}</span>
                      </p>

                      {/* Stats row */}
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-stone-500">
                        <span className="inline-flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" />{r.experienceMin}–{r.experienceMax} yrs</span>
                        <span className="inline-flex items-center gap-1 font-medium text-stone-700">{fmtSalary(r.salaryMin)} – {fmtSalary(r.salaryMax)}</span>
                        <span className="hidden sm:inline capitalize">{r.employmentType.replace(/_/g, ' ').toLowerCase()}</span>
                      </div>

                      {/* Vacancies fill bar */}
                      <div className="mt-3 flex items-center gap-2.5">
                        <div className="flex-1 max-w-[160px] h-1.5 rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className={cx('h-full rounded-full transition-all duration-500', fillPct >= 100 ? 'bg-emerald-500' : fillPct > 50 ? 'bg-amber-400' : 'bg-brand-500')}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-stone-500 tabular-nums whitespace-nowrap">
                          {r.filled}/{r.vacancies} filled
                        </span>
                      </div>

                      {/* Pipeline mini-chips */}
                      {r.pipeline && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {[
                            { label: `${r.pipeline.applied} applied`, bg: 'bg-stone-100 text-stone-600' },
                            { label: `${r.pipeline.screening} screening`, bg: 'bg-sky-50 text-sky-700' },
                            { label: `${r.pipeline.interview} interview`, bg: 'bg-violet-50 text-violet-700' },
                            { label: `${r.pipeline.offer} offer`, bg: 'bg-amber-50 text-amber-700' },
                            { label: `${r.pipeline.hired} hired`, bg: 'bg-emerald-50 text-emerald-700' },
                          ].map((chip) => (
                            <span key={chip.label} className={cx('px-2 py-0.5 rounded-full text-[11px] font-semibold', chip.bg)}>
                              {chip.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Row actions */}
                    <div className="flex items-center gap-2 lg:flex-shrink-0 lg:pt-0.5">
                      <Button variant="ghost" size="sm" onClick={() => router.push(`/hrms/recruitment/candidates?requisitionId=${r.id}`)}>Pipeline</Button>
                      {canManage && (
                        <>
                          <Button variant="secondary" size="sm" icon={Edit2} onClick={() => openEdit(r)}>Edit</Button>
                          <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(r)} />
                        </>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
          <Pagination
            page={page}
            totalPages={Math.max(1, Math.ceil(items.length / pageSize))}
            total={items.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
          />
          </>
        )}
      </SectionCard>

      {/* Create/Edit Modal */}
      <Modal
        open={creating || !!editing}
        onClose={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }}
        title={editing ? 'Edit requisition' : 'New requisition'}
        description="Define the hiring brief — title, location, compensation, and target headcount."
        size="lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submit} disabled={saving} icon={saving ? Loader2 : undefined}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create requisition'}
            </Button>
          </div>
        }
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Title" required>
            <input className={inputClass} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Senior Frontend Engineer" />
          </Field>
          <Field label="Code" hint="Auto-generated if blank">
            <input className={inputClass} value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} placeholder="REQ-2025-005" />
          </Field>
          <Field label="Department" required>
            <Combobox
              value={draft.departmentName}
              onChange={(v) => setDraft({ ...draft, departmentName: v })}
              options={deptOptions}
              placeholder="Select department…"
              ariaLabel="Department"
            />
          </Field>
          <Field label="Designation">
            <Combobox
              value={draft.designationTitle}
              onChange={(v) => setDraft({ ...draft, designationTitle: v })}
              options={desigOptions}
              placeholder="Select designation…"
              ariaLabel="Designation"
            />
          </Field>
          <Field label="Hiring manager">
            <Combobox
              value={draft.hiringManagerName}
              onChange={(v) => setDraft({ ...draft, hiringManagerName: v })}
              options={managerOptions}
              placeholder="Select manager…"
              ariaLabel="Hiring manager"
            />
          </Field>
          <Field label="Recruiter">
            <Combobox
              value={draft.recruiterName}
              onChange={(v) => setDraft({ ...draft, recruiterName: v })}
              options={managerOptions}
              placeholder="Select recruiter…"
              ariaLabel="Recruiter"
            />
          </Field>
          <Field label="Location">
            <input className={inputClass} value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
          </Field>
          <Field label="Employment type">
            <Combobox
              value={draft.employmentType}
              onChange={(v) => setDraft({ ...draft, employmentType: v as EmploymentType })}
              options={[
                { value: 'FULL_TIME', label: 'Full time' },
                { value: 'PART_TIME', label: 'Part time' },
                { value: 'CONTRACT', label: 'Contract' },
                { value: 'INTERNSHIP', label: 'Internship' },
              ]}
              ariaLabel="Employment type"
            />
          </Field>
          <Field label="Experience min (yrs)">
            <input type="number" min="0" className={inputClass} value={draft.experienceMin} onChange={(e) => setDraft({ ...draft, experienceMin: Number(e.target.value) })} />
          </Field>
          <Field label="Experience max (yrs)">
            <input type="number" min="0" className={inputClass} value={draft.experienceMax} onChange={(e) => setDraft({ ...draft, experienceMax: Number(e.target.value) })} />
          </Field>
          <Field label="Salary min (₹/yr)">
            <input type="number" min="0" step="50000" className={inputClass} value={draft.salaryMin} onChange={(e) => setDraft({ ...draft, salaryMin: Number(e.target.value) })} />
          </Field>
          <Field label="Salary max (₹/yr)">
            <input type="number" min="0" step="50000" className={inputClass} value={draft.salaryMax} onChange={(e) => setDraft({ ...draft, salaryMax: Number(e.target.value) })} />
          </Field>
          <Field label="Vacancies">
            <input type="number" min="1" className={inputClass} value={draft.vacancies} onChange={(e) => setDraft({ ...draft, vacancies: Number(e.target.value) })} />
          </Field>
          <Field label="Target close date">
            <input type="date" className={inputClass} value={draft.targetCloseDate} onChange={(e) => setDraft({ ...draft, targetCloseDate: e.target.value })} />
          </Field>
          <Field label="Status">
            <Combobox
              value={draft.status}
              onChange={(v) => setDraft({ ...draft, status: v as RequisitionStatus })}
              options={[
                { value: 'DRAFT', label: 'Draft' },
                { value: 'OPEN', label: 'Open' },
                { value: 'ON_HOLD', label: 'On hold' },
                { value: 'FILLED', label: 'Filled' },
                { value: 'CLOSED', label: 'Closed' },
                { value: 'CANCELLED', label: 'Cancelled' },
              ]}
              ariaLabel="Status"
            />
          </Field>
          <Field label="Priority">
            <Combobox
              value={draft.priority}
              onChange={(v) => setDraft({ ...draft, priority: v as RequisitionPriority })}
              options={[
                { value: 'LOW', label: 'Low' },
                { value: 'MEDIUM', label: 'Medium' },
                { value: 'HIGH', label: 'High' },
                { value: 'URGENT', label: 'Urgent' },
              ]}
              ariaLabel="Priority"
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Skills (comma-separated)">
              <input className={inputClass} value={draft.skills} onChange={(e) => setDraft({ ...draft, skills: e.target.value })} placeholder="React, TypeScript, GraphQL" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Description">
              <textarea rows={4} className={inputClass} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="Role summary, responsibilities, must-haves…" />
            </Field>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Delete requisition?"
        description={deleting ? `This will permanently remove "${deleting.title}" and all linked candidates / interviews.` : ''}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
