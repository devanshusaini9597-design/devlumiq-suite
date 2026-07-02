'use client';

import { useCallback, useEffect, useState } from 'react';
import { LogOut, Plus, CheckSquare, Loader2, ChevronDown } from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Modal, Field, inputClass,
  EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, fetchCurrentEmployee, toastSuccess, toastError } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

interface OffboardingTask { id: string; title: string; category: string; status: string; completedAt?: string | null; }
interface OffboardingRecord {
  id: string; employeeId: string; exitDate: string; exitType: string; status: string;
  reason?: string | null; noticePeriodDays?: number | null; lastWorkingDate?: string | null;
  exitInterviewDone: boolean; checklist: string; completedTasks: number; totalTasks: number; progressPercentage: number;
  createdAt: string;
  employee?: { id: string; firstName: string; lastName: string; employeeCode: string; department?: { name: string } | null; designation?: { title: string } | null };
}

const STATUS_TONE: Record<string, PillTone> = {
  IN_PROGRESS: 'amber',
  COMPLETED:   'emerald',
  CANCELLED:   'stone',
};

const EXIT_TYPES = ['RESIGNATION', 'TERMINATION', 'RETIREMENT', 'CONTRACT_END', 'MUTUAL_SEPARATION'];

const BLANK = { employeeId: '', exitDate: '', exitType: 'RESIGNATION', reason: '', noticePeriodDays: '30', lastWorkingDate: '' };

function safeJsonParse<T>(str: string | null | undefined, fallback: T): T {
  if (!str) return fallback;
  try { return JSON.parse(str) as T; } catch { return fallback; }
}

