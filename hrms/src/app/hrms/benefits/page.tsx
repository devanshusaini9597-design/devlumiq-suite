'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Shield, Plus, CheckCircle2, Users, DollarSign, Loader2, Edit2, Trash2, Search, ChevronDown, Check } from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Toolbar, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, fetchCurrentEmployee, toastSuccess, toastError } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

interface BenefitPlan {
  id: string; name: string; type: string; provider?: string | null;
  description?: string | null; coverageAmount?: number | null;
  premiumEmployee?: number | null; premiumEmployer?: number | null;
  isActive: boolean; _count?: { enrollments: number };
}
interface BenefitEnrollment {
  id: string; planId: string; status: string; enrolledAt: string;
  plan: { id: string; name: string; type: string };
}

const TYPE_CONFIG: Record<string, { tone: PillTone; label: string }> = {
  HEALTH:     { tone: 'emerald', label: 'Health' },
  DENTAL:     { tone: 'sky',     label: 'Dental' },
  VISION:     { tone: 'violet',  label: 'Vision' },
  LIFE:       { tone: 'amber',   label: 'Life' },
  RETIREMENT: { tone: 'brand',   label: 'Retirement' },
  OTHER:      { tone: 'stone',   label: 'Other' },
};

const BLANK = { name: '', type: 'HEALTH', provider: '', description: '', coverageAmount: '', premiumEmployee: '', premiumEmployer: '' };

