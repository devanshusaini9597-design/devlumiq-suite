'use client';

/**
 * Candidates — pipeline kanban + table view, full CRUD.
 * Wired to /api/hrms/recruitment/candidates.
 */

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UserPlus, Plus, Edit2, Trash2, Download, Mail, Phone, MapPin,
  Briefcase, Star, Loader2, Search, AlertTriangle, ChevronRight,
  CheckCircle2, XCircle, ArrowRightCircle, LayoutGrid, List as ListIcon, Clock, RefreshCw,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Toolbar, Pill, Button, Avatar, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, StatCard, Combobox, cx, type PillTone,
} from '@/components/hrms/ui';
import { Pagination } from '@/components/hrms/Pagination';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { api, emitAudit, getActiveRole, toastError, toastSuccess } from '@/lib/hrms-api';
import { useSavedState } from '@/hooks/useSavedFilter';
import { useDragScroll } from '@/hooks/useDragScroll';
import { useLocale } from '@/components/providers/LocaleProvider';

type CandidateStage = 'APPLIED' | 'SCREENING' | 'INTERVIEW' | 'OFFER' | 'HIRED' | 'REJECTED' | 'WITHDRAWN';
type CandidateSource = 'REFERRAL' | 'JOB_BOARD' | 'LINKEDIN' | 'AGENCY' | 'CAREER_SITE' | 'WALK_IN' | 'OTHER';

interface Candidate {
  id: string;
  requisitionId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  currentCompany?: string | null;
  currentDesignation?: string | null;
  experienceYears: number;
  expectedSalary?: number | null;
  noticePeriodDays?: number | null;
  source: CandidateSource;
  resumeUrl?: string | null;
  linkedinUrl?: string | null;
  skills: string[];
  stage: CandidateStage;
  rating?: number | null;
  appliedDate: string;
  ownerName?: string | null;
  notes?: string | null;
  rejectionReason?: string | null;
  requisition?: { id: string; title: string; code: string; departmentName: string } | null;
}

interface CandStats {
  total: number; applied: number; screening: number; interview: number;
  offer: number; hired: number; rejected: number;
}

interface ApiList { data: Candidate[]; stats: CandStats }
interface ApiItem { data: Candidate }

interface RequisitionLite { id: string; title: string; code: string; status: string }

const STAGE_TONE: Record<CandidateStage, PillTone> = {
  APPLIED: 'stone', SCREENING: 'sky', INTERVIEW: 'violet',
  OFFER: 'amber', HIRED: 'emerald', REJECTED: 'rose', WITHDRAWN: 'stone',
};
const STAGE_BORDER: Record<CandidateStage, string> = {
  APPLIED: 'border-l-stone-400', SCREENING: 'border-l-sky-500',
  INTERVIEW: 'border-l-violet-500', OFFER: 'border-l-amber-500',
  HIRED: 'border-l-emerald-500', REJECTED: 'border-l-rose-400', WITHDRAWN: 'border-l-stone-300',
};
const STAGE_COL_TOP: Record<CandidateStage, string> = {
  APPLIED: 'border-t-stone-400', SCREENING: 'border-t-sky-500',
  INTERVIEW: 'border-t-violet-500', OFFER: 'border-t-amber-500',
  HIRED: 'border-t-emerald-500', REJECTED: 'border-t-rose-400', WITHDRAWN: 'border-t-stone-300',
};

const STAGES: CandidateStage[] = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED'];

interface Draft {
  requisitionId: string;
  firstName: string; lastName: string; email: string; phone: string;
  location: string; currentCompany: string; currentDesignation: string;
  experienceYears: number; expectedSalary: string; noticePeriodDays: string;
  source: CandidateSource;
  linkedinUrl: string; resumeUrl: string;
  skills: string;
  stage: CandidateStage; rating: string;
  ownerName: string; notes: string;
}
const EMPTY: Draft = {
  requisitionId: '',
  firstName: '', lastName: '', email: '', phone: '',
  location: '', currentCompany: '', currentDesignation: '',
  experienceYears: 0, expectedSalary: '', noticePeriodDays: '',
  source: 'CAREER_SITE',
  linkedinUrl: '', resumeUrl: '',
  skills: '',
  stage: 'APPLIED', rating: '',
  ownerName: '', notes: '',
};

