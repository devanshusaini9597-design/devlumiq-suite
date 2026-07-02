'use client';

/**
 * Edit Employee — full-page multi-section form pre-populated from GET /api/hrms/employees/[id].
 * PUT /api/hrms/employees/[id] · Permission: EDIT_EMPLOYEE
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Users, ArrowLeft, Loader2, Save, AlertTriangle,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Button, Field, inputClass, Skeleton, EmptyState, Combobox,
  type ComboboxOption,
} from '@/components/hrms/ui';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import {
  api, emitAudit, getActiveRole, toastError, toastSuccess,
  type ApiItemResponse,
} from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

type EmploymentStatus = 'ACTIVE' | 'INACTIVE' | 'PROBATION' | 'TERMINATED' | 'SUSPENDED' | 'ON_NOTICE';
type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'PROBATION';
type Gender = 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';

interface DepartmentLookup { id: string; name: string; code: string; }
interface DesignationLookup { id: string; title: string; code: string; level: number; departmentId: string; }
interface SalaryStructureLookup { id: string; name: string; code: string; }
interface ManagerLookup { id: string; firstName: string; lastName: string; employeeCode: string; }
interface Lookups {
  departments: DepartmentLookup[];
  designations: DesignationLookup[];
  salaryStructures: SalaryStructureLookup[];
  managers: ManagerLookup[];
}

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

export default function EditEmployeePage() {
  const { t } = useLocale();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;

  const [role, setRole] = useState<HrmsRole | null>(null);
  const [lookups, setLookups] = useState<Lookups | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [empName, setEmpName] = useState('');

  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => { setRole(getActiveRole()); }, []);

  // Load lookups
  useEffect(() => {
    (async () => {
      try {
        const r = await api.get<{ data: Lookups }>('/api/hrms/lookups');
        setLookups(r.data);
      } catch (err) {
        toastError(t('employees.toast.loadRefDataFailed'), (err as Error).message);
      }
    })();
  }, []);

  // Load employee
  const loadEmployee = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const r = await api.get<ApiItemResponse<any>>(`/api/hrms/employees/${id}`);
      const e = r.data;
      setEmpName(`${e.firstName} ${e.lastName}`);
      setDraft({
        employeeCode: e.employeeCode ?? '',
        firstName: e.firstName ?? '',
        lastName: e.lastName ?? '',
        email: e.email ?? '',
        phone: e.phone ?? '',
        dateOfBirth: e.dateOfBirth ? new Date(e.dateOfBirth).toISOString().slice(0, 10) : '1995-01-01',
        gender: (e.gender as Gender) || 'PREFER_NOT_TO_SAY',
        departmentId: e.departmentId ?? '',
        designationId: e.designationId ?? '',
        managerId: e.managerId ?? '',
        workLocation: e.workLocation ?? '',
        employmentStatus: (e.employmentStatus as EmploymentStatus) || 'ACTIVE',
        employmentType: (e.employmentType as EmploymentType) || 'FULL_TIME',
        dateOfJoining: e.dateOfJoining ? new Date(e.dateOfJoining).toISOString().slice(0, 10) : '',
        annualCTC: e.annualCTC ?? 0,
        salaryStructureId: e.salaryStructureId ?? '',
        role: (e.role as HrmsRole) || 'EMPLOYEE',
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadEmployee(); }, [loadEmployee]);

  const canEdit = hasHrmsPermission(role, 'EDIT_EMPLOYEE');

  const designationsForDept = useMemo(() => {
    if (!lookups || !draft) return [] as DesignationLookup[];
    return lookups.designations.filter((d) => d.departmentId === draft.departmentId);
  }, [lookups, draft?.departmentId]);

  async function submit() {
    if (!draft || !id) return;
    if (!draft.firstName.trim() || !draft.lastName.trim() || !draft.email.trim()) {
      toastError(t('employees.toast.fillRequired'));
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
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
        salaryStructureId: draft.salaryStructureId || undefined,
        annualCTC: Number(draft.annualCTC) || 0,
        role: draft.role,
      };
      await api.put<ApiItemResponse<unknown>>(`/api/hrms/employees/${id}`, payload);
      toastSuccess(t('employees.toast.updated'), `${draft.firstName} ${draft.lastName}`);
      emitAudit({ action: 'UPDATE', module: 'Employees', entityType: 'Employee', entityId: id, description: `Updated ${draft.firstName} ${draft.lastName}` });
      router.push(`/hrms/employees/${id}`);
    } catch (err) {
      toastError(t('employees.toast.updateFailed'), (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (role && !canEdit) {
    router.replace('/hrms/employees');
    return null;
  }

  if (loading || !lookups) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-5">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  }

  if (error || !draft) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
        <EmptyState
          icon={AlertTriangle}
          title={t('employees.profile.couldntLoad')}
          description={error || t('employees.edit.notFound')}
          action={
            <div className="flex items-center gap-2">
              <Button variant="secondary" icon={ArrowLeft} onClick={() => router.push('/hrms/employees')}>{t('employees.profile.backToList')}</Button>
              <Button variant="primary" onClick={loadEmployee}>{t('employees.profile.tryAgain')}</Button>
            </div>
          }
        />
      </div>
    );
  }

  const set = (k: keyof Draft, v: string | number) => setDraft((d) => d ? { ...d, [k]: v } : d);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('employees.eyebrow')}
        title={t('employees.edit.title', { name: empName })}
        description={t('employees.edit.desc')}
        icon={Users}
        accent="brand"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: t('nav.employees'), href: '/hrms/employees' },
          { label: empName, href: `/hrms/employees/${id}` },
          { label: t('employees.edit.breadcrumb') },
        ]}
        actions={<Button variant="secondary" icon={ArrowLeft} onClick={() => router.back()}>{t('common.back')}</Button>}
      />

      {/* Personal */}
      <SectionCard title={t('employees.section.personal')} description={t('employees.section.personalDesc')}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('employees.field.firstName')} required>
            <input className={inputClass} value={draft.firstName} onChange={(e) => set('firstName', e.target.value)} />
          </Field>
          <Field label={t('employees.field.lastName')} required>
            <input className={inputClass} value={draft.lastName} onChange={(e) => set('lastName', e.target.value)} />
          </Field>
          <Field label={t('employees.field.email')} required>
            <input type="email" className={inputClass} value={draft.email} onChange={(e) => set('email', e.target.value)} />
          </Field>
          <Field label={t('employees.field.phone')}>
            <input className={inputClass} value={draft.phone} onChange={(e) => set('phone', e.target.value)} />
          </Field>
          <Field label={t('employees.field.dob')}>
            <input type="date" className={inputClass} value={draft.dateOfBirth} onChange={(e) => set('dateOfBirth', e.target.value)} />
          </Field>
          <Field label={t('employees.field.gender')}>
            <Combobox
              value={draft.gender}
              onChange={(v) => set('gender', v)}
              options={(['MALE','FEMALE','OTHER','PREFER_NOT_TO_SAY'] as const).map((g) => ({ value: g, label: t(`employees.gender.${g}`) }))}
              ariaLabel={t('employees.field.gender')}
            />
          </Field>
        </div>
      </SectionCard>

      {/* Employment */}
      <SectionCard title={t('employees.section.employment')} description={t('employees.section.employmentDesc')}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('employees.field.employeeCode')}>
            <input className={inputClass} value={draft.employeeCode} readOnly disabled />
          </Field>
          <Field label={t('employees.field.status')}>
            <Combobox
              value={draft.employmentStatus}
              onChange={(v) => set('employmentStatus', v)}
              options={(['ACTIVE','PROBATION','ON_NOTICE','INACTIVE','SUSPENDED','TERMINATED'] as const).map((s) => ({ value: s, label: t(`employees.status.${s}`) }))}
              ariaLabel={t('employees.field.status')}
            />
          </Field>
          <Field label={t('employees.field.department')} required>
            <Combobox
              value={draft.departmentId}
              onChange={(v) => {
                const firstDes = lookups.designations.find((d) => d.departmentId === v);
                setDraft((d) => d ? { ...d, departmentId: v, designationId: firstDes?.id ?? '' } : d);
              }}
              options={lookups.departments.map((d): ComboboxOption => ({ value: d.id, label: d.name, description: d.code }))}
              placeholder={t('employees.placeholder.selectDepartment')}
              ariaLabel={t('employees.field.department')}
            />
          </Field>
          <Field label={t('employees.field.designation')} required>
            <Combobox
              value={draft.designationId}
              onChange={(v) => set('designationId', v)}
              options={designationsForDept.map((d): ComboboxOption => ({ value: d.id, label: d.title, description: `Level ${d.level} · ${d.code}` }))}
              placeholder={designationsForDept.length === 0 ? t('employees.placeholder.pickDeptFirst') : t('employees.placeholder.selectDesignation')}
              disabled={designationsForDept.length === 0}
              emptyMessage={t('employees.noDesignationsInDept')}
              ariaLabel={t('employees.field.designation')}
            />
          </Field>
          <Field label={t('employees.field.manager')}>
            <Combobox
              value={draft.managerId}
              onChange={(v) => set('managerId', v)}
              options={lookups.managers.map((m): ComboboxOption => ({ value: m.id, label: `${m.firstName} ${m.lastName}`, description: m.employeeCode }))}
              placeholder={t('employees.placeholder.none')}
              clearable
              ariaLabel={t('employees.field.manager')}
            />
          </Field>
          <Field label={t('employees.field.employmentType')}>
            <Combobox
              value={draft.employmentType}
              onChange={(v) => set('employmentType', v)}
              options={(['FULL_TIME','PART_TIME','CONTRACT','INTERNSHIP','PROBATION'] as const).map((et) => ({ value: et, label: t(`employees.type.${et}`) }))}
              ariaLabel={t('employees.field.employmentType')}
            />
          </Field>
          <Field label={t('employees.field.joiningDate')}>
            <input type="date" className={inputClass} value={draft.dateOfJoining} onChange={(e) => set('dateOfJoining', e.target.value)} />
          </Field>
          <Field label={t('employees.field.workLocation')}>
            <input className={inputClass} value={draft.workLocation} onChange={(e) => set('workLocation', e.target.value)} />
          </Field>
        </div>
      </SectionCard>

      {/* Compensation */}
      <SectionCard title={t('employees.section.compensation')} description={t('employees.section.compensationDesc')}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('employees.field.salaryStructure')}>
            <Combobox
              value={draft.salaryStructureId}
              onChange={(v) => set('salaryStructureId', v)}
              options={lookups.salaryStructures.map((s): ComboboxOption => ({ value: s.id, label: s.name, description: s.code }))}
              placeholder={t('employees.placeholder.selectSalaryStructure')}
              clearable
              ariaLabel={t('employees.field.salaryStructure')}
            />
          </Field>
          <Field label={t('employees.field.annualCtcSymbol')} required>
            <input type="number" min={0} className={inputClass} value={draft.annualCTC || ''} onChange={(e) => set('annualCTC', Number(e.target.value) || 0)} />
          </Field>
        </div>
      </SectionCard>

      {/* System */}
      <SectionCard title={t('employees.section.system')} description={t('employees.section.systemDesc')}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('employees.field.systemRole')}>
            <Combobox
              value={draft.role}
              onChange={(v) => set('role', v)}
              options={(['EMPLOYEE','MANAGER','HR_MANAGER','HR_ADMIN','PAYROLL_ADMIN','RECRUITER','SUPER_ADMIN'] as const).map((r) => ({ value: r, label: t(`employees.role.${r}`) }))}
              ariaLabel={t('employees.field.systemRole')}
            />
          </Field>
        </div>
      </SectionCard>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={() => router.back()} disabled={saving}>{t('common.cancel')}</Button>
        <Button
          variant="primary"
          icon={saving ? Loader2 : Save}
          onClick={submit}
          disabled={saving || !draft.firstName.trim() || !draft.lastName.trim() || !draft.email.trim()}
        >
          {saving ? t('employees.saving') : t('employees.saveChanges')}
        </Button>
      </div>
    </div>
  );
}