export default function BenefitsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentEmployee, setCurrentEmployee] = useState<{ id: string } | null>(null);
  const [plans, setPlans] = useState<BenefitPlan[]>([]);
  const [enrollments, setEnrollments] = useState<BenefitEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<BenefitPlan | null>(null);
  const [deleting, setDeleting] = useState<BenefitPlan | null>(null);
  const [enrollModal, setEnrollModal] = useState<BenefitPlan | null>(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const r = getActiveRole() as HrmsRole | null;
    setRole(r);
    fetchCurrentEmployee().then(e => { if (e) setCurrentEmployee(e as { id: string }); });
  }, []);

  const canManage = role ? hasHrmsPermission(role, 'MANAGE_BENEFITS') : false;
  const canEnroll = role ? hasHrmsPermission(role, 'ENROLL_BENEFITS') : false;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { activeOnly: 'true' };
      if (currentEmployee) params.employeeId = currentEmployee.id;
      const res = await api.get<{ data: BenefitPlan[]; enrollments: BenefitEnrollment[] }>('/api/hrms/benefits', params);
      setPlans(res.data ?? []);
      setEnrollments(res.enrollments ?? []);
    } catch { toastError('Failed to load benefits'); }
    finally { setLoading(false); }
  }, [currentEmployee]);

  useEffect(() => { if (role) load(); }, [load, role]);

  function openCreate() { setEditing(null); setForm(BLANK); setModal(true); }
  function openEdit(p: BenefitPlan) {
    setEditing(p);
    setForm({ name: p.name, type: p.type, provider: p.provider ?? '', description: p.description ?? '', coverageAmount: String(p.coverageAmount ?? ''), premiumEmployee: String(p.premiumEmployee ?? ''), premiumEmployer: String(p.premiumEmployer ?? '') });
    setModal(true);
  }

  async function save() {
    if (!form.name.trim()) return toastError('Name is required');
    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/api/hrms/benefits/${editing.id}`, form);
        toastSuccess('Plan updated');
      } else {
        await api.post('/api/hrms/benefits', form);
        toastSuccess('Plan created');
      }
      setModal(false); load();
    } catch { toastError('Failed to save benefit plan'); }
    finally { setSaving(false); }
  }

  async function doDelete() {
    if (!deleting) return;
    try { await api.delete(`/api/hrms/benefits/${deleting.id}`); toastSuccess('Deleted'); setDeleting(null); load(); }
    catch { toastError('Failed to delete'); }
  }

  async function enroll(planId: string) {
    if (!currentEmployee) return toastError('Employee not found');
    try {
      await api.post('/api/hrms/benefits', { action: 'enroll', planId, employeeId: currentEmployee.id });
      toastSuccess('Enrolled successfully');
      setEnrollModal(null); load();
    } catch { toastError('Failed to enroll'); }
  }

  const [query, setQuery] = useState('');

  const enrolled = enrollments.map(e => e.planId);
  const activePlans = plans.filter(p => p.isActive);
  const filteredPlans = useMemo(() => {
    if (!query.trim()) return plans;
    const q = query.toLowerCase();
    return plans.filter(p => p.name.toLowerCase().includes(q) || (p.provider ?? '').toLowerCase().includes(q) || (p.type ?? '').toLowerCase().includes(q));
  }, [plans, query]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('benefits.eyebrow')}
        title={t('benefits.title')}
        description={t('benefits.description')}
        icon={Shield}
        accent="emerald"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Benefits' }]}
        actions={canManage ? <Button variant="primary" icon={Plus} onClick={openCreate}>Add Plan</Button> : undefined}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total Plans" value={plans.length} icon={Shield} accent="emerald" />
        <StatCard label="Active Plans" value={activePlans.length} icon={CheckCircle2} accent="brand" />
        <StatCard label="My Enrollments" value={enrollments.length} icon={Users} accent="violet" />
        <StatCard label="Total Enrolled" value={plans.reduce((s, p) => s + (p._count?.enrollments ?? 0), 0)} icon={DollarSign} accent="amber" />
      </div>

      {canEnroll && enrollments.length > 0 && (
        <SectionCard title="My Enrollments" padding="md">
          <div className="grid sm:grid-cols-2 gap-3">
            {enrollments.map(e => (
              <div key={e.id} className="flex items-center justify-between p-3 rounded-xl border border-stone-200 bg-stone-50">
                <div><p className="font-medium text-stone-900">{e.plan.name}</p><p className="text-xs text-stone-500">{e.plan.type}</p></div>
                <Pill tone={TYPE_CONFIG[e.plan.type]?.tone ?? 'stone'}>{TYPE_CONFIG[e.plan.type]?.label ?? e.plan.type}</Pill>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder="Search plans, providers…" />
        <div className="mt-4">
        {loading ? (
          <div className="grid sm:grid-cols-2 gap-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}</div>
        ) : filteredPlans.length === 0 ? (
          <EmptyState icon={Shield} title="No benefit plans" description={canManage ? 'Create the first benefit plan' : 'No plans available yet'} />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPlans.map(plan => {
              const isEnrolled = enrolled.includes(plan.id);
              const cfg = TYPE_CONFIG[plan.type] ?? TYPE_CONFIG.OTHER;
              return (
                <div key={plan.id} className="relative rounded-2xl border border-stone-200/60 bg-white/80 backdrop-blur-sm p-5 flex flex-col gap-3 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                  {!plan.isActive && <div className="absolute top-3 right-3"><Pill tone="stone">Inactive</Pill></div>}
                  <div className="flex items-start justify-between gap-2">
                    <div><p className="font-semibold text-stone-900">{plan.name}</p>{plan.provider && <p className="text-xs text-stone-500 mt-0.5">{plan.provider}</p>}</div>
                    <Pill tone={cfg.tone}>{cfg.label}</Pill>
                  </div>
                  {plan.description && <p className="text-sm text-stone-600 leading-relaxed">{plan.description}</p>}
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    {plan.coverageAmount != null && <div><p className="text-xs text-stone-400">Coverage</p><p className="font-semibold text-stone-800">₹{plan.coverageAmount.toLocaleString()}</p></div>}
                    {plan.premiumEmployee != null && <div><p className="text-xs text-stone-400">Your Premium</p><p className="font-semibold text-stone-800">₹{plan.premiumEmployee.toLocaleString()}/mo</p></div>}
                  </div>
                  <div className="flex items-center gap-2 mt-auto pt-2 border-t border-stone-100">
                    <span className="text-xs text-stone-400">{plan._count?.enrollments ?? 0} enrolled</span>
                    {canEnroll && plan.isActive && (
                      isEnrolled
                        ? <Pill tone="emerald">Enrolled ✓</Pill>
                        : <Button size="sm" variant="secondary" className="ml-auto" onClick={() => enroll(plan.id)}>Enroll</Button>
                    )}
                    {canManage && (
                      <div className="flex items-center gap-1 ml-auto">
                        <button onClick={() => openEdit(plan)} className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-all"><Edit2 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => setDeleting(plan)} className="p-1.5 rounded-lg text-stone-400 hover:text-rose-500 hover:bg-rose-50 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>
      </SectionCard>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Benefit Plan' : 'New Benefit Plan'} size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Plan Name" required><input className={inputClass} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Group Health Insurance" /></Field>
            <Field label="Type" required>
              <SearchableSelect
                value={form.type}
                onChange={v => setForm(f => ({ ...f, type: v }))}
                options={Object.entries(TYPE_CONFIG).map(([k, v]) => ({ key: k, label: v.label }))}
                getKey={o => o.key}
                getLabel={o => o.label}
                getSearchText={o => o.label}
                placeholder="Select type…"
              />
            </Field>
          </div>
          <Field label="Provider"><input className={inputClass} value={form.provider} onChange={e => setForm(f => ({ ...f, provider: e.target.value }))} placeholder="Insurance provider name" /></Field>
          <Field label="Description"><textarea className={cx(inputClass, 'min-h-[72px]')} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Brief description..." /></Field>
          <div className="grid grid-cols-3 gap-4">
            <Field label="Coverage (₹)"><input type="number" className={inputClass} value={form.coverageAmount} onChange={e => setForm(f => ({ ...f, coverageAmount: e.target.value }))} placeholder="0" /></Field>
            <Field label="Employee Premium"><input type="number" className={inputClass} value={form.premiumEmployee} onChange={e => setForm(f => ({ ...f, premiumEmployee: e.target.value }))} placeholder="0/mo" /></Field>
            <Field label="Employer Premium"><input type="number" className={inputClass} value={form.premiumEmployer} onChange={e => setForm(f => ({ ...f, premiumEmployer: e.target.value }))} placeholder="0/mo" /></Field>
          </div>
          {editing && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={(form as typeof form & { isActive: boolean }).isActive ?? true} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} className="rounded accent-brand-600" />
              <span className="text-sm font-medium text-stone-700">Active (visible to employees)</span>
            </label>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={save} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}{editing ? 'Update Plan' : 'Create Plan'}</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={doDelete} title="Delete Plan" description={`Delete "${deleting?.name}"? All enrollments will also be removed.`} confirmLabel="Delete" destructive />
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
    function handler(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);
  const filtered = useMemo(() => {
    if (!q.trim()) return options;
    const n = q.toLowerCase();
    return options.filter(o => getSearchText(o).toLowerCase().includes(n));
  }, [options, q, getSearchText]);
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
              const isSelected = getKey(o) === value;
              return (
                <button key={getKey(o)} type="button" onClick={() => { onChange(getKey(o)); setOpen(false); setQ(''); }}
                  className={cx('flex items-center gap-2 w-full px-3 py-2 text-sm text-left transition-colors', isSelected ? 'bg-brand-50 text-brand-700 font-medium' : 'text-stone-700 hover:bg-stone-50')}>
                  <Check className={cx('w-3.5 h-3.5 shrink-0', isSelected ? 'text-brand-600' : 'opacity-0')} />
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
