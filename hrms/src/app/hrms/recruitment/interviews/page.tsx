'use client';

/**
 * Interviews — schedule, capture feedback, track upcoming/completed.
 * Wired to /api/hrms/recruitment/interviews.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle, Plus, Edit2, Trash2, Download, Calendar as CalIcon,
  Video, Phone, MapPin, Clock, CheckCircle2, XCircle, Loader2,
  Star, Search, ThumbsUp, AlertTriangle, RefreshCw,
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
import { useLocale } from '@/components/providers/LocaleProvider';

type InterviewRound = 'PHONE_SCREEN' | 'TECHNICAL' | 'BEHAVIORAL' | 'PANEL' | 'MANAGER' | 'HR_FINAL';
type InterviewStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED' | 'NO_SHOW';
type InterviewMode = 'ONSITE' | 'VIDEO' | 'PHONE';
type InterviewRecommendation = 'STRONG_HIRE' | 'HIRE' | 'NO_HIRE' | 'STRONG_NO_HIRE' | 'PENDING';

interface Interview {
  id: string;
  candidateId: string;
  requisitionId: string;
  round: InterviewRound;
  scheduledAt: string;
  durationMinutes: number;
  mode: InterviewMode;
  location?: string | null;
  interviewerNames: string[];
  status: InterviewStatus;
  recommendation: InterviewRecommendation;
  rating?: number | null;
  feedback?: string | null;
  strengths?: string | null;
  weaknesses?: string | null;
  candidate: { id: string; firstName: string; lastName: string; email: string; stage: string } | null;
  requisition: { id: string; title: string; code: string } | null;
}

interface IntStats {
  total: number; scheduled: number; completed: number; upcoming: number;
  thisWeek: number; avgRating: number;
}

interface ApiList { data: Interview[]; stats: IntStats }
interface ApiItem { data: Interview }

interface CandidateLite {
  id: string; firstName: string; lastName: string;
  requisitionId: string;
  requisition: { id: string; title: string; code: string } | null;
}

const STATUS_LABEL: Record<InterviewStatus, string> = {
  SCHEDULED: 'Scheduled', COMPLETED: 'Completed', CANCELLED: 'Cancelled',
  RESCHEDULED: 'Rescheduled', NO_SHOW: 'No show',
};

const STATUS_TONE: Record<InterviewStatus, PillTone> = {
  SCHEDULED: 'sky', COMPLETED: 'emerald', CANCELLED: 'stone',
  RESCHEDULED: 'amber', NO_SHOW: 'rose',
};

const ROUND_LABEL: Record<InterviewRound, string> = {
  PHONE_SCREEN: 'Phone screen', TECHNICAL: 'Technical', BEHAVIORAL: 'Behavioral',
  PANEL: 'Panel', MANAGER: 'Manager', HR_FINAL: 'HR final',
};

const REC_TONE: Record<InterviewRecommendation, PillTone> = {
  STRONG_HIRE: 'emerald', HIRE: 'emerald', NO_HIRE: 'rose', STRONG_NO_HIRE: 'rose', PENDING: 'stone',
};
const STATUS_BORDER: Record<InterviewStatus, string> = {
  SCHEDULED: 'border-l-sky-500', COMPLETED: 'border-l-emerald-500',
  CANCELLED: 'border-l-stone-300', RESCHEDULED: 'border-l-amber-500', NO_SHOW: 'border-l-rose-500',
};
const ROUND_BG: Record<InterviewRound, string> = {
  PHONE_SCREEN: 'bg-stone-100 text-stone-700', TECHNICAL: 'bg-violet-50 text-violet-700',
  BEHAVIORAL: 'bg-blue-50 text-blue-700', PANEL: 'bg-fuchsia-50 text-fuchsia-700',
  MANAGER: 'bg-amber-50 text-amber-700', HR_FINAL: 'bg-emerald-50 text-emerald-700',
};
const MODE_META: Record<InterviewMode, { cls: string }> = {
  VIDEO:  { cls: 'bg-sky-50 text-sky-700' },
  ONSITE: { cls: 'bg-emerald-50 text-emerald-700' },
  PHONE:  { cls: 'bg-amber-50 text-amber-700' },
};

interface Draft {
  candidateId: string;
  round: InterviewRound;
  scheduledDate: string; scheduledTime: string;
  durationMinutes: number;
  mode: InterviewMode;
  location: string;
  interviewerNames: string;
  status: InterviewStatus;
  recommendation: InterviewRecommendation;
  rating: string;
  feedback: string;
  strengths: string;
  weaknesses: string;
}

function defaultDraft(): Draft {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  now.setHours(now.getHours() + 24);
  return {
    candidateId: '',
    round: 'TECHNICAL',
    scheduledDate: now.toISOString().slice(0, 10),
    scheduledTime: '11:00',
    durationMinutes: 60,
    mode: 'VIDEO',
    location: '',
    interviewerNames: '',
    status: 'SCHEDULED',
    recommendation: 'PENDING',
    rating: '',
    feedback: '',
    strengths: '',
    weaknesses: '',
  };
}

export default function InterviewsPage() {
  const { t } = useLocale();
  const router = useRouter();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [items, setItems] = useState<Interview[]>([]);
  const [stats, setStats] = useState<IntStats>({ total: 0, scheduled: 0, completed: 0, upcoming: 0, thisWeek: 0, avgRating: 0 });
  const [candidates, setCandidates] = useState<CandidateLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [query, setQuery] = useSavedState<string>('interviews:query', '');
  const [statusFilter, setStatusFilter] = useSavedState<'all' | InterviewStatus>('interviews:status', 'all');
  const [roundFilter, setRoundFilter] = useSavedState<'all' | InterviewRound>('interviews:round', 'all');
  const [upcomingOnly, setUpcomingOnly] = useSavedState<boolean>('interviews:upcomingOnly', false);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Interview | null>(null);
  const [deleting, setDeleting] = useState<Interview | null>(null);
  const [draft, setDraft] = useState<Draft>(defaultDraft());

  // Pagination (client-side over filtered)
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  useEffect(() => { setPage(1); }, [query, statusFilter, roundFilter, upcomingOnly]);

  useEffect(() => { setRole(getActiveRole()); }, []);

  useEffect(() => {
    if (role && !hasHrmsPermission(role, 'VIEW_RECRUITMENT')) {
      toastError('Access denied', 'You do not have permission to view interviews.');
      router.push('/hrms/dashboard');
    }
  }, [role, router]);

  const canManage = hasHrmsPermission(role, 'MANAGE_INTERVIEWS');

  // Lookup candidates once
  useEffect(() => {
    (async () => {
      try {
        const r = await api.get<{ data: CandidateLite[] }>('/api/hrms/recruitment/candidates');
        setCandidates(r.data);
      } catch {
        /* silent */
      }
    })();
  }, []);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const r = await api.get<ApiList>('/api/hrms/recruitment/interviews', {
        status: statusFilter === 'all' ? undefined : statusFilter,
        round: roundFilter === 'all' ? undefined : roundFilter,
        upcoming: upcomingOnly ? 'true' : undefined,
      });
      setItems(r.data);
      setStats(r.stats);
    } catch (err) {
      toastError('Failed to load interviews', (err as Error).message);
      setFetchError((err as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, roundFilter, upcomingOnly]);

  useEffect(() => { fetchList(); }, [fetchList]);

  // Client-side search
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) =>
      (i.candidate ? `${i.candidate.firstName} ${i.candidate.lastName}` : '').toLowerCase().includes(q) ||
      (i.requisition?.title ?? '').toLowerCase().includes(q) ||
      i.interviewerNames.some((n) => n.toLowerCase().includes(q)) ||
      ROUND_LABEL[i.round].toLowerCase().includes(q),
    );
  }, [items, query]);

  function openCreate() { setDraft(defaultDraft()); setCreating(true); }
  function openEdit(i: Interview) {
    const at = new Date(i.scheduledAt);
    setDraft({
      candidateId: i.candidateId,
      round: i.round,
      scheduledDate: at.toISOString().slice(0, 10),
      scheduledTime: at.toTimeString().slice(0, 5),
      durationMinutes: i.durationMinutes,
      mode: i.mode,
      location: i.location ?? '',
      interviewerNames: i.interviewerNames.join(', '),
      status: i.status,
      recommendation: i.recommendation,
      rating: i.rating != null ? String(i.rating) : '',
      feedback: i.feedback ?? '',
      strengths: i.strengths ?? '',
      weaknesses: i.weaknesses ?? '',
    });
    setEditing(i);
  }

  async function submit() {
    if (!draft.candidateId || !draft.scheduledDate || !draft.scheduledTime) {
      toastError('Candidate, date and time are required');
      return;
    }
    setSaving(true);
    try {
      const scheduledAt = new Date(`${draft.scheduledDate}T${draft.scheduledTime}:00`).toISOString();
      const payload: Record<string, unknown> = {
        candidateId: draft.candidateId,
        round: draft.round,
        scheduledAt,
        durationMinutes: Number(draft.durationMinutes) || 60,
        mode: draft.mode,
        location: draft.location.trim() || null,
        interviewerNames: draft.interviewerNames.split(',').map((s) => s.trim()).filter(Boolean),
        status: draft.status,
        recommendation: draft.recommendation,
        rating: draft.rating ? Number(draft.rating) : null,
        feedback: draft.feedback.trim() || null,
        strengths: draft.strengths.trim() || null,
        weaknesses: draft.weaknesses.trim() || null,
      };
      if (editing) {
        await api.patch<ApiItem>(`/api/hrms/recruitment/interviews/${editing.id}`, payload);
        toastSuccess('Interview updated');
        emitAudit({ action: 'UPDATE', module: 'Recruitment', entityType: 'Interview', entityId: editing.id, description: `Updated ${ROUND_LABEL[draft.round]} interview` });
        setEditing(null);
      } else {
        await api.post<ApiItem>('/api/hrms/recruitment/interviews', payload);
        toastSuccess('Interview scheduled');
        emitAudit({ action: 'CREATE', module: 'Recruitment', entityType: 'Interview', description: `Scheduled ${ROUND_LABEL[draft.round]} interview` });
        setCreating(false);
      }
      setDraft(defaultDraft());
      await fetchList();
    } catch (err) {
      toastError(editing ? 'Update failed' : 'Schedule failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function quickStatus(i: Interview, status: InterviewStatus) {
    try {
      await api.patch(`/api/hrms/recruitment/interviews/${i.id}`, { status });
      toastSuccess(`Marked ${status.replace('_', ' ').toLowerCase()}`);
      emitAudit({ action: 'UPDATE', module: 'Recruitment', entityType: 'Interview', entityId: i.id, description: `Set interview status ${status}` });
      await fetchList();
    } catch (err) {
      toastError('Update failed', (err as Error).message);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/recruitment/interviews/${deleting.id}`);
      toastSuccess('Interview deleted');
      emitAudit({ action: 'DELETE', module: 'Recruitment', entityType: 'Interview', entityId: deleting.id, description: 'Deleted interview' });
      setDeleting(null);
      await fetchList();
    } catch (err) {
      toastError('Delete failed', (err as Error).message);
    }
  }

  function exportCsv() {
    const headers = ['Candidate', 'Requisition', 'Round', 'Scheduled', 'Mode', 'Status', 'Rating', 'Recommendation', 'Interviewers'];
    const lines = filtered.map((i) => [
      i.candidate ? `${i.candidate.firstName} ${i.candidate.lastName}` : '',
      i.requisition?.title ?? '',
      ROUND_LABEL[i.round],
      new Date(i.scheduledAt).toISOString(),
      i.mode, i.status,
      i.rating ?? '',
      i.recommendation,
      i.interviewerNames.join(' | '),
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interviews-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const statuses: Array<'all' | InterviewStatus> = ['all', 'SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW'];
  const rounds: Array<'all' | InterviewRound> = ['all', 'PHONE_SCREEN', 'TECHNICAL', 'BEHAVIORAL', 'PANEL', 'MANAGER', 'HR_FINAL'];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('recruitmentInterviews.eyebrow')}
        title={t('recruitmentInterviews.title')}
        description={t('recruitmentInterviews.description')}
        icon={MessageCircle}
        accent="sky"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Recruitment', href: '/hrms/recruitment' },
          { label: 'Interviews' },
        ]}
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={exportCsv} disabled={!filtered.length}>Export</Button>
            {canManage && <Button variant="primary" icon={Plus} onClick={openCreate}>Schedule interview</Button>}
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Scheduled"   value={stats.scheduled} icon={CalIcon}      accent="sky" />
        <StatCard label="Completed"   value={stats.completed} icon={CheckCircle2} accent="emerald" />
        <StatCard label="Upcoming"    value={stats.upcoming}  icon={Clock}        accent="violet" />
        <StatCard label="This week"   value={stats.thisWeek}  icon={Star}         accent="amber" />
      </div>

      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder="Search candidate, req, interviewer…">
          <div className="w-full sm:w-44">
            <Combobox
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as 'all' | InterviewStatus)}
              options={statuses.map((s) => ({ value: s, label: s === 'all' ? 'All status' : STATUS_LABEL[s] }))}
              ariaLabel="Status filter"
            />
          </div>
          <div className="w-full sm:w-44">
            <Combobox
              value={roundFilter}
              onChange={(v) => setRoundFilter(v as 'all' | InterviewRound)}
              options={rounds.map((r) => ({ value: r, label: r === 'all' ? 'All rounds' : ROUND_LABEL[r] }))}
              ariaLabel="Round filter"
            />
          </div>
          <button
            onClick={() => setUpcomingOnly((v) => !v)}
            className={cx(
              'px-3 py-2 rounded-lg border text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5',
              upcomingOnly
                ? 'bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-500/25'
                : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300 hover:text-stone-900',
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            Upcoming
          </button>
        </Toolbar>
      </SectionCard>

      {fetchError && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold">Failed to load interviews</p>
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
        title={`${filtered.length} interview${filtered.length !== 1 ? 's' : ''}`}
        description={loading ? 'Loading…' : 'Sorted by scheduled time'}
        padding="none"
      >
        {loading ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Search}
              title="No interviews"
              description="Schedule a new interview or change filters."
              action={
                <div className="flex items-center flex-wrap justify-center gap-2">
                  {(query || statusFilter !== 'all' || roundFilter !== 'all' || upcomingOnly) && (
                    <Button variant="secondary" onClick={() => { setQuery(''); setStatusFilter('all'); setRoundFilter('all'); setUpcomingOnly(false); }}>Clear filters</Button>
                  )}
                  {canManage && <Button variant="primary" icon={Plus} onClick={openCreate}>Schedule interview</Button>}
                </div>
              }
            />
          </div>
        ) : (
          <>
          <div className="p-3 sm:p-4 space-y-2.5">
            <AnimatePresence>
              {filtered.slice((page - 1) * pageSize, page * pageSize).map((i, idx) => {
                const at = new Date(i.scheduledAt);
                const inFuture = at.getTime() > Date.now();
                const isUpcoming = inFuture && i.status === 'SCHEDULED';
                const modeIcon = i.mode === 'VIDEO' ? Video : i.mode === 'PHONE' ? Phone : MapPin;
                const ModeIcon = modeIcon;
                const candName = i.candidate ? `${i.candidate.firstName} ${i.candidate.lastName}` : 'Unknown candidate';
                return (
                  <motion.div
                    key={i.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: Math.min(idx * 0.02, 0.3) }}
                    className={cx(
                      'rounded-xl bg-white/80 backdrop-blur-sm border border-stone-200/50 border-l-4 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-start gap-4',
                      'hover:shadow-lg hover:shadow-stone-200/50 hover:-translate-y-0.5 transition-all duration-300',
                      STATUS_BORDER[i.status],
                      (i.status === 'CANCELLED' || i.status === 'NO_SHOW') && 'opacity-70',
                    )}
                  >
                    {/* Left content */}
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <Avatar name={candName} size={40} />
                      <div className="min-w-0 flex-1">
                        {/* Name + badges */}
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-stone-900">{candName}</p>
                          <Pill tone={STATUS_TONE[i.status]}>{i.status.replace(/_/g, ' ')}</Pill>
                          <span className={cx('px-2 py-0.5 rounded-full text-[11px] font-bold', ROUND_BG[i.round])}>
                            {ROUND_LABEL[i.round]}
                          </span>
                          {i.recommendation !== 'PENDING' && (
                            <Pill tone={REC_TONE[i.recommendation]}>{i.recommendation.replace(/_/g, ' ')}</Pill>
                          )}
                          {i.rating && (
                            <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-500">
                              <Star className="w-3.5 h-3.5 fill-current" />{i.rating}
                            </span>
                          )}
                          {isUpcoming && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-[11px] font-bold animate-pulse">
                              <Clock className="w-3 h-3" /> Upcoming
                            </span>
                          )}
                        </div>

                        {/* Requisition */}
                        {i.requisition && (
                          <p className="mt-0.5 text-[12px] text-stone-500">
                            <span className="font-mono bg-stone-100 px-1 rounded text-stone-500 mr-1">{i.requisition.code}</span>
                            {i.requisition.title}
                          </p>
                        )}

                        {/* Date + mode + duration chips */}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className={cx(
                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border',
                            isUpcoming ? 'bg-sky-50 text-sky-700 border-sky-200' : 'bg-stone-100 text-stone-600 border-stone-200',
                          )}>
                            <CalIcon className="w-3.5 h-3.5" />
                            {at.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                          </span>
                          <span className={cx('inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold', MODE_META[i.mode].cls)}>
                            <ModeIcon className="w-3 h-3" />{i.mode}
                          </span>
                          <span className="text-xs text-stone-400 font-medium">{i.durationMinutes}m</span>
                        </div>

                        {/* Interviewer chips */}
                        {i.interviewerNames.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {i.interviewerNames.map((n) => (
                              <span key={n} className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 text-[11px] font-semibold">{n}</span>
                            ))}
                          </div>
                        )}

                        {/* Feedback quote */}
                        {i.feedback && (
                          <p className="mt-2.5 text-xs text-stone-600 line-clamp-2 border-l-2 border-stone-300 pl-2.5 italic">{i.feedback}</p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    {canManage && (
                      <div className="flex items-center gap-1.5 flex-wrap lg:flex-shrink-0 lg:pt-0.5">
                        {i.status === 'SCHEDULED' && (
                          <>
                            <Button variant="ghost" size="sm" icon={ThumbsUp} onClick={() => quickStatus(i, 'COMPLETED')}>Done</Button>
                            <Button variant="ghost" size="sm" icon={XCircle} onClick={() => quickStatus(i, 'CANCELLED')}>Cancel</Button>
                          </>
                        )}
                        <Button variant="secondary" size="sm" icon={Edit2} onClick={() => openEdit(i)}>Edit</Button>
                        <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(i)} />
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
          <Pagination
            page={page}
            totalPages={Math.max(1, Math.ceil(filtered.length / pageSize))}
            total={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
          />
          </>
        )}
      </SectionCard>

      {/* Create / Edit modal */}
      <Modal
        open={creating || !!editing}
        onClose={() => { setCreating(false); setEditing(null); setDraft(defaultDraft()); }}
        title={editing ? 'Edit interview' : 'Schedule interview'}
        description="Pick the candidate, round, time, and capture feedback once it's done."
        size="lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={() => { setCreating(false); setEditing(null); setDraft(defaultDraft()); }} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submit} disabled={saving} icon={saving ? Loader2 : undefined}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Schedule'}
            </Button>
          </div>
        }
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="Candidate" required>
              <Combobox
                value={draft.candidateId}
                onChange={(v) => setDraft({ ...draft, candidateId: v })}
                options={candidates.map((c) => ({
                  value: c.id,
                  label: `${c.firstName} ${c.lastName}`,
                  description: c.requisition ? `${c.requisition.code} \u00b7 ${c.requisition.title}` : undefined,
                }))}
                placeholder="Select candidate…"
                ariaLabel="Candidate"
              />
            </Field>
          </div>
          <Field label="Round" required>
            <Combobox
              value={draft.round}
              onChange={(v) => setDraft({ ...draft, round: v as InterviewRound })}
              options={(Object.keys(ROUND_LABEL) as InterviewRound[]).map((r) => ({ value: r, label: ROUND_LABEL[r] }))}
              ariaLabel="Round"
            />
          </Field>
          <Field label="Status">
            <Combobox
              value={draft.status}
              onChange={(v) => setDraft({ ...draft, status: v as InterviewStatus })}
              options={(['SCHEDULED','COMPLETED','CANCELLED','RESCHEDULED','NO_SHOW'] as InterviewStatus[]).map((s) => ({ value: s, label: s.replace('_', ' ') }))}
              ariaLabel="Status"
            />
          </Field>
          <Field label="Date" required>
            <input type="date" className={inputClass} value={draft.scheduledDate} onChange={(e) => setDraft({ ...draft, scheduledDate: e.target.value })} />
          </Field>
          <Field label="Time" required>
            <input type="time" className={inputClass} value={draft.scheduledTime} onChange={(e) => setDraft({ ...draft, scheduledTime: e.target.value })} />
          </Field>
          <Field label="Duration (minutes)">
            <input type="number" min="15" step="15" className={inputClass} value={draft.durationMinutes} onChange={(e) => setDraft({ ...draft, durationMinutes: Number(e.target.value) })} />
          </Field>
          <Field label="Mode">
            <Combobox
              value={draft.mode}
              onChange={(v) => setDraft({ ...draft, mode: v as InterviewMode })}
              options={[
                { value: 'VIDEO', label: 'Video' },
                { value: 'ONSITE', label: 'Onsite' },
                { value: 'PHONE', label: 'Phone' },
              ]}
              ariaLabel="Mode"
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Location / video link" hint="Meeting room or URL">
              <input className={inputClass} value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Interviewers (comma-separated names)">
              <input className={inputClass} value={draft.interviewerNames} onChange={(e) => setDraft({ ...draft, interviewerNames: e.target.value })} placeholder="Priya Sharma, Rahul Verma" />
            </Field>
          </div>
          <Field label="Recommendation">
            <Combobox
              value={draft.recommendation}
              onChange={(v) => setDraft({ ...draft, recommendation: v as InterviewRecommendation })}
              options={[
                { value: 'PENDING', label: 'Pending' },
                { value: 'STRONG_HIRE', label: 'Strong hire' },
                { value: 'HIRE', label: 'Hire' },
                { value: 'NO_HIRE', label: 'No hire' },
                { value: 'STRONG_NO_HIRE', label: 'Strong no hire' },
              ]}
              ariaLabel="Recommendation"
            />
          </Field>
          <Field label="Rating (1-5)">
            <input type="number" min="0" max="5" step="0.5" className={inputClass} value={draft.rating} onChange={(e) => setDraft({ ...draft, rating: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Feedback summary">
              <textarea rows={3} className={cx(inputClass, 'resize-none min-h-[120px]')} value={draft.feedback} onChange={(e) => setDraft({ ...draft, feedback: e.target.value })} />
            </Field>
          </div>
          <Field label="Strengths">
            <textarea rows={2} className={cx(inputClass, 'resize-none min-h-[80px]')} value={draft.strengths} onChange={(e) => setDraft({ ...draft, strengths: e.target.value })} />
          </Field>
          <Field label="Areas to improve">
            <textarea rows={2} className={cx(inputClass, 'resize-none min-h-[80px]')} value={draft.weaknesses} onChange={(e) => setDraft({ ...draft, weaknesses: e.target.value })} />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Delete interview?"
        description={deleting ? `This will remove the ${ROUND_LABEL[deleting.round]} interview for ${deleting.candidate ? `${deleting.candidate.firstName} ${deleting.candidate.lastName}` : 'this candidate'}.` : ''}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
