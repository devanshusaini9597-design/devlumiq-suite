'use client';

/**
 * Employee Profile — read-mostly view with role-aware sections.
 *
 * Backend: GET /api/hrms/employees/[id]
 *  - HR/admins get full record (compensation, address, bank, docs).
 *  - Employees see public-facing fields only (server-enforced).
 *
 * Edit/delete CTAs are gated by HRMS permissions and link to the existing
 * list page (which already has the modal-based editor) rather than
 * duplicating an editor here.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  User, Mail, Phone, Building2, Briefcase, Calendar, MapPin, IdCard,
  Crown, Shield, Edit2, ArrowLeft, AlertTriangle, BadgeCheck,
  TrendingUp, FileText, Award, Wallet, Users, Network, Cake,
} from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Avatar, Button, LinkButton,
  EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import {
  api, getActiveRole, toastError, type ApiItemResponse,
} from '@/lib/hrms-api';
import type { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { fmtCompact, fmtPhone } from '@/lib/hrms-format';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
interface EmployeeDetail {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  employmentType: string;
  employmentStatus: string;
  dateOfJoining: string;
  probationEndDate?: string | null;
  confirmationDate?: string | null;
  terminationDate?: string | null;
  workLocation: string;
  annualCTC?: number | null;
  address?: string | null;
  emergencyContact?: string | null;
  bankDetails?: string | null;
  role?: string | null;
  department?: { id: string; name: string; code: string; description?: string | null; location?: string | null } | null;
  designation?: { id: string; title: string; code: string; level: number } | null;
  manager?: {
    id: string; firstName: string; lastName: string; employeeCode: string; email: string;
    designation?: { title: string } | null;
  } | null;
  shift?: { id: string; name: string; startTime: string; endTime: string } | null;
  salaryStructure?: { id: string; name: string; code: string } | null;
  _count?: { subordinates: number };
  createdAt: string;
  updatedAt: string;
}

const STATUS_TONE: Record<string, PillTone> = {
  ACTIVE: 'emerald',
  ON_LEAVE: 'amber',
  PROBATION: 'sky',
  NOTICE: 'rose',
  TERMINATED: 'stone',
  RESIGNED: 'stone',
  SUSPENDED: 'rose',
};

const TYPE_TONE: Record<string, PillTone> = {
  FULL_TIME: 'brand',
  PART_TIME: 'sky',
  CONTRACT: 'violet',
  INTERN: 'amber',
  CONSULTANT: 'stone',
};

function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtINR(v?: number | null) {
  if (v == null) return '—';
  return fmtCompact(v);
}
function safeJson<T = any>(s?: string | null): T | null {
  if (!s) return null;
  try { return JSON.parse(s) as T; } catch { return null; }
}

export default function EmployeeProfilePage() {
  const { t } = useLocale();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;

  const [role, setRole] = useState<HrmsRole | null>(null);
  const [emp, setEmp] = useState<EmployeeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { setRole(getActiveRole()); }, []);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const json = await api.get<ApiItemResponse<EmployeeDetail>>(`/api/hrms/employees/${id}`);
      setEmp(json.data ?? null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : t('employees.profile.failedToLoad');
      setError(msg);
      toastError(t('employees.profile.failedToLoadProfile'), msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const canEdit = hasHrmsPermission(role, 'EDIT_EMPLOYEE');
  const canViewCompensation = hasHrmsPermission(role, 'VIEW_PAYROLL') || role === 'SUPER_ADMIN' || role === 'HR_ADMIN' || role === 'PAYROLL_ADMIN';

  const fullName = emp ? `${emp.firstName} ${emp.lastName}` : '';
  const tenureYears = useMemo(() => {
    if (!emp?.dateOfJoining) return 0;
    const ms = Date.now() - new Date(emp.dateOfJoining).getTime();
    return +(ms / (365.25 * 24 * 60 * 60 * 1000)).toFixed(1);
  }, [emp]);

  const address = safeJson<{ street?: string; city?: string; state?: string; country?: string; postalCode?: string }>(emp?.address);
  const emergency = safeJson<{ name?: string; phone?: string; relationship?: string }>(emp?.emergencyContact);
  const bank = safeJson<{ accountNumber?: string; bankName?: string; ifscCode?: string; accountHolder?: string }>(emp?.bankDetails);

  // ── Render ────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-5">
        <Skeleton className="h-32 rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
        <div className="grid lg:grid-cols-3 gap-4">
          <Skeleton className="lg:col-span-2 h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !emp) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
        <EmptyState
          icon={AlertTriangle}
          title={t('employees.profile.couldntLoad')}
          description={error || t('employees.profile.noRecordFound')}
          action={
            <div className="flex items-center gap-2">
              <Button variant="secondary" icon={ArrowLeft} onClick={() => router.push('/hrms/employees')}>{t('employees.profile.backToList')}</Button>
              <Button variant="primary" onClick={load}>{t('employees.profile.tryAgain')}</Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('employees.profile.eyebrow')}
        title={fullName}
        description={`${emp.designation?.title || t('employees.profile.teamMember')}${emp.department ? ' · ' + emp.department.name : ''} · ${emp.employeeCode}`}
        icon={User}
        accent="brand"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: t('nav.employees'), href: '/hrms/employees' },
          { label: fullName },
        ]}
        actions={
          <>
            <Button variant="secondary" icon={ArrowLeft} onClick={() => router.back()}>{t('common.back')}</Button>
            {canEdit && (
              <LinkButton href={`/hrms/employees/${emp.id}/edit`} variant="primary" icon={Edit2}>{t('employees.action.edit')}</LinkButton>
            )}
          </>
        }
        stats={[
          { label: t('employees.profile.statusLabel'),     value: t(`employees.status.${emp.employmentStatus}`) },
          { label: t('employees.profile.typeLabel'),       value: t(`employees.type.${emp.employmentType}`) },
          { label: t('employees.profile.tenure'),     value: `${tenureYears}y` },
          { label: t('employees.profile.reportsTo'), value: emp.manager ? `${emp.manager.firstName} ${emp.manager.lastName}` : '—' },
        ]}
      />

      {/* Identity card */}
      <SectionCard padding="lg">
        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <Avatar name={fullName} size={72} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 truncate">{fullName}</h2>
              <Pill tone={STATUS_TONE[emp.employmentStatus] || 'stone'} icon={BadgeCheck}>
                {t(`employees.status.${emp.employmentStatus}`)}
              </Pill>
              <Pill tone={TYPE_TONE[emp.employmentType] || 'stone'}>
                {t(`employees.type.${emp.employmentType}`)}
              </Pill>
              {emp.role && (
                <Pill tone="violet" icon={Crown}>{t(`employees.role.${emp.role}`)}</Pill>
              )}
            </div>
            <p className="text-sm text-stone-500 mt-1">
              {emp.designation?.title || t('employees.profile.teamMember')}
              {emp.department ? ` · ${emp.department.name}` : ''}
              {emp.workLocation ? ` · ${emp.workLocation}` : ''}
            </p>

            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <ContactRow icon={Mail}      label={t('employees.dl.email')}     value={<a className="text-brand-700 hover:underline truncate" href={`mailto:${emp.email}`}>{emp.email}</a>} />
              <ContactRow icon={Phone}     label={t('employees.dl.phone')}     value={fmtPhone(emp.phone)} />
              <ContactRow icon={IdCard}    label={t('employees.dl.code')}      value={<span className="font-mono">{emp.employeeCode}</span>} />
              <ContactRow icon={Calendar}  label={t('employees.dl.joined')}    value={fmtDate(emp.dateOfJoining)} />
              {emp.dateOfBirth && (
                <ContactRow icon={Cake}    label={t('employees.dl.birthday')}  value={fmtDate(emp.dateOfBirth)} />
              )}
              <ContactRow icon={MapPin}    label={t('employees.dl.location')}  value={emp.workLocation || '—'} />
            </dl>
          </div>
        </div>
      </SectionCard>

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label={t('employees.profile.tenure')}      value={`${tenureYears}y`}                              icon={TrendingUp}  accent="brand"   hint={t('employees.profile.since', { date: fmtDate(emp.dateOfJoining) })} />
        <StatCard label={t('employees.field.department')}  value={emp.department?.name || '—'}                    icon={Building2}   accent="violet"  hint={emp.department?.code} />
        <StatCard label={t('employees.field.designation')} value={emp.designation?.title || '—'}                  icon={Briefcase}   accent="sky"     hint={emp.designation?.code ? `Level ${emp.designation.level}` : undefined} />
        <StatCard label={t('employees.profile.directReports')} value={emp._count?.subordinates ?? 0}               icon={Users}       accent="emerald" hint={t('employees.profile.peopleReportingIn')} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Left column — work + people */}
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          <SectionCard title={t('employees.section.employment')} description={t('employees.section.employmentCoreDesc')}>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <DetailRow label={t('employees.field.department')} value={emp.department?.name} sub={emp.department?.location || emp.department?.code} />
              <DetailRow label={t('employees.field.designation')} value={emp.designation?.title} sub={emp.designation?.code ? `Code ${emp.designation.code}` : undefined} />
              <DetailRow label={t('employees.dl.manager')} value={emp.manager ? `${emp.manager.firstName} ${emp.manager.lastName}` : '—'} sub={emp.manager?.designation?.title} />
              <DetailRow label={t('employees.dl.shift')} value={emp.shift?.name} sub={emp.shift ? `${emp.shift.startTime} – ${emp.shift.endTime}` : undefined} />
              <DetailRow label={t('employees.dl.joined')} value={fmtDate(emp.dateOfJoining)} />
              <DetailRow label={t('employees.dl.confirmation')} value={fmtDate(emp.confirmationDate)} />
              <DetailRow label={t('employees.dl.probationEnds')} value={fmtDate(emp.probationEndDate)} />
              <DetailRow label={t('employees.dl.termination')} value={fmtDate(emp.terminationDate)} />
            </dl>
          </SectionCard>

          {address && (
            <SectionCard title={t('employees.section.address')} description={t('employees.section.addressDesc')}>
              <p className="text-sm text-stone-700">
                {[address.street, address.city, address.state, address.country, address.postalCode].filter(Boolean).join(', ') || '—'}
              </p>
            </SectionCard>
          )}

          {emergency && (
            <SectionCard title={t('employees.section.emergencyContact')}>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3 text-sm">
                <DetailRow label={t('employees.dl.name')} value={emergency.name} />
                <DetailRow label={t('employees.dl.relationship')} value={emergency.relationship} />
                <DetailRow label={t('employees.dl.phone')} value={emergency.phone} />
              </dl>
            </SectionCard>
          )}

          {/* Quick links to related modules */}
          <SectionCard title={t('employees.section.related')} description={t('employees.section.relatedDesc')}>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <RelatedLink href={`/hrms/leave?employeeId=${emp.id}`}        icon={Calendar} label={t('employees.related.leave')} />
              <RelatedLink href={`/hrms/attendance?employeeId=${emp.id}`}   icon={Calendar} label={t('employees.related.attendance')} />
              <RelatedLink href={`/hrms/timesheets?employeeId=${emp.id}`}   icon={FileText} label={t('employees.related.timesheets')} />
              <RelatedLink href={`/hrms/performance/reviews?employeeId=${emp.id}`} icon={Award} label={t('employees.related.performance')} />
              <RelatedLink href={`/hrms/documents?employeeId=${emp.id}`}    icon={FileText} label={t('employees.related.documents')} />
              <RelatedLink href={`/hrms/assets?employeeId=${emp.id}`}       icon={Briefcase} label={t('employees.related.assets')} />
              <RelatedLink href={`/hrms/onboarding?employeeId=${emp.id}`}   icon={BadgeCheck} label={t('employees.related.onboarding')} />
              <RelatedLink href={`/hrms/payslips?employeeId=${emp.id}`}     icon={Wallet}    label={t('employees.related.payslips')} />
            </div>
          </SectionCard>
        </div>

        {/* Right column — sensitive info (HR only) */}
        <div className="space-y-4 sm:space-y-6">
          {canViewCompensation && (
            <SectionCard title={t('employees.section.compensation')} description={t('employees.section.compensationHrDesc')}>
              <dl className="space-y-3 text-sm">
                <DetailRow label={t('employees.dl.annualCtc')}        value={fmtINR(emp.annualCTC)} />
                <DetailRow label={t('employees.field.salaryStructure')}  value={emp.salaryStructure?.name} sub={emp.salaryStructure?.code} />
              </dl>
            </SectionCard>
          )}

          {bank && canViewCompensation && (
            <SectionCard title={t('employees.section.bankDetails')} description={t('employees.section.bankDetailsDesc')}>
              <dl className="space-y-3 text-sm">
                <DetailRow label={t('employees.dl.accountHolder')} value={bank.accountHolder} />
                <DetailRow label={t('employees.dl.bank')}           value={bank.bankName} />
                <DetailRow
                  label={t('employees.dl.accountNo')}
                  value={bank.accountNumber ? `••••${bank.accountNumber.slice(-4)}` : '—'}
                />
                <DetailRow label={t('employees.dl.ifsc')} value={bank.ifscCode} />
              </dl>
            </SectionCard>
          )}

          {emp.manager && (
            <SectionCard title={t('employees.profile.reportsTo')}>
              <Link
                href={`/hrms/employees/${emp.manager.id}`}
                className="flex items-start gap-3 p-2 -m-2 rounded-xl hover:bg-stone-50 transition"
              >
                <Avatar name={`${emp.manager.firstName} ${emp.manager.lastName}`} size={40} />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-stone-900 truncate">
                    {emp.manager.firstName} {emp.manager.lastName}
                  </p>
                  <p className="text-xs text-stone-500 truncate">
                    {emp.manager.designation?.title || ''}
                  </p>
                  <p className="text-xs text-stone-400 font-mono truncate">{emp.manager.employeeCode}</p>
                </div>
              </Link>
            </SectionCard>
          )}

          <SectionCard title={t('employees.section.identity')}>
            <dl className="space-y-3 text-sm">
              <DetailRow label={t('employees.dl.employeeId')}  value={<span className="font-mono">{emp.id.slice(0, 8)}…</span>} />
              <DetailRow label={t('employees.dl.created')}      value={fmtDate(emp.createdAt)} />
              <DetailRow label={t('employees.dl.updated')}      value={fmtDate(emp.updatedAt)} />
            </dl>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function ContactRow({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 min-w-0">
      <Icon className="w-4 h-4 text-stone-400 mt-0.5 flex-shrink-0" />
      <div className="min-w-0">
        <dt className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{label}</dt>
        <dd className="text-sm text-stone-800 truncate">{value}</dd>
      </div>
    </div>
  );
}

function DetailRow({ label, value, sub }: { label: string; value?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{label}</dt>
      <dd className="text-stone-800 break-words">{value ?? '—'}</dd>
      {sub && <dd className="text-[11px] text-stone-500 mt-0.5">{sub}</dd>}
    </div>
  );
}

function RelatedLink({ href, icon: Icon, label }: { href: string; icon: typeof Calendar; label: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-2 p-3 rounded-xl border border-stone-200 bg-white hover:border-stone-300 hover:shadow-sm transition"
    >
      <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-stone-100 to-stone-50 border border-stone-200 flex items-center justify-center text-stone-600 group-hover:from-brand-50 group-hover:to-teal-50 group-hover:border-brand-200 group-hover:text-brand-700 transition">
        <Icon className="w-4 h-4" />
      </span>
      <span className="text-xs font-semibold text-stone-700 truncate">{label}</span>
    </Link>
  );
}
