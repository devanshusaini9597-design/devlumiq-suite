'use client';

/**
 * Employees — HRMS directory wired to PostgreSQL via /api/hrms/employees.
 * Supports search, filter, pagination, create, edit, view, and delete.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Users, Plus, Edit2, Trash2, Eye, Mail, Phone, Building2, Calendar, MapPin, Briefcase, Download, Loader2, Upload, Send, AlertTriangle, CheckCircle2, Copy, ExternalLink, Zap, X,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Toolbar, Pill, Button, LinkButton, Avatar, Modal, Field, inputClass, EmptyState, Combobox, cx, type PillTone,
} from '@/components/hrms/ui';
import { Pagination } from '@/components/hrms/Pagination';
import { ChipRow, chipClass } from '@/components/hrms/ChipRow';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { api, emitAudit, getCurrentEmployeeId, fetchCurrentEmployee, toastError, toastSuccess, type ApiListResponse, type ApiItemResponse } from '@/lib/hrms-api';
import { fmtCurrency, fmtPhone, fmtDate } from '@/lib/hrms-format';
import { useSavedState } from '@/hooks/useSavedFilter';
import { useDebounce } from '@/hooks/useDebounce';
import { useDragScroll } from '@/hooks/useDragScroll';
import { useLocale } from '@/components/providers/LocaleProvider';
import { clientBundleRegisterUrl } from '@/lib/platform-urls';

const REGISTER_URL = clientBundleRegisterUrl();

type EmploymentStatus = 'ACTIVE' | 'INACTIVE' | 'PROBATION' | 'TERMINATED' | 'SUSPENDED' | 'ON_NOTICE';
type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'PROBATION';
type Gender = 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';

interface Employee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth?: string;
  gender?: string;
  departmentId: string;
  designationId: string;
  managerId?: string | null;
  employmentType: EmploymentType;
  employmentStatus: EmploymentStatus;
  dateOfJoining: string;
  workLocation: string;
  salaryStructureId?: string;
  annualCTC: number;
  role?: HrmsRole;
  userId?: string | null;
  probationEndDate?: string | null;
  department?: { id: string; name: string; code: string };
  designation?: { id: string; title: string; code: string; level: number };
  manager?: { id: string; firstName: string; lastName: string; employeeCode: string };
}

interface LookupItem { id: string; }
interface DepartmentLookup extends LookupItem { name: string; code: string; location: string | null; }
interface DesignationLookup extends LookupItem { title: string; code: string; level: number; departmentId: string; }
interface SalaryStructureLookup extends LookupItem { name: string; code: string; }
interface ShiftLookup extends LookupItem { name: string; }
interface ManagerLookup extends LookupItem { firstName: string; lastName: string; employeeCode: string; designation?: { title: string } | null; }
interface Lookups {
  departments: DepartmentLookup[];
  designations: DesignationLookup[];
  salaryStructures: SalaryStructureLookup[];
  shifts: ShiftLookup[];
  managers: ManagerLookup[];
}

const STATUS_TONE: Record<EmploymentStatus, PillTone> = {
  ACTIVE:     'emerald',
  INACTIVE:   'stone',
  PROBATION:  'amber',
  TERMINATED: 'rose',
  SUSPENDED:  'rose',
  ON_NOTICE:  'sky',
};

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────
interface Draft {
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: Gender;
  departmentId: string;
  designationId: string;
  managerId: string;
  workLocation: string;
  employmentStatus: EmploymentStatus;
  employmentType: EmploymentType;
  dateOfJoining: string;
  annualCTC: number;
  salaryStructureId: string;
  role: HrmsRole;
}

const EMPTY: Draft = {
  employeeCode: '', firstName: '', lastName: '', email: '', phone: '',
  dateOfBirth: '1995-01-01', gender: 'PREFER_NOT_TO_SAY',
  departmentId: '', designationId: '', managerId: '',
  workLocation: 'Bangalore', employmentStatus: 'ACTIVE',
  employmentType: 'FULL_TIME', dateOfJoining: new Date().toISOString().slice(0, 10),
  annualCTC: 0, salaryStructureId: '', role: 'EMPLOYEE',
};

const PAGE_SIZE_DEFAULT = 25;

export default function EmployeesPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentUserId, setCurrentUserId] = useState('');
  const [items, setItems] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const [query, setQuery] = useSavedState<string>('employees:query', '');
  const debouncedQuery = useDebounce(query, 300);
  const [status, setStatus] = useSavedState<'all' | EmploymentStatus>('employees:status', 'all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useSavedState<number>('employees:pageSize', PAGE_SIZE_DEFAULT);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [lookups, setLookups] = useState<Lookups | null>(null);
  const [stats, setStats] = useState({ total: 0, active: 0, probation: 0, newHires: 0 });
  const tableScrollRef = useDragScroll<HTMLDivElement>();
  const resultsRef = useRef<HTMLDivElement>(null);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importCsv, setImportCsv] = useState('');
  const [importSendInvites, setImportSendInvites] = useState(true);
  const [importBusy, setImportBusy] = useState(false);
  const [importResult, setImportResult] = useState<null | { created: number; failed: number; results: Array<{ row: number; email?: string; status: string; error?: string; employeeCode?: string }> }>(null);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [viewing, setViewing] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState<Employee | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [smtpConfigured, setSmtpConfigured] = useState<boolean | null>(null);
  const [resending, setResending] = useState<string | null>(null);
  const [invitation, setInvitation] = useState<null | { email: string; tempPassword: string; setPasswordUrl: string; emailSent: boolean; expiresIn: string }>(null);
  const [copied, setCopied] = useState<'pass' | 'link' | null>(null);
  const [limitBanner, setLimitBanner] = useState<{ current: number; max: number } | null>(null);
  const [isDemo, setIsDemo] = useState(false);

  const getIsDemoFromSession = useCallback((): boolean => {
    if (typeof window === 'undefined') return false;
    try {
      const raw = localStorage.getItem('hrms_session');
      if (raw) {
        const s = JSON.parse(raw);
        return s.isDemo === true;
      }
    } catch { /* ignore */ }
    return false;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const r = (localStorage.getItem('workflow-active-role') as HrmsRole | null) ?? null;
    setRole(r);
    setIsDemo(getIsDemoFromSession());
    const cached = getCurrentEmployeeId();
    if (cached) setCurrentUserId(cached);
    else void fetchCurrentEmployee().then((me) => { if (me?.id) setCurrentUserId(me.id); });
  }, [getIsDemoFromSession]);

  // Initial lookups
  useEffect(() => {
    (async () => {
      try {
        const r = await api.get<{ data: Lookups }>('/api/hrms/lookups');
        setLookups(r.data);
        setDraft((d) => ({
          ...d,
          departmentId: d.departmentId || r.data.departments[0]?.id || '',
          designationId: d.designationId || r.data.designations[0]?.id || '',
          salaryStructureId: d.salaryStructureId || r.data.salaryStructures[0]?.id || '',
        }));
      } catch (err) {
        toastError(t('employees.toast.loadRefDataFailed'), (err as Error).message);
      }
    })();
  }, []);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<ApiListResponse<Employee> & { smtpConfigured?: boolean }>('/api/hrms/employees', {
        page,
        limit: pageSize,
        search: debouncedQuery || undefined,
        status: status === 'all' ? undefined : status,
      });
      setItems(r.data);
      setTotalPages(r.pagination?.totalPages ?? 1);
      setTotal(r.pagination?.total ?? (r.data ?? []).length);
      if (typeof r.smtpConfigured === 'boolean') setSmtpConfigured(r.smtpConfigured);
    } catch (err) {
      toastError(t('employees.toast.fetchFailed'), (err as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedQuery, status]);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  // High level KPIs (independent of pagination)
  useEffect(() => {
    (async () => {
      try {
        const ninetyDaysAgo = new Date();
        ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
        const [all, active, prob, fresh] = await Promise.all([
          api.get<ApiListResponse<Employee>>('/api/hrms/employees', { page: 1, limit: 1 }),
          api.get<ApiListResponse<Employee>>('/api/hrms/employees', { page: 1, limit: 1, status: 'ACTIVE' }),
          api.get<ApiListResponse<Employee>>('/api/hrms/employees', { page: 1, limit: 1, status: 'PROBATION' }),
          api.get<ApiListResponse<Employee>>('/api/hrms/employees', { page: 1, limit: 1, joinedAfter: ninetyDaysAgo.toISOString().slice(0, 10) }),
        ]);
        setStats({
          total: all.pagination?.total ?? 0,
          active: active.pagination?.total ?? 0,
          probation: prob.pagination?.total ?? 0,
          newHires: fresh.pagination?.total ?? 0,
        });
      } catch { /* non-fatal */ }
    })();
  }, []);

  // Reset to first page on filter change
  useEffect(() => { setPage(1); }, [debouncedQuery, status, pageSize]);

  // Auto-scroll to results when search query changes
  useEffect(() => {
    if (debouncedQuery && resultsRef.current && items.length > 0) {
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [debouncedQuery, items.length]);

  const canCreate = hasHrmsPermission(role, 'CREATE_EMPLOYEE');
  const canEdit   = hasHrmsPermission(role, 'EDIT_EMPLOYEE');
  const canDelete = hasHrmsPermission(role, 'DELETE_EMPLOYEE');

  const rows = items;

  const designationsForDept = useMemo(() => {
    if (!lookups) return [] as DesignationLookup[];
    return lookups.designations.filter((d) => d.departmentId === draft.departmentId);
  }, [lookups, draft.departmentId]);

  const handleImport = async () => {
    if (!importCsv.trim()) { toastError(t('employees.toast.pasteCsvFirst')); return; }
    setImportBusy(true);
    try {
      const r = await api.post<{ created: number; failed: number; results: Array<{ row: number; email?: string; status: string; error?: string; employeeCode?: string }> }>(
        '/api/hrms/employees/import',
        { csv: importCsv, sendInvites: importSendInvites },
      );
      setImportResult(r);
      const limitHit = r.results?.some((row: any) => row.error?.includes('Employee limit reached'));
      if (limitHit) {
        setLimitBanner({ current: stats.total, max: stats.total });
      }
      if (r.created > 0) {
        toastSuccess(t('employees.toast.imported', { count: String(r.created) }) + (r.failed ? t('employees.toast.failedSuffix', { count: String(r.failed) }) : ''));
        fetchEmployees();
      } else {
          toastError(t('employees.toast.noneImported'), r.failed ? t('employees.toast.rowsFailedValidation', { count: String(r.failed) }) : undefined);
      }
    } catch (err) {
      toastError(t('employees.toast.importFailed'), (err as Error).message);
    } finally {
      setImportBusy(false);
    }
  };

  const openCreate = () => {
    if (!lookups) {
      toastError(t('employees.toast.loadingRefData'));
      return;
    }
    const nextCode = `EMP${String((stats.total || 0) + 1).padStart(4, '0')}`;
    setDraft({
      ...EMPTY,
      employeeCode: nextCode,
      departmentId: lookups.departments[0]?.id ?? '',
      designationId: lookups.designations.find((d) => d.departmentId === lookups.departments[0]?.id)?.id ?? lookups.designations[0]?.id ?? '',
      salaryStructureId: lookups.salaryStructures[0]?.id ?? '',
    });
    setCreating(true);
  };
  const openEdit = (e: Employee) => {
    setDraft({
      employeeCode: e.employeeCode,
      firstName: e.firstName,
      lastName: e.lastName,
      email: e.email,
      phone: e.phone,
      dateOfBirth: e.dateOfBirth ? e.dateOfBirth.slice(0, 10) : '1995-01-01',
      gender: (e.gender as Gender) || 'PREFER_NOT_TO_SAY',
      departmentId: e.departmentId,
      designationId: e.designationId,
      managerId: e.managerId || '',
      workLocation: e.workLocation,
      employmentStatus: e.employmentStatus,
      employmentType: e.employmentType,
      dateOfJoining: e.dateOfJoining.slice(0, 10),
      annualCTC: e.annualCTC,
      salaryStructureId: e.salaryStructureId || lookups?.salaryStructures[0]?.id || '',
      role: (e.role as HrmsRole) || 'EMPLOYEE',
    });
    setEditing(e);
  };

  async function submit() {
    if (!draft.firstName.trim() || !draft.lastName.trim() || !draft.email.trim()) {
      toastError(t('employees.toast.fillRequired'));
      return;
    }
    if (!draft.departmentId || !draft.designationId || !draft.salaryStructureId) {
      toastError(t('employees.toast.deptDesigSalaryRequired'));
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        employeeCode: draft.employeeCode || undefined,
        firstName: draft.firstName.trim(),
        lastName: draft.lastName.trim(),
        email: draft.email.trim().toLowerCase(),
        phone: draft.phone.trim() || null,
        dateOfBirth: draft.dateOfBirth,
        gender: draft.gender,
        departmentId: draft.departmentId,
        designationId: draft.designationId,
        managerId: draft.managerId || undefined,
        employmentType: draft.employmentType,
        employmentStatus: draft.employmentStatus,
        dateOfJoining: draft.dateOfJoining,
        workLocation: draft.workLocation || 'Remote',
        salaryStructureId: draft.salaryStructureId,
        annualCTC: Number(draft.annualCTC) || 0,
        role: draft.role,
      };
      if (editing) {
        await api.put<ApiItemResponse<Employee>>(`/api/hrms/employees/${editing.id}`, payload);
        toastSuccess(t('employees.toast.updated'), `${draft.firstName} ${draft.lastName}`);
        emitAudit({ action: 'UPDATE', module: 'Employees', entityType: 'Employee', entityId: editing.id, description: `Updated ${draft.firstName} ${draft.lastName}` });
        setEditing(null);
      } else {
        await api.post<ApiItemResponse<Employee>>(`/api/hrms/employees`, payload);
        toastSuccess(t('employees.toast.created'), `${draft.firstName} ${draft.lastName}`);
        emitAudit({ action: 'CREATE', module: 'Employees', entityType: 'Employee', description: `Created ${draft.firstName} ${draft.lastName}` });
        setCreating(false);
      }
      setDraft(EMPTY);
      await fetchEmployees();
    } catch (err) {
      const code = (err as any).code;
      if (!editing && code === 'EMPLOYEE_LIMIT_REACHED') {
        setLimitBanner({ current: (err as any).currentCount ?? 0, max: (err as any).maxEmployees ?? 0 });
        setCreating(false);
      } else {
        toastError(editing ? t('employees.toast.updateFailed') : t('employees.toast.createFailed'), (err as Error).message);
      }
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete(hard = false) {
    if (!deleting) return;
    try {
      const url = hard
        ? `/api/hrms/employees/${deleting.id}?hardDelete=true`
        : `/api/hrms/employees/${deleting.id}`;
      await api.delete(url);
      toastSuccess(
        hard ? t('employees.toast.permanentlyDeleted') : t('employees.toast.terminated'),
        `${deleting.firstName} ${deleting.lastName}`,
      );
      emitAudit({
        action: hard ? 'HARD_DELETE' : 'TERMINATE',
        module: 'Employees',
        entityType: 'Employee',
        entityId: deleting.id,
        description: `${hard ? 'Permanently deleted' : 'Terminated'} ${deleting.firstName} ${deleting.lastName}`,
      });
      setDeleting(null);
      await fetchEmployees();
    } catch (err) {
      toastError(hard ? t('employees.toast.permanentDeleteFailed') : t('employees.toast.terminationFailed'), (err as Error).message);
    }
  }

  function exportCsv() {
    const headers = ['Employee Code', 'Name', 'Email', 'Phone', 'Department', 'Designation', 'Status', 'Joined'];
    const lines = items.map((e) => [
      e.employeeCode,
      `${e.firstName} ${e.lastName}`,
      e.email,
      e.phone,
      e.department?.name ?? '',
      e.designation?.title ?? '',
      e.employmentStatus,
      new Date(e.dateOfJoining).toISOString().slice(0, 10),
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `employees-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const statuses: Array<'all' | EmploymentStatus> =
    ['all', 'ACTIVE', 'PROBATION', 'ON_NOTICE', 'INACTIVE', 'SUSPENDED', 'TERMINATED'];

  async function handleResendInvite(employee: Employee) {
    if (!employee.userId) {
      toastError(t('employees.toast.noLoginAccount'), t('employees.toast.notInvitedYet'));
      return;
    }
    setResending(employee.id);
    try {
      const r = await api.post<{ message: string; invitation: { email: string; tempPassword: string; setPasswordUrl: string; emailSent: boolean; expiresIn: string } }>(`/api/hrms/employees/${employee.id}/resend-invite`, {});
      toastSuccess(t('employees.toast.invitationResent'), `${employee.firstName} ${employee.lastName}`);
      if (r.invitation) setInvitation(r.invitation);
    } catch (err) {
      toastError(t('employees.toast.resendFailed'), (err as Error).message);
    } finally {
      setResending(null);
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('employees.eyebrow')}
        title={t('employees.title')}
        description={t('employees.description')}
        icon={Users}
        accent="brand"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('nav.people') }, { label: t('employees.breadcrumb') }]}
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={exportCsv}>{t('common.export')}</Button>
            {canCreate && <Button variant="secondary" icon={Upload} onClick={() => { setImportResult(null); setImporting(true); }}>{t('employees.importCsv')}</Button>}
            {canCreate && <LinkButton href="/hrms/employees/new" variant="primary" icon={Plus}>{t('employees.addEmployee')}</LinkButton>}
          </>
        }
        stats={[
          { label: t('employees.stats.total'),                 value: stats.total },
          { label: t('employees.stats.active'),                value: stats.active },
          { label: t('employees.stats.probation'),          value: stats.probation },
          { label: t('employees.stats.newHires'),         value: stats.newHires },
        ]}
      />

      {/* Employee plan-limit banner */}
      {limitBanner && (
        <div className={cx(
          'flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border px-4 py-3.5',
          isDemo
            ? 'bg-violet-50 border-violet-200'
            : 'bg-rose-50 border-rose-200'
        )}>
          <Zap className={cx('w-5 h-5 mt-0.5 shrink-0', isDemo ? 'text-violet-600' : 'text-rose-600')} />
          <div className="flex-1 min-w-0">
            <p className={cx('text-sm font-semibold', isDemo ? 'text-violet-800' : 'text-rose-800')}>
              {isDemo ? t('employees.demoLimitReached') : t('employees.limitReached', { current: String(limitBanner.current), max: String(limitBanner.max) })}
            </p>
            <p className={cx('text-xs mt-0.5', isDemo ? 'text-violet-700' : 'text-rose-700')}>
              {isDemo
                ? t('employees.demoLimitDesc')
                : t('employees.planLimitDesc', { max: String(limitBanner.max) })}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isDemo ? (
              <Link
                href={REGISTER_URL}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 transition-colors"
              >
                <Building2 className="w-3.5 h-3.5" /> {t('employees.createCompany')}
              </Link>
            ) : (
              <Link
                href="/hrms/settings/billing"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors"
              >
                <Zap className="w-3.5 h-3.5" /> {t('employees.upgradePlan')}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setLimitBanner(null)}
              className={cx('transition-colors ml-1 shrink-0', isDemo ? 'text-violet-400 hover:text-violet-600' : 'text-rose-400 hover:text-rose-600')}
              aria-label={t('common.dismiss')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Probation expiry alert — employees whose probation ends within 30 days */}
      {(() => {
        const today = new Date();
        const in30 = new Date(today); in30.setDate(in30.getDate() + 30);
        const expiring = items.filter(e =>
          e.probationEndDate &&
          ['ACTIVE', 'PROBATION'].includes(e.employmentStatus) &&
          new Date(e.probationEndDate) >= today &&
          new Date(e.probationEndDate) <= in30
        );
        if (expiring.length === 0 || !canCreate) return null;
        return (
          <div className="flex items-start gap-3 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-amber-800">{t('employees.probationEndingSoon', { count: String(expiring.length) })}</p>
              <p className="text-xs text-amber-700 mt-0.5">
                {expiring.map(e => `${e.firstName} ${e.lastName} (${new Date(e.probationEndDate!).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })})`).join(' · ')}
              </p>
            </div>
          </div>
        );
      })()}

      {/* SMTP not configured warning */}
      {smtpConfigured === false && (
        <div className="flex items-start gap-3 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-amber-800">{t('employees.emailNotConfigured')}</p>
            <p className="text-sm text-amber-700 mt-0.5">
              {t('employees.smtpWarning')}
            </p>
          </div>
        </div>
      )}

      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder={t('employees.searchPlaceholder')}>
          <ChipRow className="sm:max-w-[55%]">
            {statuses.map((s) => (
              <button key={s} onClick={() => setStatus(s)} className={chipClass(status === s)}>
                {s === 'all' ? t('employees.statusAll') : t(`employees.status.${s}`)}
              </button>
            ))}
          </ChipRow>
        </Toolbar>
      </SectionCard>

      <div ref={resultsRef}>
        <SectionCard
          title={t('employees.countLabel', { count: String(total) })}
          description={loading ? t('employees.loadingEllipsis') : t('employees.showingPage', { shown: String(rows.length), total: String(total), page: String(page), totalPages: String(totalPages) })}
          padding="none"
        >
        {loading ? (
          <EmptyState icon={Users} title={t('employees.loadingEmployees')} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title={items.length === 0 ? t('employees.noEmployeesYet') : t('employees.noMatches')}
            description={items.length === 0 ? t('employees.addFirstEmployee') : t('employees.tryClearingFilters')}
            action={canCreate && items.length === 0 ? <Button variant="primary" icon={Plus} onClick={openCreate}>{t('employees.addEmployee')}</Button> : undefined}
          />
        ) : (
          <>
            {/* Desktop table */}
            <div ref={tableScrollRef} className="hidden lg:block overflow-x-auto drag-scroll scrollbar-thin">
              <table className="min-w-full text-sm">
                <thead className="bg-gradient-to-r from-stone-50/80 to-stone-100/50 text-[11px] uppercase tracking-wider text-stone-500">
                  <tr>
                    <Th>{t('employees.col.employee')}</Th>
                    <Th>{t('employees.col.contact')}</Th>
                    <Th>{t('employees.col.department')}</Th>
                    <Th>{t('employees.col.status')}</Th>
                    <Th>{t('employees.col.joined')}</Th>
                    <th className="px-4 py-3 text-right font-semibold">{t('employees.col.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {rows.map((e, i) => (
                      <motion.tr
                        key={e.id}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ delay: i * 0.03, duration: 0.3 }}
                        className="border-t border-stone-100/80 hover:bg-gradient-to-r hover:from-brand-50/40 hover:to-transparent transition-all duration-200 group"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative">
                              <Avatar name={`${e.firstName} ${e.lastName}`} size={38} />
                              <span className={cx(
                                'absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white',
                                e.employmentStatus === 'ACTIVE' ? 'bg-emerald-500' :
                                e.employmentStatus === 'PROBATION' ? 'bg-amber-500' :
                                e.employmentStatus === 'ON_NOTICE' ? 'bg-sky-500' :
                                'bg-stone-300'
                              )} />
                            </div>
                            <div className="min-w-0">
                              <Link href={`/hrms/employees/${e.id}`} className="font-semibold text-stone-900 truncate group-hover:text-brand-700 transition-colors hover:underline">{e.firstName} {e.lastName}</Link>
                              <p className="text-[11px] text-stone-500 font-mono">{e.employeeCode}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-stone-700 truncate inline-flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-stone-400" /> {e.email}</p>
                          <p className="text-stone-500 text-xs truncate inline-flex items-center gap-1.5 mt-0.5"><Phone className="w-3.5 h-3.5 text-stone-400" /> {e.phone}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-stone-700 inline-flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5 text-stone-400" /> {e.department?.name ?? '—'}</p>
                          <p className="text-stone-500 text-xs mt-0.5 inline-flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-stone-400" /> {e.workLocation}</p>
                        </td>
                        <td className="px-4 py-3"><Pill tone={STATUS_TONE[e.employmentStatus]}>{t(`employees.status.${e.employmentStatus}`)}</Pill></td>
                        <td className="px-4 py-3 text-stone-600 text-xs">
                          <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-stone-50 border border-stone-100">
                            <Calendar className="w-3.5 h-3.5 text-stone-400" />
                            {new Date(e.dateOfJoining).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                            <IconBtn title={t('employees.action.view')}   onClick={() => setViewing(e)}><Eye className="w-4 h-4" /></IconBtn>
                            {e.userId && canEdit && (
                              <IconBtn
                                title={resending === e.id ? t('employees.action.resending') : t('employees.action.resendInvite')}
                                onClick={() => handleResendInvite(e)}
                              >
                                <Send className={cx('w-4 h-4', resending === e.id && 'animate-pulse')} />
                              </IconBtn>
                            )}
                            {canEdit   && <IconBtn title={t('employees.action.edit')}   onClick={() => router.push(`/hrms/employees/${e.id}/edit`)}><Edit2 className="w-4 h-4" /></IconBtn>}
                            {canDelete && <IconBtn title={t('employees.action.delete')} onClick={() => setDeleting(e)} danger><Trash2 className="w-4 h-4" /></IconBtn>}
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="lg:hidden divide-y divide-stone-100/80">
              {rows.map((e, i) => (
                <motion.li
                  key={e.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04, duration: 0.3 }}
                  className="p-4 flex items-start gap-3 hover:bg-stone-50/60 transition-colors"
                >
                  <div className="relative flex-shrink-0">
                    <Avatar name={`${e.firstName} ${e.lastName}`} size={44} />
                    <span className={cx(
                      'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white',
                      e.employmentStatus === 'ACTIVE' ? 'bg-emerald-500' :
                      e.employmentStatus === 'PROBATION' ? 'bg-amber-500' :
                      e.employmentStatus === 'ON_NOTICE' ? 'bg-sky-500' :
                      'bg-stone-300'
                    )} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/hrms/employees/${e.id}`} className="font-semibold text-stone-900 truncate hover:underline block">{e.firstName} {e.lastName}</Link>
                        <p className="text-[11px] text-stone-500 font-mono">{e.employeeCode}</p>
                      </div>
                      <Pill tone={STATUS_TONE[e.employmentStatus]}>{t(`employees.status.${e.employmentStatus}`)}</Pill>
                    </div>
                    <div className="mt-1.5 text-[12px] text-stone-500 space-y-0.5">
                      <p className="truncate inline-flex items-center gap-1"><Mail className="w-3 h-3 text-stone-400" />{e.email}</p>
                      <p className="inline-flex items-center gap-1"><Building2 className="w-3 h-3 text-stone-400" />{e.department?.name ?? '—'} · {e.workLocation}</p>
                    </div>
                    <div className="mt-2 flex items-center gap-1">
                      <IconBtn title={t('employees.action.view')}   onClick={() => setViewing(e)}><Eye className="w-4 h-4" /></IconBtn>
                      {e.userId && canEdit && (
                        <IconBtn
                          title={resending === e.id ? t('employees.action.resending') : t('employees.action.resendInvite')}
                          onClick={() => handleResendInvite(e)}
                        >
                          <Send className={cx('w-4 h-4', resending === e.id && 'animate-pulse')} />
                        </IconBtn>
                      )}
                      {canEdit   && <IconBtn title={t('employees.action.edit')}   onClick={() => router.push(`/hrms/employees/${e.id}/edit`)}><Edit2 className="w-4 h-4" /></IconBtn>}
                      {canDelete && <IconBtn title={t('employees.action.delete')} onClick={() => setDeleting(e)} danger><Trash2 className="w-4 h-4" /></IconBtn>}
                    </div>
                  </div>
                </motion.li>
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

      {/* Create / Edit modal */}
      <Modal
        open={creating || editing !== null}
        onClose={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }}
        title={editing ? t('employees.modal.editTitle') : t('employees.modal.addTitle')}
        description={editing ? t('employees.modal.editDesc') : t('employees.modal.addDesc')}
        icon={Users}
        accent="brand"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }} disabled={saving}>{t('common.cancel')}</Button>
            <Button variant="primary" onClick={submit}
              disabled={saving || !draft.firstName.trim() || !draft.lastName.trim() || !draft.email.trim()}>
              {saving ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('employees.saving')}</span> : (editing ? t('employees.saveChanges') : t('employees.createEmployee'))}
            </Button>
          </>
        }
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('employees.field.employeeCode')}>
            <input className={inputClass} value={draft.employeeCode} placeholder={t('employees.placeholder.autoGenerated')} onChange={(e) => setDraft({ ...draft, employeeCode: e.target.value })} />
          </Field>
          <Field label={t('employees.field.status')}>
            <select className={inputClass} value={draft.employmentStatus}
              onChange={(e) => setDraft({ ...draft, employmentStatus: e.target.value as EmploymentStatus })}>
              {(['ACTIVE','PROBATION','ON_NOTICE','INACTIVE','SUSPENDED','TERMINATED'] as const).map((s) => (
                <option key={s} value={s}>{t(`employees.status.${s}`)}</option>
              ))}
            </select>
          </Field>
          <Field label={t('employees.field.firstName')} required>
            <input className={inputClass} value={draft.firstName} onChange={(e) => setDraft({ ...draft, firstName: e.target.value })} />
          </Field>
          <Field label={t('employees.field.lastName')} required>
            <input className={inputClass} value={draft.lastName} onChange={(e) => setDraft({ ...draft, lastName: e.target.value })} />
          </Field>
          <Field label={t('employees.field.email')} required>
            <input type="email" className={inputClass} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
          </Field>
          <Field label={t('employees.field.phone')}>
            <input className={inputClass} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="+91…" />
          </Field>
          <Field label={t('employees.field.dob')}>
            <input type="date" className={inputClass} value={draft.dateOfBirth}
              onChange={(e) => setDraft({ ...draft, dateOfBirth: e.target.value })} />
          </Field>
          <Field label={t('employees.field.gender')}>
            <select className={inputClass} value={draft.gender}
              onChange={(e) => setDraft({ ...draft, gender: e.target.value as Gender })}>
              {(['MALE','FEMALE','OTHER','PREFER_NOT_TO_SAY'] as const).map((g) => (
                <option key={g} value={g}>{t(`employees.gender.${g}`)}</option>
              ))}
            </select>
          </Field>
          <Field label={t('employees.field.department')} required>
            <Combobox
              value={draft.departmentId}
              onChange={(v) => {
                const firstDes = lookups?.designations.find((d) => d.departmentId === v);
                setDraft({ ...draft, departmentId: v, designationId: firstDes?.id ?? '' });
              }}
              options={(lookups?.departments ?? []).map((d) => ({ value: d.id, label: d.name, description: d.code }))}
              placeholder={t('employees.placeholder.selectDepartment')}
            />
          </Field>
          <Field label={t('employees.field.designation')} required>
            <select className={inputClass} value={draft.designationId}
              onChange={(e) => setDraft({ ...draft, designationId: e.target.value })}>
              <option value="">{t('employees.placeholder.selectDesignation')}</option>
              {designationsForDept.map((d) => <option key={d.id} value={d.id}>{d.title} (L{d.level})</option>)}
            </select>
          </Field>
          <Field label={t('employees.field.manager')}>
            <Combobox
              value={draft.managerId ?? ''}
              onChange={(v) => setDraft({ ...draft, managerId: v })}
              options={[
                { value: '', label: t('employees.placeholder.none') },
                ...(lookups?.managers ?? []).map((m) => ({
                  value: m.id,
                  label: `${m.firstName} ${m.lastName}`,
                  description: `${m.employeeCode}${m.designation ? ' · ' + m.designation.title : ''}`,
                })),
              ]}
              placeholder={t('employees.placeholder.searchManager')}
            />
          </Field>
          <Field label={t('employees.field.workLocation')}>
            <input className={inputClass} value={draft.workLocation} onChange={(e) => setDraft({ ...draft, workLocation: e.target.value })} />
          </Field>
          <Field label={t('employees.field.employmentType')}>
            <select className={inputClass} value={draft.employmentType}
              onChange={(e) => setDraft({ ...draft, employmentType: e.target.value as EmploymentType })}>
              {(['FULL_TIME','PART_TIME','CONTRACT','INTERNSHIP','PROBATION'] as const).map((et) => (
                <option key={et} value={et}>{t(`employees.type.${et}`)}</option>
              ))}
            </select>
          </Field>
          <Field label={t('employees.field.joiningDate')}>
            <input type="date" className={inputClass} value={draft.dateOfJoining}
              onChange={(e) => setDraft({ ...draft, dateOfJoining: e.target.value })} />
          </Field>
          <Field label={t('employees.field.salaryStructure')} required>
            <Combobox
              value={draft.salaryStructureId ?? ''}
              onChange={(v) => setDraft({ ...draft, salaryStructureId: v })}
              options={[
                { value: '', label: t('employees.placeholder.selectSalaryStructure') },
                ...(lookups?.salaryStructures ?? []).map((s) => ({ value: s.id, label: s.name, description: s.code })),
              ]}
              placeholder={t('employees.placeholder.selectSalaryStructure')}
            />
          </Field>
          <Field label={t('employees.field.annualCtc')}>
            <input type="number" min={0} className={inputClass} value={draft.annualCTC || ''}
              onChange={(e) => setDraft({ ...draft, annualCTC: Number(e.target.value) || 0 })} />
          </Field>
          <Field label={t('employees.field.systemRole')}>
            <select className={inputClass} value={draft.role}
              onChange={(e) => setDraft({ ...draft, role: e.target.value as HrmsRole })}>
              {(['EMPLOYEE','MANAGER','HR_MANAGER','HR_ADMIN','PAYROLL_ADMIN','RECRUITER','SUPER_ADMIN'] as const).map((r) => (
                <option key={r} value={r}>{t(`employees.role.${r}`)}</option>
              ))}
            </select>
          </Field>
        </div>
      </Modal>

      {/* View modal */}
      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.firstName} ${viewing.lastName}` : t('employees.modal.viewFallbackTitle')}
        description={viewing?.employeeCode}
        icon={Briefcase}
        accent="violet"
        size="md"
        footer={
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => setViewing(null)}>{t('common.close')}</Button>
            {viewing && <LinkButton href={`/hrms/employees/${viewing.id}`} variant="primary" icon={Eye}>{t('employees.fullProfile')}</LinkButton>}
          </div>
        }
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={`${viewing.firstName} ${viewing.lastName}`} size={56} />
              <div className="min-w-0">
                <p className="font-bold text-stone-900">{viewing.firstName} {viewing.lastName}</p>
                <p className="text-sm text-stone-500">{viewing.department?.name ?? '—'} · {viewing.designation?.title ?? '—'}</p>
                <div className="mt-1"><Pill tone={STATUS_TONE[viewing.employmentStatus]}>{t(`employees.status.${viewing.employmentStatus}`)}</Pill></div>
              </div>
            </div>
            <dl className="grid sm:grid-cols-2 gap-3 text-sm">
              <DL label={t('employees.dl.email')}       value={viewing.email} />
              <DL label={t('employees.dl.phone')}       value={fmtPhone(viewing.phone)} />
              <DL label={t('employees.dl.location')}    value={viewing.workLocation} />
              <DL label={t('employees.dl.employment')}  value={t(`employees.type.${viewing.employmentType}`)} />
              <DL label={t('employees.dl.joined')}      value={fmtDate(viewing.dateOfJoining)} />
              <DL label={t('employees.dl.annualCtc')}  value={fmtCurrency(viewing.annualCTC)} />
            </dl>
          </div>
        )}
      </Modal>

      {/* CSV Import modal */}
      <Modal
        open={importing}
        onClose={() => setImporting(false)}
        title={t('employees.csv.title')}
        description={t('employees.csv.desc')}
        icon={Upload}
        accent="brand"
        footer={
          importResult ? (
            <Button variant="primary" onClick={() => setImporting(false)}>{t('employees.csv.done')}</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setImporting(false)} disabled={importBusy}>{t('common.cancel')}</Button>
              <Button variant="primary" icon={importBusy ? Loader2 : Upload} onClick={handleImport} disabled={importBusy}>
                {importBusy ? t('employees.csv.importing') : t('employees.csv.import')}
              </Button>
            </>
          )
        }
      >
        {!importResult ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <p className="font-semibold mb-1">{t('employees.csv.requiredColumns')}</p>
              <p className="font-mono text-xs leading-relaxed break-all">
                firstName, lastName, email, phone, dateOfBirth, gender, departmentCode, designationCode, employmentType, dateOfJoining, workLocation, salaryStructureCode, annualCTC
              </p>
              <p className="mt-2 text-xs">{t('employees.csv.optionalColumns')}</p>
            </div>
            <Field label={t('employees.csv.fieldLabel')} required>
              <textarea
                rows={10}
                className={cx(inputClass, 'font-mono text-xs resize-y')}
                placeholder={`firstName,lastName,email,phone,dateOfBirth,gender,departmentCode,designationCode,employmentType,dateOfJoining,workLocation,salaryStructureCode,annualCTC\nJane,Doe,jane@acme.com,9999999999,1990-06-15,FEMALE,DEPT001,DES001,FULL_TIME,2024-01-15,Office,SAL001,600000`}
                value={importCsv}
                onChange={(e) => setImportCsv(e.target.value)}
              />
            </Field>
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-stone-300 accent-indigo-600"
                checked={importSendInvites}
                onChange={(e) => setImportSendInvites(e.target.checked)}
              />
              <span className="text-sm text-stone-700">{t('employees.csv.sendInvites')}</span>
            </label>
          </div>
        ) : (
          <div className="space-y-4">
            <div className={cx(
              'rounded-xl border px-4 py-3 text-sm',
              importResult.failed === 0
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : importResult.created === 0
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800',
            )}>
              <p className="font-semibold">
                {t('employees.csv.createdFailed', { created: String(importResult.created), failed: String(importResult.failed) })}
              </p>
            </div>
            {importResult.results.filter((r) => r.status === 'failed').length > 0 && (
              <div className="space-y-1 max-h-60 overflow-y-auto">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">{t('employees.csv.failedRows')}</p>
                {importResult.results.filter((r) => r.status === 'failed').map((r) => (
                  <div key={r.row} className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-xs">
                    <span className="font-semibold text-rose-700">{t('employees.csv.row', { n: String(r.row) })}</span>
                    {r.email && <span className="ml-2 text-stone-600">{r.email}</span>}
                    <span className="ml-2 text-rose-600">{r.error}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete confirm — choose soft (terminate) or hard (permanent) */}
      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <h3 className="font-bold text-stone-900 text-lg">{t('employees.delete.title', { firstName: deleting.firstName, lastName: deleting.lastName })}</h3>
                <p className="text-sm text-stone-500 mt-0.5">{t('employees.delete.subtitle')}</p>
              </div>
            </div>

            <div className="space-y-3">
              {/* Soft delete — Terminate */}
              <button
                onClick={() => confirmDelete(false)}
                className="w-full text-left rounded-xl border border-stone-200 bg-stone-50 p-4 hover:border-amber-300 hover:bg-amber-50 transition-colors group"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0 group-hover:bg-amber-200 transition-colors">
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-stone-900">{t('employees.delete.terminateTitle')}</p>
                    <p className="text-sm text-stone-500 mt-0.5 leading-relaxed">
                      {t('employees.delete.terminateDesc')}
                    </p>
                    <p className="text-xs text-stone-400 mt-1.5">{t('employees.delete.terminateRecommended')}</p>
                  </div>
                </div>
              </button>

              {/* Hard delete — only SUPER_ADMIN */}
              {role === 'SUPER_ADMIN' && (
                <button
                  onClick={() => confirmDelete(true)}
                  className="w-full text-left rounded-xl border border-stone-200 bg-stone-50 p-4 hover:border-rose-300 hover:bg-rose-50 transition-colors group"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-rose-100 flex items-center justify-center flex-shrink-0 group-hover:bg-rose-200 transition-colors">
                      <Trash2 className="w-5 h-5 text-rose-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-stone-900">{t('employees.delete.permanentTitle')}</p>
                      <p className="text-sm text-stone-500 mt-0.5 leading-relaxed">
                        {t('employees.delete.permanentDesc')}
                      </p>
                      <p className="text-xs text-rose-500 mt-1.5">{t('employees.delete.permanentWarning')}</p>
                    </div>
                  </div>
                </button>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="secondary" onClick={() => setDeleting(null)}>{t('common.cancel')}</Button>
            </div>
          </div>
        </div>
      )}

      {/* Invitation result modal (shared for new employee + resend) */}
      {invitation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-bold text-stone-900 text-lg">{t('employees.invite.ready')}</h3>
                <p className="text-sm text-stone-500 mt-0.5">{t('employees.invite.shareWith', { email: '' })}<span className="font-medium text-stone-700">{invitation.email}</span></p>
              </div>
            </div>

            {!invitation.emailSent ? (
              <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3">
                <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-amber-800">
                  <span className="font-semibold">{t('employees.invite.notConfiguredBold')}</span> {t('employees.invite.notConfiguredDesc')}
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3">
                <Mail className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-emerald-800">
                  <span className="font-semibold">{t('employees.invite.sentBold')}</span> {t('employees.invite.sentDesc')}
                </p>
              </div>
            )}

            <div className="space-y-3">
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 mb-1.5">{t('employees.invite.tempPassword')}</p>
                <div className="flex items-center justify-between gap-3">
                  <span
                    className="font-mono text-base font-bold text-stone-900 tracking-widest select-all cursor-text"
                    title={t('employees.invite.clickToSelect')}
                  >{invitation.tempPassword}</span>
                  <button
                    onClick={() => { navigator.clipboard.writeText(invitation.tempPassword).catch(() => {}); setCopied('pass'); setTimeout(() => setCopied(null), 2000); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-medium text-stone-600 hover:bg-stone-100 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copied === 'pass' ? t('employees.invite.copied') : t('employees.invite.copy')}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 mb-1.5">{t('employees.invite.setPasswordLink')}</p>
                <div className="flex items-center justify-between gap-3">
                  <span
                    className="text-xs text-brand-700 break-all font-mono line-clamp-2 select-all cursor-text"
                    title={t('employees.invite.clickToSelect')}
                  >{invitation.setPasswordUrl}</span>
                  <button
                    onClick={() => { navigator.clipboard.writeText(invitation.setPasswordUrl).catch(() => {}); setCopied('link'); setTimeout(() => setCopied(null), 2000); }}
                    className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-medium text-stone-600 hover:bg-stone-100 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copied === 'link' ? t('employees.invite.copied') : t('employees.invite.copy')}
                  </button>
                </div>
                <p className="text-[11px] text-stone-400 mt-2">{t('employees.invite.linkExpires', { time: invitation.expiresIn })}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <a
                href={invitation.setPasswordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-700 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" /> {t('employees.invite.previewLink')}
              </a>
              <div className="flex-1" />
              <Button variant="primary" onClick={() => setInvitation(null)}>
                {t('employees.csv.done')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-4 py-3 text-left font-semibold">{children}</th>;
}

function IconBtn({ children, title, onClick, danger }: { children: React.ReactNode; title: string; onClick?: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cx(
        'p-2 rounded-lg transition',
        danger
          ? 'text-stone-400 hover:text-rose-700 hover:bg-rose-50'
          : 'text-stone-400 hover:text-stone-900 hover:bg-stone-100'
      )}
    >
      {children}
    </button>
  );
}

function DL({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-stone-100 bg-stone-50/50 px-3 py-2">
      <dt className="text-[10px] font-bold uppercase tracking-wider text-stone-500">{label}</dt>
      <dd className="text-sm font-semibold text-stone-900 mt-0.5 break-words">{value || '—'}</dd>
    </div>
  );
}
