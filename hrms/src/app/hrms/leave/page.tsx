'use client';

/**
 * Leave · All requests — manager/HR dashboard wired to /api/hrms/leave.
 * Approve / reject calls hit the real backend; balances are persisted server-side.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDays, Plus, CheckCircle2, XCircle, Download, Clock, ArrowRight, MessageCircle, Loader2, CheckSquare, Square,
  ChevronLeft, ChevronRight, LayoutList,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Toolbar, Pill, Button, Avatar, Modal, Field, inputClass, StatCard, EmptyState, Combobox, cx, type PillTone,
} from '@/components/hrms/ui';
import { Pagination } from '@/components/hrms/Pagination';
import { ChipRow, chipClass, chipCountBadge } from '@/components/hrms/ChipRow';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { api, emitAudit, fetchCurrentEmployee, toastError, toastSuccess, type ApiListResponse, type CurrentEmployee } from '@/lib/hrms-api';
import { useSavedState } from '@/hooks/useSavedFilter';
import { useDebounce } from '@/hooks/useDebounce';
import { useLocale } from '@/components/providers/LocaleProvider';

type LStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'WITHDRAWN';

interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  durationType: string;
  days: number;
  reason: string;
  status: LStatus;
  approverComments: string | null;
  level1ApproverId: string | null;
  createdAt: string;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    email: string;
    department?: { id: string; name: string } | null;
    designation?: { id: string; title: string } | null;
    manager?: { id: string; firstName: string; lastName: string } | null;
  };
  leaveType: {
    id: string;
    name: string;
    code: string;
    color: string;
    paid: boolean;
  };
}

interface EmployeeLite {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
}

interface LeaveType {
  id: string;
  name: string;
  code: string;
  color: string;
  paid: boolean;
}

const STATUS_TONE: Record<LStatus, PillTone> = {
  DRAFT: 'stone', PENDING: 'amber', APPROVED: 'emerald',
  REJECTED: 'rose', CANCELLED: 'stone', WITHDRAWN: 'stone',
};

function toneFromColor(_color: string): PillTone {
  // We don't have a hex->PillTone mapping; default to brand for now.
  return 'brand';
}

interface Draft { employeeId: string; leaveTypeId: string; startDate: string; endDate: string; reason: string; }
const EMPTY: Draft = {
  employeeId: '', leaveTypeId: '',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: new Date().toISOString().slice(0, 10),
  reason: '',
};

function daysBetween(a: string, b: string) {
  const diff = Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
  return Math.max(1, diff + 1);
}

type StatusCounts = Partial<Record<LStatus, number>> & { ALL?: number };

export default function AllLeaveRequestsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [me, setMe] = useState<CurrentEmployee | null>(null);
  const [rows, setRows] = useState<LeaveRequest[]>([]);
  const [employees, setEmployees] = useState<EmployeeLite[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [acting, setActing] = useState(false);
  const [query, setQuery] = useSavedState<string>('leave:query', '');
  const debouncedQuery = useDebounce(query, 300);
  const [status, setStatus] = useSavedState<'all' | LStatus>('leave:status', 'all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useSavedState<number>('leave:pageSize', 25);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusCounts, setStatusCounts] = useState<StatusCounts>({});

  // modals
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [reviewing, setReviewing] = useState<LeaveRequest | null>(null);
  const [decision, setDecision] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const [comment, setComment] = useState('');

  // bulk selection
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkActing, setBulkActing] = useState(false);
  const [bulkAction, setBulkAction] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const [bulkComment, setBulkComment] = useState('');
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setRole((localStorage.getItem('workflow-active-role') as HrmsRole | null) ?? null);
    fetchCurrentEmployee().then(setMe);
  }, []);

  // Load employees + leave types
  useEffect(() => {
    (async () => {
      try {
        const [emps, types] = await Promise.all([
          api.get<ApiListResponse<EmployeeLite>>('/api/hrms/employees', { page: 1, limit: 500, status: 'ACTIVE' }),
          api.get<{ data: LeaveType[] }>('/api/hrms/leave/types'),
        ]);
        setEmployees(emps.data);
        setLeaveTypes(types.data);
        if ((types.data ?? []).length > 0) {
          setDraft((d) => ({ ...d, leaveTypeId: d.leaveTypeId || (types.data ?? [])[0].id }));
        }
      } catch (err) {
        toastError(t('leave.toast.loadRefDataFailed'), (err as Error).message);
      }
    })();
  }, []);

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<ApiListResponse<LeaveRequest>>('/api/hrms/leave', {
        page,
        limit: pageSize,
        status: status === 'all' ? undefined : status,
      });
      setRows(r.data);
      setTotalPages(r.pagination?.totalPages ?? 1);
      setTotal(r.pagination?.total ?? (r.data ?? []).length);
    } catch (err) {
      toastError(t('leave.toast.loadFailed'), (err as Error).message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [status, page, pageSize, me]);

  useEffect(() => { fetchLeaves(); }, [fetchLeaves]);

  // Independent KPI fetch — counts across all statuses, not narrowed by current filter.
  // Fire unconditionally; backend handles role scoping via ?role= and (optional) currentUserId.
  const fetchCounts = useCallback(async () => {
    try {
      const r = await api.get<ApiListResponse<LeaveRequest> & { stats?: { statusBreakdown: { status: LStatus; count: number }[] } }>('/api/hrms/leave', {
        page: 1,
        limit: 1,
      });
      const counts: StatusCounts = { ALL: r.pagination?.total ?? 0 };
      (r.stats?.statusBreakdown ?? []).forEach((s) => { counts[s.status] = s.count; });
      setStatusCounts(counts);
    } catch { /* non-fatal */ }
  }, [me]);

  useEffect(() => { fetchCounts(); }, [fetchCounts, rows.length]);

  // Reset to page 1 when filters change
  useEffect(() => { setPage(1); }, [status, pageSize]);

  const canApply   = hasHrmsPermission(role, 'APPLY_LEAVE');
  const canApprove = hasHrmsPermission(role, 'APPROVE_LEAVE');

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const name = `${r.employee.firstName} ${r.employee.lastName}`.toLowerCase();
      return name.includes(q) || r.reason.toLowerCase().includes(q) || r.employee.employeeCode.toLowerCase().includes(q);
    });
  }, [rows, debouncedQuery]);

  // ── Bulk selection helpers (depend on filtered, declared above)
  const pendingInView = useMemo(() => filtered.filter(r => r.status === 'PENDING').map(r => r.id), [filtered]);
  const allSelected   = pendingInView.length > 0 && pendingInView.every(id => selected.has(id));

  function toggleSelectAll() {
    if (allSelected) {
      setSelected(prev => { const n = new Set(prev); pendingInView.forEach(id => n.delete(id)); return n; });
    } else {
      setSelected(prev => { const n = new Set(prev); pendingInView.forEach(id => n.add(id)); return n; });
    }
  }

  function toggleSelect(id: string) {
    setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  async function commitBulk() {
    if (!bulkAction || selected.size === 0) return;
    if (bulkAction === 'REJECTED' && !bulkComment.trim()) return toastError(t('leave.toast.rejectionReasonRequired'));
    setBulkActing(true);
    try {
      const res = await api.post<{ updated: number }>('/api/hrms/leave/bulk', {
        ids: [...selected],
        action: bulkAction,
        approverComments: bulkComment.trim() || undefined,
      });
      toastSuccess(bulkAction === 'APPROVED' ? t('leave.toast.bulkApproved') : t('leave.toast.bulkRejected'), t('leave.toast.bulkUpdated', { count: String(res.updated) }));
      setSelected(new Set());
      setBulkAction(null);
      setBulkComment('');
      await fetchLeaves();
    } catch (err) { toastError(t('leave.toast.bulkActionFailed'), (err as Error).message); }
    finally { setBulkActing(false); }
  }

  const stats = useMemo(() => ({
    pending:  statusCounts.PENDING  ?? 0,
    approved: statusCounts.APPROVED ?? 0,
    rejected: statusCounts.REJECTED ?? 0,
    total:    statusCounts.ALL      ?? total,
  }), [statusCounts, total]);

  async function submitRequest() {
    if (!draft.employeeId || !draft.leaveTypeId || !draft.reason.trim()) {
      toastError(t('leave.toast.empTypeReasonRequired'));
      return;
    }
    setSaving(true);
    try {
      const days = daysBetween(draft.startDate, draft.endDate);
      await api.post('/api/hrms/leave', {
        employeeId: draft.employeeId,
        leaveTypeId: draft.leaveTypeId,
        startDate: draft.startDate,
        endDate: draft.endDate,
        durationType: 'FULL_DAY',
        days,
        reason: draft.reason.trim(),
      });
      toastSuccess(t('leave.toast.created'), t('leave.toast.daysCount', { count: String(days) }));
      emitAudit({ action: 'CREATE', module: 'Leave', entityType: 'LeaveRequest', description: `Applied for ${days} day(s) of leave` });
      setCreating(false);
      setDraft(EMPTY);
      await fetchLeaves();
    } catch (err) {
      toastError(t('leave.toast.submitFailed'), (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function commitDecision() {
    if (!reviewing || !decision) return;
    if (decision === 'REJECTED' && !comment.trim()) {
      toastError(t('leave.toast.rejectionReasonRequired'));
      return;
    }
    setActing(true);
    try {
      const action = decision === 'APPROVED' ? 'approve' : 'reject';
      const body: Record<string, unknown> = { action };
      if (comment.trim()) body.approverComments = comment.trim();
      const url = `/api/hrms/leave/${reviewing.id}`;
      await api.put(url, body);
      toastSuccess(decision === 'APPROVED' ? t('leave.toast.approved') : t('leave.toast.rejected'));
      emitAudit({ action: 'APPROVE', module: 'Leave', entityType: 'LeaveRequest', entityId: reviewing.id, description: `${decision} leave for ${reviewing.employee?.firstName ?? 'employee'}` });
      setReviewing(null);
      setDecision(null);
      setComment('');
      await fetchLeaves();
    } catch (err) {
      toastError(t('leave.toast.actionFailed'), (err as Error).message);
    } finally {
      setActing(false);
    }
  }

  function exportCsv() {
    const headers = [t('leave.csv.employee'), t('leave.csv.code'), t('leave.csv.department'), t('leave.csv.type'), t('leave.csv.from'), t('leave.csv.to'), t('leave.csv.days'), t('leave.csv.status'), t('leave.csv.reason')];
    const lines = filtered.map((r) => [
      `${r.employee.firstName} ${r.employee.lastName}`,
      r.employee.employeeCode,
      r.employee.department?.name ?? '',
      r.leaveType.name,
      new Date(r.startDate).toISOString().slice(0, 10),
      new Date(r.endDate).toISOString().slice(0, 10),
      r.days,
      r.status,
      r.reason,
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leave-requests-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const statuses: Array<'all' | LStatus> = ['all', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];

  const employeeOptions = useMemo(
    () => employees.map((e) => ({ value: e.id, label: `${e.firstName} ${e.lastName}`, description: e.employeeCode })),
    [employees],
  );
  const leaveTypeOptions = useMemo(
    () => leaveTypes.map((t) => ({ value: t.id, label: t.name, description: `${t.code}${t.paid ? ' · Paid' : ' · Unpaid'}` })),
    [leaveTypes],
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('leave.eyebrow')}
        title={t('leave.title')}
        description={t('leave.description')}
        icon={CalendarDays}
        accent="emerald"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('leave.eyebrow') }, { label: t('leave.breadcrumb') }]}
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={exportCsv}>{t('common.export')}</Button>
            {canApply && (
              <Button variant="primary" icon={Plus} onClick={() => {
                setDraft({ ...EMPTY, employeeId: employees[0]?.id ?? '', leaveTypeId: leaveTypes[0]?.id ?? '' });
                setCreating(true);
              }}>{t('leave.newRequest')}</Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label={t('leave.stats.pending')}  value={stats.pending}  icon={Clock}        accent="amber"   hint={t('leave.stats.pendingHint')} />
        <StatCard label={t('leave.stats.approved')} value={stats.approved} icon={CheckCircle2} accent="emerald" hint={t('leave.stats.thisPeriod')} />
        <StatCard label={t('leave.stats.rejected')} value={stats.rejected} icon={XCircle}      accent="rose"    hint={t('leave.stats.thisPeriod')} />
        <StatCard label={t('leave.stats.total')}    value={stats.total}    icon={CalendarDays} accent="brand"   hint={t('leave.stats.allRequests')} />
      </div>

      {/* View toggle */}
      <div className="flex items-center justify-end gap-2">
        <button onClick={() => setView('list')} className={cx('flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all', view === 'list' ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300')}>
          <LayoutList className="w-3.5 h-3.5" /> {t('leave.viewList')}
        </button>
        <button onClick={() => setView('calendar')} className={cx('flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all', view === 'calendar' ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300')}>
          <CalendarDays className="w-3.5 h-3.5" /> {t('leave.viewCalendar')}
        </button>
      </div>

      {view === 'calendar' && (
        <LeaveCalendar rows={rows} month={calMonth} onPrev={() => setCalMonth(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))} onNext={() => setCalMonth(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))} />
      )}

      {view === 'list' && (<>
      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder={t('leave.searchPlaceholder')}>
          <ChipRow>
            {statuses.map((s) => {
              const active = status === s;
              const count = s === 'all' ? (statusCounts.ALL ?? total) : (statusCounts[s] ?? 0);
              return (
                <button key={s} type="button" onClick={() => setStatus(s)} className={chipClass(active)}>
                  <span>{s === 'all' ? t('employees.statusAll') : t(`leave.status.${s}`)}</span>
                  <span className={chipCountBadge(active)}>{count}</span>
                </button>
              );
            })}
          </ChipRow>
        </Toolbar>
      </SectionCard>

      {/* Bulk action floating toolbar */}
      {canApprove && selected.size > 0 && (
        <div className="sticky top-4 z-20 mx-0">
          <div className="bg-stone-900 text-white rounded-2xl px-5 py-3 flex items-center gap-4 shadow-xl">
            <CheckSquare className="w-4 h-4 text-brand-400 shrink-0" />
            <span className="text-sm font-semibold flex-1">{t('leave.selectedCount', { count: String(selected.size) })}</span>
            <button onClick={() => { setBulkAction('APPROVED'); setBulkComment(''); }} className="px-3 py-1.5 text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-white rounded-lg transition-colors">{t('leave.approveAll')}</button>
            <button onClick={() => { setBulkAction('REJECTED'); setBulkComment(''); }} className="px-3 py-1.5 text-xs font-bold bg-rose-500 hover:bg-rose-400 text-white rounded-lg transition-colors">{t('leave.rejectAll')}</button>
            <button onClick={() => setSelected(new Set())} className="px-2 py-1 text-xs text-stone-400 hover:text-white transition-colors">{t('leave.clear')}</button>
          </div>
        </div>
      )}

      <SectionCard title={t('leave.requestCount', { count: String(filtered.length) })} padding="none">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-stone-500">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> {t('leave.loadingRequests')}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={t('leave.noRequests')}
            description={t('leave.noRequestsDesc')}
          />
        ) : (
          <>
          {/* Select-all header row */}
          {canApprove && pendingInView.length > 0 && (
            <div className="flex items-center gap-3 px-4 sm:px-5 py-2 bg-stone-50/80 border-b border-stone-100">
              <button onClick={toggleSelectAll} className="flex items-center gap-2 text-xs text-stone-600 hover:text-stone-900 transition-colors">
                {allSelected
                  ? <CheckSquare className="w-4 h-4 text-brand-600" />
                  : <Square className="w-4 h-4 text-stone-400" />}
                <span>{allSelected ? t('leave.deselectAllPending') : t('leave.selectAllPending', { count: String(pendingInView.length) })}</span>
              </button>
            </div>
          )}
          <ul className="divide-y divide-stone-100">
            <AnimatePresence>
              {filtered.map((r, i) => {
                const name = `${r.employee.firstName} ${r.employee.lastName}`;
                const isPending = r.status === 'PENDING';
                const isSelected = selected.has(r.id);
                return (
                  <motion.li
                    key={r.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className={cx('p-4 sm:p-5 flex flex-col sm:flex-row gap-3 sm:items-center transition-colors', isSelected ? 'bg-brand-50/50' : '')}
                  >
                    {canApprove && isPending && (
                      <button onClick={() => toggleSelect(r.id)} className="shrink-0 mt-0.5">
                        {isSelected ? <CheckSquare className="w-4.5 h-4.5 text-brand-600" /> : <Square className="w-4.5 h-4.5 text-stone-300 hover:text-stone-500" />}
                      </button>
                    )}
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <Avatar name={name} size={42} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="min-w-0">
                            <p className="font-bold text-stone-900 truncate">{name}</p>
                            <p className="text-[11px] text-stone-500 font-mono">{r.employee.employeeCode} · {r.employee.department?.name ?? '—'}</p>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Pill tone={toneFromColor(r.leaveType.color)}>{r.leaveType.name}</Pill>
                            <Pill tone={STATUS_TONE[r.status]}>{t(`leave.status.${r.status}`)}</Pill>
                          </div>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-stone-600">
                          <span className="inline-flex items-center gap-1.5 font-mono">
                            <CalendarDays className="w-3.5 h-3.5 text-stone-400" />
                            {new Date(r.startDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                            <ArrowRight className="w-3 h-3 text-stone-300" />
                            {new Date(r.endDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                          </span>
                          <span className="font-bold text-stone-800">{t('leave.daysSuffix', { count: String(r.days) })}</span>
                          <span className="truncate">· {r.reason}</span>
                        </div>
                        {r.approverComments && (
                          <div className="mt-2 text-[11px] text-stone-500 inline-flex items-center gap-1">
                            <MessageCircle className="w-3 h-3" />
                            <span className="italic">“{r.approverComments}”</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {canApprove && r.status === 'PENDING' && !isSelected && (
                      <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        <Button
                          variant="secondary" size="sm" icon={CheckCircle2}
                          className="!text-emerald-700 !border-emerald-200 hover:!bg-emerald-50"
                          onClick={() => { setReviewing(r); setDecision('APPROVED'); setComment(''); }}
                        >
                          {t('leave.approve')}
                        </Button>
                        <Button
                          variant="secondary" size="sm" icon={XCircle}
                          className="!text-rose-700 !border-rose-200 hover:!bg-rose-50"
                          onClick={() => { setReviewing(r); setDecision('REJECTED'); setComment(''); }}
                        >
                          {t('leave.reject')}
                        </Button>
                      </div>
                    )}
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
            loading={loading}
          />
          </>
        )}
      </SectionCard>
      </>)}

      {/* Apply leave on behalf */}
      <Modal
        open={creating}
        onClose={() => { setCreating(false); setDraft(EMPTY); }}
        title={t('leave.modal.newTitle')}
        description={t('leave.modal.newDesc')}
        icon={Plus}
        accent="emerald"
        size="md"
        footer={
          <>
            <Button variant="secondary" disabled={saving} onClick={() => { setCreating(false); setDraft(EMPTY); }}>{t('common.cancel')}</Button>
            <Button variant="primary" onClick={submitRequest}
              disabled={saving || !draft.employeeId || !draft.leaveTypeId || !draft.reason.trim()}>
              {saving ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('leave.submitting')}</span> : t('leave.submitRequest')}
            </Button>
          </>
        }
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('leave.field.employee')} required>
            <Combobox
              value={draft.employeeId}
              onChange={(v) => setDraft({ ...draft, employeeId: v })}
              options={employeeOptions}
              placeholder={t('leave.field.selectEmployee')}
              ariaLabel={t('leave.field.employee')}
              clearable
            />
          </Field>
          <Field label={t('leave.field.leaveType')} required>
            <Combobox
              value={draft.leaveTypeId}
              onChange={(v) => setDraft({ ...draft, leaveTypeId: v })}
              options={leaveTypeOptions}
              placeholder={t('leave.field.selectLeaveType')}
              ariaLabel={t('leave.field.leaveType')}
            />
          </Field>
          <Field label={t('leave.field.startDate')} required>
            <input type="date" className={inputClass} value={draft.startDate}
              onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} />
          </Field>
          <Field label={t('leave.field.endDate')} required>
            <input type="date" className={inputClass} value={draft.endDate} min={draft.startDate}
              onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label={t('leave.field.reason')} required>
              <textarea rows={3} className={cx(inputClass, 'resize-none')}
                placeholder={t('leave.field.reasonPlaceholder')} value={draft.reason}
                onChange={(e) => setDraft({ ...draft, reason: e.target.value })} />
            </Field>
          </div>
        </div>
      </Modal>

      {/* Bulk approve/reject modal */}
      <Modal
        open={bulkAction !== null && selected.size > 0}
        onClose={() => { setBulkAction(null); setBulkComment(''); }}
        title={bulkAction === 'APPROVED' ? t('leave.modal.approveTitleBulk', { count: String(selected.size) }) : t('leave.modal.rejectTitleBulk', { count: String(selected.size) })}
        description={bulkAction === 'APPROVED' ? t('leave.modal.approveDescBulk') : t('leave.modal.rejectDescBulk')}
        icon={bulkAction === 'APPROVED' ? CheckCircle2 : XCircle}
        accent={bulkAction === 'APPROVED' ? 'emerald' : 'rose'}
        size="sm"
        footer={
          <>
            <Button variant="secondary" disabled={bulkActing} onClick={() => { setBulkAction(null); setBulkComment(''); }}>{t('common.cancel')}</Button>
            <Button
              variant={bulkAction === 'APPROVED' ? 'primary' : 'danger'}
              onClick={commitBulk}
              disabled={bulkActing || (bulkAction === 'REJECTED' && !bulkComment.trim())}
            >
              {bulkActing ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('leave.processing')}</span> : (bulkAction === 'APPROVED' ? t('leave.approveAll') : t('leave.rejectAll'))}
            </Button>
          </>
        }
      >
        <Field label={bulkAction === 'REJECTED' ? t('leave.field.rejectionReasonRequired') : t('leave.field.commentOptional')}>
          <textarea rows={3} className={cx(inputClass, 'resize-none')} value={bulkComment}
            onChange={e => setBulkComment(e.target.value)}
            placeholder={bulkAction === 'APPROVED' ? t('leave.placeholder.approvedInBatch') : t('leave.placeholder.rejectionReasonAll')} />
        </Field>
      </Modal>

      {/* Approve / Reject modal */}
      <Modal
        open={reviewing !== null && decision !== null}
        onClose={() => { setReviewing(null); setDecision(null); setComment(''); }}
        title={decision === 'APPROVED' ? t('leave.modal.approveTitle') : t('leave.modal.rejectTitle')}
        description={reviewing ? `${reviewing.employee.firstName} ${reviewing.employee.lastName} · ${reviewing.days} day${reviewing.days > 1 ? 's' : ''}` : ''}
        icon={decision === 'APPROVED' ? CheckCircle2 : XCircle}
        accent={decision === 'APPROVED' ? 'emerald' : 'rose'}
        size="sm"
        footer={
          <>
            <Button variant="secondary" disabled={acting} onClick={() => { setReviewing(null); setDecision(null); setComment(''); }}>{t('common.cancel')}</Button>
            <Button
              variant={decision === 'APPROVED' ? 'primary' : 'danger'}
              onClick={commitDecision}
              disabled={acting || (decision === 'REJECTED' && !comment.trim())}
            >
              {acting ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('leave.submitting')}</span> : (decision === 'APPROVED' ? t('leave.approve') : t('leave.reject'))}
            </Button>
          </>
        }
      >
        {reviewing && (
          <div className="space-y-3 text-sm">
            <div className="rounded-xl border border-stone-100 bg-stone-50/60 p-3 grid grid-cols-2 gap-3">
              <Kv label={t('leave.kv.type')} value={reviewing.leaveType.name} />
              <Kv label={t('leave.kv.days')} value={String(reviewing.days)} />
              <Kv label={t('leave.kv.from')} value={new Date(reviewing.startDate).toLocaleDateString()} />
              <Kv label={t('leave.kv.to')}   value={new Date(reviewing.endDate).toLocaleDateString()} />
            </div>
            <div className="text-stone-600">
              <span className="font-semibold text-stone-800">{t('leave.reasonLabel')}</span> {reviewing.reason}
            </div>
            <Field label={t('leave.field.commentOptional')}>
              <textarea rows={3} className={cx(inputClass, 'resize-none')} value={comment}
                onChange={(e) => setComment(e.target.value)} placeholder={decision === 'APPROVED' ? t('leave.placeholder.enjoyTimeOff') : t('leave.placeholder.letThemKnow')} />
            </Field>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Kv({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-stone-500">{label}</p>
      <p className="text-sm font-bold text-stone-900 mt-0.5">{value}</p>
    </div>
  );
}

const CAL_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const CAL_DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

const STATUS_DOT: Record<string, string> = {
  PENDING:   'bg-amber-400',
  APPROVED:  'bg-emerald-500',
  REJECTED:  'bg-rose-400',
  CANCELLED: 'bg-stone-300',
  WITHDRAWN: 'bg-stone-300',
};

function LeaveCalendar({
  rows, month, onPrev, onNext,
}: {
  rows: Array<{ id: string; startDate: string; endDate: string; status: string; days: number; employee: { firstName: string; lastName: string } }>,
  month: Date;
  onPrev: () => void;
  onNext: () => void;
}) {
  const { t } = useLocale();
  const year = month.getFullYear();
  const mo   = month.getMonth();
  const firstDay    = new Date(year, mo, 1).getDay();
  const daysInMonth = new Date(year, mo + 1, 0).getDate();
  const grid: (number | null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (grid.length % 7 !== 0) grid.push(null);

  function leavesForDay(day: number) {
    const d = new Date(year, mo, day);
    return rows.filter(r => {
      const s = new Date(r.startDate); s.setHours(0,0,0,0);
      const e = new Date(r.endDate);   e.setHours(23,59,59,999);
      return d >= s && d <= e;
    });
  }

  const today = new Date();
  const isToday = (day: number) => today.getFullYear() === year && today.getMonth() === mo && today.getDate() === day;

  return (
    <SectionCard padding="md">
      <div className="flex items-center justify-between mb-4">
        <button onClick={onPrev} className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <h2 className="font-semibold text-stone-900 text-lg">{t(`calendar.month.${mo}`)} {year}</h2>
        <button onClick={onNext} className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 mb-2">
        {CAL_DAYS.map((d, i) => <div key={d} className="text-center text-[11px] font-semibold text-stone-400 uppercase tracking-wide py-1">{t(`calendar.day.${i}`)}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {grid.map((day, idx) => {
          if (!day) return <div key={idx} />;
          const leaves = leavesForDay(day);
          const weekend = [0,6].includes(new Date(year, mo, day).getDay());
          return (
            <div key={idx} className={cx(
              'relative flex flex-col rounded-xl p-1.5 min-h-[52px] text-center border',
              isToday(day) ? 'border-brand-400 bg-brand-50' : 'border-transparent',
              weekend ? 'bg-stone-50/60' : 'bg-white',
            )}>
              <span className={cx('text-xs font-semibold', isToday(day) ? 'text-brand-700' : weekend ? 'text-stone-400' : 'text-stone-700')}>{day}</span>
              <div className="flex flex-wrap gap-0.5 mt-0.5 justify-center">
                {leaves.slice(0, 3).map((r, i) => (
                  <span key={i} title={`${r.employee.firstName} ${r.employee.lastName} (${r.status})`}
                    className={cx('w-2 h-2 rounded-full', STATUS_DOT[r.status] ?? 'bg-stone-300')} />
                ))}
                {leaves.length > 3 && <span className="text-[9px] font-bold text-stone-500">+{leaves.length - 3}</span>}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {Object.entries(STATUS_DOT).map(([s, cls]) => (
          <span key={s} className="flex items-center gap-1.5 text-[11px] text-stone-500">
            <span className={cx('w-2.5 h-2.5 rounded-full', cls)} />
            {t(`leave.status.${s}`)}
          </span>
        ))}
      </div>
    </SectionCard>
  );
}
