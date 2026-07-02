'use client';

/**
 * Leave Balances — HR view of any employee's annual leave entitlement.
 *
 * Reuses the existing single-employee endpoint:
 *   GET /api/hrms/leave/balances?employeeId=...&year=...
 * Selector pulls the active employee list from /api/hrms/lookups.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CalendarDays, Users, AlertTriangle, CheckCircle2, Wallet, TrendingUp,
  Shield, Pencil, Loader2,
} from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, EmptyState, Skeleton, Button, cx,
  Combobox, Modal, Field, inputClass, type PillTone,
} from '@/components/hrms/ui';
import {
  api, getActiveRole, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, toastSuccess, emitAudit,
} from '@/lib/hrms-api';
import type { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─────────────────────────────────────────────────────────────────────────────
interface LeaveType {
  id: string;
  name: string;
  code: string;
  color?: string | null;
  paid: boolean;
  encashable: boolean;
  carryForward: boolean;
  requiresApproval: boolean;
}

interface LeaveBalance {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  year: number;
  totalQuota: number;
  used: number;
  pending: number;
  available: number;
  carriedForward: number;
  encashed: number;
  leaveType: LeaveType;
}

interface LookupEmployee {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  email: string;
  department?: { name: string } | null;
  designation?: { title: string } | null;
}
interface LookupsResp { data: { employees: LookupEmployee[] }; }

const TYPE_TONE: Record<string, PillTone> = {
  CL: 'amber',
  SL: 'rose',
  EL: 'emerald',
  PL: 'sky',
  ML: 'violet',
  PTL: 'violet',
};

export default function LeaveBalancesPage() {
  const { t } = useLocale();
  const router = useRouter();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [employees, setEmployees] = useState<LookupEmployee[]>([]);
  const [selected, setSelected] = useState<LookupEmployee | null>(null);
  const [year, setYear] = useState(new Date().getFullYear());
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [loadingBalances, setLoadingBalances] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  // Adjustment modal state
  const [adjusting, setAdjusting] = useState<LeaveBalance | null>(null);
  const [adjType, setAdjType] = useState<'CREDIT' | 'DEBIT' | 'CARRY_FORWARD' | 'ENCASHMENT' | 'LAPSE'>('CREDIT');
  const [adjDays, setAdjDays] = useState(1);
  const [adjReason, setAdjReason] = useState('');
  const [adjSaving, setAdjSaving] = useState(false);

  useEffect(() => {
    const r = getActiveRole();
    setRole(r);
    setSelfId(getCurrentEmployeeId());
    fetchCurrentEmployee().then((e) => { if (e?.id) setSelfId(e.id); });
    setChecked(true);
  }, []);

  const canManageBalances = hasHrmsPermission(role, 'MANAGE_LEAVE_BALANCES');
  const canViewOwn = hasHrmsPermission(role, 'VIEW_OWN_LEAVES');

  // Client-side guard: must have MANAGE_LEAVE_BALANCES (HR view) OR VIEW_OWN_LEAVES (self view)
  useEffect(() => {
    if (checked && role && !canManageBalances && !canViewOwn) {
      toastError(t('leave.balances.toast.accessRestricted'), t('leave.balances.toast.noPermission'));
      router.replace('/hrms/dashboard');
    }
  }, [checked, role, canManageBalances, canViewOwn, router]);

  const loadEmployees = useCallback(async () => {
    try {
      const json = await api.get<LookupsResp>('/api/hrms/lookups');
      setEmployees(json.data?.employees ?? []);
    } catch (e) {
      const msg = e instanceof Error ? e.message : t('leave.balances.toast.loadEmployeesFailed');
      setError(msg);
      toastError(t('leave.balances.toast.loadEmployeesFailed'), msg);
    }
  }, []);

  useEffect(() => { loadEmployees(); }, [loadEmployees]);

  // Default selection — current user when known, else first record.
  useEffect(() => {
    if (employees.length > 0 && !selected) {
      const me = selfId ? employees.find((e) => e.id === selfId) : null;
      setSelected(me || employees[0] || null);
    }
  }, [employees, selfId, selected]);

  const loadBalances = useCallback(async () => {
    if (!selected) return;
    setLoadingBalances(true);
    try {
      const json = await api.get<{ data: LeaveBalance[] }>('/api/hrms/leave/balances', {
        employeeId: selected.id,
        year,
      });
      setBalances(json.data ?? []);
    } catch (e) {
      const msg = e instanceof Error ? e.message : t('leave.balances.toast.loadFailed');
      toastError(t('leave.balances.toast.loadFailed'), msg);
      setBalances([]);
    } finally {
      setLoadingBalances(false);
    }
  }, [selected, year]);

  useEffect(() => { loadBalances(); }, [loadBalances]);

  const totals = useMemo(() => {
    return balances.reduce(
      (a, b) => ({
        quota: a.quota + b.totalQuota,
        used: a.used + b.used,
        pending: a.pending + b.pending,
        available: a.available + b.available,
      }),
      { quota: 0, used: 0, pending: 0, available: 0 }
    );
  }, [balances]);

  const yearOptions = useMemo(() => {
    const now = new Date().getFullYear();
    return [now - 1, now, now + 1];
  }, []);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('leave.eyebrow')}
        title={t('leave.balances.title')}
        description={canManageBalances
          ? t('leave.balances.descAdmin')
          : t('leave.balances.descSelf')}
        icon={CalendarDays}
        accent="violet"
        noHalo
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('leave.eyebrow'), href: '/hrms/leave' }, { label: t('leave.balances.breadcrumb') }]}
        actions={
          <div className="flex flex-wrap gap-2">
            {yearOptions.map((y) => (
              <button
                key={y}
                onClick={() => setYear(y)}
                className={cx(
                  'px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all duration-200',
                  year === y
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700'
                )}
              >{y}</button>
            ))}
          </div>
        }
      />

      {/* Employee selector — admin sees dropdown; self-view locked to current user */}
      {canManageBalances && employees.length > 0 && (
        <SectionCard padding="sm">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white flex items-center justify-center flex-shrink-0">
                <Shield className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">{t('leave.balances.managingFor')}</p>
                <p className="text-sm font-bold text-stone-900 truncate">
                  {selected
                    ? `${selected.firstName} ${selected.lastName} · ${selected.employeeCode}`
                    : t('leave.balances.selectEmployee')}
                </p>
              </div>
            </div>
            <div className="sm:ml-auto w-full sm:w-80 flex-shrink-0">
              <Combobox
                value={selected?.id ?? ''}
                onChange={(v) => {
                  const emp = employees.find((e) => e.id === v);
                  if (emp) setSelected(emp);
                }}
                options={employees.map((e) => ({
                  value: e.id,
                  label: `${e.firstName} ${e.lastName}`,
                  description: `${e.employeeCode}${e.department?.name ? ' · ' + e.department.name : ''}`,
                }))}
                placeholder={t('leave.balances.selectEmployeePlaceholder')}
                ariaLabel={t('leave.balances.selectEmployeeAria')}
              />
            </div>
          </div>
        </SectionCard>
      )}

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label={t('leave.balances.stats.year')}        value={year}             icon={CalendarDays} accent="sky"     hint={t('leave.balances.stats.yearHint')} />
        <StatCard label={t('leave.balances.stats.totalQuota')} value={totals.quota}     icon={Wallet}       accent="brand"   hint={t('leave.balances.stats.entitlement', { year: String(year) })} />
        <StatCard label={t('leave.balances.stats.used')}        value={totals.used}      icon={CheckCircle2} accent="emerald" hint={t('leave.balances.stats.usedHint')} />
        <StatCard label={t('leave.balances.stats.available')}   value={totals.available} icon={TrendingUp}   accent="violet"  hint={t('leave.balances.stats.remainingHint')} />
      </div>

      {/* Balances */}
      <SectionCard
        title={selected ? t('leave.balances.cardTitle', { name: `${selected.firstName} ${selected.lastName}`, year: String(year) }) : t('leave.balances.cardTitleFallback', { year: String(year) })}
        description={selected
          ? `${selected.designation?.title || t('employees.profile.teamMember')}${selected.department ? ' · ' + selected.department.name : ''} · ${selected.employeeCode}`
          : t('leave.balances.pickEmployeeHint')}
        padding="md"
      >
        {!selected ? (
          <EmptyState icon={Users} title={t('leave.balances.noEmployeeSelected')} description={t('leave.balances.selectAboveHint')} />
        ) : loadingBalances ? (
          <div className="flex flex-col gap-4">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36 sm:h-32 rounded-xl" />)}
          </div>
        ) : error ? (
          <EmptyState
            icon={AlertTriangle}
            title={t('leave.balances.couldntLoad')}
            description={error}
            action={<Button variant="primary" onClick={loadBalances}>{t('leave.balances.tryAgain')}</Button>}
          />
        ) : balances.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={t('leave.balances.noBalancesYet')}
            description={t('leave.balances.autoCreateHint')}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {balances.map((b) => (
              <BalanceCard
                key={b.id}
                b={b}
                canManage={canManageBalances}
                onAdjust={() => {
                  setAdjusting(b);
                  setAdjType('CREDIT');
                  setAdjDays(1);
                  setAdjReason('');
                }}
              />
            ))}
          </div>
        )}
      </SectionCard>

      {/* ── Adjustment Modal ── */}
      <Modal
        open={!!adjusting}
        onClose={() => setAdjusting(null)}
        title={t('leave.balances.modal.adjustTitle', { name: adjusting?.leaveType.name ?? t('leave.balances.modal.adjustFallback') })}
        description={t('leave.balances.modal.adjustDesc', { code: adjusting?.leaveType.code ?? '', available: String(adjusting?.available ?? 0) })}
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setAdjusting(null)}>{t('common.cancel')}</Button>
            <Button
              variant="primary"
              onClick={async () => {
                if (!adjusting || !adjReason.trim() || adjDays <= 0) return;
                setAdjSaving(true);
                try {
                  const performedBy = getCurrentEmployeeId();
                  if (!performedBy) throw new Error('Not authenticated');
                  await api.post(`/api/hrms/leave/balances/${adjusting.id}/adjust`, {
                    adjustmentType: adjType,
                    days: adjDays,
                    reason: adjReason.trim(),
                    performedBy,
                  });
                  toastSuccess(t('leave.balances.toast.adjusted'), t('leave.balances.toast.adjustedDesc', { type: adjType, days: String(adjDays) }));
                  emitAudit({
                    action: 'UPDATE',
                    module: 'Leave',
                    entityType: 'LeaveBalance',
                    entityId: adjusting.id,
                    description: `Adjusted ${adjusting.leaveType.name}: ${adjType} ${adjDays} days — ${adjReason}`,
                  });
                  setAdjusting(null);
                  await loadBalances();
                } catch (e) {
                  const msg = e instanceof Error ? e.message : t('leave.balances.toast.adjustFailed');
                  toastError(t('leave.balances.toast.adjustFailed'), msg);
                } finally {
                  setAdjSaving(false);
                }
              }}
              disabled={adjSaving || !adjReason.trim() || adjDays <= 0}
              icon={adjSaving ? Loader2 : undefined}
            >
              {adjSaving ? t('leave.balances.saving') : t('leave.balances.applyAdjustment')}
            </Button>
          </div>
        }
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('leave.balances.field.adjustmentType')} required>
            <Combobox
              value={adjType}
              onChange={(v) => setAdjType(v as typeof adjType)}
              options={[
                { value: 'CREDIT', label: t('leave.balances.adjType.credit') },
                { value: 'DEBIT', label: t('leave.balances.adjType.debit') },
                { value: 'CARRY_FORWARD', label: t('leave.balances.adjType.carryForward') },
                { value: 'ENCASHMENT', label: t('leave.balances.adjType.encashment') },
                { value: 'LAPSE', label: t('leave.balances.adjType.lapse') },
              ]}
              placeholder={t('leave.balances.field.selectType')}
              ariaLabel={t('leave.balances.field.adjustmentType')}
            />
          </Field>
          <Field label={t('leave.balances.field.days')} required>
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={adjDays}
              onChange={(e) => setAdjDays(parseFloat(e.target.value) || 0)}
              className={inputClass}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label={t('leave.balances.field.reasonRemarks')} required>
              <textarea
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                rows={3}
                placeholder={t('leave.balances.reasonPlaceholder')}
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function BalanceCard({ b, canManage, onAdjust }: { b: LeaveBalance; canManage: boolean; onAdjust?: () => void }) {
  const { t } = useLocale();
  const usedPct = b.totalQuota > 0 ? Math.min(100, Math.round((b.used / b.totalQuota) * 100)) : 0;
  const tone: PillTone = TYPE_TONE[b.leaveType.code] || 'brand';

  const toneBg: Record<PillTone, string> = {
    amber: 'bg-amber-500', rose: 'bg-rose-500', emerald: 'bg-emerald-500',
    sky: 'bg-sky-500', violet: 'bg-violet-500', brand: 'bg-brand-500', stone: 'bg-stone-500',
  };

  return (
    <article className="relative overflow-hidden rounded-xl border border-stone-200/50 bg-white/80 backdrop-blur-sm p-4 sm:p-5 shadow-sm hover:shadow-lg hover:shadow-stone-200/50 hover:-translate-y-0.5 transition-all duration-300 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
      {/* Left column: identity + big number */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2.5">
          <span className={cx('inline-flex items-center px-2 py-1 rounded-md text-[11px] font-extrabold uppercase tracking-wider text-white', toneBg[tone])}>
            {b.leaveType.code}
          </span>
          <Pill tone={b.leaveType.paid ? 'emerald' : 'stone'}>{b.leaveType.paid ? t('leave.balances.paid') : t('leave.balances.unpaid')}</Pill>
        </div>
        <h3 className="mt-1.5 text-base sm:text-lg font-bold text-stone-900 leading-snug">{b.leaveType.name}</h3>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-stone-900 font-mono">{b.available}</span>
          <span className="text-sm text-stone-500">{t('leave.balances.daysAvailable')}</span>
        </div>
      </div>

      {/* Right column: progress + stats */}
      <div className="flex-[1.5] min-w-0 w-full">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-stone-500 font-medium">{t('leave.balances.usedOfQuota', { used: String(b.used), quota: String(b.totalQuota) })}</span>
          <span className="font-mono font-bold text-stone-700">{usedPct}%</span>
        </div>
        <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-600 transition-all duration-500"
            style={{ width: `${usedPct}%` }}
          />
        </div>

        {/* Stats mini-cards — horizontal row */}
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
          <StatMini label={t('leave.balances.stat.pending')}     value={b.pending} />
          <StatMini label={t('leave.balances.stat.carriedFwd')} value={b.carriedForward} />
          <StatMini label={t('leave.balances.stat.encashed')}    value={b.encashed} />
          <StatMini label={t('leave.balances.stat.encashable')}  value={b.leaveType.encashable ? t('leave.balances.yes') : t('leave.balances.no')} />
        </div>

        {/* Admin action */}
        {canManage && (
          <div className="mt-3 flex justify-end">
            <Button variant="ghost" size="sm" icon={Pencil} onClick={onAdjust}>
              {t('leave.balances.adjustBalance')}
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}

function StatMini({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="px-2.5 py-2 rounded-lg bg-stone-50/80 border border-stone-100/60 text-center">
      <p className="text-[10px] text-stone-500 font-semibold uppercase tracking-wider truncate">{label}</p>
      <p className="text-sm font-mono font-bold text-stone-800 mt-0.5">{value}</p>
    </div>
  );
}
