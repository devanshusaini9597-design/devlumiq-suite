'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TrendingUp, Plus, DollarSign, Award, BarChart2, Users, Loader2, Trash2, Search, ChevronDown, Check } from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Toolbar, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { useDragScroll } from '@/hooks/useDragScroll';
import { api, getActiveRole, fetchCurrentEmployee, toastSuccess, toastError } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';
import { useCurrency } from '@/hooks/useCurrency';
import { fmtCurrencySymbol } from '@/lib/hrms-format';
import { useLocale } from '@/components/providers/LocaleProvider';

interface CompensationRecord {
  id: string; employeeId: string;
  cycleYear: number; cycleLabel: string;
  currentSalary: number; proposedSalary?: number | null;
  incrementPct?: number | null; bonus?: number | null;
  bonusType?: string | null; bonusReason?: string | null;
  status: string; reviewedBy?: string | null; notes?: string | null; createdAt: string;
  employee?: { id: string; firstName: string; lastName: string; employeeCode: string; department?: { name: string } | null; designation?: { title: string } | null };
}

const STATUS_CONFIG: Record<string, { tone: PillTone; label: string }> = {
  DRAFT:     { tone: 'stone',   label: 'Draft' },
  SUBMITTED: { tone: 'sky',     label: 'Submitted' },
  APPROVED:  { tone: 'emerald', label: 'Approved' },
  REJECTED:  { tone: 'rose',    label: 'Rejected' },
};

const BONUS_TYPE_CONFIG: Record<string, { tone: PillTone; label: string }> = {
  PERFORMANCE: { tone: 'brand',  label: 'Performance' },
  FESTIVAL:    { tone: 'amber',  label: 'Festival' },
  SPOT:        { tone: 'emerald', label: 'Spot Award' },
  JOINING:     { tone: 'violet', label: 'Joining' },
  RETENTION:   { tone: 'sky',    label: 'Retention' },
};

const BLANK = { employeeId: '', cycleYear: new Date().getFullYear(), cycleLabel: '', currentSalary: '', proposedSalary: '', incrementPct: '', bonus: '', bonusType: '', bonusReason: '', notes: '' };

