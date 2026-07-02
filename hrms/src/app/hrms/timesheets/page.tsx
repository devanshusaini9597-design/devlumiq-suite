'use client';

/**
 * Timesheets — team-wide timesheet dashboard wired to /api/hrms/timesheets.
 * Real CRUD + approve/reject via PostgreSQL.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, CheckCircle2, AlertTriangle, Download, Loader2, ChevronLeft, ChevronRight, Check, X, Eye, RotateCcw, Trash2 } from 'lucide-react';
import { PageHeader, SectionCard, Toolbar, Pill, Button, Avatar, EmptyState, Modal, ConfirmDialog, cx, type PillTone } from '@/components/hrms/ui';
import { Pagination } from '@/components/hrms/Pagination';
import { ChipRow, chipClass, chipCountBadge } from '@/components/hrms/ChipRow';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { api, emitAudit, fetchCurrentEmployee, toastError, toastSuccess, type ApiListResponse, type CurrentEmployee } from '@/lib/hrms-api';
import { useSavedState } from '@/hooks/useSavedFilter';
import { useDebounce } from '@/hooks/useDebounce';
import { useLocale } from '@/components/providers/LocaleProvider';

type TStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';

interface TimesheetEntry {
  date: string;
  project?: string;
  task?: string;
  hours: number;
  billable?: boolean;
  notes?: string;
}

interface Timesheet {
  id: string;
  employeeId: string;
  weekStartDate: string;
  totalHours: number;
  billableHours: number;
  status: TStatus;
  submittedAt: string | null;
  approvedAt: string | null;
  approvedBy: string | null;
  notes: string | null;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
    email: string;
    department?: { id: string; name: string; code: string } | null;
    designation?: { id: string; title: string } | null;
  };
  entries: TimesheetEntry[];
}

type TStats = {
  total: number;
  statusBreakdown: { status: TStatus; count: number }[];
  totalHours: number;
  totalBillableHours: number;
  pendingApprovals: number;
  utilizationRate: string;
};

const STATUS_TONE: Record<TStatus, PillTone> = {
  DRAFT:     'stone',
  SUBMITTED: 'sky',
  APPROVED:  'emerald',
  REJECTED:  'rose',
};
const STATUS_LABEL: Record<TStatus, string> = {
  DRAFT:     'Draft',
  SUBMITTED: 'Submitted',
  APPROVED:  'Approved',
  REJECTED:  'Rejected',
};

function startOfWeek(d: Date) {
  const day = d.getDay();
  const monday = new Date(d);
  monday.setDate(d.getDate() - ((day + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  return monday;
}
function fmtDate(d: Date) { return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }); }

export default function TimesheetsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [me, setMe] = useState<CurrentEmployee | null>(null);
  const [items, setItems] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [query, setQuery] = useSavedState<string>('timesheets:query', '');
  const debouncedQuery = useDebounce(query, 250);
  const [statusFilter, setStatusFilter] = useSavedState<'All' | TStatus>('timesheets:status', 'All');
  const [weekOffset, setWeekOffset] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useSavedState<number>('timesheets:pageSize', 25);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<TStats | null>(null);
  const [viewing, setViewing] = useState<Timesheet | null>(null);
  const [deleting, setDeleting] = useState<Timesheet | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setRole((localStorage.getItem('workflow-active-role') as HrmsRole | null) ?? null);
    fetchCurrentEmployee().then(setMe);
  }, []);

  const weekStart = useMemo(() => {
    const base = startOfWeek(new Date());
    base.setDate(base.getDate() + weekOffset * 7);
    return base;
  }, [weekOffset]);
  const weekEnd = useMemo(() => {
    const e = new Date(weekStart);
    e.setDate(e.getDate() + 6);
    return e;
  }, [weekStart]);

  const fetchTimesheets = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<ApiListResponse<Timesheet> & { stats?: TStats }>('/api/hrms/timesheets', {
        page,
        limit: pageSize,
        startDate: weekStart.toISOString(),
        endDate: weekEnd.toISOString(),
        status: statusFilter === 'All' ? undefined : statusFilter,
        includeStats: true,
      });
      setItems(r.data);
      setTotalPages(r.pagination?.totalPages ?? 1);
      setTotal(r.pagination?.total ?? (r.data ?? []).length);
      if (r.stats) setStats(r.stats);
    } catch (err) {
      toastError('Failed to load timesheets', (err as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [weekStart, weekEnd, statusFilter, page, pageSize, me]);

  useEffect(() => { fetchTimesheets(); }, [fetchTimesheets]);

  // Independent unfiltered counts — so chip badges remain accurate when a status filter is active
  const fetchCounts = useCallback(async () => {
    try {
      const r = await api.get<ApiListResponse<Timesheet> & { stats?: TStats }>('/api/hrms/timesheets', {
        page: 1,
        limit: 1,
        startDate: weekStart.toISOString(),
        endDate: weekEnd.toISOString(),
        includeStats: true,
      });
      if (r.stats) setStats(r.stats);
      else if (r.pagination) setStats({ total: r.pagination.total, statusBreakdown: [], totalHours: 0, totalBillableHours: 0, pendingApprovals: 0, utilizationRate: '0' });
    } catch { /* non-fatal */ }
  }, [weekStart, weekEnd, me]);

  useEffect(() => { fetchCounts(); }, [fetchCounts, items.length]);

  // Reset to page 1 on filter / week change
  useEffect(() => { setPage(1); }, [statusFilter, weekOffset, pageSize]);

  const canApprove = hasHrmsPermission(role, 'APPROVE_TIMESHEET');

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((r) => {
      const name = `${r.employee.firstName} ${r.employee.lastName}`.toLowerCase();
      return name.includes(q) || r.employee.employeeCode.toLowerCase().includes(q) || (r.employee.department?.name ?? '').toLowerCase().includes(q);
    });
  }, [items, debouncedQuery]);

  const statusCount = useCallback((s: TStatus) => stats?.statusBreakdown.find((x) => x.status === s)?.count ?? 0, [stats]);
  const totalHours    = stats?.totalHours        ?? items.reduce((a, r) => a + (r.totalHours    || 0), 0);
  const billableHours = stats?.totalBillableHours ?? items.reduce((a, r) => a + (r.billableHours || 0), 0);
  const approved      = statusCount('APPROVED');
  const submitted     = statusCount('SUBMITTED');
  const allCount      = stats?.total ?? total;

  const statuses: Array<'All' | TStatus> = ['All', 'APPROVED', 'SUBMITTED', 'DRAFT', 'REJECTED'];

  async function decide(id: string, decision: 'APPROVED' | 'REJECTED' | 'SUBMITTED') {
    setActing(id);
    try {
      await api.put(`/api/hrms/timesheets/${id}`, { status: decision, approvedBy: me?.id });
      const target = items.find((t) => t.id === id);
      const who = target ? `${target.employee.firstName} ${target.employee.lastName}` : 'employee';
      const verb = decision === 'SUBMITTED' ? 're-opened' : decision.toLowerCase();
      toastSuccess(`Timesheet ${verb}`);
      emitAudit({ action: decision === 'SUBMITTED' ? 'UPDATE' : 'APPROVE', module: 'Timesheets', entityType: 'Timesheet', entityId: id, description: `${decision} timesheet for ${who}` });
      await fetchTimesheets();
    } catch (err) {
      toastError('Action failed', (err as Error).message);
    } finally {
      setActing(null);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/timesheets/${deleting.id}`);
      const who = `${deleting.employee.firstName} ${deleting.employee.lastName}`;
      toastSuccess('Timesheet deleted');
      emitAudit({ action: 'DELETE', module: 'Timesheets', entityType: 'Timesheet', entityId: deleting.id, description: `Deleted timesheet for ${who}` });
      setDeleting(null);
      await fetchTimesheets();
    } catch (err) {
      toastError('Delete failed', (err as Error).message);
    }
  }

  function exportCsv() {
    const header = ['Employee', 'Code', 'Department', 'Week start', 'Total', 'Billable', 'Status', 'Submitted at'];
    const body = filtered.map((r) => [
      `${r.employee.firstName} ${r.employee.lastName}`,
      r.employee.employeeCode,
      r.employee.department?.name ?? '',
      new Date(r.weekStartDate).toISOString().slice(0, 10),
      r.totalHours,
      r.billableHours,
      r.status,
      r.submittedAt ? new Date(r.submittedAt).toISOString() : '',
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [header.join(','), ...body].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheets-${weekStart.toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const weekLabel = `${fmtDate(weekStart)} – ${fmtDate(weekEnd)}, ${weekEnd.getFullYear()}`;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('timesheets.eyebrow')}
        title={t('timesheets.title')}
        description={t('timesheets.description')}
        icon={Clock}
        accent="sky"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Timesheets' }]}
        actions={<Button variant="secondary" icon={Download} onClick={exportCsv}>Export</Button>}
        stats={[
          { label: 'Logged (hrs)',   value: Math.round(totalHours * 10) / 10 },
          { label: 'Billable (hrs)', value: Math.round(billableHours * 10) / 10 },
          { label: 'Approved',       value: approved },
          { label: 'Submitted',      value: submitted },
        ]}
      />

      <SectionCard padding="sm">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-2 py-1.5 w-full lg:w-auto">
            <button onClick={() => setWeekOffset((w) => w - 1)} className="p-1.5 rounded-lg hover:bg-stone-100" aria-label="Previous week">
              <ChevronLeft className="w-4 h-4 text-stone-600" />
            </button>
            <div className="flex-1 min-w-0 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">Week of</p>
              <p className="text-sm font-bold text-stone-900 truncate">{weekLabel}</p>
            </div>
            <button onClick={() => setWeekOffset((w) => w + 1)} className="p-1.5 rounded-lg hover:bg-stone-100" aria-label="Next week">
              <ChevronRight className="w-4 h-4 text-stone-600" />
            </button>
            {weekOffset !== 0 && (
              <button onClick={() => setWeekOffset(0)} className="text-[11px] font-semibold text-brand-700 hover:text-brand-800 px-2">
                Today
              </button>
            )}
          </div>
          <Toolbar query={query} onQueryChange={setQuery} placeholder="Search by name, code or department…">
            <ChipRow>
              {statuses.map((s) => {
                const active = statusFilter === s;
                const count = s === 'All' ? allCount : statusCount(s);
                return (
                  <button key={s} type="button" onClick={() => setStatusFilter(s)} className={chipClass(active)}>
                    <span>{s === 'All' ? 'All' : STATUS_LABEL[s]}</span>
                    <span className={chipCountBadge(active)}>{count}</span>
                  </button>
                );
              })}
            </ChipRow>
          </Toolbar>
        </div>
      </SectionCard>

      <SectionCard title={weekLabel} description={loading ? 'Loading…' : `${filtered.length} timesheet${filtered.length !== 1 ? 's' : ''}`} padding="none">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-stone-500">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading timesheets…
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Clock}
            title={items.length === 0 ? 'No timesheets for this week' : 'No matches'}
            description={items.length === 0 ? 'Use the arrows above to navigate to another week.' : 'Try clearing the search or status filter.'}
          />
        ) : (
          <ul className="divide-y divide-stone-100">
            <AnimatePresence>
              {filtered.map((r, i) => {
                const expected = 40;
                const pct = Math.min(100, Math.round((r.totalHours / expected) * 100));
                const fullName = `${r.employee.firstName} ${r.employee.lastName}`;
                return (
                  <motion.li
                    key={r.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="px-4 sm:px-5 py-3.5 flex items-center gap-3 sm:gap-4 hover:bg-stone-50/50 transition-colors"
                  >
                    <Avatar name={fullName} size={38} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="min-w-0">
                          <p className="font-semibold text-stone-900 truncate">{fullName}</p>
                          <p className="text-[11px] text-stone-500">{r.employee.department?.name ?? '—'} · <span className="font-mono">{r.employee.employeeCode}</span></p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Pill tone={STATUS_TONE[r.status]} icon={r.status === 'APPROVED' ? CheckCircle2 : r.status === 'REJECTED' ? AlertTriangle : undefined}>
                            {STATUS_LABEL[r.status]}
                          </Pill>
                          <button
                            type="button"
                            onClick={() => setViewing(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 bg-white text-stone-700 text-[11px] font-bold hover:bg-stone-50 hover:border-stone-300 transition"
                          >
                            <Eye className="w-3 h-3" /> View
                          </button>
                          {canApprove && r.status === 'SUBMITTED' && (
                            <>
                              <button
                                onClick={() => decide(r.id, 'APPROVED')}
                                disabled={acting === r.id}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-[11px] font-bold hover:bg-emerald-100 transition disabled:opacity-60"
                              >
                                <Check className="w-3 h-3" /> Approve
                              </button>
                              <button
                                onClick={() => decide(r.id, 'REJECTED')}
                                disabled={acting === r.id}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 text-[11px] font-bold hover:bg-rose-100 transition disabled:opacity-60"
                              >
                                <X className="w-3 h-3" /> Reject
                              </button>
                            </>
                          )}
                          {canApprove && (r.status === 'APPROVED' || r.status === 'REJECTED') && (
                            <button
                              onClick={() => decide(r.id, 'SUBMITTED')}
                              disabled={acting === r.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 bg-sky-50 text-sky-800 text-[11px] font-bold hover:bg-sky-100 transition disabled:opacity-60"
                              title="Re-open for re-decision"
                            >
                              <RotateCcw className="w-3 h-3" /> Re-open
                            </button>
                          )}
                          {canApprove && (
                            <button
                              onClick={() => setDeleting(r)}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-stone-400 hover:text-rose-700 hover:bg-rose-50 transition"
                              title="Delete timesheet"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="flex-1 h-1.5 rounded-full bg-stone-100 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.6 }}
                            className={cx(
                              'h-full rounded-full',
                              pct >= 100 ? 'bg-emerald-500' :
                              pct >= 75  ? 'bg-sky-500'    :
                              pct > 0    ? 'bg-amber-500'  : 'bg-stone-300'
                            )}
                          />
                        </div>
                        <span className="text-xs font-mono font-bold text-stone-800 w-28 text-right">
                          {r.totalHours.toFixed(1)} / {expected} h
                        </span>
                      </div>
                      {r.billableHours > 0 && (
                        <p className="mt-1 text-[11px] text-stone-500">
                          <span className="font-semibold text-stone-700">{r.billableHours.toFixed(1)}h</span> billable
                          {r.submittedAt && <> · submitted {new Date(r.submittedAt).toLocaleDateString()}</>}
                        </p>
                      )}
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
        {!loading && filtered.length > 0 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
            loading={loading}
          />
        )}
      </SectionCard>

      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.employee.firstName} ${viewing.employee.lastName} · timesheet` : 'Timesheet'}
        description={viewing ? `Week of ${fmtDate(new Date(viewing.weekStartDate))}` : ''}
        icon={Clock}
        accent="sky"
        size="lg"
        footer={<Button variant="secondary" onClick={() => setViewing(null)}>Close</Button>}
      >
        {viewing && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Kv label="Status"   value={STATUS_LABEL[viewing.status]} />
              <Kv label="Total"    value={`${viewing.totalHours.toFixed(1)} h`} />
              <Kv label="Billable" value={`${viewing.billableHours.toFixed(1)} h`} />
              <Kv label="Submitted" value={viewing.submittedAt ? new Date(viewing.submittedAt).toLocaleDateString() : '—'} />
            </div>
            {viewing.entries.length === 0 ? (
              <p className="text-sm text-stone-500 text-center py-6">No daily entries on this timesheet.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-stone-200">
                <table className="min-w-full text-sm">
                  <thead className="bg-stone-50 text-[11px] uppercase tracking-wider text-stone-500">
                    <tr>
                      <th className="px-3 py-2 text-left font-bold">Date</th>
                      <th className="px-3 py-2 text-left font-bold">Project</th>
                      <th className="px-3 py-2 text-left font-bold">Task</th>
                      <th className="px-3 py-2 text-right font-bold">Hours</th>
                      <th className="px-3 py-2 text-center font-bold">Billable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {viewing.entries.map((e, i) => (
                      <tr key={i} className="odd:bg-white even:bg-stone-50/40">
                        <td className="px-3 py-2 font-mono text-[12px] text-stone-700 whitespace-nowrap">{e.date}</td>
                        <td className="px-3 py-2 text-stone-800">{e.project ?? '—'}</td>
                        <td className="px-3 py-2 text-stone-600">{e.task ?? '—'}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-stone-900">{e.hours.toFixed(1)}</td>
                        <td className="px-3 py-2 text-center">{e.billable ? <Pill tone="emerald">Yes</Pill> : <Pill tone="stone">No</Pill>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {viewing.notes && (
              <div className="text-xs text-stone-600 rounded-xl border border-stone-100 bg-stone-50/60 p-3">
                <p className="font-bold uppercase tracking-wider text-[10px] text-stone-500 mb-1">Notes</p>
                <p className="italic">“{viewing.notes}”</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={`Delete ${deleting ? deleting.employee.firstName + ' ' + deleting.employee.lastName + "'s" : ''} timesheet?`}
        description="This permanently removes the weekly timesheet and all daily entries. This cannot be undone."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

function Kv({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-stone-100 bg-stone-50/60 p-3">
      <p className="text-[10px] font-bold uppercase tracking-widest text-stone-500">{label}</p>
      <p className="text-sm font-bold text-stone-900 mt-0.5 truncate">{value}</p>
    </div>
  );
}
