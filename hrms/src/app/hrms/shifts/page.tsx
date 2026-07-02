'use client';

import { useCallback, useEffect, useState } from 'react';
import { Clock, Plus, Pencil, Trash2, Loader2, Users, Moon, Sun } from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Field, inputClass, Button,
  Modal, ConfirmDialog, EmptyState, Skeleton, Pill, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, toastSuccess, toastError } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

interface Shift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  gracePeriod: number;
  breakDuration: number;
  isNightShift: boolean;
  workingDays: string;
  _count?: { employees: number };
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const BLANK: Omit<Shift, 'id' | '_count'> = {
  name: '', startTime: '09:00', endTime: '18:00',
  gracePeriod: 10, breakDuration: 30, isNightShift: false,
  workingDays: '[1,2,3,4,5]',
};

function parseDays(raw: string): number[] {
  try { return JSON.parse(raw); } catch { return [1, 2, 3, 4, 5]; }
}

function fmtTime(t: string) {
  if (!t) return '—';
  const [h, m] = t.split(':');
  const hr = parseInt(h);
  return `${hr % 12 || 12}:${m} ${hr < 12 ? 'AM' : 'PM'}`;
}

export default function ShiftsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editShift, setEditShift] = useState<Shift | null>(null);
  const [deleteShift, setDeleteShift] = useState<Shift | null>(null);
  const [form, setForm] = useState(BLANK);
  const [formDays, setFormDays] = useState<number[]>([1, 2, 3, 4, 5]);

  useEffect(() => { setRole(getActiveRole() as HrmsRole | null); }, []);

  const canManage = role ? hasHrmsPermission(role, 'MANAGE_SHIFTS') : false;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ data: Shift[] }>('/api/hrms/shifts');
      setShifts(res.data ?? []);
    } catch { toastError(t('shifts.toast.loadFailed')); }
    finally { setLoading(false); }
  }, [t]);

  useEffect(() => { if (role) load(); }, [role, load]);

  function openCreate() {
    setForm(BLANK);
    setFormDays([1, 2, 3, 4, 5]);
    setCreateOpen(true);
  }

  function openEdit(s: Shift) {
    setForm({ name: s.name, startTime: s.startTime, endTime: s.endTime, gracePeriod: s.gracePeriod, breakDuration: s.breakDuration, isNightShift: s.isNightShift, workingDays: s.workingDays });
    setFormDays(parseDays(s.workingDays));
    setEditShift(s);
  }

  function toggleDay(d: number) {
    setFormDays(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d].sort());
  }

  async function handleSave() {
    if (!form.name.trim() || !form.startTime || !form.endTime) return toastError(t('shifts.toast.required'));
    setSaving(true);
    const payload = { ...form, workingDays: formDays };
    try {
      if (editShift) {
        await api.patch(`/api/hrms/shifts/${editShift.id}`, payload);
        toastSuccess(t('shifts.toast.updated'));
        setEditShift(null);
      } else {
        await api.post('/api/hrms/shifts', payload);
        toastSuccess(t('shifts.toast.created'));
        setCreateOpen(false);
      }
      load();
    } catch (err) { toastError(t('shifts.toast.saveFailed'), (err as Error).message); }
    finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteShift) return;
    try {
      await api.delete(`/api/hrms/shifts/${deleteShift.id}`);
      toastSuccess(t('shifts.toast.deleted'));
      setDeleteShift(null);
      load();
    } catch (err) { toastError(t('shifts.toast.deleteFailed'), (err as Error).message); }
  }

  const nightShifts = shifts.filter(s => s.isNightShift).length;
  const totalEmployees = shifts.reduce((a, s) => a + (s._count?.employees ?? 0), 0);

  const ShiftForm = (
    <div className="space-y-4">
      <Field label={t('shifts.form.name')} required>
        <input className={inputClass} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder={t('shifts.form.namePlaceholder')} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={t('shifts.form.startTime')} required><input type="time" className={inputClass} value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} /></Field>
        <Field label={t('shifts.form.endTime')} required><input type="time" className={inputClass} value={form.endTime} onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label={t('shifts.form.gracePeriod')} hint={t('shifts.form.gracePeriodHint')}><input type="number" className={inputClass} value={form.gracePeriod} min={0} max={60} onChange={e => setForm(f => ({ ...f, gracePeriod: Number(e.target.value) }))} /></Field>
        <Field label={t('shifts.form.breakDuration')}><input type="number" className={inputClass} value={form.breakDuration} min={0} max={120} onChange={e => setForm(f => ({ ...f, breakDuration: Number(e.target.value) }))} /></Field>
      </div>
      <Field label={t('shifts.form.workingDays')}>
        <div className="flex gap-1.5 flex-wrap mt-1">
          {DAY_LABELS.map((label, i) => (
            <button key={i} type="button" onClick={() => toggleDay(i)}
              className={cx('w-10 h-10 rounded-lg text-xs font-semibold border transition-all', formDays.includes(i) ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300')}>
              {label}
            </button>
          ))}
        </div>
      </Field>
      <label className="flex items-center gap-2.5 cursor-pointer select-none">
        <input type="checkbox" checked={form.isNightShift} onChange={e => setForm(f => ({ ...f, isNightShift: e.target.checked }))} className="w-4 h-4 rounded accent-brand-600" />
        <span className="text-sm font-medium text-stone-700">{t('shifts.form.nightShiftLabel')}</span>
      </label>
      <div className="flex justify-end gap-3 pt-1">
        <Button variant="secondary" onClick={() => { setCreateOpen(false); setEditShift(null); }}>{t('common.cancel')}</Button>
        <Button variant="primary" disabled={saving} onClick={handleSave}>
          {saving ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" />{t('common.saving')}</> : editShift ? t('shifts.saveChanges') : t('shifts.createShift')}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('attendance.eyebrow')}
        title={t('shifts.title')}
        description={t('shifts.description')}
        icon={Clock}
        accent="brand"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('attendance.eyebrow') }, { label: t('shifts.title') }]}
        actions={canManage ? <Button variant="primary" icon={Plus} onClick={openCreate}>{t('shifts.addShift')}</Button> : undefined}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label={t('shifts.totalShifts')}    value={shifts.length}  icon={Clock}  accent="brand"   hint={t('shifts.totalShiftsHint')} />
        <StatCard label={t('shifts.dayShifts')}      value={shifts.length - nightShifts} icon={Sun}   accent="amber"   hint={t('shifts.dayShiftsHint')} />
        <StatCard label={t('shifts.nightShifts')}    value={nightShifts}    icon={Moon}   accent="violet"  hint={t('shifts.nightShiftsHint')} />
        <StatCard label={t('shifts.employees')}       value={totalEmployees} icon={Users}  accent="emerald" hint={t('shifts.employeesHint')} />
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}
        </div>
      ) : shifts.length === 0 ? (
        <SectionCard>
          <EmptyState icon={Clock} title={t('shifts.emptyTitle')} description={canManage ? t('shifts.emptyDescManage') : t('shifts.emptyDescView')} action={canManage ? <Button variant="primary" icon={Plus} onClick={openCreate}>{t('shifts.addShift')}</Button> : undefined} />
        </SectionCard>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {shifts.map(s => {
            const days = parseDays(s.workingDays);
            const empCount = s._count?.employees ?? 0;
            return (
              <div key={s.id} className="group relative bg-white/80 backdrop-blur-sm rounded-2xl border border-stone-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={cx('w-10 h-10 rounded-xl flex items-center justify-center', s.isNightShift ? 'bg-violet-100' : 'bg-amber-100')}>
                      {s.isNightShift ? <Moon className="w-5 h-5 text-violet-600" /> : <Sun className="w-5 h-5 text-amber-600" />}
                    </div>
                    <div>
                      <h3 className="font-semibold text-stone-900 text-sm">{s.name}</h3>
                      <p className="text-xs text-stone-500">{fmtTime(s.startTime)} – {fmtTime(s.endTime)}</p>
                    </div>
                  </div>
                  {canManage && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg text-stone-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setDeleteShift(s)} className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  )}
                </div>
                <div className="mt-4 pt-4 border-t border-stone-100 space-y-2">
                  <div className="flex gap-1">
                    {DAY_LABELS.map((label, i) => (
                      <span key={i} className={cx('flex-1 text-center text-[10px] font-bold py-1 rounded', days.includes(i) ? 'bg-brand-100 text-brand-700' : 'bg-stone-50 text-stone-300')}>{label}</span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs text-stone-500 pt-1">
                    <span>{t('shifts.graceBreak', { grace: String(s.gracePeriod), brk: String(s.breakDuration) })}</span>
                    <Pill tone={empCount > 0 ? 'emerald' : 'stone'}>{t('shifts.empCount', { count: String(empCount) })}</Pill>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={t('shifts.addShift')} size="sm">{ShiftForm}</Modal>
      <Modal open={!!editShift} onClose={() => setEditShift(null)} title={t('shifts.editShift')} size="sm">{ShiftForm}</Modal>
      <ConfirmDialog open={!!deleteShift} onClose={() => setDeleteShift(null)} onConfirm={handleDelete} title={t('shifts.deleteShift')} description={t('shifts.deleteDesc', { name: deleteShift?.name || '' })} confirmLabel={t('common.delete')} destructive />
    </div>
  );
}
