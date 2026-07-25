'use client';

/**
 * Add Employee — full-page multi-section form.
 * POST /api/hrms/employees · Permission: CREATE_EMPLOYEE
 */

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Users, ArrowLeft, Loader2, Save, CheckCircle2, Mail, Copy, AlertTriangle, ExternalLink, X, Zap, Building2 } from 'lucide-react';
import {
  PageHeader, SectionCard, Button, Field, inputClass, Skeleton, Combobox,
  type ComboboxOption, cx,
} from '@/components/hrms/ui';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import {
  api, emitAudit, getActiveRole, toastError, toastSuccess,
} from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';
import { clientBundleRegisterUrl } from '@/lib/platform-urls';

const REGISTER_URL = clientBundleRegisterUrl();

type EmploymentStatus = 'ACTIVE' | 'INACTIVE' | 'PROBATION' | 'TERMINATED' | 'SUSPENDED' | 'ON_NOTICE';
type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'PROBATION';
type Gender = 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';

interface DepartmentLookup { id: string; name: string; code: string; }
interface DesignationLookup { id: string; title: string; code: string; level: number; departmentId: string; }
interface SalaryStructureLookup { id: string; name: string; code: string; }
interface ManagerLookup { id: string; firstName: string; lastName: string; employeeCode: string; designation?: { title: string } | null; }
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

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function NewEmployeePage() {
  const { t } = useLocale();
  const router = useRouter();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [lookups, setLookups] = useState<Lookups | null>(null);
  const [saving, setSaving] = useState(false);
  const [invitation, setInvitation] = useState<null | { email: string; tempPassword: string; setPasswordUrl: string; emailSent: boolean; expiresIn: string }>(null);
  const [copied, setCopied] = useState<'pass' | 'link' | null>(null);
  const [limitBanner, setLimitBanner] = useState<{ current: number; max: number } | null>(null);
  const [isDemo, setIsDemo] = useState(false);

  const [draft, setDraft] = useState<Draft>({
    employeeCode: '', firstName: '', lastName: '', email: '', phone: '',
    dateOfBirth: '1995-01-01', gender: 'PREFER_NOT_TO_SAY',
    departmentId: '', designationId: '', managerId: '',
    workLocation: 'Bangalore', employmentStatus: 'ACTIVE',
    employmentType: 'FULL_TIME', dateOfJoining: todayISO(),
    annualCTC: 0, salaryStructureId: '', role: 'EMPLOYEE',
  });

  useEffect(() => {
    setRole(getActiveRole());
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('hrms_session');
        if (raw) {
          const s = JSON.parse(raw);
          setIsDemo(s.isDemo === true);
        }
      } catch { /* ignore */ }
    }
  }, []);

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

  const canCreate = hasHrmsPermission(role, 'CREATE_EMPLOYEE');

  const designationsForDept = useMemo(() => {
    if (!lookups) return [] as DesignationLookup[];
    return lookups.designations.filter((d) => d.departmentId === draft.departmentId);
  }, [lookups, draft.departmentId]);

  async function submit() {
    if (!draft.firstName.trim() || !draft.lastName.trim() || !draft.email.trim()) {
      toastError(t('employees.toast.fillRequired'));
      return;
    }
    if (!draft.departmentId || !draft.designationId) {
      toastError(t('employees.toast.deptDesigRequired'));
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
        salaryStructureId: draft.salaryStructureId || undefined,
        annualCTC: Number(draft.annualCTC) || 0,
        role: draft.role,
      };
      const res = await api.post<{ message: string; data: unknown; invitation?: { email: string; tempPassword: string; setPasswordUrl: string; emailSent: boolean; expiresIn: string } }>('/api/hrms/employees', payload);
      toastSuccess(t('employees.toast.created'), `${draft.firstName} ${draft.lastName}`);
      emitAudit({ action: 'CREATE', module: 'Employees', entityType: 'Employee', description: `Created ${draft.firstName} ${draft.lastName}` });
      if (res.invitation) {
        setInvitation(res.invitation);
      } else {
        router.push('/hrms/employees');
      }
    } catch (err) {
      const code = (err as any).code;
      if (code === 'EMPLOYEE_LIMIT_REACHED') {
        setLimitBanner({ current: (err as any).currentCount ?? 0, max: (err as any).maxEmployees ?? 0 });
      } else {
        toastError(t('employees.toast.createFailed'), (err as Error).message);
      }
    } finally {
      setSaving(false);
    }
  }

  if (role && !canCreate) {
    router.replace('/hrms/employees');
    return null;
  }

  if (!lookups) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-5">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const set = (k: keyof Draft, v: string | number) => setDraft((d) => ({ ...d, [k]: v }));

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('employees.eyebrow')}
        title={t('employees.addEmployee')}
        description={t('employees.modal.addDesc')}
        icon={Users}
        accent="brand"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: t('nav.employees'), href: '/hrms/employees' },
          { label: t('employees.addEmployee') },
        ]}
        actions={
          <Button variant="secondary" icon={ArrowLeft} onClick={() => router.back()}>{t('common.back')}</Button>
        }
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
            <input className={inputClass} value={draft.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91…" />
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
          <Field label={t('employees.field.employeeCode')} hint={t('employees.field.employeeCodeHint')}>
            <input className={inputClass} value={draft.employeeCode} onChange={(e) => set('employeeCode', e.target.value)} placeholder="EMP0001" />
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
                const firstDes = lookups?.designations.find((d) => d.departmentId === v);
                setDraft((d) => ({ ...d, departmentId: v, designationId: firstDes?.id ?? '' }));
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
              options={lookups.managers.map((m): ComboboxOption => ({
                value: m.id,
                label: `${m.firstName} ${m.lastName}`,
                description: `${m.employeeCode}${m.designation?.title ? ' · ' + m.designation.title : ''}`,
              }))}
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
        <Button variant="secondary" onClick={() => router.push('/hrms/employees')} disabled={saving}>{t('common.cancel')}</Button>
        <Button
          variant="primary"
          icon={saving ? Loader2 : Save}
          onClick={submit}
          disabled={saving || !draft.firstName.trim() || !draft.lastName.trim() || !draft.email.trim()}
        >
          {saving ? t('employees.creating') : t('employees.createEmployee')}
        </Button>
      </div>

      {/* Invitation result modal */}
      {invitation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-5">
            {/* Header */}
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-bold text-stone-900 text-lg">{t('employees.added')}</h3>
                <p className="text-sm text-stone-500 mt-0.5">{t('employees.invite.shareWith', { email: '' })}<span className="font-medium text-stone-700">{invitation.email}</span></p>
              </div>
            </div>

            {/* SMTP notice */}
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

            {/* Temp password */}
            <div className="space-y-3">
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 mb-1.5">{t('employees.invite.tempPassword')}</p>
                <div className="flex items-center justify-between gap-3">
                  <span
                    className="font-mono text-base font-bold text-stone-900 tracking-widest select-all cursor-text"
                    title={t('employees.invite.clickToSelect')}
                  >{invitation.tempPassword}</span>
                  <button
                    onClick={() => copyText(invitation.tempPassword, 'pass', setCopied)}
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
                    onClick={() => copyText(invitation.setPasswordUrl, 'link', setCopied)}
                    className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-medium text-stone-600 hover:bg-stone-100 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copied === 'link' ? t('employees.invite.copied') : t('employees.invite.copy')}
                  </button>
                </div>
                <p className="text-[11px] text-stone-400 mt-2">{t('employees.invite.linkExpires', { time: invitation.expiresIn })}</p>
              </div>
            </div>

            {/* Footer */}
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
              <Button variant="primary" onClick={() => { setInvitation(null); router.push('/hrms/employees'); }}>
                {t('employees.csv.done')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function copyText(text: string, which: 'pass' | 'link', setCopied: (v: 'pass' | 'link' | null) => void) {
  navigator.clipboard.writeText(text).catch(() => {});
  setCopied(which);
  setTimeout(() => setCopied(null), 2000);
}
