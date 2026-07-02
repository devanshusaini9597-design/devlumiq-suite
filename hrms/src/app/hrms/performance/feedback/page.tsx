'use client';

/**
 * 360° Feedback — full-stack feed wired to /api/hrms/performance/feedback.
 * Give feedback, mark viewed, delete-own-pending, filter by relationship/status.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare, Plus, Trophy, TrendingUp, Download, Search,
  Users as UsersIcon, Eye, Trash2, Loader2, ChevronLeft, ChevronRight, ShieldCheck,
  Send, Lock,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, Avatar, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, cx, type PillTone, Combobox,
} from '@/components/hrms/ui';
import { HrmsRole } from '@/lib/hrms-db';
import {
  api, getActiveRole, getCurrentEmployeeId, setCurrentEmployeeId, fetchCurrentEmployee,
  toastError, toastSuccess,
  type ApiListResponse, type ApiItemResponse,
} from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type Relationship = 'MANAGER' | 'PEER' | 'DIRECT_REPORT' | 'CROSS_FUNCTIONAL' | 'SELF';
type FStatus = 'PENDING' | 'SUBMITTED' | 'VIEWED';

interface PersonRef {
  id: string;
  employeeCode?: string | null;
  firstName: string;
  lastName: string;
  email?: string | null;
  department?: { id: string; name: string; code: string } | null;
  designation?: { id?: string; title: string } | null;
}

interface Ratings {
  communication?: number;
  collaboration?: number;
  technical?: number;
  leadership?: number;
  overall?: number;
}

interface FeedbackItem {
  id: string;
  subjectEmployeeId: string;
  reviewerEmployeeId: string;
  isAnonymous: boolean;
  relationship: Relationship;
  strengths: string;
  areasForImprovement: string;
  feedback: string;
  ratings: Ratings | null;
  status: FStatus;
  submittedAt?: string | null;
  createdAt: string;
  subjectEmployee: PersonRef;
  reviewerEmployee: PersonRef;
}

interface FeedbackListResponse extends ApiListResponse<FeedbackItem> {
  filters?: { relationships?: Relationship[]; statuses?: FStatus[] };
  stats?: {
    total: number;
    submitted: number;
    pending: number;
    anonymous: number;
    contributors: number;
    relationshipBreakdown: { relationship: string; count: number }[];
    statusBreakdown: { status: string; count: number }[];
  };
}

interface LookupEmployee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  email?: string | null;
  designation?: { title: string } | null;
  department?: { name: string } | null;
}

interface LookupsResp { data: { employees: LookupEmployee[] }; }

const RELATIONSHIP_TONE: Record<Relationship, PillTone> = {
  MANAGER: 'violet',
  PEER: 'sky',
  DIRECT_REPORT: 'amber',
  CROSS_FUNCTIONAL: 'brand',
  SELF: 'stone',
};

const STATUS_TONE: Record<FStatus, PillTone> = {
  PENDING: 'amber',
  SUBMITTED: 'sky',
  VIEWED: 'emerald',
};

const PAGE_SIZE = 20;

// ─────────────────────────────────────────────────────────────────────────────
// Drafts
// ─────────────────────────────────────────────────────────────────────────────

interface CreateDraft {
  subjectEmployeeId: string;
  relationship: Relationship;
  isAnonymous: boolean;
  strengths: string;
  areasForImprovement: string;
  feedback: string;
  rCommunication: number;
  rCollaboration: number;
  rTechnical: number;
  rLeadership: number;
  rOverall: number;
  submitNow: boolean;
}

const EMPTY_CREATE: CreateDraft = {
  subjectEmployeeId: '',
  relationship: 'PEER',
  isAnonymous: false,
  strengths: '',
  areasForImprovement: '',
  feedback: '',
  rCommunication: 4,
  rCollaboration: 4,
  rTechnical: 4,
  rLeadership: 3,
  rOverall: 4,
  submitNow: true,
};

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function FeedbackPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>('');

  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [stats, setStats] = useState<FeedbackListResponse['stats'] | null>(null);
  const [employees, setEmployees] = useState<LookupEmployee[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState('');
  const [relationshipFilter, setRelationshipFilter] = useState<'all' | Relationship>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | FStatus>('all');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState<FeedbackItem | null>(null);
  const [deleting, setDeleting] = useState<FeedbackItem | null>(null);
  const [createDraft, setCreateDraft] = useState<CreateDraft>(EMPTY_CREATE);

  // Init
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setRole(getActiveRole());
    const cached = getCurrentEmployeeId();
    if (cached) setCurrentUserId(cached);
    else {
      // For HRMS-login users: email lives in the hrms_session blob, not the standalone
      // 'userEmail' key. Copy it so fetchCurrentEmployee() can resolve via /api/hrms/me.
      try {
        const blob = localStorage.getItem('hrms_session');
        const session = blob ? (JSON.parse(blob) as { email?: string }) : null;
        if (session?.email && !localStorage.getItem('userEmail')) {
          localStorage.setItem('userEmail', session.email);
        }
      } catch { /* ignore parse errors */ }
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
      const r = await api.get<FeedbackListResponse>('/api/hrms/performance/feedback', {
        page,
        limit: PAGE_SIZE,
        relationship: relationshipFilter === 'all' ? undefined : relationshipFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
        includeStats: 'true',
      });
      const q = query.trim().toLowerCase();
      const data = q
        ? (r.data ?? []).filter((f) =>
            f.feedback.toLowerCase().includes(q) ||
            (f.strengths ?? '').toLowerCase().includes(q) ||
            `${f.subjectEmployee.firstName} ${f.subjectEmployee.lastName}`.toLowerCase().includes(q) ||
            `${f.reviewerEmployee.firstName} ${f.reviewerEmployee.lastName}`.toLowerCase().includes(q),
          )
        : r.data;
      setItems(data);
      setStats(r.stats ?? null);
      setTotalPages(r.pagination?.totalPages ?? 1);
      setTotal(r.pagination?.total ?? data.length);
    } catch (err) {
      toastError('Failed to load feedback', (err as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, relationshipFilter, statusFilter, query]);

  useEffect(() => { fetchList(); }, [fetchList]);
  useEffect(() => { setPage(1); }, [relationshipFilter, statusFilter, query]);

  // Resolve currentUserId by email-matching the employees list (handles SUPER_ADMIN
  // whose login email may not have a /api/hrms/me row but IS in the Employee table).
  useEffect(() => {
    if (currentUserId || !employees.length) return;
    try {
      const email = (
        localStorage.getItem('userEmail') ??
        (() => {
          const blob = localStorage.getItem('hrms_session');
          return blob ? (JSON.parse(blob) as { email?: string }).email ?? '' : '';
        })()
      ).toLowerCase();
      const found = email ? employees.find((emp) => (emp.email ?? '').toLowerCase() === email) : null;
      if (found) {
        setCurrentUserId(found.id);
        setCurrentEmployeeId(found.id);
      }
    } catch { /* ignore */ }
  }, [employees, currentUserId]);

  async function exportCSV() {
    try {
      const r = await api.get<FeedbackListResponse>('/api/hrms/performance/feedback', {
        page: 1, limit: 1000,
        relationship: relationshipFilter === 'all' ? undefined : relationshipFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
        includeStats: 'true',
      });
      const rows = r.data;
      const cols = ['Reviewer', 'Subject', 'Relationship', 'Status', 'Anonymous', 'Feedback', 'Strengths', 'Areas', 'Overall', 'Date'];
      const csv = [
        cols.join(','),
        ...rows.map((f) => [
          `"${f.isAnonymous ? 'Anonymous' : f.reviewerEmployee.firstName + ' ' + f.reviewerEmployee.lastName}"`,
          `"${f.subjectEmployee.firstName} ${f.subjectEmployee.lastName}"`,
          f.relationship, f.status,
          f.isAnonymous ? 'Yes' : 'No',
          `"${(f.feedback ?? '').replace(/"/g, '""')}"`,
          `"${(f.strengths ?? '').replace(/"/g, '""')}"`,
          `"${(f.areasForImprovement ?? '').replace(/"/g, '""')}"`,
          f.ratings?.overall ?? '',
          f.submittedAt ? f.submittedAt.slice(0, 10) : '',
        ].join(',')),
      ].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `feedback-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toastSuccess('Exported', `${rows.length} feedback entries downloaded`);
    } catch (err) {
      toastError('Export failed', (err as Error).message);
    }
  }

  // Submit create
  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    // Last-resort: resolve reviewer ID by matching session email in the employee list
    let reviewerId = currentUserId;
    if (!reviewerId && employees.length) {
      try {
        const email = (
          localStorage.getItem('userEmail') ??
          (() => {
            const blob = localStorage.getItem('hrms_session');
            return blob ? (JSON.parse(blob) as { email?: string }).email ?? '' : '';
          })()
        ).toLowerCase();
        const found = email ? employees.find((emp) => (emp.email ?? '').toLowerCase() === email) : null;
        if (found) {
          reviewerId = found.id;
          setCurrentUserId(found.id);
          setCurrentEmployeeId(found.id);
        }
      } catch { /* ignore */ }
    }
    if (!reviewerId) {
      toastError('Not signed in', 'Could not resolve your employee record');
      return;
    }
    if (!createDraft.subjectEmployeeId || !createDraft.feedback.trim()) {
      toastError('Missing fields', 'Pick a subject and write feedback');
      return;
    }
    if (createDraft.subjectEmployeeId === currentUserId && createDraft.relationship !== 'SELF') {
      toastError('Invalid combination', 'Subject is yourself — set relationship to SELF');
      return;
    }
    setSaving(true);
    try {
      await api.post<ApiItemResponse<FeedbackItem>>('/api/hrms/performance/feedback', {
        subjectEmployeeId: createDraft.subjectEmployeeId,
        reviewerEmployeeId: reviewerId,
        relationship: createDraft.relationship,
        isAnonymous: createDraft.isAnonymous,
        strengths: createDraft.strengths,
        areasForImprovement: createDraft.areasForImprovement,
        feedback: createDraft.feedback,
        ratings: {
          communication: createDraft.rCommunication,
          collaboration: createDraft.rCollaboration,
          technical: createDraft.rTechnical,
          leadership: createDraft.rLeadership,
          overall: createDraft.rOverall,
        },
        submitNow: createDraft.submitNow,
      });
      toastSuccess('Feedback shared', createDraft.submitNow ? 'Submitted to recipient' : 'Saved as draft');
      setCreating(false);
      setCreateDraft(EMPTY_CREATE);
      await fetchList();
    } catch (err) {
      toastError('Could not share feedback', (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function submitDelete() {
    if (!deleting) return;
    try {
      await api.delete(
        `/api/hrms/performance/feedback/${deleting.id}`,
      );
      toastSuccess('Feedback deleted');
      setDeleting(null);
      await fetchList();
    } catch (err) {
      toastError('Delete failed', (err as Error).message);
    }
  }

  async function markViewed(f: FeedbackItem) {
    try {
      await api.patch<ApiItemResponse<FeedbackItem>>(
        `/api/hrms/performance/feedback/${f.id}`,
        { markViewed: true },
      );
      setItems((prev) => prev.map((x) => (x.id === f.id ? { ...x, status: 'VIEWED' } : x)));
    } catch (err) {
      toastError('Could not mark viewed', (err as Error).message);
    }
  }

  // Derived stats
  const totalShown    = total;
  const submitted     = stats?.submitted ?? 0;
  const pending       = stats?.pending ?? 0;
  const anonymous     = stats?.anonymous ?? 0;
  const contributors  = stats?.contributors ?? 0;

  const leaderboard = useMemo(() => {
    const tally = new Map<string, { name: string; count: number; ratingSum: number }>();
    items.forEach((f) => {
      if (f.isAnonymous && f.reviewerEmployee.id === 'anonymous') return;
      const key = f.reviewerEmployee.id;
      const cur = tally.get(key) ?? {
        name: `${f.reviewerEmployee.firstName} ${f.reviewerEmployee.lastName}`.trim(),
        count: 0,
        ratingSum: 0,
      };
      cur.count += 1;
      cur.ratingSum += f.ratings?.overall ?? 0;
      tally.set(key, cur);
    });
    return Array.from(tally.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [items]);
  const leaderboardMax = leaderboard[0]?.count ?? 1;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('performanceFeedback.eyebrow')}
        title={t('performanceFeedback.title')}
        description={t('performanceFeedback.description')}
        icon={MessageSquare}
        accent="brand"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Performance', href: '/hrms/performance' },
          { label: 'Feedback' },
        ]}
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={exportCSV}>Export</Button>
            {employees.length > 0 && !currentUserId ? (
              <span
                title="Your account has no employee record — only employees can give feedback"
                className="cursor-not-allowed"
              >
                <Button variant="primary" icon={Plus} disabled className="pointer-events-none opacity-50">
                  Give feedback
                </Button>
              </span>
            ) : (
              <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Give feedback</Button>
            )}
          </>
        }
      />

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total"        value={totalShown}    icon={MessageSquare} accent="brand"   hint="Visible to you" />
        <StatCard label="Submitted"    value={submitted}     icon={Send}          accent="emerald" hint="Sent to recipient" />
        <StatCard label="Pending"      value={pending}       icon={Lock}          accent={pending > 0 ? 'amber' : 'emerald'} hint="Drafts not yet sent" />
        <StatCard label="Contributors" value={contributors}  icon={UsersIcon}     accent="violet"  hint="Unique givers" />
      </div>

      {/* Filter + feed — full width */}
      <div className="space-y-4 sm:space-y-6">
          <SectionCard padding="sm">
            <div className="space-y-2.5">
              {/* Row 1: search + status Combobox — stacks on mobile */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="relative flex-1 min-w-0 w-full">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search feedback, subject, reviewer…"
                    className={cx(inputClass, 'pl-9')}
                  />
                </div>
                <div className="w-full sm:w-40 flex-shrink-0">
                  <Combobox
                    value={statusFilter}
                    onChange={(v) => setStatusFilter((v || 'all') as 'all' | FStatus)}
                    options={[
                      { value: 'all', label: 'Any status' },
                      ...(['PENDING', 'SUBMITTED', 'VIEWED'] as FStatus[]).map((s) => ({ value: s, label: prettyStatus(s) })),
                    ]}
                    placeholder="Any status"
                    ariaLabel="Filter by feedback status"
                  />
                </div>
              </div>
              {/* Row 2: relationship chips — horizontal scroll */}
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
                <FilterChip active={relationshipFilter === 'all'} onClick={() => setRelationshipFilter('all')}>All</FilterChip>
                {(['MANAGER', 'PEER', 'DIRECT_REPORT', 'CROSS_FUNCTIONAL', 'SELF'] as Relationship[]).map((r) => (
                  <FilterChip key={r} active={relationshipFilter === r} onClick={() => setRelationshipFilter(r)}>
                    {prettyStatus(r)}
                  </FilterChip>
                ))}
              </div>
            </div>
          </SectionCard>

          {/* Feed */}
          <SectionCard
            title={`${total} pieces`}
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
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
              </div>
            ) : items.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No feedback yet"
                description="Be the first to share constructive feedback with a colleague."
                action={<Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>Give feedback</Button>}
              />
            ) : (
              <>
              <ul className="divide-y divide-stone-100 -mx-4 sm:-mx-5">
                <AnimatePresence>
                  {items.map((f) => {
                    const subjName = `${f.subjectEmployee.firstName} ${f.subjectEmployee.lastName}`;
                    const revName = f.isAnonymous && f.reviewerEmployee.id === 'anonymous'
                      ? 'Anonymous'
                      : `${f.reviewerEmployee.firstName} ${f.reviewerEmployee.lastName}`.trim();
                    const isMine    = f.reviewerEmployeeId === currentUserId;
                    const isMyInbox = f.subjectEmployeeId === currentUserId;
                    const canDelete = isMine && f.status === 'PENDING';
                    return (
                      <motion.li
                        key={f.id}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="group px-4 sm:px-5 py-3.5 first:pt-1 last:pb-0.5 hover:bg-stone-50/60 transition-colors"
                      >
                        <header className="flex items-start gap-3">
                          <Avatar name={revName === 'Anonymous' ? 'A A' : revName} size={40} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-3 flex-wrap">
                              <p className="text-sm text-stone-700">
                                <span className="font-semibold text-stone-900">{revName}</span>
                                <span className="text-stone-400 mx-1.5">→</span>
                                <span className="font-semibold text-stone-900">{subjName}</span>
                              </p>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Pill tone={RELATIONSHIP_TONE[f.relationship]}>{prettyStatus(f.relationship)}</Pill>
                                <Pill tone={STATUS_TONE[f.status]}>{prettyStatus(f.status)}</Pill>
                                {f.isAnonymous && <Pill tone="stone" icon={ShieldCheck}>Anonymous</Pill>}
                              </div>
                            </div>
                            <p className="text-[11px] text-stone-400 mt-0.5">
                              {f.submittedAt ? new Date(f.submittedAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Draft'}
                            </p>
                          </div>
                        </header>
                        <blockquote className="mt-2 sm:pl-[52px] text-sm text-stone-700 leading-relaxed">
                          “{f.feedback}”
                        </blockquote>
                        {(f.strengths || f.areasForImprovement) && (
                          <div className="mt-2 sm:pl-[52px] grid sm:grid-cols-2 gap-1.5 text-xs">
                            {f.strengths && (
                              <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 px-3 py-2">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Strengths</p>
                                <p className="text-emerald-900 font-medium">{f.strengths}</p>
                              </div>
                            )}
                            {f.areasForImprovement && (
                              <div className="rounded-lg border border-amber-100 bg-amber-50/60 px-3 py-2">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Improve</p>
                                <p className="text-amber-900 font-medium">{f.areasForImprovement}</p>
                              </div>
                            )}
                          </div>
                        )}
                        {f.ratings && Object.keys(f.ratings).length > 0 && (
                          <div className="mt-2 sm:pl-[52px]">
                            <RatingsRow ratings={f.ratings} />
                          </div>
                        )}
                        <footer className="mt-2 sm:pl-[52px] flex flex-wrap items-center gap-1">
                          <Button variant="ghost" size="sm" icon={Eye} onClick={() => setViewing(f)}>View</Button>
                          {isMyInbox && f.status === 'SUBMITTED' && (
                            <Button variant="primary" size="sm" icon={ShieldCheck} onClick={() => markViewed(f)}>
                              Mark viewed
                            </Button>
                          )}
                          {canDelete && (
                            <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(f)}>Delete draft</Button>
                          )}
                        </footer>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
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
              </>
            )}
          </SectionCard>
      </div>

      {/* Analytics row */}
      <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
          <SectionCard
            title="Top contributors"
            description="Most active givers this page"
            actions={<Pill tone="amber" icon={Trophy}>Live</Pill>}
            padding="none"
          >
            {leaderboard.length === 0 ? (
              <EmptyState icon={UsersIcon} title="Nothing yet" />
            ) : (
              <ul className="divide-y divide-stone-100">
                {leaderboard.map((l, i) => (
                  <li key={l.name + i} className="p-3 flex items-center gap-3">
                    <div className={cx(
                      'w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-extrabold flex-shrink-0 shadow-sm bg-gradient-to-br',
                      i === 0 ? 'from-amber-500 to-orange-600' :
                      i === 1 ? 'from-stone-400 to-stone-600' :
                      i === 2 ? 'from-orange-600 to-rose-600' :
                                'from-stone-300 to-stone-500',
                    )}>
                      {i + 1}
                    </div>
                    <Avatar name={l.name || '?'} size={28} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-stone-900 truncate">{l.name || 'Anonymous'}</p>
                      <div className="h-1 mt-1 bg-stone-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-500"
                          style={{ width: `${(l.count / leaderboardMax) * 100}%` }}
                        />
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-stone-900">
                      <MessageSquare className="w-3 h-3 text-brand-500" /> {l.count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="Relationship mix" description="Across visible feedback">
            {stats?.relationshipBreakdown.length ? (
              <ul className="space-y-3">
                {stats.relationshipBreakdown.map((r) => {
                  const pct = stats.total ? Math.round((r.count / stats.total) * 100) : 0;
                  const tone = RELATIONSHIP_TONE[r.relationship as Relationship] || 'stone';
                  const grad =
                    tone === 'violet' ? 'from-violet-500 to-fuchsia-600' :
                    tone === 'sky' ? 'from-sky-500 to-indigo-600' :
                    tone === 'amber' ? 'from-amber-500 to-orange-600' :
                    tone === 'brand' ? 'from-brand-500 to-teal-600' :
                                       'from-stone-400 to-stone-600';
                  return (
                    <li key={r.relationship}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-stone-900">{prettyStatus(r.relationship)}</span>
                        <span className="font-mono text-stone-500">{r.count} · {pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6 }}
                          className={cx('h-full rounded-full bg-gradient-to-r', grad)}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="text-sm text-stone-500">No data yet.</p>}
          </SectionCard>
      </div>

      {/* Create modal */}
      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Give feedback"
        description="Honest, constructive feedback helps your colleagues grow."
        icon={MessageSquare}
        accent="brand"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={submitCreate} disabled={saving}>
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Sharing</> : (createDraft.submitNow ? 'Share now' : 'Save draft')}
            </Button>
          </>
        }
      >
        <form onSubmit={submitCreate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Subject" required>
              <Combobox
                value={createDraft.subjectEmployeeId}
                onChange={(v) => setCreateDraft({ ...createDraft, subjectEmployeeId: v })}
                placeholder="Choose colleague…"
                options={employees
                  .filter((emp) => emp.id !== currentUserId)
                  .map((emp) => ({
                    value: emp.id,
                    label: `${emp.firstName} ${emp.lastName}`,
                    description: `${emp.employeeCode}${emp.department ? ' · ' + emp.department.name : ''}`,
                  }))}
                ariaLabel="Select feedback subject"
              />
            </Field>
            <Field label="Relationship" required>
              <Combobox
                value={createDraft.relationship}
                onChange={(v) => setCreateDraft({ ...createDraft, relationship: v as Relationship })}
                options={(['PEER','MANAGER','DIRECT_REPORT','CROSS_FUNCTIONAL','SELF'] as Relationship[]).map((r) => ({ value: r, label: prettyStatus(r) }))}
                ariaLabel="Select relationship type"
              />
            </Field>
          </div>

          <Field label="Feedback" required hint="What worked? What can be even better?">
            <textarea
              rows={4}
              value={createDraft.feedback}
              onChange={(e) => setCreateDraft({ ...createDraft, feedback: e.target.value })}
              className={cx(inputClass, 'resize-none min-h-[100px]')}
              required
            />
          </Field>

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Strengths">
              <textarea
                rows={2}
                value={createDraft.strengths}
                onChange={(e) => setCreateDraft({ ...createDraft, strengths: e.target.value })}
                className={cx(inputClass, 'resize-none min-h-[72px]')}
              />
            </Field>
            <Field label="Areas to improve">
              <textarea
                rows={2}
                value={createDraft.areasForImprovement}
                onChange={(e) => setCreateDraft({ ...createDraft, areasForImprovement: e.target.value })}
                className={cx(inputClass, 'resize-none min-h-[72px]')}
              />
            </Field>
          </div>

          <div className="rounded-xl border border-stone-100 bg-stone-50/60 p-3 sm:p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">Ratings · 1 to 5</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <RatingSlider label="Communication"  value={createDraft.rCommunication} onChange={(v) => setCreateDraft({ ...createDraft, rCommunication: v })} />
              <RatingSlider label="Collaboration"  value={createDraft.rCollaboration} onChange={(v) => setCreateDraft({ ...createDraft, rCollaboration: v })} />
              <RatingSlider label="Technical"      value={createDraft.rTechnical}     onChange={(v) => setCreateDraft({ ...createDraft, rTechnical: v })} />
              <RatingSlider label="Leadership"     value={createDraft.rLeadership}    onChange={(v) => setCreateDraft({ ...createDraft, rLeadership: v })} />
              <RatingSlider label="Overall"        value={createDraft.rOverall}       onChange={(v) => setCreateDraft({ ...createDraft, rOverall: v })} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-stone-700 font-semibold">
              <input
                type="checkbox"
                checked={createDraft.isAnonymous}
                onChange={(e) => setCreateDraft({ ...createDraft, isAnonymous: e.target.checked })}
                className="rounded border-stone-300 text-brand-600 focus:ring-brand-500/30"
              />
              Submit anonymously
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-stone-700 font-semibold">
              <input
                type="checkbox"
                checked={createDraft.submitNow}
                onChange={(e) => setCreateDraft({ ...createDraft, submitNow: e.target.checked })}
                className="rounded border-stone-300 text-brand-600 focus:ring-brand-500/30"
              />
              Send to recipient now
            </label>
          </div>
        </form>
      </Modal>

      {/* View modal */}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title="Feedback details"
        icon={Eye}
        accent="brand"
        size="md"
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={RELATIONSHIP_TONE[viewing.relationship]}>{prettyStatus(viewing.relationship)}</Pill>
              <Pill tone={STATUS_TONE[viewing.status]}>{prettyStatus(viewing.status)}</Pill>
              {viewing.isAnonymous && <Pill tone="stone" icon={ShieldCheck}>Anonymous</Pill>}
            </div>
            <DetailBlock title="Feedback">{viewing.feedback}</DetailBlock>
            {viewing.strengths && <DetailBlock title="Strengths">{viewing.strengths}</DetailBlock>}
            {viewing.areasForImprovement && <DetailBlock title="Improve">{viewing.areasForImprovement}</DetailBlock>}
            {viewing.ratings && <RatingsRow ratings={viewing.ratings} />}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={submitDelete}
        title="Delete this draft?"
        description="Pending drafts can be deleted by their author. This cannot be undone."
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

function RatingSlider({
  label, value, onChange,
}: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs font-semibold mb-1">
        <span className="text-stone-700">{label}</span>
        <span className="font-mono text-stone-900">{value} / 5</span>
      </div>
      <input
        type="range"
        min={1}
        max={5}
        step={1}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-full accent-brand-600"
      />
    </div>
  );
}

function RatingsRow({ ratings }: { ratings: Ratings }) {
  const entries: Array<[string, number | undefined]> = [
    ['Comm', ratings.communication],
    ['Collab', ratings.collaboration],
    ['Tech', ratings.technical],
    ['Lead', ratings.leadership],
    ['Overall', ratings.overall],
  ];
  return (
    <ul className="flex flex-wrap items-center gap-2">
      {entries.map(([k, v]) =>
        v == null ? null : (
          <li key={k} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-stone-200 bg-stone-50 text-[11px] font-bold text-stone-700">
            {k} · {v}
          </li>
        ),
      )}
    </ul>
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
