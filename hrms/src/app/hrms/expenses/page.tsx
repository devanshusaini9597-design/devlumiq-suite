'use client';

import { useCallback, useEffect, useState } from 'react';
import { Receipt, Plus, CheckCircle2, XCircle, Clock, DollarSign, Loader2, Edit2, Trash2, Send } from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, fetchCurrentEmployee, toastSuccess, toastError } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

interface ExpenseClaim {
  id: string; employeeId: string; title: string; description?: string | null;
  category: string; amount: number; currency: string; receiptUrl?: string | null;
  expenseDate: string; status: string; submittedAt?: string | null;
  approvedBy?: string | null; rejectionReason?: string | null;
  createdAt: string;
  employee?: { id: string; firstName: string; lastName: string; employeeCode: string; department?: { name: string } | null };
}

const STATUS_TONE: Record<string, PillTone> = {
  DRAFT:     'stone',
  SUBMITTED: 'sky',
  APPROVED:  'emerald',
  REJECTED:  'rose',
  PAID:      'violet',
};

const CATEGORIES = ['TRAVEL','MEALS','ACCOMMODATION','OFFICE_SUPPLIES','COMMUNICATION','TRAINING','OTHER'];

const ACTION_TOAST: Record<string, string> = {
  submit: 'expenses.toast.actionSubmit',
  approve: 'expenses.toast.actionApprove',
  reject: 'expenses.toast.actionReject',
  pay: 'expenses.toast.actionPay',
};

const BLANK = { title: '', description: '', category: 'TRAVEL', amount: '', currency: 'INR', receiptUrl: '', expenseDate: '' };