export default function OffboardingPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [items, setItems] = useState<OffboardingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('IN_PROGRESS');
  const [modal, setModal] = useState(false);
  const [selected, setSelected] = useState<OffboardingRecord | null>(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [employees, setEmployees] = useState<{ id: string; firstName: string; lastName: string; employeeCode: string }[]>([]);

  const statusLabel = useCallback((s: string) => {
    if (s === 'IN_PROGRESS') return t('common.inProgress');
    if (s === 'COMPLETED') return t('common.completed');
    if (s === 'CANCELLED') return t('common.cancelled');
    return s;
  }, [t]);

  const exitTypeLabel = useCallback((s: string) => t(`offboarding.status.${s}`), [t]);

  useEffect(() => {
    const r = getActiveRole() as HrmsRole | null;
    setRole(r);
    fetchCurrentEmployee().then(() => {});
    api.get<{ data: typeof employees }>('/api/hrms/employees', { limit: '200' }).then(res => setEmployees(res.data ?? [])).catch(() => {});
  }, []);

  const canManage = role ? hasHrmsPermission(role, 'MANAGE_OFFBOARDING') : false;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { ...(filterStatus && { status: filterStatus }) };
      const res = await api.get<{ data: OffboardingRecord[] }>('/api/hrms/offboarding', params);
      setItems(res.data ?? []);
    } catch { toastError(t('offboarding.toast.loadFailed')); }
    finally { setLoading(false); }
  }, [filterStatus, t]);

  useEffect(() => { if (role) load(); }, [load, role]);

  async function save() {
    if (!form.employeeId || !form.exitDate || !form.exitType) return toastError(t('offboarding.toast.required'));
    setSaving(true);
    try {
      await api.post('/api/hrms/offboarding', form);
      toastSuccess(t('offboarding.toast.created'));
      setModal(false); load();
    } catch { toastError(t('offboarding.toast.createFailed')); }
    finally { setSaving(false); }
  }

  async function toggleTask(record: OffboardingRecord, taskId: string, currentStatus: string) {
    const newStatus = currentStatus === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    try {
      await api.patch(`/api/hrms/offboarding/${record.id}`, { taskId, taskStatus: newStatus });
      toastSuccess(t('offboarding.toast.taskUpdated'));
      const res = await api.get<{ data: OffboardingRecord[] }>('/api/hrms/offboarding', { employeeId: record.employeeId });
      if (res.data?.[0]) setSelected(res.data[0]);
      load();
    } catch { toastError(t('offboarding.toast.taskUpdateFailed')); }
  }

  async function updateStatus(id: string, status: string) {
    try {
      await api.patch(`/api/hrms/offboarding/${id}`, { status });
      toastSuccess(t('offboarding.toast.statusUpdated')); load(); setSelected(null);
    } catch { toastError(t('offboarding.toast.statusUpdateFailed')); }
  }

  const inProgress = items.filter(i => i.status === 'IN_PROGRESS').length;
  const completed = items.filter(i => i.status === 'COMPLETED').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('offboarding.title')}
        description={t('offboarding.description')}
        icon={LogOut}
        actions={canManage ? <Button onClick={() => { setForm(BLANK); setModal(true); }}><Plus className="w-4 h-4 mr-1" />{t('offboarding.initiate')}</Button> : undefined}
      />

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard label={t('common.inProgress')} value={inProgress} icon={LogOut} accent="amber" />
        <StatCard label={t('common.completed')} value={completed} icon={CheckSquare} accent="emerald" />
        <StatCard label={t('offboarding.total')} value={items.length} icon={LogOut} accent="brand" />
      </div>

      <div className="flex gap-2">
        {['', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={cx('px-3 py-1 rounded-full text-xs font-medium transition-colors', filterStatus === s ? 'bg-brand-500 text-white' : 'bg-white/5 text-zinc-400 hover:text-white')}>
            {s ? statusLabel(s) : t('common.all')}
          </button>
        ))}
      </div>

      <SectionCard title={t('offboarding.recordsTitle')}>
        {loading ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={LogOut} title={t('offboarding.emptyTitle')} description={canManage ? t('offboarding.emptyDescManage') : t('offboarding.emptyDescView')} />
        ) : (
          <div className="space-y-3">
            {items.map(item => {
              const tasks: OffboardingTask[] = safeJsonParse<OffboardingTask[]>(item.checklist, []);
              return (
                <div key={item.id} className="bg-white/3 rounded-xl p-4 cursor-pointer hover:bg-white/5 transition-colors" onClick={() => setSelected(item)}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-white">{item.employee ? `${item.employee.firstName} ${item.employee.lastName}` : '—'}</p>
                        <Pill tone={STATUS_TONE[item.status] ?? 'zinc'}>{statusLabel(item.status)}</Pill>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">{t('offboarding.exitTypeDate', { type: exitTypeLabel(item.exitType), date: new Date(item.exitDate).toLocaleDateString() })}</p>
                      {item.employee?.department && <p className="text-xs text-zinc-500">{item.employee.department.name}</p>}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-brand-400">{Math.round(item.progressPercentage)}%</p>
                      <p className="text-xs text-zinc-500">{t('offboarding.tasksCount', { done: String(item.completedTasks), total: String(item.totalTasks) })}</p>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-brand-500 rounded-full transition-all" style={{ width: `${item.progressPercentage}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      {selected && (() => {
        const tasks: OffboardingTask[] = safeJsonParse<OffboardingTask[]>(selected.checklist, []);
        return (
          <Modal open={!!selected} onClose={() => setSelected(null)} title={t('offboarding.detailTitle', { name: selected.employee ? `${selected.employee.firstName} ${selected.employee.lastName}` : '' })} size="md">
            <div className="space-y-4">
              <div className="flex gap-2 flex-wrap">
                <Pill tone={STATUS_TONE[selected.status] ?? 'stone'}>{statusLabel(selected.status)}</Pill>
                <Pill tone="stone">{exitTypeLabel(selected.exitType)}</Pill>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-zinc-500 text-xs">{t('offboarding.exitDateLabel')}</p><p className="text-white">{new Date(selected.exitDate).toLocaleDateString()}</p></div>
                <div><p className="text-zinc-500 text-xs">{t('offboarding.progressLabel')}</p><p className="text-white">{t('offboarding.tasksCount', { done: String(selected.completedTasks), total: String(selected.totalTasks) })}</p></div>
                {selected.noticePeriodDays && <div><p className="text-zinc-500 text-xs">{t('offboarding.noticePeriodLabel')}</p><p className="text-white">{t('offboarding.daysSuffix', { n: String(selected.noticePeriodDays) })}</p></div>}
                {selected.lastWorkingDate && <div><p className="text-zinc-500 text-xs">{t('offboarding.lastWorkingDayLabel')}</p><p className="text-white">{new Date(selected.lastWorkingDate).toLocaleDateString()}</p></div>}
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-300 mb-3">{t('offboarding.checklistLabel')}</p>
                <div className="space-y-2">
                  {tasks.map(task => (
                    <button key={task.id} onClick={() => canManage && toggleTask(selected, task.id, task.status)}
                      className={cx('w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors', task.status === 'COMPLETED' ? 'bg-green-500/10 border border-green-500/20' : 'bg-white/3 border border-white/5 hover:bg-white/5', !canManage && 'cursor-default')}>
                      <CheckSquare className={cx('w-4 h-4 shrink-0', task.status === 'COMPLETED' ? 'text-green-400' : 'text-zinc-500')} />
                      <div className="flex-1 min-w-0">
                        <p className={cx('text-sm', task.status === 'COMPLETED' ? 'line-through text-zinc-500' : 'text-zinc-200')}>{task.title}</p>
                        <p className="text-xs text-zinc-500">{task.category.replace('_', ' ')}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              {canManage && selected.status === 'IN_PROGRESS' && selected.progressPercentage === 100 && (
                <Button className="w-full" onClick={() => updateStatus(selected.id, 'COMPLETED')}>{t('offboarding.markCompleted')}</Button>
              )}
            </div>
          </Modal>
        );
      })()}

      <Modal open={modal} onClose={() => setModal(false)} title={t('offboarding.initiate')} size="md">
        <div className="space-y-4">
          <Field label={t('common.employee')} required>
            <select className={inputClass} value={form.employeeId} onChange={e => setForm(f => ({ ...f, employeeId: e.target.value }))}>
              <option value="">{t('offboarding.selectEmployeePlaceholder')}</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName} ({e.employeeCode})</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('offboarding.exitTypeLabel')} required>
              <select className={inputClass} value={form.exitType} onChange={e => setForm(f => ({ ...f, exitType: e.target.value }))}>
                {EXIT_TYPES.map(et => <option key={et} value={et}>{exitTypeLabel(et)}</option>)}
              </select>
            </Field>
            <Field label={t('offboarding.exitDateLabel')} required><input type="date" className={inputClass} value={form.exitDate} onChange={e => setForm(f => ({ ...f, exitDate: e.target.value }))} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('offboarding.noticePeriodDaysLabel')}><input type="number" className={inputClass} value={form.noticePeriodDays} onChange={e => setForm(f => ({ ...f, noticePeriodDays: e.target.value }))} /></Field>
            <Field label={t('offboarding.lastWorkingDateLabel')}><input type="date" className={inputClass} value={form.lastWorkingDate} onChange={e => setForm(f => ({ ...f, lastWorkingDate: e.target.value }))} /></Field>
          </div>
          <Field label={t('common.reason')}><textarea className={cx(inputClass, 'min-h-[72px]')} value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} placeholder={t('offboarding.reasonPlaceholder')} /></Field>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModal(false)}>{t('common.cancel')}</Button>
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}{t('offboarding.initiate')}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
