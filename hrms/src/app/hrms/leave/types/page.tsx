'use client';

/**
 * Leave types — configure categories, quotas and policies.
 * Wired to /api/hrms/leave/types with full CRUD.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Plus, Settings, CheckCircle2, XCircle, RotateCcw, Edit2, Trash2, Loader2 } from 'lucide-react';
import { PageHeader, SectionCard, Toolbar, Pill, Button, EmptyState, Modal, Field, inputClass, ConfirmDialog, cx } from '@/components/hrms/ui';
import { ChipRow, chipClass, chipCountBadge } from '@/components/hrms/ChipRow';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { api, emitAudit, toastError, toastSuccess } from '@/lib/hrms-api';
import { useSavedState } from '@/hooks/useSavedFilter';
import { useDebounce } from '@/hooks/useDebounce';
import { useLocale } from '@/components/providers/LocaleProvider';

interface LeaveType {
  id: string;
  name: string;
  code: string;
  description: string | null;
  annualQuota: number;
  carryForward: boolean;
  maxCarryForward: number | null;
  encashable: boolean;
  probationPeriod: number;
  requiresApproval: boolean;
  approverLevels: number;
  paid: boolean;
  color: string;
  active: boolean;
}

const CODE_TONES: Record<string, string> = {
  CL:   'from-sky-500 to-indigo-600',
  SL:   'from-rose-500 to-pink-600',
  EL:   'from-emerald-500 to-green-600',
  CO:   'from-amber-500 to-orange-600',
  COMP: 'from-amber-500 to-orange-600',
  ML:   'from-violet-500 to-fuchsia-600',
  PL:   'from-cyan-500 to-teal-600',
  BL:   'from-stone-500 to-stone-700',
  LOP:  'from-stone-400 to-stone-600',
};
function toneFor(code: string) {
  return CODE_TONES[code] || 'from-brand-500 to-teal-600';
}

interface Draft {
  name: string;
  code: string;
  description: string;
  annualQuota: number;
  carryForward: boolean;
  maxCarryForward: number | null;
  encashable: boolean;
  paid: boolean;
  requiresApproval: boolean;
  approverLevels: number;
  active: boolean;
}
const EMPTY: Draft = {
  name: '', code: '', description: '',
  annualQuota: 12, carryForward: false, maxCarryForward: null,
  encashable: false, paid: true, requiresApproval: true, approverLevels: 1,
  active: true,
};

export default function LeaveTypesPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [types, setTypes] = useState<LeaveType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<LeaveType | null>(null);
  const [deleting, setDeleting] = useState<LeaveType | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [query, setQuery] = useSavedState<string>('leaveTypes:query', '');
  const debouncedQuery = useDebounce(query, 250);
  const [filter, setFilter] = useSavedState<'all' | 'active' | 'inactive' | 'paid' | 'unpaid' | 'carryForward' | 'encashable'>('leaveTypes:filter', 'all');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setRole((localStorage.getItem('workflow-active-role') as HrmsRole | null) ?? null);
  }, []);

  const fetchTypes = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<{ data: LeaveType[] }>('/api/hrms/leave/types', { includeInactive: true });
      setTypes(r.data);
    } catch (err) {
      toastError(t('leave.toast.loadTypesFailed'), (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTypes(); }, [fetchTypes]);

  const canManage = hasHrmsPermission(role, 'CONFIGURE_LEAVE_TYPES');

  function openCreate() {
    setDraft(EMPTY);
    setCreating(true);
  }
  function openEdit(lt: LeaveType) {
    setDraft({
      name: lt.name,
      code: lt.code,
      description: lt.description ?? '',
      annualQuota: lt.annualQuota,
      carryForward: lt.carryForward,
      maxCarryForward: lt.maxCarryForward,
      encashable: lt.encashable,
      paid: lt.paid,
      requiresApproval: lt.requiresApproval,
      approverLevels: lt.approverLevels,
      active: lt.active,
    });
    setEditing(lt);
  }

  async function submit() {
    if (!draft.name.trim() || !draft.code.trim()) {
      toastError(t('departments.toast.nameCodeRequired'));
      return;
    }
    setSaving(true);
    try {
      const payload = { ...draft, code: draft.code.toUpperCase() };
      if (editing) {
        await api.put(`/api/hrms/leave/types/${editing.id}`, payload);
        toastSuccess(t('leave.types.toast.updated'), payload.name);
        emitAudit({ action: 'UPDATE', module: 'Leave', entityType: 'LeaveType', entityId: editing.id, description: `Updated leave type ${payload.name}` });
        setEditing(null);
      } else {
        await api.post('/api/hrms/leave/types', payload);
        toastSuccess(t('leave.types.toast.created'), payload.name);
        emitAudit({ action: 'CREATE', module: 'Leave', entityType: 'LeaveType', description: `Created leave type ${payload.name} (${payload.code})` });
        setCreating(false);
      }
      setDraft(EMPTY);
      await fetchTypes();
    } catch (err) {
      toastError(editing ? t('employees.toast.updateFailed') : t('employees.toast.createFailed'), (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      const r = await api.delete<{ message: string }>(`/api/hrms/leave/types/${deleting.id}`);
      toastSuccess(r.message || t('leave.types.toast.removed'));
      emitAudit({ action: 'DELETE', module: 'Leave', entityType: 'LeaveType', entityId: deleting.id, description: `Deleted leave type ${deleting.name}` });
      setDeleting(null);
      await fetchTypes();
    } catch (err) {
      toastError(t('employees.toast.permanentDeleteFailed'), (err as Error).message);
    }
  }

  const counts = useMemo(() => ({
    all: types.length,
    active: types.filter((t) => t.active).length,
    inactive: types.filter((t) => !t.active).length,
    paid: types.filter((t) => t.paid).length,
    unpaid: types.filter((t) => !t.paid).length,
    carryForward: types.filter((t) => t.carryForward).length,
    encashable: types.filter((t) => t.encashable).length,
  }), [types]);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return types.filter((t) => {
      if (filter === 'active'       && !t.active)        return false;
      if (filter === 'inactive'     &&  t.active)        return false;
      if (filter === 'paid'         && !t.paid)          return false;
      if (filter === 'unpaid'       &&  t.paid)          return false;
      if (filter === 'carryForward' && !t.carryForward)  return false;
      if (filter === 'encashable'   && !t.encashable)    return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q);
    });
  }, [types, filter, debouncedQuery]);

  const filterChips: Array<{ key: typeof filter; label: string; count: number }> = [
    { key: 'all',          label: t('leave.types.filter.all'),           count: counts.all },
    { key: 'active',       label: t('leave.types.filter.active'),        count: counts.active },
    { key: 'inactive',     label: t('leave.types.filter.inactive'),      count: counts.inactive },
    { key: 'paid',         label: t('leave.types.filter.paid'),          count: counts.paid },
    { key: 'unpaid',       label: t('leave.types.filter.unpaid'),        count: counts.unpaid },
    { key: 'carryForward', label: t('leave.types.filter.carryForward'), count: counts.carryForward },
    { key: 'encashable',   label: t('leave.types.filter.encashable'),    count: counts.encashable },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('leave.eyebrow')}
        title={t('leave.types.title')}
        description={t('leave.types.description')}
        icon={Calendar}
        accent="emerald"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('leave.eyebrow'), href: '/hrms/leave' }, { label: t('leave.types.breadcrumb') }]}
        actions={canManage ? <Button variant="primary" icon={Plus} onClick={openCreate}>{t('leave.types.addLeaveType')}</Button> : undefined}
        stats={[
          { label: t('leave.types.stats.categories'),    value: types.length },
          { label: t('leave.types.stats.paidTypes'),    value: types.filter((lt) => lt.paid).length },
          { label: t('leave.types.stats.carryForward'), value: types.filter((lt) => lt.carryForward).length },
          { label: t('leave.types.stats.encashable'),    value: types.filter((lt) => lt.encashable).length },
        ]}
      />

      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder={t('leave.types.searchPlaceholder')}>
          <ChipRow>
            {filterChips.map((c) => {
              const active = filter === c.key;
              return (
                <button key={c.key} type="button" onClick={() => setFilter(c.key)} className={chipClass(active)}>
                  <span>{c.label}</span>
                  <span className={chipCountBadge(active)}>{c.count}</span>
                </button>
              );
            })}
          </ChipRow>
        </Toolbar>
      </SectionCard>

      {loading ? (
        <SectionCard><div className="flex items-center justify-center py-12 text-stone-500"><Loader2 className="w-5 h-5 animate-spin mr-2" /> {t('leave.types.loading')}</div></SectionCard>
      ) : filtered.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon={Calendar}
            title={types.length === 0 ? t('leave.types.noneYet') : t('leave.types.noMatches')}
            description={types.length === 0 ? t('leave.types.createFirst') : t('leave.types.tryDifferent')}
            action={canManage && types.length === 0 ? <Button variant="primary" icon={Plus} onClick={openCreate}>{t('leave.types.addLeaveType')}</Button> : undefined}
          />
        </SectionCard>
      ) : (
        <div>
          <p className="text-xs font-semibold text-stone-500 mb-3">{t('leave.types.showingOf', { shown: String(filtered.length), total: String(types.length) })}</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {filtered.map((lt, i) => (
              <motion.div
                key={lt.id}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ delay: i * 0.04 }}
                className={cx(
                  'group relative overflow-hidden rounded-2xl bg-white border shadow-sm p-5 hover:shadow-md hover:border-stone-300 transition-all',
                  lt.active ? 'border-stone-200' : 'border-stone-200 opacity-70'
                )}
              >
                <div className={cx('absolute -top-10 -right-10 w-32 h-32 rounded-full blur-2xl opacity-20 bg-gradient-to-br group-hover:opacity-30 transition-opacity', toneFor(lt.code))} />
                <div className="relative">
                  <div className="flex items-start justify-between">
                    <div className={cx('w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center text-white font-extrabold shadow-sm', toneFor(lt.code))}>
                      {lt.code.length <= 4 ? lt.code : lt.code.slice(0, 4)}
                    </div>
                    <div className="flex items-center gap-0.5">
                      {canManage && (
                        <>
                          <button onClick={() => openEdit(lt)} className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition" title={t('employees.action.edit')}>
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeleting(lt)} className="p-2 text-stone-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition" title={t('employees.action.delete')}>
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {!canManage && <Settings className="w-4 h-4 text-stone-300" />}
                    </div>
                  </div>
                  <h3 className="mt-3 font-bold text-stone-900">{lt.name}</h3>
                  {lt.description && <p className="text-[12px] text-stone-500 mt-0.5 leading-relaxed">{lt.description}</p>}

                  <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
                    <div>
                      <dt className="text-stone-400 uppercase tracking-wider font-semibold">{t('leave.types.quota')}</dt>
                      <dd className="font-mono font-bold text-stone-800">{lt.annualQuota === 0 ? '—' : t('leave.types.daysPerYear', { count: String(lt.annualQuota) })}</dd>
                    </div>
                    <div>
                      <dt className="text-stone-400 uppercase tracking-wider font-semibold">{t('leave.types.approvalLabel')}</dt>
                      <dd><Pill tone={lt.requiresApproval ? 'brand' : 'emerald'}>{lt.requiresApproval ? t('leave.types.levelCount', { count: String(lt.approverLevels) }) : t('leave.types.auto')}</Pill></dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <Pill tone={lt.paid ? 'emerald' : 'stone'} icon={lt.paid ? CheckCircle2 : XCircle}>
                      {lt.paid ? t('leave.types.paid') : t('leave.types.unpaid')}
                    </Pill>
                    <Pill tone={lt.carryForward ? 'sky' : 'stone'} icon={lt.carryForward ? RotateCcw : undefined}>
                      {lt.carryForward ? (lt.maxCarryForward ? t('leave.types.carryUpTo', { max: String(lt.maxCarryForward) }) : t('leave.types.carry')) : t('leave.types.noCarryFwd')}
                    </Pill>
                    {lt.encashable && <Pill tone="amber">{t('leave.types.encashableBadge')}</Pill>}
                    {!lt.active && <Pill tone="rose">{t('leave.types.inactiveBadge')}</Pill>}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        </div>
      )}

      {/* Create / Edit modal */}
      <Modal
        open={creating || editing !== null}
        onClose={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }}
        title={editing ? t('leave.types.modal.editTitle') : t('leave.types.modal.addTitle')}
        description={editing ? t('leave.types.modal.editDesc') : t('leave.types.modal.addDesc')}
        icon={Calendar}
        accent="emerald"
        size="md"
        footer={
          <>
            <Button variant="secondary" disabled={saving} onClick={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }}>{t('common.cancel')}</Button>
            <Button variant="primary" onClick={submit} disabled={saving || !draft.name.trim() || !draft.code.trim()}>
              {saving ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('employees.saving')}</span> : (editing ? t('employees.saveChanges') : t('leave.types.createLeaveType'))}
            </Button>
          </>
        }
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('leave.types.field.name')} required>
            <input className={inputClass} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Casual Leave" />
          </Field>
          <Field label={t('leave.types.field.code')} required hint={t('leave.types.field.codeHint')}>
            <input className={inputClass} maxLength={8} value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })} placeholder="CL" />
          </Field>
          <Field label={t('leave.types.field.annualQuota')}>
            <input type="number" min={0} step={0.5} className={inputClass} value={draft.annualQuota} onChange={(e) => setDraft({ ...draft, annualQuota: Number(e.target.value) || 0 })} />
          </Field>
          <Field label={t('leave.types.field.approverLevels')}>
            <input type="number" min={1} max={3} className={inputClass} value={draft.approverLevels} onChange={(e) => setDraft({ ...draft, approverLevels: Number(e.target.value) || 1 })} />
          </Field>
          <Field label={t('leave.types.field.maxCarryForward')} hint={t('leave.types.field.maxCarryHint')}>
            <input type="number" min={0} step={0.5} className={inputClass}
              value={draft.maxCarryForward ?? ''}
              onChange={(e) => setDraft({ ...draft, maxCarryForward: e.target.value === '' ? null : Number(e.target.value) })} />
          </Field>
          <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Toggle label={t('leave.types.toggle.paid')}             checked={draft.paid}             onChange={(v) => setDraft({ ...draft, paid: v })} />
            <Toggle label={t('leave.types.toggle.carryForward')}    checked={draft.carryForward}     onChange={(v) => setDraft({ ...draft, carryForward: v })} />
            <Toggle label={t('leave.types.toggle.encashable')}       checked={draft.encashable}       onChange={(v) => setDraft({ ...draft, encashable: v })} />
            <Toggle label={t('leave.types.toggle.requiresApproval')}checked={draft.requiresApproval} onChange={(v) => setDraft({ ...draft, requiresApproval: v })} />
            <Toggle label={t('leave.types.toggle.active')}           checked={draft.active}           onChange={(v) => setDraft({ ...draft, active: v })} />
          </div>
          <div className="sm:col-span-2">
            <Field label={t('leave.types.field.description')}>
              <textarea rows={3} className={cx(inputClass, 'resize-none')} value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder={t('leave.types.field.descPlaceholder')}
              />
            </Field>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={t('leave.types.delete.title', { name: deleting?.name ?? t('leave.types.delete.fallback') })}
        description={t('leave.types.delete.desc')}
        confirmLabel={t('employees.action.delete')}
        destructive
      />
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cx(
        'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition',
        checked ? 'border-emerald-300 bg-emerald-50/50' : 'border-stone-200 bg-white'
      )}
    >
      <span className="text-xs font-semibold text-stone-700">{label}</span>
      <span className={cx(
        'w-9 h-5 rounded-full relative transition-colors',
        checked ? 'bg-emerald-500' : 'bg-stone-300'
      )}>
        <span className={cx(
          'absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-4' : 'translate-x-0.5'
        )} />
      </span>
    </button>
  );
}
