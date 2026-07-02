'use client';

/**
 * Attendance Reports — date-range reporting with breakdown stats + CSV export.
 * Reads from /api/hrms/attendance?includeStats=true. Permission: VIEW_ATTENDANCE_REPORTS
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3, Download, Calendar, Clock, TrendingUp, AlertTriangle,
  CheckCircle2, XCircle, MinusCircle, Home, Plane, Sun, CalendarDays,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, Field, inputClass,
  Skeleton, EmptyState, Avatar, Combobox, cx, type PillTone,
} from '@/components/hrms/ui';
import { Pagination } from '@/components/hrms/Pagination';
import { ChipRow, chipClass, chipCountBadge } from '@/components/hrms/ChipRow';
import { useDragScroll } from '@/hooks/useDragScroll';
import { useSavedState } from '@/hooks/useSavedFilter';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import {
  api, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, toastSuccess, type ApiListResponse,
} from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─── Types ───────────────────────────────────────────────────────────────────

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'WORK_FROM_HOME' | 'ON_LEAVE' | 'HOLIDAY' | 'WEEKEND';

interface AttendanceRecord {
  id: string;
  date: string;
  status: AttendanceStatus;
  checkIn: string | null;
  checkOut: string | null;
  workingHours: number | null;
  overtimeHours: number | null;
  notes: string | null;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    department?: { id: string; name: string; code: string } | null;
    designation?: { id: string; title: string } | null;
  };
}

interface AttendanceResp extends ApiListResponse<AttendanceRecord> {
  stats?: {
    total: number;
    statusBreakdown: { status: string; count: number }[];
    attendanceRate: number;
    avgWorkingHours: number;
    avgOvertimeHours: number;
    totalWorkingHours: number;
    totalOvertimeHours: number;
  };
  filters?: { statuses: string[] };
}

interface DeptLookup { id: string; name: string; code: string; }
interface LookupsResp { data: { departments: DeptLookup[] } }

const STATUS_TONE: Record<string, PillTone> = {
  PRESENT: 'emerald', ABSENT: 'rose', HALF_DAY: 'amber',
  WORK_FROM_HOME: 'sky', ON_LEAVE: 'violet', HOLIDAY: 'brand', WEEKEND: 'stone',
};

const STATUS_ICON: Record<string, LucideIcon> = {
  PRESENT: CheckCircle2,
  ABSENT: XCircle,
  HALF_DAY: MinusCircle,
  WORK_FROM_HOME: Home,
  ON_LEAVE: Plane,
  HOLIDAY: Sun,
  WEEKEND: CalendarDays,
};

const fmt = (n: number | null | undefined) => n != null ? n.toFixed(1) : '—';
const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' });
const fmtTime = (t: string | null) => t ? new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—';

const monthStart = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
};
const todayISO = () => new Date().toISOString().slice(0, 10);

const PAGE_SIZE_DEFAULT = 50;

// ─── Page ────────────────────────────────────────────────────────────────────

export default function AttendanceReportsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentUserId, setCurrentUserId] = useState('');
  const [departments, setDepartments] = useState<DeptLookup[]>([]);

  const [items, setItems] = useState<AttendanceRecord[]>([]);
  const [stats, setStats] = useState<AttendanceResp['stats'] | null>(null);
  const [unfilteredStats, setUnfilteredStats] = useState<AttendanceResp['stats'] | null>(null);
  const [unfilteredTotal, setUnfilteredTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE_DEFAULT);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const tableScrollRef = useDragScroll<HTMLDivElement>();
  const resultsRef = useRef<HTMLDivElement>(null);

  const [startDate, setStartDate] = useSavedState<string>('attReports:start', monthStart());
  const [endDate, setEndDate] = useSavedState<string>('attReports:end', todayISO());
  const [deptFilter, setDeptFilter] = useSavedState<string>('attReports:dept', '');
  const [statusFilter, setStatusFilter] = useSavedState<string>('attReports:status', '');
  const [exporting, setExporting] = useState(false);

  // ── Init ──
  useEffect(() => {
    setRole(getActiveRole());
    const cached = getCurrentEmployeeId();
    if (cached) setCurrentUserId(cached);
    else void fetchCurrentEmployee().then((me) => { if (me?.id) setCurrentUserId(me.id); });
    (async () => {
      try {
        const r = await api.get<LookupsResp>('/api/hrms/lookups');
        setDepartments(r.data.departments ?? []);
      } catch { /* ignore */ }
    })();
  }, []);

  const canView = hasHrmsPermission(role, 'VIEW_ATTENDANCE_REPORTS');

  // ── Fetch ──
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<AttendanceResp>('/api/hrms/attendance', {
        page, limit: pageSize,
        startDate, endDate,
        departmentId: deptFilter || undefined,
        status: statusFilter || undefined,
        includeStats: 'true',
      });
      setItems(r.data ?? []);
      setStats(r.stats ?? null);
      setTotalPages(r.pagination?.totalPages ?? 1);
      setTotal(r.pagination?.total ?? 0);
    } catch (err) {
      toastError(t('attendance.toast.loadDataFailed'), (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, currentUserId, startDate, endDate, deptFilter, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { setPage(1); }, [startDate, endDate, deptFilter, statusFilter, pageSize]);

  // Unfiltered (by status) counts so the chip badges always reflect the full date+dept scope
  const fetchUnfiltered = useCallback(async () => {
    try {
      const r = await api.get<AttendanceResp>('/api/hrms/attendance', {
        page: 1, limit: 1,
        startDate, endDate,
        departmentId: deptFilter || undefined,
        includeStats: 'true',
      });
      setUnfilteredStats(r.stats ?? null);
      setUnfilteredTotal(r.pagination?.total ?? 0);
    } catch { /* non-fatal */ }
  }, [currentUserId, startDate, endDate, deptFilter]);

  useEffect(() => { fetchUnfiltered(); }, [fetchUnfiltered]);

  // Auto-scroll to results when filters change
  useEffect(() => {
    if ((startDate || endDate || deptFilter || statusFilter) && resultsRef.current && items.length > 0) {
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [startDate, endDate, deptFilter, statusFilter, items.length]);

  // ── Derived stats ──
  const statusBreakdown = stats?.statusBreakdown ?? [];
  const presentCount = statusBreakdown.filter((s) => ['PRESENT','WORK_FROM_HOME','HALF_DAY'].includes(s.status)).reduce((a, b) => a + b.count, 0);
  const absentCount = statusBreakdown.find((s) => s.status === 'ABSENT')?.count ?? 0;

  // ── CSV Export (fetches every matching record across all pages) ──
  async function exportCSV() {
    if (total === 0) return;
    setExporting(true);
    try {
      const r = await api.get<AttendanceResp>('/api/hrms/attendance', {
        page: 1, limit: Math.max(total, 1),
        startDate, endDate,
        departmentId: deptFilter || undefined,
        status: statusFilter || undefined,
      });
      const all = r.data ?? [];
      const hdr = [t('attendance.csv.date'), t('attendance.csv.employeeCode'), t('attendance.csv.employeeName'), t('attendance.csv.department'), t('attendance.csv.status'), t('attendance.csv.checkIn'), t('attendance.csv.checkOut'), t('attendance.csv.workingHours'), t('attendance.csv.overtime')];
      const rows = all.map((rec) => [
        fmtDate(rec.date), rec.employee.employeeCode,
        `${rec.employee.firstName} ${rec.employee.lastName}`,
        rec.employee.department?.name ?? '', rec.status,
        fmtTime(rec.checkIn), fmtTime(rec.checkOut),
        fmt(rec.workingHours), fmt(rec.overtimeHours),
      ]);
      const csv = [hdr, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `attendance-report-${startDate}-to-${endDate}.csv`; a.click();
      URL.revokeObjectURL(url);
      toastSuccess(t('attendance.toast.csvExported'), t('attendance.toast.recordsCount', { count: String(all.length) }));
    } catch (err) {
      toastError(t('attendance.toast.exportFailed'), (err as Error).message);
    } finally {
      setExporting(false);
    }
  }

  // ── Render ──
  if (role && !canView) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
        <EmptyState icon={AlertTriangle} title={t('attendance.reports.accessDenied')} description={t('attendance.reports.noPermission')} />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('attendance.eyebrow')}
        title={t('attendance.reports.title')}
        description={t('attendance.reports.description')}
        icon={BarChart3}
        accent="sky"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: t('attendance.eyebrow'), href: '/hrms/attendance' },
          { label: t('attendance.reports.breadcrumb') },
        ]}
        actions={<Button variant="secondary" icon={Download} onClick={exportCSV} disabled={exporting || total === 0}>{exporting ? t('attendance.reports.exporting') : t('attendance.reports.exportCsv')}</Button>}
      />

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label={t('attendance.reports.totalRecords')} value={total} icon={Calendar} accent="sky" hint={`${startDate} – ${endDate}`} />
        <StatCard label={t('attendance.stats.present')} value={presentCount} icon={TrendingUp} accent="emerald" hint={t('attendance.reports.presentHint')} />
        <StatCard label={t('attendance.stats.absent')} value={absentCount} icon={AlertTriangle} accent={absentCount > 0 ? 'rose' : 'emerald'} hint={t('attendance.reports.absentHint')} />
        <StatCard label={t('attendance.reports.avgHrsDay')} value={fmt(stats?.avgWorkingHours)} icon={Clock} accent="brand" hint={t('attendance.reports.otAvg', { value: fmt(stats?.avgOvertimeHours) })} />
      </div>

      {/* Filters */}
      <SectionCard padding="sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Field label={t('attendance.field.from')}>
            <input type="date" className={inputClass} value={startDate} max={endDate}
              onChange={(e) => setStartDate(e.target.value)} />
          </Field>
          <Field label={t('attendance.field.to')}>
            <input type="date" className={inputClass} value={endDate} min={startDate}
              onChange={(e) => setEndDate(e.target.value)} />
          </Field>
          <Field label={t('employees.field.department')}>
            <Combobox
              value={deptFilter}
              onChange={setDeptFilter}
              options={[{ value: '', label: t('attendance.placeholder.allDepartments') }, ...departments.map((d) => ({ value: d.id, label: d.name, description: d.code }))]}
              placeholder={t('attendance.placeholder.allDepartments')}
              ariaLabel={t('employees.field.department')}
              clearable
            />
          </Field>
          <Field label={t('attendance.field.status')}>
            <Combobox
              value={statusFilter}
              onChange={setStatusFilter}
              options={[{ value: '', label: t('attendance.placeholder.allStatuses') }, ...(['PRESENT','ABSENT','HALF_DAY','WORK_FROM_HOME','ON_LEAVE','HOLIDAY','WEEKEND'] as const).map((s) => ({ value: s, label: t(`attendance.status.${s}`) }))]}
              placeholder={t('attendance.placeholder.allStatuses')}
              ariaLabel={t('attendance.field.status')}
              clearable
            />
          </Field>
        </div>
        {(unfilteredStats?.statusBreakdown.length ?? 0) > 0 && (
          <div className="mt-3">
            <ChipRow>
              <button type="button" onClick={() => setStatusFilter('')} className={chipClass(!statusFilter)}>
                <BarChart3 className="w-3.5 h-3.5" />
                <span>{t('employees.statusAll')}</span>
                <span className={chipCountBadge(!statusFilter)}>{unfilteredTotal}</span>
              </button>
              {(['PRESENT','ABSENT','HALF_DAY','WORK_FROM_HOME','ON_LEAVE','HOLIDAY','WEEKEND'] as const).map((s) => {
                const count = unfilteredStats?.statusBreakdown.find((x) => x.status === s)?.count ?? 0;
                if (count === 0 && statusFilter !== s) return null;
                const active = statusFilter === s;
                const pct = unfilteredTotal > 0 ? Math.round((count / unfilteredTotal) * 100) : 0;
                const Icon = STATUS_ICON[s] ?? BarChart3;
                return (
                  <button key={s} type="button" onClick={() => setStatusFilter(active ? '' : s)} className={chipClass(active)} title={t('attendance.reports.pctOfRecords', { pct: String(pct) })}>
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t(`attendance.status.${s}`)}</span>
                    <span className={chipCountBadge(active)}>{count}</span>
                  </button>
                );
              })}
            </ChipRow>
          </div>
        )}
      </SectionCard>

      {/* Data table */}
      <div ref={resultsRef}>
        <SectionCard
          title={t('attendance.toast.recordsCount', { count: String(total) })}
          description={loading ? t('employees.loadingEllipsis') : t('attendance.reports.pageOf', { page: String(page), totalPages: String(totalPages) })}
          padding="none"
        >
        {loading ? (
          <div className="p-4 space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={BarChart3} title={t('attendance.reports.noRecords')} description={t('attendance.reports.noRecordsDesc')} />
        ) : (
          <>
            {/* Desktop table */}
            <div ref={tableScrollRef} className="hidden md:block overflow-x-auto drag-scroll scrollbar-thin">
              <table className="min-w-full text-sm">
                <thead className="bg-stone-50/60 text-[11px] uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">{t('attendance.col.date')}</th>
                    <th className="px-4 py-3 text-left font-semibold">{t('attendance.col.employee')}</th>
                    <th className="px-4 py-3 text-left font-semibold">{t('employees.col.department')}</th>
                    <th className="px-4 py-3 text-left font-semibold">{t('attendance.col.status')}</th>
                    <th className="px-4 py-3 text-left font-semibold">{t('attendance.col.checkIn')}</th>
                    <th className="px-4 py-3 text-left font-semibold">{t('attendance.col.checkOut')}</th>
                    <th className="px-4 py-3 text-left font-semibold">{t('attendance.col.hours')}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id} className="border-t border-stone-100 hover:bg-stone-50/50">
                      <td className="px-4 py-3 font-mono text-xs text-stone-600">{fmtDate(r.date)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={`${r.employee.firstName} ${r.employee.lastName}`} size={28} />
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-900 truncate">{r.employee.firstName} {r.employee.lastName}</p>
                            <p className="text-[11px] text-stone-500 font-mono">{r.employee.employeeCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-stone-600">{r.employee.department?.name ?? '—'}</td>
                      <td className="px-4 py-3"><Pill tone={STATUS_TONE[r.status] ?? 'stone'}>{t(`attendance.status.${r.status}`)}</Pill></td>
                      <td className="px-4 py-3 font-mono text-xs text-stone-500">{fmtTime(r.checkIn)}</td>
                      <td className="px-4 py-3 font-mono text-xs text-stone-500">{fmtTime(r.checkOut)}</td>
                      <td className="px-4 py-3 font-mono text-xs text-stone-700">{fmt(r.workingHours)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="md:hidden divide-y divide-stone-100">
              {items.map((r) => (
                <li key={r.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={`${r.employee.firstName} ${r.employee.lastName}`} size={32} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-stone-900 truncate">{r.employee.firstName} {r.employee.lastName}</p>
                        <Pill tone={STATUS_TONE[r.status] ?? 'stone'}>{t(`attendance.status.${r.status}`)}</Pill>
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">{fmtDate(r.date)} · {r.employee.department?.name ?? '—'}</p>
                      <div className="mt-1 flex items-center gap-3 text-xs text-stone-500">
                        <span>{t('attendance.col.in', { time: fmtTime(r.checkIn) })}</span>
                        <span>{t('attendance.col.out', { time: fmtTime(r.checkOut) })}</span>
                        <span className="font-bold text-stone-700">{fmt(r.workingHours)}h</span>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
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
    </div>
  );
}
