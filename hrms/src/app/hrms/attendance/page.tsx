'use client';

/**
 * Attendance records — HRMS attendance dashboard wired to /api/hrms/attendance.
 * Real CRUD via PostgreSQL.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, Calendar as CalendarIcon, Download, Plus, Home as HomeIcon, CheckCircle2, XCircle, MinusCircle, Edit2, Trash2, Loader2, BarChart3, Plane, Sun, CalendarDays,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  PageHeader, SectionCard, Toolbar, Pill, Button, LinkButton, Avatar, Modal, Field, inputClass, ConfirmDialog, EmptyState, Skeleton, StatCard, Combobox, cx, type PillTone,
} from '@/components/hrms/ui';
import { Pagination } from '@/components/hrms/Pagination';
import { ChipRow, chipClass, chipCountBadge } from '@/components/hrms/ChipRow';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { api, emitAudit, getCurrentEmployeeId, fetchCurrentEmployee, toastError, toastSuccess, type ApiListResponse } from '@/lib/hrms-api';
import { useDragScroll } from '@/hooks/useDragScroll';
import { useSavedState } from '@/hooks/useSavedFilter';
import { useDebounce } from '@/hooks/useDebounce';
import { useLocale } from '@/components/providers/LocaleProvider';

type AStatus = 'PRESENT' | 'WORK_FROM_HOME' | 'ON_LEAVE' | 'HALF_DAY' | 'WOFF' | 'HOLIDAY' | 'ABSENT';

interface EmployeeLite {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  department?: { id: string; name: string } | null;
}

interface Attendance {
  id: string;
  employeeId: string;
  date: string;
  status: AStatus;
  checkIn: string | null;
  checkOut: string | null;
  workingHours: number | null;
  overtimeHours: number | null;
  notes: string | null;
  employee?: EmployeeLite;
}

const STATUS_TONE: Record<AStatus, PillTone> = {
  PRESENT:         'emerald',
  WORK_FROM_HOME:  'sky',
  ON_LEAVE:        'amber',
  HALF_DAY:        'violet',
  WOFF:            'stone',
  HOLIDAY:         'stone',
  ABSENT:          'rose',
};

const STATUS_ICON: Record<AStatus, LucideIcon> = {
  PRESENT: CheckCircle2,
  WORK_FROM_HOME: HomeIcon,
  ON_LEAVE: Plane,
  HALF_DAY: MinusCircle,
  WOFF: CalendarDays,
  HOLIDAY: Sun,
  ABSENT: XCircle,
};

function todayISO() { return new Date().toISOString().split('T')[0]; }

function monthStartISO() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return start.toISOString().split('T')[0];
}

function monthEndISO() {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return end.toISOString().split('T')[0];
}

function toIsoDateTime(date: string, time: string): string | null {
  if (!time) return null;
  return new Date(`${date}T${time}:00`).toISOString();
}

function extractTime(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toTimeString().slice(0, 5);
}

interface Draft {
  employeeId: string; date: string; status: AStatus; checkIn: string; checkOut: string;
  workingHours: number; notes: string;
}
const EMPTY: Draft = {
  employeeId: '', date: todayISO(), status: 'PRESENT',
  checkIn: '09:00', checkOut: '18:00', workingHours: 9, notes: '',
};

export default function AttendancePage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [rows, setRows] = useState<Attendance[]>([]);
  const [employees, setEmployees] = useState<EmployeeLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useSavedState<string>('attendance:query', '');
  const debouncedQuery = useDebounce(query, 250);
  const [status, setStatus] = useSavedState<'all' | AStatus>('attendance:status', 'all');
  const [dateStart, setDateStart] = useState<string>(monthStartISO());
  const [dateEnd, setDateEnd] = useState<string>(monthEndISO());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useSavedState<number>('attendance:pageSize', 25);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [unfilteredCounts, setUnfilteredCounts] = useState<Partial<Record<AStatus, number>> & { ALL?: number }>({});

  const [currentUserId, setCurrentUserId] = useState('');
  const tableScrollRef = useDragScroll<HTMLDivElement>();
  const resultsRef = useRef<HTMLDivElement>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Attendance | null>(null);
  const [deleting, setDeleting] = useState<Attendance | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setRole((localStorage.getItem('workflow-active-role') as HrmsRole | null) ?? null);
    const cached = getCurrentEmployeeId();
    if (cached) setCurrentUserId(cached);
    else void fetchCurrentEmployee().then((me) => { if (me?.id) setCurrentUserId(me.id); });
  }, []);

  // Load employees once for selector + name lookup
  useEffect(() => {
    (async () => {
      try {
        const r = await api.get<ApiListResponse<EmployeeLite>>('/api/hrms/employees', { page: 1, limit: 500, status: 'ACTIVE' });
        setEmployees(r.data);
      } catch (err) {
        toastError(t('attendance.toast.loadEmployeesFailed'), (err as Error).message);
      }
    })();
  }, []);

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<ApiListResponse<Attendance>>('/api/hrms/attendance', {
        page,
        limit: pageSize,
        startDate: dateStart,
        endDate: dateEnd,
        status: status === 'all' ? undefined : status,
      });
      setRows(r.data);
      setTotalPages(r.pagination?.totalPages ?? 1);
      setTotal(r.pagination?.total ?? (r.data ?? []).length);
    } catch (err) {
      toastError(t('attendance.toast.loadFailed'), (err as Error).message);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [dateStart, dateEnd, status, page, pageSize, currentUserId]);

  useEffect(() => { fetchAttendance(); }, [fetchAttendance]);

  // Unfiltered counts (by status) so KPIs and chip badges stay accurate when a status filter is on
  const fetchCounts = useCallback(async () => {
    try {
      const r = await api.get<ApiListResponse<Attendance> & { stats?: { statusBreakdown: { status: AStatus; count: number }[] } }>('/api/hrms/attendance', {
        page: 1,
        limit: 1,
        startDate: dateStart,
        endDate: dateEnd,
        includeStats: 'true',
      });
      const counts: Partial<Record<AStatus, number>> & { ALL?: number } = { ALL: r.pagination?.total ?? 0 };
      (r.stats?.statusBreakdown ?? []).forEach((s) => { counts[s.status] = s.count; });
      setUnfilteredCounts(counts);
    } catch { /* non-fatal */ }
  }, [dateStart, dateEnd, currentUserId]);

  useEffect(() => { fetchCounts(); }, [fetchCounts, rows.length]);

  // Reset to page 1 on filter change
  useEffect(() => { setPage(1); }, [dateStart, dateEnd, status, pageSize]);

  // Auto-scroll to results when search or filter changes
  useEffect(() => {
    if ((debouncedQuery || status !== 'all') && resultsRef.current && rows.length > 0) {
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [debouncedQuery, status, rows.length]);

  const canMark = hasHrmsPermission(role, 'MARK_ATTENDANCE') || hasHrmsPermission(role, 'EDIT_ATTENDANCE');
  const canDelete = hasHrmsPermission(role, 'EDIT_ATTENDANCE') && (role === 'SUPER_ADMIN' || role === 'HR_ADMIN');

  const employeeById = useMemo(() => {
    const m = new Map(employees.map((e) => [e.id, e]));
    return (id: string) => m.get(id);
  }, [employees]);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return rows.filter((r) => {
      const emp = r.employee || employeeById(r.employeeId);
      const name = emp ? `${emp.firstName} ${emp.lastName}`.toLowerCase() : r.employeeId.toLowerCase();
      return !q || name.includes(q) || (emp?.employeeCode ?? '').toLowerCase().includes(q);
    });
  }, [rows, debouncedQuery, employeeById]);

  const stats = useMemo(() => ({
    present: unfilteredCounts.PRESENT        ?? 0,
    wfh:     unfilteredCounts.WORK_FROM_HOME ?? 0,
    leave:   (unfilteredCounts.ON_LEAVE ?? 0) + (unfilteredCounts.HALF_DAY ?? 0),
    absent:  unfilteredCounts.ABSENT         ?? 0,
  }), [unfilteredCounts]);

  const statuses: Array<'all' | AStatus> = ['all', 'PRESENT', 'WORK_FROM_HOME', 'ON_LEAVE', 'HALF_DAY', 'ABSENT'];

  function openMark() {
    setDraft({ ...EMPTY, date: todayISO(), employeeId: employees[0]?.id ?? '' });
    setCreating(true);
  }
  function openEdit(a: Attendance) {
    const dateOnly = new Date(a.date).toISOString().slice(0, 10);
    setDraft({
      employeeId: a.employeeId,
      date: dateOnly,
      status: a.status,
      checkIn: extractTime(a.checkIn),
      checkOut: extractTime(a.checkOut),
      workingHours: a.workingHours ?? 0,
      notes: a.notes ?? '',
    });
    setEditing(a);
  }

  async function submit() {
    if (!draft.employeeId) {
      toastError(t('attendance.toast.selectEmployee'));
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        employeeId: draft.employeeId,
        date: draft.date,
        status: draft.status,
        checkIn: toIsoDateTime(draft.date, draft.checkIn),
        checkOut: toIsoDateTime(draft.date, draft.checkOut),
        workingHours: draft.workingHours || null,
        notes: draft.notes || null,
      };
      if (editing) {
        await api.put(`/api/hrms/attendance/${editing.id}`, payload);
        toastSuccess(t('attendance.toast.updated'));
        emitAudit({ action: 'UPDATE', module: 'Attendance', entityType: 'Attendance', entityId: editing.id, description: `Updated attendance for ${editing.employee?.firstName ?? 'employee'}` });
        setEditing(null);
      } else {
        await api.post(`/api/hrms/attendance`, payload);
        toastSuccess(t('attendance.toast.marked'));
        emitAudit({ action: 'CREATE', module: 'Attendance', entityType: 'Attendance', description: 'Marked attendance' });
        setCreating(false);
      }
      setDraft(EMPTY);
      await fetchAttendance();
    } catch (err) {
      toastError(editing ? t('employees.toast.updateFailed') : t('attendance.toast.markFailed'), (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/attendance/${deleting.id}`);
      toastSuccess(t('attendance.toast.deleted'));
      emitAudit({ action: 'DELETE', module: 'Attendance', entityType: 'Attendance', entityId: deleting.id, description: 'Deleted attendance record' });
      setDeleting(null);
      await fetchAttendance();
    } catch (err) {
      toastError(t('employees.toast.permanentDeleteFailed'), (err as Error).message);
    }
  }

  function exportCsv() {
    const headers = [t('attendance.csv.employee'), t('attendance.csv.code'), t('attendance.csv.department'), t('attendance.csv.date'), t('attendance.csv.status'), t('attendance.csv.checkIn'), t('attendance.csv.checkOut'), t('attendance.csv.hours')];
    const lines = filtered.map((r) => {
      const emp = r.employee || employeeById(r.employeeId);
      return [
        emp ? `${emp.firstName} ${emp.lastName}` : r.employeeId,
        emp?.employeeCode ?? '',
        emp?.department?.name ?? '',
        new Date(r.date).toISOString().slice(0, 10),
        r.status,
        extractTime(r.checkIn),
        extractTime(r.checkOut),
        r.workingHours ?? '',
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',');
    });
    const csv = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-${dateStart}-to-${dateEnd}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('attendance.eyebrow')}
        title={t('attendance.title')}
        description={t('attendance.description')}
        icon={Clock}
        accent="sky"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('attendance.eyebrow') }, { label: t('attendance.title') }]}
        actions={
          <>
            <LinkButton href="/hrms/attendance/reports" variant="secondary" icon={BarChart3}>{t('attendance.reports')}</LinkButton>
            <Button variant="secondary" icon={Download} onClick={exportCsv}>{t('common.export')}</Button>
            {canMark && <Button variant="primary" icon={Plus} onClick={openMark}>{t('attendance.markAttendance')}</Button>}
          </>
        }
      />

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label={t('attendance.stats.present')}  value={stats.present} icon={CheckCircle2} accent="emerald" hint={t('attendance.stats.presentHint')} />
        <StatCard label={t('attendance.stats.wfh')}      value={stats.wfh}     icon={HomeIcon}     accent="sky"     hint={t('attendance.stats.wfhHint')} />
        <StatCard label={t('attendance.stats.leave')}    value={stats.leave}   icon={MinusCircle}  accent="amber"   hint={t('attendance.stats.leaveHint')} />
        <StatCard label={t('attendance.stats.absent')}   value={stats.absent}  icon={XCircle}      accent="rose"    hint={t('attendance.stats.absentHint')} />
      </div>

      {/* Toolbar + date range */}
      <SectionCard padding="sm">
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2">
            <CalendarIcon className="w-4 h-4 text-stone-400 flex-shrink-0 hidden sm:block" />
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <input
                type="date"
                value={dateStart}
                onChange={(e) => setDateStart(e.target.value)}
                className="text-xs sm:text-sm font-semibold text-stone-900 bg-transparent outline-none flex-1 min-w-0"
              />
              <span className="text-stone-400 flex-shrink-0">→</span>
              <input
                type="date"
                value={dateEnd}
                onChange={(e) => setDateEnd(e.target.value)}
                className="text-xs sm:text-sm font-semibold text-stone-900 bg-transparent outline-none flex-1 min-w-0"
              />
            </div>
            <Pill tone="sky" className="flex-shrink-0 text-xs sm:text-sm">
              {new Date(dateStart).toLocaleDateString('en-GB', { month: 'short', day: '2-digit' })} – {new Date(dateEnd).toLocaleDateString('en-GB', { month: 'short', day: '2-digit' })}
            </Pill>
          </div>
          <Toolbar query={query} onQueryChange={setQuery} placeholder={t('attendance.searchPlaceholder')}>
            <ChipRow>
              {statuses.map((s) => {
                const active = status === s;
                const count = s === 'all' ? (unfilteredCounts.ALL ?? total) : (unfilteredCounts[s] ?? 0);
                const Icon = s === 'all' ? BarChart3 : STATUS_ICON[s];
                return (
                  <button key={s} type="button" onClick={() => setStatus(s)} className={chipClass(active)}>
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden xs:inline">{s === 'all' ? t('employees.statusAll') : t(`attendance.status.${s}`)}</span>
                    <span className="xs:hidden">{s === 'all' ? t('employees.statusAll') : t(`attendance.status.${s}`).slice(0, 3)}</span>
                    <span className={chipCountBadge(active)}>{count}</span>
                  </button>
                );
              })}
            </ChipRow>
          </Toolbar>
        </div>
      </SectionCard>

      <div ref={resultsRef}>
        <SectionCard title={t('attendance.recordCount', { count: String(total) })} description={`${new Date(dateStart).toLocaleDateString('en-GB')} to ${new Date(dateEnd).toLocaleDateString('en-GB')}`} padding="none">
        {loading ? (
          <div className="p-4 space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Clock}
            title={t('attendance.noRecordsForDay')}
            description={t('attendance.pickAnotherDate')}
            action={canMark ? <Button variant="primary" icon={Plus} onClick={openMark}>{t('attendance.markAttendance')}</Button> : undefined}
          />
        ) : (
          <>
            {/* Desktop table */}
            <div ref={tableScrollRef} className="hidden md:block overflow-x-auto drag-scroll scrollbar-thin">
              <table className="min-w-full text-sm">
                <thead className="bg-stone-50/60 text-[11px] uppercase tracking-wider text-stone-500">
                  <tr>
                    <Th>{t('attendance.col.employee')}</Th>
                    <Th>{t('attendance.col.status')}</Th>
                    <Th>{t('attendance.col.checkIn')}</Th>
                    <Th>{t('attendance.col.checkOut')}</Th>
                    <Th>{t('attendance.col.hours')}</Th>
                    <th className="px-4 py-3 text-right font-semibold">{t('attendance.col.edit')}</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {filtered.map((r, i) => {
                      const emp = r.employee || employeeById(r.employeeId);
                      const name = emp ? `${emp.firstName} ${emp.lastName}` : r.employeeId;
                      return (
                        <motion.tr
                          key={r.id}
                          layout
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ delay: i * 0.02 }}
                          className="border-t border-stone-100 hover:bg-stone-50/60"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <Avatar name={name} size={34} />
                              <div className="min-w-0">
                                <p className="font-semibold text-stone-900 truncate">{name}</p>
                                <p className="text-[11px] text-stone-500 font-mono">{emp?.employeeCode ?? r.employeeId}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3"><Pill tone={STATUS_TONE[r.status]}>{t(`attendance.status.${r.status}`)}</Pill></td>
                          <td className="px-4 py-3 font-mono text-stone-700">{extractTime(r.checkIn) || '—'}</td>
                          <td className="px-4 py-3 font-mono text-stone-700">{extractTime(r.checkOut) || '—'}</td>
                          <td className="px-4 py-3 font-mono font-bold text-stone-900">{r.workingHours ? `${r.workingHours.toFixed(1)}h` : '—'}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-0.5">
                              {canMark && (
                                <button
                                  onClick={() => openEdit(r)}
                                  className="p-1.5 text-stone-400 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition"
                                  title={t('employees.action.edit')}
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  onClick={() => setDeleting(r)}
                                  className="p-1.5 text-stone-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                                  title={t('employees.action.delete')}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="md:hidden divide-y divide-stone-100">
              {filtered.map((r) => {
                const emp = r.employee || employeeById(r.employeeId);
                const name = emp ? `${emp.firstName} ${emp.lastName}` : r.employeeId;
                return (
                  <li key={r.id} className="p-4 flex items-start gap-3">
                    <Avatar name={name} size={38} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-stone-900 truncate">{name}</p>
                          <p className="text-[11px] text-stone-500 font-mono">{emp?.employeeCode ?? r.employeeId}</p>
                        </div>
                        <Pill tone={STATUS_TONE[r.status]}>{t(`attendance.status.${r.status}`)}</Pill>
                      </div>
                      <div className="mt-1.5 text-[12px] text-stone-600 font-mono">
                        <span>{extractTime(r.checkIn) || '—'}</span>
                        <span className="text-stone-300 mx-1.5">→</span>
                        <span>{extractTime(r.checkOut) || '—'}</span>
                        <span className="text-stone-400 ml-2">· {r.workingHours ? `${r.workingHours.toFixed(1)}h` : '—'}</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      {canMark && (
                        <button
                          onClick={() => openEdit(r)}
                          className="p-1.5 text-stone-400 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition"
                          title={t('employees.action.edit')}
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => setDeleting(r)}
                          className="p-1.5 text-stone-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                          title={t('employees.action.delete')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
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
      </div>

      {/* Mark / Edit modal */}
      <Modal
        open={creating || editing !== null}
        onClose={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }}
        title={editing ? t('attendance.modal.editTitle') : t('attendance.modal.addTitle')}
        description={editing ? t('attendance.modal.editDesc') : t('attendance.modal.addDesc')}
        icon={Clock}
        accent="sky"
        size="md"
        footer={
          <>
            <Button variant="secondary" disabled={saving} onClick={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }}>{t('common.cancel')}</Button>
            <Button variant="primary" onClick={submit} disabled={saving || !draft.employeeId}>
              {saving ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('employees.saving')}</span> : (editing ? t('employees.saveChanges') : t('attendance.markAttendance'))}
            </Button>
          </>
        }
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('attendance.field.employee')} required>
            <Combobox
              value={draft.employeeId}
              onChange={(v) => setDraft({ ...draft, employeeId: v })}
              options={employees.map((e) => ({ value: e.id, label: `${e.firstName} ${e.lastName}`, description: e.employeeCode }))}
              placeholder={t('attendance.field.selectEmployee')}
              ariaLabel={t('attendance.field.employee')}
              clearable
            />
          </Field>
          <Field label={t('attendance.field.date')} required>
            <input type="date" className={inputClass} value={draft.date}
              onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
          </Field>
          <Field label={t('attendance.field.status')}>
            <Combobox
              value={draft.status}
              onChange={(v) => setDraft({ ...draft, status: v as AStatus })}
              options={(['PRESENT','WORK_FROM_HOME','ON_LEAVE','HALF_DAY','ABSENT','WOFF','HOLIDAY'] as AStatus[]).map((s) => ({ value: s, label: t(`attendance.status.${s}`) }))}
              placeholder={t('attendance.field.selectStatus')}
              ariaLabel={t('attendance.field.status')}
            />
          </Field>
          <Field label={t('attendance.field.workingHours')}>
            <input type="number" step="0.1" min={0} max={24} className={inputClass}
              value={draft.workingHours}
              onChange={(e) => setDraft({ ...draft, workingHours: Number(e.target.value) || 0 })} />
          </Field>
          <Field label={t('attendance.field.checkIn')}>
            <input type="time" className={inputClass} value={draft.checkIn}
              onChange={(e) => setDraft({ ...draft, checkIn: e.target.value })} />
          </Field>
          <Field label={t('attendance.field.checkOut')}>
            <input type="time" className={inputClass} value={draft.checkOut}
              onChange={(e) => setDraft({ ...draft, checkOut: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label={t('attendance.field.notes')}>
              <textarea rows={2} className={cx(inputClass, 'resize-none')} placeholder={t('attendance.field.notesPlaceholder')}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
            </Field>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={t('attendance.delete.title')}
        description={t('attendance.delete.desc')}
        confirmLabel={t('employees.action.delete')}
        destructive
      />
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-4 py-3 text-left font-semibold">{children}</th>;
}
