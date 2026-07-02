'use client';

import { useCallback, useEffect, useState } from 'react';
import { Headphones, Plus, CheckCircle2, Clock, AlertCircle, Loader2, MessageSquare, X } from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Modal, Field, inputClass,
  EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, fetchCurrentEmployee, toastSuccess, toastError } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

interface HelpTicket {
  id: string; ticketCode: string; title: string; description: string;
  category: string; priority: string; status: string; assignedTo?: string | null;
  resolution?: string | null; createdAt: string;
  employee?: { id: string; firstName: string; lastName: string; employeeCode: string; department?: { name: string } | null };
  _count?: { comments: number };
}

const STATUS_TONE: Record<string, PillTone> = {
  OPEN:        'sky',
  IN_PROGRESS: 'amber',
  RESOLVED:    'emerald',
  CLOSED:      'stone',
  REOPENED:    'rose',
};

const PRIORITY_TONE: Record<string, PillTone> = {
  LOW:    'stone',
  MEDIUM: 'sky',
  HIGH:   'amber',
  URGENT: 'rose',
};

const CATEGORIES = ['IT', 'FACILITIES', 'HR', 'PAYROLL', 'ADMIN', 'OTHER'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
const BLANK = { title: '', description: '', category: 'IT', priority: 'MEDIUM' };

export default function HelpDeskPage() {
  const { t } = useLocale();
  const statusLabel = useCallback((s: string) => t(`helpdesk.status.${s}`), [t]);
  const priorityLabel = useCallback((p: string) => t(`helpdesk.priority.${p}`), [t]);
  const categoryLabel = useCallback((c: string) => t(`helpdesk.category.${c}`), [t]);
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentEmployee, setCurrentEmployee] = useState<{ id: string; firstName: string; lastName: string } | null>(null);
  const [items, setItems] = useState<HelpTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [modal, setModal] = useState(false);
  const [selected, setSelected] = useState<HelpTicket | null>(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [resolveText, setResolveText] = useState('');
  const [resolveModal, setResolveModal] = useState<HelpTicket | null>(null);

  useEffect(() => {
    const r = getActiveRole() as HrmsRole | null;
    setRole(r);
    fetchCurrentEmployee().then(e => { if (e) setCurrentEmployee(e as typeof currentEmployee); });
  }, []);

  const isAdmin = role ? hasHrmsPermission(role, 'MANAGE_TICKETS') : false;

  const load = useCallback(async () => {
    if (!currentEmployee && !isAdmin) return;
    setLoading(true);
    try {
      const params: Record<string, string> = { ...(filterStatus && { status: filterStatus }) };
      if (!isAdmin && currentEmployee) params.employeeId = currentEmployee.id;
      const res = await api.get<{ data: HelpTicket[] }>('/api/hrms/helpdesk', params);
      setItems(res.data ?? []);
    } catch { toastError(t('helpdesk.toast.loadFailed')); }
    finally { setLoading(false); }
  }, [currentEmployee, isAdmin, filterStatus, t]);

  useEffect(() => { if (role) load(); }, [load, role]);

  async function save() {
    if (!form.title.trim() || !form.description.trim()) return toastError(t('helpdesk.toast.required'));
    if (!currentEmployee) return toastError(t('helpdesk.toast.noEmployee'));
    setSaving(true);
    try {
      await api.post('/api/hrms/helpdesk', { ...form, employeeId: currentEmployee.id });
      toastSuccess(t('helpdesk.toast.submitted'));
      setModal(false); load();
    } catch { toastError(t('helpdesk.toast.createFailed')); }
    finally { setSaving(false); }
  }

  async function updateStatus(id: string, status: string, extra?: Record<string, string>) {
    try {
      await api.patch(`/api/hrms/helpdesk/${id}`, { status, ...extra });
      toastSuccess(t('helpdesk.toast.updated'));
      setResolveModal(null); setSelected(null); load();
    } catch { toastError(t('helpdesk.toast.updateFailed')); }
  }

  const open = items.filter(i => i.status === 'OPEN').length;
  const inProgress = items.filter(i => i.status === 'IN_PROGRESS').length;
  const resolved = items.filter(i => i.status === 'RESOLVED').length;
  const urgent = items.filter(i => i.priority === 'URGENT').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('helpdesk.title')}
        description={isAdmin ? t('helpdesk.descAdmin') : t('helpdesk.descEmployee')}
        icon={Headphones}
        actions={<Button onClick={() => { setForm(BLANK); setModal(true); }}><Plus className="w-4 h-4 mr-1" />{t('helpdesk.newTicket')}</Button>}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label={t('helpdesk.open')} value={open} icon={Clock} accent="sky" />
        <StatCard label={t('common.inProgress')} value={inProgress} icon={AlertCircle} accent="amber" />
        <StatCard label={t('helpdesk.resolved')} value={resolved} icon={CheckCircle2} accent="emerald" />
        <StatCard label={t('helpdesk.urgent')} value={urgent} icon={AlertCircle} accent="rose" />
      </div>

      <div className="flex gap-2 flex-wrap">
        {['', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={cx('px-3 py-1 rounded-full text-xs font-medium transition-colors', filterStatus === s ? 'bg-brand-500 text-white' : 'bg-white/5 text-zinc-400 hover:text-white')}>
            {s ? statusLabel(s) : t('common.all')}
          </button>
        ))}
      </div>

      <SectionCard title={t('helpdesk.ticketsTitle')}>
        {loading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 rounded-lg" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={Headphones} title={t('helpdesk.emptyTitle')} description={t('helpdesk.emptyDesc')} />
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-zinc-400 text-left border-b border-white/5">
                  <th className="pb-3 font-medium">{t('helpdesk.col.ticket')}</th>
                  {isAdmin && <th className="pb-3 font-medium">{t('common.employee')}</th>}
                  <th className="pb-3 font-medium">{t('helpdesk.col.category')}</th>
                  <th className="pb-3 font-medium">{t('helpdesk.col.priority')}</th>
                  <th className="pb-3 font-medium">{t('common.status')}</th>
                  <th className="pb-3 font-medium">{t('helpdesk.col.date')}</th>
                  <th className="pb-3 font-medium">{t('common.actions')}</th>
                </tr></thead>
                <tbody className="divide-y divide-white/5">
                  {items.map(item => (
                    <tr key={item.id} className="text-zinc-300 hover:bg-white/2 transition-colors cursor-pointer" onClick={() => setSelected(item)}>
                      <td className="py-3">
                        <p className="font-medium text-white">{item.title}</p>
                        <p className="text-xs text-zinc-500">{item.ticketCode}</p>
                      </td>
                      {isAdmin && <td className="py-3 text-xs">{item.employee ? `${item.employee.firstName} ${item.employee.lastName}` : '—'}</td>}
                      <td className="py-3 text-xs">{categoryLabel(item.category)}</td>
                      <td className="py-3"><Pill tone={PRIORITY_TONE[item.priority] ?? 'zinc'}>{priorityLabel(item.priority)}</Pill></td>
                      <td className="py-3"><Pill tone={STATUS_TONE[item.status] ?? 'zinc'}>{statusLabel(item.status)}</Pill></td>
                      <td className="py-3 text-xs text-zinc-500">{new Date(item.createdAt).toLocaleDateString()}</td>
                      <td className="py-3" onClick={e => e.stopPropagation()}>
                        {isAdmin && item.status === 'OPEN' && (
                          <Button size="sm" variant="ghost" onClick={() => updateStatus(item.id, 'IN_PROGRESS')}>{t('helpdesk.start')}</Button>
                        )}
                        {isAdmin && item.status === 'IN_PROGRESS' && (
                          <Button size="sm" variant="ghost" onClick={() => { setResolveModal(item); setResolveText(''); }}>{t('helpdesk.resolve')}</Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {items.map(item => (
                <div key={item.id} className="bg-white/3 rounded-xl p-4 space-y-2" onClick={() => setSelected(item)}>
                  <div className="flex justify-between items-start">
                    <div><p className="font-medium text-white">{item.title}</p><p className="text-xs text-zinc-500">{item.ticketCode}</p></div>
                    <Pill tone={STATUS_TONE[item.status] ?? 'stone'}>{statusLabel(item.status)}</Pill>
                  </div>
                  <div className="flex gap-2"><Pill tone={PRIORITY_TONE[item.priority] ?? 'stone'}>{priorityLabel(item.priority)}</Pill><span className="text-xs text-zinc-500">{categoryLabel(item.category)}</span></div>
                </div>
              ))}
            </div>
          </>
        )}
      </SectionCard>

      <Modal open={modal} onClose={() => setModal(false)} title={t('helpdesk.submitRequest')} size="md">
        <div className="space-y-4">
          <Field label={t('common.title')} required><input className={inputClass} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder={t('helpdesk.form.titlePlaceholder')} /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('common.category')}>
              <select className={inputClass} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c} value={c}>{categoryLabel(c)}</option>)}
              </select>
            </Field>
            <Field label={t('common.priority')}>
              <select className={inputClass} value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                {PRIORITIES.map(p => <option key={p} value={p}>{priorityLabel(p)}</option>)}
              </select>
            </Field>
          </div>
          <Field label={t('common.description')} required>
            <textarea className={cx(inputClass, 'min-h-[100px] resize-y')} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder={t('helpdesk.form.descPlaceholder')} />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModal(false)}>{t('common.cancel')}</Button>
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}{t('helpdesk.submitTicket')}</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.ticketCode ?? t('helpdesk.ticketDetails')} size="md">
        {selected && (
          <div className="space-y-4">
            <div className="flex gap-2"><Pill tone={STATUS_TONE[selected.status] ?? 'stone'}>{statusLabel(selected.status)}</Pill><Pill tone={PRIORITY_TONE[selected.priority] ?? 'stone'}>{priorityLabel(selected.priority)}</Pill><Pill tone="stone">{categoryLabel(selected.category)}</Pill></div>
            <div><p className="font-semibold text-white text-lg">{selected.title}</p><p className="text-sm text-zinc-400 mt-2 leading-relaxed">{selected.description}</p></div>
            {selected.resolution && <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3"><p className="text-xs text-green-400 font-medium mb-1">{t('helpdesk.resolution')}</p><p className="text-sm text-zinc-300">{selected.resolution}</p></div>}
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Clock className="w-3.5 h-3.5" /><span>{t('helpdesk.openedOn', { date: new Date(selected.createdAt).toLocaleDateString() })}</span>
              {selected._count && <span className="ml-2"><MessageSquare className="w-3.5 h-3.5 inline mr-1" />{t('helpdesk.commentsCount', { n: String(selected._count.comments) })}</span>}
            </div>
            {isAdmin && (
              <div className="flex gap-2 pt-2">
                {selected.status === 'OPEN' && <Button size="sm" variant="ghost" onClick={() => { updateStatus(selected.id, 'IN_PROGRESS'); }}>{t('helpdesk.markInProgress')}</Button>}
                {selected.status === 'IN_PROGRESS' && <Button size="sm" onClick={() => { setResolveModal(selected); setResolveText(''); }}>{t('helpdesk.resolve')}</Button>}
                {selected.status === 'RESOLVED' && <Button size="sm" variant="ghost" onClick={() => updateStatus(selected.id, 'CLOSED')}>{t('helpdesk.closeTicket')}</Button>}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={!!resolveModal} onClose={() => setResolveModal(null)} title={t('helpdesk.resolveTicket')} size="sm">
        <div className="space-y-4">
          <Field label={t('helpdesk.resolution')} required>
            <textarea className={cx(inputClass, 'min-h-[80px]')} value={resolveText} onChange={e => setResolveText(e.target.value)} placeholder={t('helpdesk.form.resolutionPlaceholder')} />
          </Field>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setResolveModal(null)}>{t('common.cancel')}</Button>
            <Button onClick={() => resolveModal && updateStatus(resolveModal.id, 'RESOLVED', { resolution: resolveText })}>{t('helpdesk.markResolved')}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
