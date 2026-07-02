'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Plus, Pencil, Trash2, Loader2, Download, RefreshCw } from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Field, inputClass, Button,
  Modal, ConfirmDialog, EmptyState, Skeleton, Pill, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, toastSuccess, toastError } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

interface Holiday {
  id: string;
  name: string;
  date: string;
  type: string;
  description: string | null;
  recurring: boolean;
}

type HolidayType = 'COMPANY' | 'NATIONAL' | 'OPTIONAL' | 'RELIGIOUS';

const TYPE_TONE: Record<HolidayType, PillTone> = {
  COMPANY:   'brand',
  NATIONAL:  'emerald',
  OPTIONAL:  'amber',
  RELIGIOUS: 'violet',
};

const BLANK = { name: '', date: '', type: 'COMPANY' as HolidayType, description: '', recurring: false };

export default function HolidaysPage() {
  const { t } = useLocale();
  const MONTHS = [0,1,2,3,4,5,6,7,8,9,10,11].map(i => t(`common.month.${i}`));
  const typeLabel = useCallback((type: string) => t(`holidays.type.${type}`), [t]);
  function fmtDate(d: string) {
    const dt = new Date(d);
    return `${dt.getDate()} ${MONTHS[dt.getMonth()]} ${dt.getFullYear()}`;
  }
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());
  const [createOpen, setCreateOpen] = useState(false);
  const [editHoliday, setEditHoliday] = useState<Holiday | null>(null);
  const [deleteHoliday, setDeleteHoliday] = useState<Holiday | null>(null);
  const [form, setForm] = useState(BLANK);

  useEffect(() => { setRole(getActiveRole() as HrmsRole | null); }, []);

  const canManage = role ? hasHrmsPermission(role, 'MANAGE_HOLIDAYS') : false;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ data: Holiday[] }>('/api/hrms/holidays', { year: String(year) });
      setHolidays(res.data ?? []);
    } catch { toastError(t('holidays.toast.loadFailed')); }
    finally { setLoading(false); }
  }, [year, t]);

  useEffect(() => { if (role) load(); }, [role, load]);

  function openCreate() {
    setForm({ ...BLANK, date: `${year}-01-01` });
    setCreateOpen(true);
  }

  function openEdit(h: Holiday) {
    setForm({ name: h.name, date: h.date.slice(0, 10), type: h.type as HolidayType, description: h.description ?? '', recurring: h.recurring });
    setEditHoliday(h);
  }

  async function handleSave() {
    if (!form.name.trim() || !form.date) return toastError(t('holidays.toast.required'));
    setSaving(true);
    try {
      if (editHoliday) {
        await api.patch(`/api/hrms/holidays/${editHoliday.id}`, form);
        toastSuccess(t('holidays.toast.updated'));
        setEditHoliday(null);
      } else {
        await api.post('/api/hrms/holidays', form);
        toastSuccess(t('holidays.toast.added'));
        setCreateOpen(false);
      }
      load();
    } catch (err) { toastError(t('holidays.toast.saveFailed'), (err as Error).message); }
    finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteHoliday) return;
    try {
      await api.delete(`/api/hrms/holidays/${deleteHoliday.id}`);
      toastSuccess(t('holidays.toast.removed'));
      setDeleteHoliday(null);
      load();
    } catch (err) { toastError(t('holidays.toast.removeFailed'), (err as Error).message); }
  }

  function exportCSV() {
    const rows = [['Name', 'Date', 'Type', 'Recurring', 'Description'], ...holidays.map(h => [h.name, fmtDate(h.date), h.type, h.recurring ? 'Yes' : 'No', h.description ?? ''])];
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `Holidays_${year}.csv`; a.click();
    URL.revokeObjectURL(url);
    toastSuccess(t('holidays.toast.exported'), t('holidays.toast.exportedDesc', { year: String(year) }));
  }

  const national  = holidays.filter(h => h.type === 'NATIONAL').length;
  const company   = holidays.filter(h => h.type === 'COMPANY').length;
  const optional  = holidays.filter(h => h.type === 'OPTIONAL').length;
  const upcoming  = holidays.filter(h => new Date(h.date) >= new Date()).length;

  const HolidayForm = (
    <div className="space-y-4">
      <Field label={t('holidays.form.name')} required>
        <input className={inputClass} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder={t('holidays.form.namePlaceholder')} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={t('common.date')} required><input type="date" className={inputClass} value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} /></Field>
        <Field label={t('holidays.form.type')}>
          <select className={inputClass} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as HolidayType }))}>
            <option value="NATIONAL">{typeLabel('NATIONAL')}</option>
            <option value="COMPANY">{typeLabel('COMPANY')}</option>
            <option value="OPTIONAL">{typeLabel('OPTIONAL')}</option>
            <option value="RELIGIOUS">{typeLabel('RELIGIOUS')}</option>
          </select>
        </Field>
      </div>
      <Field label={t('common.description')}>
        <input className={inputClass} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder={t('holidays.form.descPlaceholder')} />
      </Field>
      <label className="flex items-center gap-2.5 cursor-pointer select-none">
        <input type="checkbox" checked={form.recurring} onChange={e => setForm(f => ({ ...f, recurring: e.target.checked }))} className="w-4 h-4 rounded accent-brand-600" />
        <span className="text-sm font-medium text-stone-700">{t('holidays.form.recurring')}</span>
      </label>
      <div className="flex justify-end gap-3 pt-1">
        <Button variant="secondary" onClick={() => { setCreateOpen(false); setEditHoliday(null); }}>{t('common.cancel')}</Button>
        <Button variant="primary" disabled={saving} onClick={handleSave}>
          {saving ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" />{t('common.saving')}</> : editHoliday ? t('holidays.saveChanges') : t('holidays.addHoliday')}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('engagement.eyebrow')}
        title={t('holidays.title')}
        description={t('holidays.description')}
        icon={CalendarDays}
        accent="emerald"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('engagement.eyebrow') }, { label: t('holidays.title') }]}
        actions={
          <div className="flex gap-2">
            {holidays.length > 0 && <Button variant="secondary" icon={Download} onClick={exportCSV}>{t('holidays.export')}</Button>}
            {canManage && <Button variant="primary" icon={Plus} onClick={openCreate}>{t('holidays.addHoliday')}</Button>}
          </div>
        }
      />

      <div className="flex items-center gap-3">
        <button onClick={() => setYear(y => y - 1)} className="p-2 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 transition-colors">‹</button>
        <span className="text-lg font-bold text-stone-900 w-14 text-center">{year}</span>
        <button onClick={() => setYear(y => y + 1)} className="p-2 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 transition-colors">›</button>
        <button onClick={load} className="p-2 rounded-lg border border-stone-200 bg-white text-stone-500 hover:bg-stone-50 transition-colors ml-1" title={t('holidays.refresh')}><RefreshCw className="w-4 h-4" /></button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label={t('holidays.totalHolidays')}  value={holidays.length} icon={CalendarDays} accent="emerald" hint={t('holidays.inYear', { year: String(year) })} />
        <StatCard label={t('holidays.national')}        value={national}        icon={CalendarDays} accent="brand"   hint={t('holidays.nationalHint')} />
        <StatCard label={t('holidays.company')}         value={company}         icon={CalendarDays} accent="sky"     hint={t('holidays.companyHint')} />
        <StatCard label={t('holidays.upcoming')}        value={upcoming}        icon={CalendarDays} accent="amber"   hint={t('holidays.upcomingHint')} />
      </div>

      {loading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
      ) : holidays.length === 0 ? (
        <SectionCard>
          <EmptyState icon={CalendarDays} title={t('holidays.emptyTitleInYear', { year: String(year) })} description={canManage ? t('holidays.emptyDescManage') : t('holidays.emptyDescView', { year: String(year) })} action={canManage ? <Button variant="primary" icon={Plus} onClick={openCreate}>{t('holidays.addHoliday')}</Button> : undefined} />
        </SectionCard>
      ) : (
        <SectionCard padding="none">
          {Array.from({ length: 12 }, (_, mi) => {
            const monthHolidays = holidays.filter(h => new Date(h.date).getMonth() === mi);
            if (monthHolidays.length === 0) return null;
            return (
              <div key={mi}>
                <div className="px-5 py-2.5 bg-stone-50/80 border-b border-stone-100">
                  <p className="text-xs font-bold text-stone-500 uppercase tracking-wider">{MONTHS[mi]} {year}</p>
                </div>
                <ul className="divide-y divide-stone-100">
                  {monthHolidays.map(h => {
                    const tone = TYPE_TONE[h.type as HolidayType] ?? TYPE_TONE.COMPANY;
                    const dt   = new Date(h.date);
                    const isPast = dt < new Date();
                    return (
                      <li key={h.id} className={cx('flex items-center gap-4 px-5 py-3.5 hover:bg-stone-50/60 transition-colors group', isPast ? 'opacity-60' : '')}>
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex flex-col items-center justify-center shrink-0 border border-emerald-100">
                          <span className="text-[10px] font-bold text-emerald-600 uppercase leading-none">{MONTHS[dt.getMonth()]}</span>
                          <span className="text-base font-extrabold text-emerald-700 leading-tight">{dt.getDate()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-stone-900">{h.name}</p>
                            {h.recurring && <span className="text-[10px] font-semibold text-stone-400 bg-stone-100 rounded px-1.5 py-0.5">{t('holidays.yearly')}</span>}
                          </div>
                          {h.description && <p className="text-xs text-stone-500 mt-0.5">{h.description}</p>}
                        </div>
                        <Pill tone={tone}>{typeLabel(h.type)}</Pill>
                        {canManage && (
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                            <button onClick={() => openEdit(h)} className="p-1.5 rounded-lg text-stone-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                            <button onClick={() => setDeleteHoliday(h)} className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </SectionCard>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={t('holidays.addHoliday')} size="sm">{HolidayForm}</Modal>
      <Modal open={!!editHoliday} onClose={() => setEditHoliday(null)} title={t('holidays.editHoliday')} size="sm">{HolidayForm}</Modal>
      <ConfirmDialog open={!!deleteHoliday} onClose={() => setDeleteHoliday(null)} onConfirm={handleDelete} title={t('holidays.removeHoliday')} description={t('holidays.removeDesc', { name: deleteHoliday?.name || '' })} confirmLabel={t('holidays.remove')} destructive />
    </div>
  );
}