function CandidatesPageInner({ initialReqFilter: initialReqFilterProp }: { initialReqFilter: string }) {
  const router = useRouter();
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [items, setItems] = useState<Candidate[]>([]);
  const [stats, setStats] = useState<CandStats>({ total: 0, applied: 0, screening: 0, interview: 0, offer: 0, hired: 0, rejected: 0 });
  const [reqs, setReqs] = useState<RequisitionLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [view, setView] = useSavedState<'kanban' | 'list'>('candidates:view', 'kanban');
  const [query, setQuery] = useSavedState<string>('candidates:query', '');
  const [stageFilter, setStageFilter] = useSavedState<'all' | CandidateStage>('candidates:stage', 'all');
  const [sourceFilter, setSourceFilter] = useSavedState<'all' | CandidateSource>('candidates:source', 'all');
  // Requisition filter is initialised from the URL ?requisitionId= when present, so we keep it in-memory
  const [reqFilter, setReqFilter] = useState<string>(initialReqFilterProp);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Candidate | null>(null);
  const [deleting, setDeleting] = useState<Candidate | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);

  // Pagination (list view, client-side)
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => { setPage(1); }, [query, stageFilter, sourceFilter, reqFilter, view]);

  // Drag-to-scroll for kanban (mobile/narrow widths)
  const kanbanRef = useDragScroll<HTMLDivElement>();

  // Bulk selection (list view)
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const allSelected = items.length > 0 && selected.size === items.length;
  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function toggleSelectAll() {
    setSelected(allSelected ? new Set() : new Set(items.map((c) => c.id)));
  }
  // Clear selection whenever the visible list changes
  useEffect(() => { setSelected(new Set()); }, [view, stageFilter, sourceFilter, reqFilter, query]);

  function exportSelected() {
    const subset = items.filter((c) => selected.has(c.id));
    if (!subset.length) return;
    const headers = ['Name', 'Email', 'Phone', 'Requisition', 'Stage', 'Source', 'Experience', 'Rating', 'Applied'];
    const lines = subset.map((c) => [
      `${c.firstName} ${c.lastName}`, c.email, c.phone,
      c.requisition?.title ?? '', c.stage, c.source, c.experienceYears,
      c.rating ?? '', new Date(c.appliedDate).toISOString().slice(0, 10),
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `candidates-selected-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toastSuccess(`Exported ${subset.length} candidate${subset.length !== 1 ? 's' : ''}`);
  }

  async function bulkChangeStage(stage: CandidateStage) {
    const ids = Array.from(selected);
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => api.patch(`/api/hrms/recruitment/candidates/${id}`, { stage })));
      toastSuccess(`Moved ${ids.length} candidate${ids.length !== 1 ? 's' : ''} to ${stage}`);
      emitAudit({ action: 'UPDATE', module: 'Recruitment', entityType: 'Candidate', description: `Bulk moved ${ids.length} to ${stage}` });
      setSelected(new Set());
      await fetchList();
    } catch (err) {
      toastError('Bulk update failed', (err as Error).message);
    }
  }

  useEffect(() => { setRole(getActiveRole()); }, []);

  useEffect(() => {
    if (role && !hasHrmsPermission(role, 'VIEW_RECRUITMENT')) {
      toastError('Access denied', 'You do not have permission to view candidates.');
      router.push('/hrms/dashboard');
    }
  }, [role, router]);

  const canManage = hasHrmsPermission(role, 'MANAGE_CANDIDATES');

  // Lookup: load requisitions once for dropdown + filter
  useEffect(() => {
    (async () => {
      try {
        const r = await api.get<{ data: RequisitionLite[] }>('/api/hrms/recruitment/requisitions');
        setReqs(r.data);
      } catch {
        /* silent — UI still works */
      }
    })();
  }, []);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const r = await api.get<ApiList>('/api/hrms/recruitment/candidates', {
        search: query || undefined,
        stage: stageFilter === 'all' ? undefined : stageFilter,
        source: sourceFilter === 'all' ? undefined : sourceFilter,
        requisitionId: reqFilter || undefined,
      });
      setItems(r.data);
      setStats(r.stats);
    } catch (err) {
      toastError('Failed to load candidates', (err as Error).message);
      setFetchError((err as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [query, stageFilter, sourceFilter, reqFilter]);

  useEffect(() => { fetchList(); }, [fetchList]);

  function openCreate() {
    setDraft({ ...EMPTY, requisitionId: reqFilter || reqs[0]?.id || '' });
    setCreating(true);
  }
  function openEdit(c: Candidate) {
    setDraft({
      requisitionId: c.requisitionId,
      firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone,
      location: c.location, currentCompany: c.currentCompany ?? '',
      currentDesignation: c.currentDesignation ?? '',
      experienceYears: c.experienceYears,
      expectedSalary: c.expectedSalary != null ? String(c.expectedSalary) : '',
      noticePeriodDays: c.noticePeriodDays != null ? String(c.noticePeriodDays) : '',
      source: c.source,
      linkedinUrl: c.linkedinUrl ?? '', resumeUrl: c.resumeUrl ?? '',
      skills: c.skills.join(', '),
      stage: c.stage,
      rating: c.rating != null ? String(c.rating) : '',
      ownerName: c.ownerName ?? '',
      notes: c.notes ?? '',
    });
    setEditing(c);
  }

  async function submit() {
    if (!draft.firstName.trim() || !draft.lastName.trim() || !draft.email.trim() || !draft.requisitionId) {
      toastError('First name, last name, email and requisition are required');
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        requisitionId: draft.requisitionId,
        firstName: draft.firstName.trim(),
        lastName: draft.lastName.trim(),
        email: draft.email.trim().toLowerCase(),
        phone: draft.phone.trim(),
        location: draft.location.trim(),
        currentCompany: draft.currentCompany.trim() || null,
        currentDesignation: draft.currentDesignation.trim() || null,
        experienceYears: Number(draft.experienceYears) || 0,
        expectedSalary: draft.expectedSalary ? Number(draft.expectedSalary) : null,
        noticePeriodDays: draft.noticePeriodDays ? Number(draft.noticePeriodDays) : null,
        source: draft.source,
        linkedinUrl: draft.linkedinUrl.trim() || null,
        resumeUrl: draft.resumeUrl.trim() || null,
        skills: draft.skills.split(',').map((s) => s.trim()).filter(Boolean),
        stage: draft.stage,
        rating: draft.rating ? Number(draft.rating) : null,
        ownerName: draft.ownerName.trim() || null,
        notes: draft.notes.trim() || null,
      };
      if (editing) {
        await api.patch<ApiItem>(`/api/hrms/recruitment/candidates/${editing.id}`, payload);
        toastSuccess('Candidate updated', `${draft.firstName} ${draft.lastName}`);
        emitAudit({ action: 'UPDATE', module: 'Recruitment', entityType: 'Candidate', entityId: editing.id, description: `Updated candidate ${draft.firstName} ${draft.lastName}` });
        setEditing(null);
      } else {
        await api.post<ApiItem>('/api/hrms/recruitment/candidates', payload);
        toastSuccess('Candidate added', `${draft.firstName} ${draft.lastName}`);
        emitAudit({ action: 'CREATE', module: 'Recruitment', entityType: 'Candidate', description: `Added candidate ${draft.firstName} ${draft.lastName}` });
        setCreating(false);
      }
      setDraft(EMPTY);
      await fetchList();
    } catch (err) {
      toastError(editing ? 'Update failed' : 'Add failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function changeStage(c: Candidate, stage: CandidateStage) {
    try {
      await api.patch(`/api/hrms/recruitment/candidates/${c.id}`, { stage });
      toastSuccess(`Moved to ${stage}`, `${c.firstName} ${c.lastName}`);
      emitAudit({ action: 'UPDATE', module: 'Recruitment', entityType: 'Candidate', entityId: c.id, description: `Moved ${c.firstName} ${c.lastName} to ${stage}` });
      await fetchList();
    } catch (err) {
      toastError('Stage change failed', (err as Error).message);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/recruitment/candidates/${deleting.id}`);
      toastSuccess('Candidate removed', `${deleting.firstName} ${deleting.lastName}`);
      emitAudit({ action: 'DELETE', module: 'Recruitment', entityType: 'Candidate', entityId: deleting.id, description: `Deleted candidate ${deleting.firstName} ${deleting.lastName}` });
      setDeleting(null);
      await fetchList();
    } catch (err) {
      toastError('Delete failed', (err as Error).message);
    }
  }

  function exportCsv() {
    const headers = ['Name', 'Email', 'Phone', 'Requisition', 'Stage', 'Source', 'Experience', 'Rating', 'Applied'];
    const lines = items.map((c) => [
      `${c.firstName} ${c.lastName}`, c.email, c.phone,
      c.requisition?.title ?? '', c.stage, c.source, c.experienceYears,
      c.rating ?? '', new Date(c.appliedDate).toISOString().slice(0, 10),
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `candidates-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Group by stage for kanban
  const byStage = useMemo(() => {
    const m = new Map<CandidateStage, Candidate[]>();
    for (const s of STAGES) m.set(s, []);
    for (const c of items) {
      if (m.has(c.stage)) m.get(c.stage)!.push(c);
    }
    return m;
  }, [items]);

  const sources: Array<'all' | CandidateSource> = ['all', 'REFERRAL', 'LINKEDIN', 'JOB_BOARD', 'AGENCY', 'CAREER_SITE', 'WALK_IN', 'OTHER'];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('recruitmentCandidates.eyebrow')}
        title={t('recruitmentCandidates.title')}
        description={t('recruitmentCandidates.description')}
        icon={UserPlus}
        accent="brand"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Recruitment', href: '/hrms/recruitment' },
          { label: 'Candidates' },
        ]}
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={exportCsv} disabled={!items.length}>Export</Button>
            {canManage && <Button variant="primary" icon={Plus} onClick={openCreate}>Add candidate</Button>}
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard label="Applied"   value={stats.applied}   icon={UserPlus}      accent="stone" />
        <StatCard label="Screening" value={stats.screening} icon={Search}        accent="sky" />
        <StatCard label="Interview" value={stats.interview} icon={Briefcase}     accent="violet" />
        <StatCard label="Offer"     value={stats.offer}     icon={Star}          accent="amber" />
        <StatCard label="Hired"     value={stats.hired}     icon={CheckCircle2} accent="emerald" />
      </div>

      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder="Search name, email, company, skill…">
          <div className="w-full sm:w-56">
            <Combobox
              value={reqFilter}
              onChange={setReqFilter}
              options={[
                { value: '', label: 'All requisitions' },
                ...reqs.map((r) => ({ value: r.id, label: `${r.code} \u00b7 ${r.title}` })),
              ]}
              placeholder="All requisitions"
              ariaLabel="Requisition filter"
            />
          </div>
          <div className="w-full sm:w-44">
            <Combobox
              value={sourceFilter}
              onChange={(v) => setSourceFilter(v as 'all' | CandidateSource)}
              options={sources.map((s) => ({ value: s, label: s === 'all' ? 'All sources' : s.replace('_', ' ') }))}
              ariaLabel="Source filter"
            />
          </div>
          <div className="inline-flex rounded-lg border border-stone-200 bg-white p-0.5">
            <button onClick={() => setView('kanban')} className={cx(
              'px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all',
              view === 'kanban' ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/25' : 'text-stone-600 hover:text-stone-900',
            )}>
              <LayoutGrid className="w-3.5 h-3.5" /> Pipeline
            </button>
            <button onClick={() => setView('list')} className={cx(
              'px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all',
              view === 'list' ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/25' : 'text-stone-600 hover:text-stone-900',
            )}>
              <ListIcon className="w-3.5 h-3.5" /> List
            </button>
          </div>
        </Toolbar>
        {/* Stage filter chips */}
        <div className="flex flex-wrap gap-1 pt-2 border-t border-stone-100 mt-2">
          {(['all', ...STAGES] as Array<'all' | CandidateStage>).map((s) => (
            <button
              key={s}
              onClick={() => setStageFilter(s)}
              className={cx(
                'px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all',
                stageFilter === s
                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/25'
                  : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300 hover:text-stone-900',
              )}
            >
              {s === 'all' ? 'All stages' : s}
            </button>
          ))}
        </div>
      </SectionCard>

      {fetchError && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold">Failed to load candidates</p>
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

      {loading ? (
        <div className="flex gap-3 overflow-x-auto pb-3 -mx-1 px-1">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl flex-shrink-0 w-[270px] sm:w-[290px]" />)}
        </div>
      ) : view === 'kanban' ? (
        <div
          ref={kanbanRef}
          className="flex gap-3 overflow-x-auto scrollbar-thin pb-3 -mx-1 px-1 cursor-grab [&.is-dragging]:cursor-grabbing"
        >
          {STAGES.map((s) => {
            const list = byStage.get(s) ?? [];
            return (
              <div key={s} className={cx(
                'flex-shrink-0 w-[270px] sm:w-[290px] rounded-xl border-2 border-stone-200/70 border-t-4 bg-stone-50/50 flex flex-col min-h-[200px] max-h-[72vh] shadow-sm',
                STAGE_COL_TOP[s],
              )}>
                <div className="px-3 py-2.5 border-b border-stone-200/70 flex items-center justify-between">
                  <Pill tone={STAGE_TONE[s]}>{s}</Pill>
                  <span className={cx(
                    'text-xs font-black tabular-nums px-2 py-0.5 rounded-full',
                    list.length > 0 ? 'bg-stone-200/80 text-stone-700' : 'text-stone-400',
                  )}>{list.length}</span>
                </div>
                <div className="flex-1 p-2 space-y-2 overflow-y-auto">
                  {list.length === 0 ? (
                    <p className="text-xs text-stone-400 text-center py-8 italic">Empty</p>
                  ) : list.map((c) => (
                    <KanbanCard
                      key={c.id}
                      cand={c}
                      canManage={canManage}
                      onEdit={() => openEdit(c)}
                      onDelete={() => setDeleting(c)}
                      onMove={(stage) => changeStage(c, stage)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : items.length === 0 ? (
        <SectionCard padding="md">
          <EmptyState
            icon={Search}
            title="No candidates found"
            description="Adjust filters, or add a new candidate to start the pipeline."
            action={
              <div className="flex items-center flex-wrap justify-center gap-2">
                {(query || stageFilter !== 'all' || sourceFilter !== 'all' || reqFilter) && (
                  <Button variant="secondary" onClick={() => { setQuery(''); setStageFilter('all'); setSourceFilter('all'); setReqFilter(''); }}>Clear filters</Button>
                )}
                {canManage && <Button variant="primary" icon={Plus} onClick={openCreate}>Add candidate</Button>}
              </div>
            }
          />
        </SectionCard>
      ) : (
        <SectionCard padding="none">
          {/* Master row + bulk action bar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3 border-b border-stone-100 bg-stone-50/40">
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleSelectAll}
                className="w-4 h-4 rounded border-stone-300 text-brand-600 focus:ring-brand-500/30"
              />
              {selected.size > 0 ? `${selected.size} selected` : `Select all (${items.length})`}
            </label>
            {selected.size > 0 && (
              <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                <Button variant="secondary" size="sm" icon={Download} onClick={exportSelected}>Export selected</Button>
                {canManage && (
                  <div className="w-44">
                    <Combobox
                      value=""
                      onChange={(v) => { if (v) void bulkChangeStage(v as CandidateStage); }}
                      options={(['APPLIED','SCREENING','INTERVIEW','OFFER','HIRED','REJECTED','WITHDRAWN'] as CandidateStage[]).map((s) => ({ value: s, label: s }))}
                      placeholder="Move to stage…"
                      ariaLabel="Bulk move to stage"
                    />
                  </div>
                )}
                <button onClick={() => setSelected(new Set())} className="text-xs font-semibold text-stone-500 hover:text-stone-700 underline">
                  Clear
                </button>
              </div>
            )}
          </div>
          <div className="p-3 sm:p-4 space-y-2">
            <AnimatePresence>
              {items.slice((page - 1) * pageSize, page * pageSize).map((c, i) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: Math.min(i * 0.02, 0.3), duration: 0.2 }}
                  className={cx(
                    'rounded-xl border border-stone-200/50 border-l-4 px-4 py-4 sm:px-5',
                    'hover:shadow-lg hover:shadow-stone-200/50 hover:-translate-y-0.5 transition-all duration-300',
                    selected.has(c.id) ? 'bg-brand-50/30' : 'bg-white',
                    STAGE_BORDER[c.stage],
                  )}
                >
                  <div className="flex items-start gap-3">
                    {/* Checkbox */}
                    <input
                      type="checkbox"
                      checked={selected.has(c.id)}
                      onChange={() => toggleSelect(c.id)}
                      aria-label={`Select ${c.firstName} ${c.lastName}`}
                      className="mt-1 w-4 h-4 rounded border-stone-300 text-brand-600 focus:ring-brand-500/30 flex-shrink-0"
                    />
                    {/* Avatar */}
                    <Avatar name={`${c.firstName} ${c.lastName}`} size={40} />

                    {/* 3-col grid: identity / contact / meta */}
                    <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-[2fr_2fr_1fr] lg:gap-x-5 xl:gap-x-8">

                      {/* Col 1 — Identity */}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-bold text-stone-900 text-[14px]">{c.firstName} {c.lastName}</p>
                          <Pill tone={STAGE_TONE[c.stage]}>{c.stage}</Pill>
                          {c.rating && (
                            <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-500">
                              <Star className="w-3.5 h-3.5 fill-current" />{c.rating}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[12px] text-stone-500 truncate">
                          {c.requisition?.code && (
                            <span className="font-mono bg-stone-100 px-1 rounded text-stone-500 mr-1">{c.requisition.code}</span>
                          )}
                          {c.requisition?.title || 'Unassigned'}
                        </p>
                        {c.currentDesignation && (
                          <p className="mt-0.5 text-[11px] text-stone-400 truncate">{c.currentDesignation}</p>
                        )}
                        {/* Mobile-only compact contact */}
                        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-500 lg:hidden">
                          <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" />{c.email}</span>
                          {c.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" />{c.phone}</span>}
                          <span className="px-1.5 py-0.5 rounded-full bg-stone-100 text-[10px] font-semibold">{c.source.replace(/_/g, ' ')}</span>
                        </div>
                      </div>

                      {/* Col 2 — Contact (lg+) */}
                      <div className="hidden lg:flex flex-col justify-center gap-1.5 border-l border-stone-100 pl-5 xl:pl-8">
                        <span className="flex items-center gap-1.5 text-xs text-stone-600 min-w-0">
                          <Mail className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
                          <span className="truncate">{c.email}</span>
                        </span>
                        {c.phone && (
                          <span className="flex items-center gap-1.5 text-xs text-stone-600">
                            <Phone className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />{c.phone}
                          </span>
                        )}
                        {c.location && (
                          <span className="flex items-center gap-1.5 text-xs text-stone-600 min-w-0">
                            <MapPin className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
                            <span className="truncate">{c.location}</span>
                          </span>
                        )}
                        {c.currentCompany && (
                          <span className="flex items-center gap-1.5 text-xs text-stone-500 min-w-0">
                            <Briefcase className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
                            <span className="truncate">{c.currentCompany}</span>
                          </span>
                        )}
                      </div>

                      {/* Col 3 — Meta (xl+) */}
                      <div className="hidden xl:flex flex-col justify-center gap-2 border-l border-stone-100 pl-5 xl:pl-8">
                        <span className="inline-flex items-center gap-1.5 text-xs text-stone-600">
                          <Briefcase className="w-3.5 h-3.5 text-stone-400" />
                          {c.experienceYears} yrs exp
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-semibold w-fit">
                          {c.source.replace(/_/g, ' ')}
                        </span>
                        {c.noticePeriodDays != null && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-stone-400">
                            <Clock className="w-3 h-3" />{c.noticePeriodDays}d notice
                          </span>
                        )}
                        {c.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {c.skills.slice(0, 3).map((sk) => (
                              <span key={sk} className="px-1.5 py-0.5 rounded-full bg-violet-50 text-violet-700 text-[10px] font-semibold">{sk}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    {canManage && (
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <Button variant="secondary" size="sm" icon={Edit2} onClick={() => openEdit(c)}>Edit</Button>
                        <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(c)} />
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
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
        </SectionCard>
      )}

      {/* Create / Edit */}
      <Modal
        open={creating || !!editing}
        onClose={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }}
        title={editing ? 'Edit candidate' : 'Add candidate'}
        description="Capture the candidate basics — name, contact, requisition and current stage."
        size="lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submit} disabled={saving} icon={saving ? Loader2 : undefined}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add candidate'}
            </Button>
          </div>
        }
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Requisition" required>
            <Combobox
              value={draft.requisitionId}
              onChange={(v) => setDraft({ ...draft, requisitionId: v })}
              options={reqs.map((r) => ({ value: r.id, label: `${r.code} \u00b7 ${r.title}`, description: r.status }))}
              placeholder="Select requisition…"
              ariaLabel="Requisition"
            />
          </Field>
          <Field label="Stage">
            <Combobox
              value={draft.stage}
              onChange={(v) => setDraft({ ...draft, stage: v as CandidateStage })}
              options={(['APPLIED','SCREENING','INTERVIEW','OFFER','HIRED','REJECTED','WITHDRAWN'] as CandidateStage[]).map((s) => ({ value: s, label: s }))}
              ariaLabel="Stage"
            />
          </Field>
          <Field label="First name" required>
            <input className={inputClass} value={draft.firstName} onChange={(e) => setDraft({ ...draft, firstName: e.target.value })} />
          </Field>
          <Field label="Last name" required>
            <input className={inputClass} value={draft.lastName} onChange={(e) => setDraft({ ...draft, lastName: e.target.value })} />
          </Field>
          <Field label="Email" required>
            <input type="email" className={inputClass} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
          </Field>
          <Field label="Phone">
            <input className={inputClass} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
          </Field>
          <Field label="Location">
            <input className={inputClass} value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
          </Field>
          <Field label="Source">
            <Combobox
              value={draft.source}
              onChange={(v) => setDraft({ ...draft, source: v as CandidateSource })}
              options={(['REFERRAL','LINKEDIN','JOB_BOARD','AGENCY','CAREER_SITE','WALK_IN','OTHER'] as CandidateSource[]).map((s) => ({ value: s, label: s.replace('_', ' ') }))}
              ariaLabel="Source"
            />
          </Field>
          <Field label="Current company">
            <input className={inputClass} value={draft.currentCompany} onChange={(e) => setDraft({ ...draft, currentCompany: e.target.value })} />
          </Field>
          <Field label="Current designation">
            <input className={inputClass} value={draft.currentDesignation} onChange={(e) => setDraft({ ...draft, currentDesignation: e.target.value })} />
          </Field>
          <Field label="Experience (yrs)">
            <input type="number" min="0" className={inputClass} value={draft.experienceYears} onChange={(e) => setDraft({ ...draft, experienceYears: Number(e.target.value) })} />
          </Field>
          <Field label="Expected salary (₹/yr)">
            <input type="number" min="0" step="50000" className={inputClass} value={draft.expectedSalary} onChange={(e) => setDraft({ ...draft, expectedSalary: e.target.value })} />
          </Field>
          <Field label="Notice period (days)">
            <input type="number" min="0" className={inputClass} value={draft.noticePeriodDays} onChange={(e) => setDraft({ ...draft, noticePeriodDays: e.target.value })} />
          </Field>
          <Field label="Rating (1-5)">
            <input type="number" min="0" max="5" step="0.5" className={inputClass} value={draft.rating} onChange={(e) => setDraft({ ...draft, rating: e.target.value })} />
          </Field>
          <Field label="LinkedIn URL">
            <input className={inputClass} value={draft.linkedinUrl} onChange={(e) => setDraft({ ...draft, linkedinUrl: e.target.value })} />
          </Field>
          <Field label="Resume URL">
            <input className={inputClass} value={draft.resumeUrl} onChange={(e) => setDraft({ ...draft, resumeUrl: e.target.value })} />
          </Field>
          <Field label="Recruiter / owner">
            <input className={inputClass} value={draft.ownerName} onChange={(e) => setDraft({ ...draft, ownerName: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Skills (comma-separated)">
              <input className={inputClass} value={draft.skills} onChange={(e) => setDraft({ ...draft, skills: e.target.value })} placeholder="React, TypeScript, GraphQL" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Notes">
              <textarea rows={3} className={cx(inputClass, 'resize-none min-h-[120px]')} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
            </Field>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Remove candidate?"
        description={deleting ? `This will permanently remove ${deleting.firstName} ${deleting.lastName} and their interviews.` : ''}
        confirmLabel="Remove"
        destructive
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function KanbanCard({
  cand, canManage, onEdit, onDelete, onMove,
}: {
  cand: Candidate; canManage: boolean;
  onEdit: () => void; onDelete: () => void;
  onMove: (s: CandidateStage) => void;
}) {
  const nextStage: Record<CandidateStage, CandidateStage | null> = {
    APPLIED: 'SCREENING', SCREENING: 'INTERVIEW', INTERVIEW: 'OFFER',
    OFFER: 'HIRED', HIRED: null, REJECTED: null, WITHDRAWN: null,
  };
  const nx = nextStage[cand.stage];

  return (
    <div className="rounded-xl bg-white/80 backdrop-blur-sm border border-stone-200/50 p-3 shadow-sm hover:shadow-lg hover:shadow-stone-200/50 hover:-translate-y-0.5 transition-all duration-300">
      {/* Avatar + name + rating */}
      <div className="flex items-start gap-2.5">
        <Avatar name={`${cand.firstName} ${cand.lastName}`} size={34} />
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-bold text-stone-900 truncate leading-tight">{cand.firstName} {cand.lastName}</p>
          <p className="text-[11px] text-stone-500 truncate">{cand.requisition?.code} · {cand.requisition?.title}</p>
        </div>
        {cand.rating && (
          <span className="flex-shrink-0 inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-500">
            <Star className="w-3 h-3 fill-current" />{cand.rating}
          </span>
        )}
      </div>

      {/* Meta */}
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-stone-500">
        <span className="inline-flex items-center gap-0.5"><Briefcase className="w-3 h-3" />{cand.experienceYears}yr</span>
        {cand.location && <span className="inline-flex items-center gap-0.5"><MapPin className="w-3 h-3" />{cand.location}</span>}
      </div>

      {/* Source + skills chips */}
      <div className="mt-1.5 flex flex-wrap gap-1">
        <span className="px-1.5 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[10px] font-semibold">
          {cand.source.replace(/_/g, ' ')}
        </span>
        {cand.skills.slice(0, 2).map((sk) => (
          <span key={sk} className="px-1.5 py-0.5 rounded-full bg-violet-50 text-violet-700 text-[10px] font-semibold">{sk}</span>
        ))}
      </div>

      {/* Actions */}
      {canManage && (
        <div className="mt-2.5 flex items-center gap-1">
          {nx && (
            <button
              onClick={() => onMove(nx)}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-gradient-to-r from-brand-500 to-brand-600 text-white text-[11px] font-bold hover:shadow-sm hover:shadow-brand-500/30 transition-all"
            >
              <ArrowRightCircle className="w-3 h-3" /> {nx}
            </button>
          )}
          <button onClick={onEdit} title="Edit" className="p-1.5 rounded-lg hover:bg-stone-100 transition">
            <Edit2 className="w-3.5 h-3.5 text-stone-500" />
          </button>
          {cand.stage !== 'REJECTED' && (
            <button onClick={() => onMove('REJECTED')} title="Reject" className="p-1.5 rounded-lg hover:bg-rose-50 transition">
              <XCircle className="w-3.5 h-3.5 text-rose-500" />
            </button>
          )}
          <button onClick={onDelete} title="Delete" className="p-1.5 rounded-lg hover:bg-stone-100 transition">
            <Trash2 className="w-3.5 h-3.5 text-stone-500" />
          </button>
        </div>
      )}
    </div>
  );
}

function CandidatesSearchParamsWrapper() {
  const searchParams = useSearchParams();
  const initialReqFilter = searchParams.get('requisitionId') || '';
  return <CandidatesPageInner initialReqFilter={initialReqFilter} />;
}

export default function CandidatesPage() {
  const { t } = useLocale();
  return (
    <Suspense fallback={
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
        <div className="h-8 w-48 bg-stone-200 rounded-lg animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 bg-stone-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-20 bg-stone-200 rounded-xl animate-pulse" />
        <div className="h-96 bg-stone-200 rounded-xl animate-pulse" />
      </div>
    }>
      <CandidatesSearchParamsWrapper />
    </Suspense>
  );
}