export default function ExpensesPage() {
  const { t } = useLocale();
  const statusLabel = useCallback((s: string) => t(`expenses.status.${s}`), [t]);
  const categoryLabel = useCallback((c: string) => t(`expenses.category.${c}`), [t]);
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentEmployee, setCurrentEmployee] = useState<{ id: string; firstName: string; lastName: string } | null>(null);
  const [items, setItems] = useState<ExpenseClaim[]>([]);
  const [stats, setStats] = useState({ total: 0, submitted: 0, approved: 0, rejected: 0, paid: 0 });
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<ExpenseClaim | null>(null);
  const [deleting, setDeleting] = useState<ExpenseClaim | null>(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [rejectModal, setRejectModal] = useState<ExpenseClaim | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    const r = getActiveRole() as HrmsRole | null;
    setRole(r);
    fetchCurrentEmployee().then(e => { if (e) setCurrentEmployee(e as typeof currentEmployee); });
  }, []);

  const isAdmin = role ? ['SUPER_ADMIN', 'HR_ADMIN', 'HR_MANAGER', 'PAYROLL_ADMIN'].includes(role) : false;
  const canManage = role ? hasHrmsPermission(role, 'MANAGE_EXPENSES') : false;
  const canApprove = role ? hasHrmsPermission(role, 'APPROVE_EXPENSE') : false;
  const canSubmit = role ? hasHrmsPermission(role, 'SUBMIT_EXPENSE') || hasHrmsPermission(role, 'VIEW_OWN_EXPENSES') : false;

  const load = useCallback(async () => {
    if (!currentEmployee && !isAdmin) return;
    setLoading(true);
    try {
      const params: Record<string, string> = { limit: '50', ...(filterStatus && { status: filterStatus }) };
      if (!isAdmin && currentEmployee) params.employeeId = currentEmployee.id;
      const res = await api.get<{ data: ExpenseClaim[]; stats: typeof stats }>('/api/hrms/expenses', params);
      setItems(res.data ?? []);
      if (res.stats) setStats(res.stats);
    } catch { toastError(t('expenses.toast.loadFailed')); }
    finally { setLoading(false); }
  }, [currentEmployee, isAdmin, filterStatus, t]);

  useEffect(() => { if (role) load(); }, [load, role]);

  function openCreate() { setEditing(null); setForm({ ...BLANK, expenseDate: new Date().toISOString().slice(0, 10) }); setModal(true); }
  function openEdit(c: ExpenseClaim) {
    setEditing(c);
    setForm({ title: c.title, description: c.description ?? '', category: c.category, amount: String(c.amount), currency: c.currency, receiptUrl: c.receiptUrl ?? '', expenseDate: c.expenseDate.slice(0, 10) });
    setModal(true);
  }

  async function save() {
    if (!form.title.trim() || !form.amount || !form.expenseDate) return toastError(t('expenses.toast.required'));
    if (!currentEmployee) return toastError(t('expenses.toast.noEmployee'));
    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/api/hrms/expenses/${editing.id}`, form);
        toastSuccess(t('expenses.toast.updated'));
      } else {
        await api.post('/api/hrms/expenses', { ...form, employeeId: currentEmployee.id });
        toastSuccess(t('expenses.toast.created'));
      }
      setModal(false); load();
    } catch { toastError(t('expenses.toast.saveFailed')); }
    finally { setSaving(false); }
  }

  async function doAction(id: string, action: string, extra?: Record<string, string>) {
    try {
      await api.patch(`/api/hrms/expenses/${id}`, { action, ...extra, ...(action === 'approve' ? { approvedBy: currentEmployee?.id } : {}), ...(action === 'reject' ? { rejectedBy: currentEmployee?.id } : {}) });
      toastSuccess(t(ACTION_TOAST[action] ?? 'expenses.toast.updated'));
      setRejectModal(null); load();
    } catch { toastError(t('expenses.toast.actionFailed')); }
  }

  async function doDelete() {
    if (!deleting) return;
    try { await api.delete(`/api/hrms/expenses/${deleting.id}`); toastSuccess(t('expenses.toast.deleted')); setDeleting(null); load(); }
    catch { toastError(t('expenses.toast.deleteFailed')); }
  }

  const totalAmount = items.reduce((s, i) => s + i.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('expenses.title')}
        description={isAdmin ? t('expenses.descAdmin') : t('expenses.descEmployee')}
        icon={Receipt}
        actions={canSubmit ? <Button onClick={openCreate}><Plus className="w-4 h-4 mr-1" />{t('expenses.newClaim')}</Button> : undefined}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label={t('expenses.totalClaims')} value={items.length} icon={Receipt} accent="brand" />
        <StatCard label={t('expenses.pendingReview')} value={items.filter(i => i.status === 'SUBMITTED').length} icon={Clock} accent="amber" />
        <StatCard label={t('expenses.approved')} value={items.filter(i => i.status === 'APPROVED').length} icon={CheckCircle2} accent="emerald" />
        <StatCard label={t('expenses.totalAmount')} value={`₹${totalAmount.toLocaleString()}`} icon={DollarSign} accent="violet" />
      </div>

      <div className="flex gap-2 flex-wrap">
        {['', 'DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PAID'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={cx('px-3 py-1 rounded-full text-xs font-medium transition-colors', filterStatus === s ? 'bg-brand-500 text-white' : 'bg-white/5 text-zinc-400 hover:text-white')}>
            {s ? statusLabel(s) : t('common.all')}
          </button>
        ))}
      </div>

      <SectionCard title={t('expenses.claimsTitle')}>
        {loading ? (
          <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 rounded-lg" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState icon={Receipt} title={t('expenses.emptyTitle')} description={canSubmit ? t('expenses.emptyDescSubmit') : t('expenses.emptyDescView')} />
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-zinc-400 text-left border-b border-white/5">
                  {isAdmin && <th className="pb-3 font-medium">{t('common.employee')}</th>}
                  <th className="pb-3 font-medium">{t('expenses.col.title')}</th>
                  <th className="pb-3 font-medium">{t('expenses.col.category')}</th>
                  <th className="pb-3 font-medium">{t('expenses.col.date')}</th>
                  <th className="pb-3 font-medium">{t('expenses.col.amount')}</th>
                  <th className="pb-3 font-medium">{t('common.status')}</th>
                  <th className="pb-3 font-medium">{t('common.actions')}</th>
                </tr></thead>
                <tbody className="divide-y divide-white/5">
                  {items.map(item => (
                    <tr key={item.id} className="text-zinc-300 hover:bg-white/2 transition-colors">
                      {isAdmin && <td className="py-3 text-xs">{item.employee ? `${item.employee.firstName} ${item.employee.lastName}` : '—'}</td>}
                      <td className="py-3 font-medium text-white">{item.title}</td>
                      <td className="py-3 text-xs">{categoryLabel(item.category)}</td>
                      <td className="py-3 text-xs">{new Date(item.expenseDate).toLocaleDateString()}</td>
                      <td className="py-3 font-semibold text-brand-400">₹{item.amount.toLocaleString()}</td>
                      <td className="py-3"><Pill tone={STATUS_TONE[item.status] ?? 'zinc'}>{statusLabel(item.status)}</Pill></td>
                      <td className="py-3">
                        <div className="flex items-center gap-1">
                          {item.status === 'DRAFT' && canSubmit && (
                            <button onClick={() => doAction(item.id, 'submit')} title={t('expenses.action.submit')} className="p-1.5 rounded text-blue-400 hover:bg-blue-500/10 transition-colors"><Send className="w-3.5 h-3.5" /></button>
                          )}
                          {item.status === 'SUBMITTED' && canApprove && (<>
                            <button onClick={() => doAction(item.id, 'approve')} title={t('expenses.action.approve')} className="p-1.5 rounded text-green-400 hover:bg-green-500/10 transition-colors"><CheckCircle2 className="w-3.5 h-3.5" /></button>
                            <button onClick={() => { setRejectModal(item); setRejectReason(''); }} title={t('expenses.action.reject')} className="p-1.5 rounded text-red-400 hover:bg-red-500/10 transition-colors"><XCircle className="w-3.5 h-3.5" /></button>
                          </>)}
                          {item.status === 'APPROVED' && canManage && (
                            <button onClick={() => doAction(item.id, 'pay')} title={t('expenses.action.markPaid')} className="p-1.5 rounded text-purple-400 hover:bg-purple-500/10 transition-colors"><DollarSign className="w-3.5 h-3.5" /></button>
                          )}
                          {item.status === 'DRAFT' && (
                            <button onClick={() => openEdit(item)} className="p-1.5 rounded text-zinc-400 hover:text-zinc-200 transition-colors"><Edit2 className="w-3.5 h-3.5" /></button>
                          )}
                          {(canManage || item.status === 'DRAFT') && (
                            <button onClick={() => setDeleting(item)} className="p-1.5 rounded text-zinc-400 hover:text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {items.map(item => (
                <div key={item.id} className="bg-white/3 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between items-start">
                    <p className="font-semibold text-white">{item.title}</p>
                    <Pill tone={STATUS_TONE[item.status] ?? 'zinc'}>{statusLabel(item.status)}</Pill>
                  </div>
                  <p className="text-xs text-zinc-400">{categoryLabel(item.category)} · {new Date(item.expenseDate).toLocaleDateString()}</p>
                  <p className="text-brand-400 font-bold">₹{item.amount.toLocaleString()}</p>
                  {item.status === 'DRAFT' && canSubmit && (
                    <Button size="sm" variant="ghost" onClick={() => doAction(item.id, 'submit')}><Send className="w-3 h-3 mr-1" />{t('expenses.action.submit')}</Button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </SectionCard>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? t('expenses.editTitle') : t('expenses.newTitle')} size="md">
        <div className="space-y-4">
          <Field label={t('common.title')} required><input className={inputClass} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder={t('expenses.form.titlePlaceholder')} /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('common.category')} required>
              <select className={inputClass} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.map(c => <option key={c} value={c}>{categoryLabel(c)}</option>)}
              </select>
            </Field>
            <Field label={t('common.date')} required><input type="date" className={inputClass} value={form.expenseDate} onChange={e => setForm(f => ({ ...f, expenseDate: e.target.value }))} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('expenses.form.amountLabel')} required><input type="number" min="0" step="0.01" className={inputClass} value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00" /></Field>
            <Field label={t('expenses.form.receiptUrl')}><input className={inputClass} value={form.receiptUrl} onChange={e => setForm(f => ({ ...f, receiptUrl: e.target.value }))} placeholder="https://..." /></Field>
          </div>
          <Field label={t('common.description')}><textarea className={cx(inputClass, 'min-h-[72px] resize-y')} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder={t('expenses.form.descPlaceholder')} /></Field>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModal(false)}>{t('common.cancel')}</Button>
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}{editing ? t('common.update') : t('expenses.saveDraft')}</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!rejectModal} onClose={() => setRejectModal(null)} title={t('expenses.rejectTitle')} size="sm">
        <div className="space-y-4">
          <Field label={t('expenses.rejectionReason')} required>
            <textarea className={cx(inputClass, 'min-h-[80px]')} value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder={t('expenses.form.rejectionPlaceholder')} />
          </Field>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setRejectModal(null)}>{t('common.cancel')}</Button>
            <Button variant="danger" onClick={() => rejectModal && doAction(rejectModal.id, 'reject', { rejectionReason: rejectReason })}>{t('expenses.action.reject')}</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={doDelete} title={t('expenses.deleteTitle')} description={t('expenses.deleteDesc', { title: deleting?.title || '' })} confirmLabel={t('common.delete')} destructive />
    </div>
  );
}