export default function CompensationPage() {
  const { t } = useLocale();
  const { fmt, currency } = useCurrency();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentEmployee, setCurrentEmployee] = useState<{ id: string } | null>(null);
  const [items, setItems] = useState<CompensationRecord[]>([]);
  const [employees, setEmployees] = useState<{ id: string; firstName: string; lastName: string; employeeCode: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [modal, setModal] = useState(false);
  const [deleting, setDeleting] = useState<CompensationRecord | null>(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const r = getActiveRole() as HrmsRole | null;
    setRole(r);
    fetchCurrentEmployee().then(e => { if (e) setCurrentEmployee(e as { id: string }); });
    api.get<{ data: typeof employees }>('/api/hrms/employees', { limit: '200' }).then(res => setEmployees(res.data ?? [])).catch(() => {});
  }, []);

  const canManage = role ? hasHrmsPermission(role, 'MANAGE_COMPENSATION') : false;
  const canView = role ? hasHrmsPermission(role, 'VIEW_COMPENSATION') : false;
  const canViewOwn = role ? hasHrmsPermission(role, 'VIEW_OWN_COMPENSATION') : false;
  const isAdmin = role ? ['SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN'].includes(role) : false;

  const load = useCallback(async () => {
    if (!canView && !canManage && !canViewOwn) return;
    setLoading(true);
    try {
      const params: Record<string, string> = {
        ...(filterStatus && { status: filterStatus }),
        ...(!isAdmin && currentEmployee ? { employeeId: currentEmployee.id } : {}),
      };
      const res = await api.get<{ data: CompensationRecord[] }>('/api/hrms/compensation', params);
      setItems(res.data ?? []);
    } catch { toastError('Failed to load compensation records'); }
    finally { setLoading(false); }
  }, [filterStatus, isAdmin, currentEmployee, canView, canManage, canViewOwn]);

  useEffect(() => { if (role) load(); }, [load, role]);

  async function save() {
    if (!form.employeeId || !form.cycleLabel || !form.currentSalary) return toastError('Employee, cycle label, and current salary are required');
    setSaving(true);
    try {
      await api.post('/api/hrms/compensation', {
        employeeId: form.employeeId,
        cycleYear: Number(form.cycleYear),
        cycleLabel: form.cycleLabel,
        currentSalary: parseFloat(form.currentSalary as string),
        proposedSalary: form.proposedSalary ? parseFloat(form.proposedSalary as string) : undefined,
        incrementPct: form.incrementPct ? parseFloat(form.incrementPct as string) : undefined,
        bonus: form.bonus ? parseFloat(form.bonus as string) : undefined,
        bonusType: form.bonusType || undefined,
        bonusReason: form.bonusReason || undefined,
        notes: form.notes || undefined,
      });
      toastSuccess('Review created');
      setModal(false); load();
    } catch { toastError('Failed to create review'); }
    finally { setSaving(false); }
  }

  async function updateStatus(id: string, status: string) {
    try {
      await api.patch(`/api/hrms/compensation/${id}`, { status, ...(status === 'APPROVED' && currentEmployee ? { reviewedBy: currentEmployee.id } : {}) });
      toastSuccess('Status updated'); load();
    } catch { toastError('Failed to update status'); }
  }

  async function doDelete() {
    if (!deleting) return;
    try { await api.delete(`/api/hrms/compensation/${deleting.id}`); toastSuccess('Deleted'); setDeleting(null); load(); }
    catch { toastError('Failed to delete'); }
  }

  const [query, setQuery] = useState('');
  const dragRef = useDragScroll<HTMLDivElement>();

  const totalBonus = items.reduce((s, i) => s + (i.bonus ?? 0), 0);
  const approvedCount = items.filter(i => i.status === 'APPROVED').length;
  const filteredItems = useMemo(() => {
    if (!query.trim()) return items;
    const q = query.toLowerCase();
    return items.filter(i => {
      const name = i.employee ? `${i.employee.firstName} ${i.employee.lastName}` : '';
      return name.toLowerCase().includes(q) || i.cycleLabel.toLowerCase().includes(q) || (i.bonusType ?? '').toLowerCase().includes(q);
    });
  }, [items, query]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('compensation.eyebrow')}
        title={t('compensation.title')}
        description={t('compensation.description')}
        icon={TrendingUp}
        accent="amber"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Compensation' }]}
        actions={canManage ? <Button variant="primary" icon={Plus} onClick={() => { setForm({ ...BLANK }); setModal(true); }}>Add Review</Button> : undefined}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total Reviews" value={items.length} icon={BarChart2} accent="amber" />
        <StatCard label="Total Bonus Pool" value={fmt(totalBonus)} icon={DollarSign} accent="brand" />
        <StatCard label="Approved" value={approvedCount} icon={Award} accent="emerald" />
        <StatCard label="Employees Covered" value={new Set(items.map(i => i.employeeId)).size} icon={Users} accent="violet" />
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {['', 'DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={cx('px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all', filterStatus === s ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300 hover:text-brand-600')}>
            {s ? STATUS_CONFIG[s]?.label : 'All'}
          </button>
        ))}
      </div>

      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder="Search by employee, type…" />
        <div className="mt-4">
        {loading ? (
          <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 rounded-lg" />)}</div>
        ) : filteredItems.length === 0 ? (
          <EmptyState icon={TrendingUp} title="No compensation records" description={canManage ? 'Add the first compensation record' : 'No records to display'} />
        ) : (
          <>
            <div ref={dragRef} className="hidden md:block overflow-x-auto scrollbar-thin scrollbar-thumb-stone-200 cursor-grab active:cursor-grabbing">
              <table className="w-full text-sm min-w-[700px]">
                <thead><tr className="text-stone-400 text-left border-b border-stone-100">
                  <th className="pb-3 pr-4 font-medium">Employee</th>
                  <th className="pb-3 pr-4 font-medium">Cycle</th>
                  <th className="pb-3 pr-4 font-medium">Current CTC</th>
                  <th className="pb-3 pr-4 font-medium">Proposed</th>
                  <th className="pb-3 pr-4 font-medium">Increment</th>
                  <th className="pb-3 pr-4 font-medium">Bonus</th>
                  <th className="pb-3 pr-4 font-medium">Status</th>
                  {canManage && <th className="pb-3 font-medium">Actions</th>}
                </tr></thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredItems.map(item => (
                    <tr key={item.id} className="text-stone-700 hover:bg-stone-50 transition-colors">
                      <td className="py-3 pr-4">
                        <p className="font-medium text-stone-900 whitespace-nowrap">{item.employee ? `${item.employee.firstName} ${item.employee.lastName}` : '—'}</p>
                        <p className="text-xs text-stone-400">{item.employee?.department?.name ?? ''}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="text-stone-700 text-xs font-medium whitespace-nowrap">{item.cycleLabel}</p>
                        <p className="text-[11px] text-stone-400">FY {item.cycleYear}</p>
                      </td>
                      <td className="py-3 pr-4 font-medium text-stone-800 whitespace-nowrap">{fmt(item.currentSalary)}</td>
                      <td className="py-3 pr-4 whitespace-nowrap">{item.proposedSalary ? <span className="font-semibold text-emerald-700">{fmt(item.proposedSalary)}</span> : <span className="text-stone-300">—</span>}</td>
                      <td className="py-3 pr-4">{item.incrementPct ? <span className="text-emerald-600 font-semibold">+{item.incrementPct}%</span> : <span className="text-stone-300">—</span>}</td>
                      <td className="py-3 pr-4">{item.bonus ? <div><p className="font-medium text-stone-800 whitespace-nowrap">{fmt(item.bonus)}</p>{item.bonusType && <Pill tone={BONUS_TYPE_CONFIG[item.bonusType]?.tone ?? 'stone'}>{BONUS_TYPE_CONFIG[item.bonusType]?.label ?? item.bonusType}</Pill>}</div> : <span className="text-stone-300">—</span>}</td>
                      <td className="py-3 pr-4"><Pill tone={STATUS_CONFIG[item.status]?.tone ?? 'stone'}>{STATUS_CONFIG[item.status]?.label}</Pill></td>
                      {canManage && (
                        <td className="py-3">
                          <div className="flex items-center gap-1">
                            {item.status === 'DRAFT' && <button onClick={() => updateStatus(item.id, 'SUBMITTED')} className="px-2 py-1 text-xs rounded bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors font-medium whitespace-nowrap">Submit</button>}
                            {item.status === 'SUBMITTED' && <><button onClick={() => updateStatus(item.id, 'APPROVED')} className="px-2 py-1 text-xs rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors font-medium">Approve</button><button onClick={() => updateStatus(item.id, 'REJECTED')} className="px-2 py-1 text-xs rounded bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors font-medium">Reject</button></>
                            }
                            <button onClick={() => setDeleting(item)} className="p-1.5 rounded text-stone-400 hover:text-rose-500 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {filteredItems.map(item => (
                <div key={item.id} className="rounded-xl border border-stone-200/60 bg-white/80 backdrop-blur-sm p-4 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="font-semibold text-stone-900">{item.employee ? `${item.employee.firstName} ${item.employee.lastName}` : '—'}</p>
                      <p className="text-xs text-stone-500">{item.cycleLabel} · FY {item.cycleYear}</p>
                    </div>
                    <Pill tone={STATUS_CONFIG[item.status]?.tone ?? 'stone'}>{STATUS_CONFIG[item.status]?.label}</Pill>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-xs text-stone-400">Current</span><p className="font-medium">{fmt(item.currentSalary)}</p></div>
                    {item.proposedSalary && <div><span className="text-xs text-stone-400">Proposed</span><p className="font-semibold text-emerald-700">{fmt(item.proposedSalary)}</p></div>}
                    {item.incrementPct && <div><span className="text-xs text-stone-400">Increment</span><p className="font-semibold text-emerald-600">+{item.incrementPct}%</p></div>}
                    {item.bonus && <div><span className="text-xs text-stone-400">Bonus</span><p className="font-medium">{fmt(item.bonus)}</p></div>}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        </div>
      </SectionCard>

      <Modal open={modal} onClose={() => setModal(false)} title="Add Compensation Review" size="md">
        <div className="space-y-4">
          <Field label="Employee" required>
            <SearchableSelect
              value={form.employeeId}
              onChange={v => setForm(f => ({ ...f, employeeId: v }))}
              options={employees}
              getKey={e => e.id}
              getLabel={e => `${e.firstName} ${e.lastName} · ${e.employeeCode}`}
              getSearchText={e => `${e.firstName} ${e.lastName} ${e.employeeCode}`}
              placeholder="Search employee…"
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Cycle Year" required><input type="number" className={inputClass} value={form.cycleYear} onChange={e => setForm(f => ({ ...f, cycleYear: parseInt(e.target.value) || new Date().getFullYear() }))} placeholder={String(new Date().getFullYear())} /></Field>
            <Field label="Cycle Label" required><input className={inputClass} value={form.cycleLabel} onChange={e => setForm(f => ({ ...f, cycleLabel: e.target.value }))} placeholder="e.g. FY 2024-25 Increment" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label={`Current Salary (${fmtCurrencySymbol(currency)})`} required><input type="number" className={inputClass} value={form.currentSalary} onChange={e => setForm(f => ({ ...f, currentSalary: e.target.value }))} placeholder="Annual CTC" /></Field>
            <Field label={`Proposed Salary (${fmtCurrencySymbol(currency)})`}><input type="number" className={inputClass} value={form.proposedSalary} onChange={e => setForm(f => ({ ...f, proposedSalary: e.target.value }))} placeholder="Leave blank if no change" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Increment %"><input type="number" className={inputClass} value={form.incrementPct} onChange={e => setForm(f => ({ ...f, incrementPct: e.target.value }))} placeholder="e.g. 12" step="0.1" /></Field>
            <Field label={`Bonus Amount (${fmtCurrencySymbol(currency)})`}><input type="number" className={inputClass} value={form.bonus} onChange={e => setForm(f => ({ ...f, bonus: e.target.value }))} placeholder="0" /></Field>
          </div>
          {form.bonus && (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Bonus Type">
                <SearchableSelect
                  value={form.bonusType}
                  onChange={v => setForm(f => ({ ...f, bonusType: v }))}
                  options={Object.entries(BONUS_TYPE_CONFIG).map(([k, v]) => ({ key: k, label: v.label }))}
                  getKey={o => o.key} getLabel={o => o.label} getSearchText={o => o.label}
                  placeholder="Select bonus type…"
                />
              </Field>
              <Field label="Bonus Reason"><input className={inputClass} value={form.bonusReason} onChange={e => setForm(f => ({ ...f, bonusReason: e.target.value }))} placeholder="e.g. Q4 performance" /></Field>
            </div>
          )}
          <Field label="Notes"><textarea className={cx(inputClass, 'min-h-[64px]')} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Additional context..." /></Field>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={save} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}Create Review</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={doDelete} title="Delete Record" description="Delete this compensation record? This cannot be undone." confirmLabel="Delete" destructive />
    </div>
  );
}

function SearchableSelect<T>({ value, onChange, options, getKey, getLabel, getSearchText, placeholder = 'Select…', disabled = false }: {
  value: string; onChange: (v: string) => void; options: T[];
  getKey: (o: T) => string; getLabel: (o: T) => string; getSearchText: (o: T) => string;
  placeholder?: string; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function h(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const filtered = useMemo(() => !q.trim() ? options : options.filter(o => getSearchText(o).toLowerCase().includes(q.toLowerCase())), [options, q, getSearchText]);
  const selected = options.find(o => getKey(o) === value);
  return (
    <div ref={ref} className="relative">
      <button type="button" disabled={disabled} onClick={() => { setOpen(v => !v); setQ(''); }}
        className={cx(inputClass, 'flex items-center justify-between gap-2 text-left w-full', disabled && 'opacity-50 cursor-not-allowed')}>
        <span className={selected ? 'text-stone-900' : 'text-stone-400'}>{selected ? getLabel(selected) : placeholder}</span>
        <ChevronDown className={cx('w-4 h-4 text-stone-400 shrink-0 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute left-0 right-0 mt-1 z-50 bg-white border border-stone-200 rounded-xl shadow-lg max-h-64 overflow-hidden flex flex-col">
          <div className="relative p-2 border-b border-stone-100">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />
            <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Type to search…" className="w-full pl-7 pr-3 py-1.5 text-sm bg-stone-50 border border-stone-200 rounded-lg outline-none focus:border-brand-400" />
          </div>
          <div className="overflow-y-auto max-h-48">
            {filtered.length === 0 ? <p className="text-center text-xs text-stone-400 py-4">No matches</p> : filtered.map(o => {
              const isSel = getKey(o) === value;
              return (
                <button key={getKey(o)} type="button" onClick={() => { onChange(getKey(o)); setOpen(false); setQ(''); }}
                  className={cx('flex items-center gap-2 w-full px-3 py-2 text-sm text-left transition-colors', isSel ? 'bg-brand-50 text-brand-700 font-medium' : 'text-stone-700 hover:bg-stone-50')}>
                  <Check className={cx('w-3.5 h-3.5 shrink-0', isSel ? 'text-brand-600' : 'opacity-0')} />
                  {getLabel(o)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
