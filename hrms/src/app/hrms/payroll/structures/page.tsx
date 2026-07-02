'use client';

/**
 * Salary Structures — full-stack CRUD: real data from /api/hrms/salary-structures.
 * Supports Create, Edit, Duplicate, Delete (with ConfirmDialog), loading/error/empty states.
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wallet, Plus, Copy, Edit3, Trash2, TrendingUp, Users as UsersIcon,
  Sparkles, ShieldCheck, Scale, AlertCircle, RefreshCw, Search, X, Check,
  ChevronDown,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, Modal, Field,
  inputClass, ConfirmDialog, EmptyState, Skeleton, cx,
} from '@/components/hrms/ui';
import { api, getActiveRole, toastSuccess, toastError } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SalaryComponent {
  id: string;
  name: string;
  code: string;
  type: 'EARNING' | 'DEDUCTION';
  calculationType: 'PERCENTAGE' | 'FIXED';
  calculationValue: number;
  taxable: boolean;
  pfApplicable: boolean;
  esiApplicable: boolean;
  showOnPayslip: boolean;
  sequence: number;
}

interface Structure {
  id: string;
  name: string;
  code: string;
  description: string | null;
  components: SalaryComponent[];
  effectiveFrom: string;
  effectiveTill: string | null;
  active: boolean;
  assignedCount: number;
  updatedAt: string;
}

// ─── Component colour palette ─────────────────────────────────────────────────

const COMPONENT_TONES = [
  'from-brand-500 to-teal-600',
  'from-violet-500 to-fuchsia-600',
  'from-amber-500 to-orange-600',
  'from-emerald-500 to-green-600',
  'from-sky-500 to-indigo-600',
  'from-pink-500 to-rose-600',
  'from-stone-500 to-stone-700',
];

function toneFor(index: number) { return COMPONENT_TONES[index % COMPONENT_TONES.length]; }

function taxLabel(c: SalaryComponent): 'Taxable' | 'Exempt' | 'Partial' {
  if (!c.taxable) return 'Exempt';
  if (c.pfApplicable || c.esiApplicable) return 'Partial';
  return 'Taxable';
}

// ─── Empty form draft ─────────────────────────────────────────────────────────

interface FormDraft {
  name: string; code: string; description: string;
  effectiveFrom: string; effectiveTill: string; active: boolean;
  components: SalaryComponent[];
}

const EMPTY_DRAFT: FormDraft = {
  name: '', code: '', description: '',
  effectiveFrom: new Date().toISOString().slice(0, 10),
  effectiveTill: '', active: true,
  components: [
    { id: '1', name: 'Basic', code: 'BASIC', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 50, taxable: true, pfApplicable: true, esiApplicable: true, showOnPayslip: true, sequence: 1 },
    { id: '2', name: 'HRA', code: 'HRA', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 30, taxable: true, pfApplicable: false, esiApplicable: false, showOnPayslip: true, sequence: 2 },
    { id: '3', name: 'Allowance', code: 'ALLOW', type: 'EARNING', calculationType: 'PERCENTAGE', calculationValue: 20, taxable: true, pfApplicable: false, esiApplicable: false, showOnPayslip: true, sequence: 3 },
  ],
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SalaryStructuresPage() {
  const { t } = useLocale();
  const [structures,  setStructures]  = useState<Structure[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [activeId,    setActiveId]    = useState<string | null>(null);
  const [search,      setSearch]      = useState('');

  const [creating,    setCreating]    = useState(false);
  const [editing,     setEditing]     = useState<Structure | null>(null);
  const [deleting,    setDeleting]    = useState<Structure | null>(null);
  const [saving,      setSaving]      = useState(false);

  const [draft, setDraft] = useState<FormDraft>(EMPTY_DRAFT);

  const role = getActiveRole() as HrmsRole;
  const canWrite = hasHrmsPermission(role, 'CONFIGURE_SALARY_STRUCTURES');

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const loadList = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await api.get<{ data: Structure[] }>('/api/hrms/salary-structures', { search });
      const fetched = res.data ?? [];
      setStructures(fetched);
      if (!activeId && fetched.length) setActiveId(fetched[0].id);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, [search, activeId]);

  useEffect(() => { loadList(); }, [search]); // eslint-disable-line

  const active = structures.find((s) => s.id === activeId) ?? structures[0] ?? null;

  // ── KPI ────────────────────────────────────────────────────────────────────

  const totalAssigned  = structures.reduce((a, s) => a + s.assignedCount, 0);
  const avgComponents  = structures.length
    ? Math.round(structures.reduce((a, s) => a + s.components.length, 0) / structures.length)
    : 0;

  // ── Tax breakdown for active structure ────────────────────────────────────

  const taxBreakdown = useMemo(() => {
    if (!active) return { Taxable: 0, Exempt: 0, Partial: 0 };
    const totals = { Taxable: 0, Exempt: 0, Partial: 0 };
    active.components.forEach((c) => {
      const k = taxLabel(c);
      totals[k] = (totals[k] ?? 0) + c.calculationValue;
    });
    return totals;
  }, [active]);

  // ── CRUD handlers ──────────────────────────────────────────────────────────

  const openCreate = () => { setDraft(EMPTY_DRAFT); setCreating(true); };

  const openEdit = (s: Structure) => {
    setDraft({
      name: s.name, code: s.code, description: s.description ?? '',
      effectiveFrom: s.effectiveFrom.slice(0, 10),
      effectiveTill: s.effectiveTill ? s.effectiveTill.slice(0, 10) : '',
      active: s.active,
      components: s.components.map((c) => ({ ...c })),
    });
    setEditing(s);
  };

  const openDuplicate = (s: Structure) => {
    setDraft({
      name: `${s.name} (copy)`, code: `${s.code}-COPY`,
      description: s.description ?? '',
      effectiveFrom: new Date().toISOString().slice(0, 10),
      effectiveTill: '', active: true,
      components: s.components.map((c) => ({ ...c })),
    });
    setCreating(true);
  };

  const handleSaveCreate = async () => {
    if (!draft.name.trim() || !draft.code.trim()) return;
    setSaving(true);
    try {
      const res = await api.post<{ data: Structure }>('/api/hrms/salary-structures', {
        ...draft,
        effectiveTill: draft.effectiveTill || null,
      });
      setStructures((prev) => [...prev, res.data]);
      setActiveId(res.data.id);
      toastSuccess('Structure created', res.data.name);
      setCreating(false);
    } catch (e) { toastError('Failed to create', (e as Error).message); }
    finally { setSaving(false); }
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await api.patch<{ data: Structure }>(`/api/hrms/salary-structures/${editing.id}`, {
        ...draft, effectiveTill: draft.effectiveTill || null,
      });
      setStructures((prev) => prev.map((s) => s.id === editing.id ? res.data : s));
      toastSuccess('Structure updated', res.data.name);
      setEditing(null);
    } catch (e) { toastError('Failed to update', (e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await api.delete(`/api/hrms/salary-structures/${deleting.id}`);
      setStructures((prev) => prev.filter((s) => s.id !== deleting.id));
      if (activeId === deleting.id) setActiveId(structures.find((s) => s.id !== deleting.id)?.id ?? null);
      toastSuccess('Structure deleted', deleting.name);
      setDeleting(null);
    } catch (e) { toastError('Cannot delete', (e as Error).message); }
    finally { setSaving(false); }
  };

  // ── Component row helpers ─────────────────────────────────────────────────

  const updateComponent = (idx: number, key: keyof SalaryComponent, val: unknown) => {
    setDraft((d) => {
      const comps = d.components.map((c, i) => i === idx ? { ...c, [key]: val } : c);
      return { ...d, components: comps };
    });
  };
  const addComponent = () => {
    const next = draft.components.length + 1;
    setDraft((d) => ({
      ...d,
      components: [...d.components, {
        id: String(next), name: '', code: '', type: 'EARNING', calculationType: 'PERCENTAGE',
        calculationValue: 0, taxable: true, pfApplicable: false, esiApplicable: false,
        showOnPayslip: true, sequence: next,
      }],
    }));
  };
  const removeComponent = (idx: number) => {
    setDraft((d) => ({ ...d, components: d.components.filter((_, i) => i !== idx) }));
  };

  const pctSum = draft.components.filter((c) => c.calculationType === 'PERCENTAGE').reduce((a, c) => a + Number(c.calculationValue), 0);

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('payrollStructures.eyebrow')}
        title={t('payrollStructures.title')}
        description={t('payrollStructures.description')}
        icon={Wallet}
        accent="amber"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Payroll', href: '/hrms/payroll' },
          { label: 'Structures' },
        ]}
        actions={canWrite ? <Button variant="primary" icon={Plus} onClick={openCreate}>New structure</Button> : undefined}
      />

      {/* KPI tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Structures"     value={structures.length}  icon={Scale}     accent="amber"   hint="Total templates" />
        <StatCard label="Employees"      value={totalAssigned}       icon={UsersIcon} accent="sky"     hint="Mapped to a structure" />
        <StatCard label="Avg components" value={avgComponents}       icon={TrendingUp} accent="emerald" hint="Components per template" />
        <StatCard label="Active"         value={structures.filter((s) => s.active).length} icon={Sparkles} accent="violet" hint="Currently in use" />
      </div>

      {/* Search bar */}
      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search structures…"
          className={cx(inputClass, 'pl-9 pr-9')}
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
          </div>
          <div className="lg:col-span-2">
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="flex flex-col items-center gap-3 py-12 text-rose-600">
          <AlertCircle className="w-8 h-8" />
          <p className="text-sm font-medium">{error}</p>
          <Button variant="secondary" icon={RefreshCw} onClick={loadList}>Retry</Button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && structures.length === 0 && (
        <EmptyState
          icon={Scale}
          title="No salary structures yet"
          description="Create your first CTC template to assign to employees."
          action={canWrite ? <Button variant="primary" icon={Plus} onClick={openCreate}>New structure</Button> : undefined}
        />
      )}

      {/* Main grid */}
      {!loading && !error && structures.length > 0 && (
        <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">

          {/* List panel */}
          <div className="lg:col-span-1 space-y-3">
            <AnimatePresence>
              {structures.map((s, i) => (
                <motion.button
                  key={s.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ delay: i * 0.04 }}
                  onClick={() => setActiveId(s.id)}
                  className={cx(
                    'w-full text-left rounded-2xl border p-4 transition-all duration-200',
                    activeId === s.id
                      ? 'border-amber-300 bg-amber-50/50 shadow-sm ring-1 ring-amber-200/50'
                      : 'border-stone-200 bg-white hover:border-stone-300 hover:shadow-sm'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-stone-900 truncate">{s.name}</p>
                      <p className="text-[11px] text-stone-500 mt-0.5 truncate">{s.code}</p>
                    </div>
                    <Pill tone={s.active ? 'emerald' : 'stone'}>{s.assignedCount} emp</Pill>
                  </div>
                  <div className="mt-2 flex items-center gap-2 flex-wrap text-[11px] text-stone-500">
                    <span>{s.components.length} components</span>
                    <span>·</span>
                    <span>Updated {new Date(s.updatedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                  {/* mini bar */}
                  <div className="mt-2.5 flex h-1.5 rounded-full overflow-hidden gap-px">
                    {s.components.map((c, ci) => (
                      <div key={ci} className={cx('bg-gradient-to-r', toneFor(ci))} style={{ width: `${c.calculationValue}%` }} />
                    ))}
                  </div>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>

          {/* Detail panel */}
          <div className="lg:col-span-2">
            {active && (
              <SectionCard
                title={active.name}
                description={`${active.code}${active.description ? ' · ' + active.description : ''}`}
                actions={
                  <div className="flex items-center gap-1.5">
                    {canWrite && (
                      <>
                        <Button variant="ghost" size="sm" icon={Copy} onClick={() => openDuplicate(active)}>Duplicate</Button>
                        <Button variant="secondary" size="sm" icon={Edit3} onClick={() => openEdit(active)}>Edit</Button>
                        <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setDeleting(active)}
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700">Delete</Button>
                      </>
                    )}
                  </div>
                }
              >
                {/* stacked bar */}
                <div className="flex h-5 rounded-full overflow-hidden ring-1 ring-stone-200 gap-px">
                  {active.components.map((c, ci) => (
                    <div
                      key={ci}
                      className={cx('bg-gradient-to-r', toneFor(ci))}
                      style={{ width: `${c.calculationValue}%` }}
                      title={`${c.name} · ${c.calculationValue}${c.calculationType === 'PERCENTAGE' ? '%' : ' ₹'}`}
                    />
                  ))}
                </div>

                {/* Component rows */}
                <div className="mt-5 space-y-2">
                  {active.components.map((c, ci) => (
                    <div key={ci} className="flex items-center justify-between rounded-xl border border-stone-100 bg-stone-50/50 px-3 py-2.5 hover:bg-stone-50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={cx('w-2.5 h-2.5 rounded-full flex-shrink-0 bg-gradient-to-br', toneFor(ci))} />
                        <div className="min-w-0">
                          <p className="font-semibold text-stone-800 text-sm truncate">{c.name}</p>
                          <p className="text-[10px] text-stone-400 font-mono">{c.code}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <div className="flex items-center gap-1.5">
                          {c.pfApplicable  && <span className="text-[10px] font-bold bg-sky-50 text-sky-600 rounded px-1.5 py-0.5">PF</span>}
                          {c.esiApplicable && <span className="text-[10px] font-bold bg-violet-50 text-violet-600 rounded px-1.5 py-0.5">ESI</span>}
                          <Pill tone={taxLabel(c) === 'Exempt' ? 'emerald' : taxLabel(c) === 'Partial' ? 'amber' : 'stone'}>
                            {taxLabel(c)}
                          </Pill>
                        </div>
                        <span className="text-sm font-mono font-bold text-stone-900 w-16 text-right">
                          {c.calculationType === 'PERCENTAGE' ? `${c.calculationValue}%` : `₹${c.calculationValue.toLocaleString()}`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tax split + tip */}
                <div className="mt-5 grid sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="rounded-xl border border-stone-200 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Tax split</p>
                      <Pill tone="emerald" icon={ShieldCheck}>Compliant</Pill>
                    </div>
                    <div className="flex h-2.5 rounded-full overflow-hidden ring-1 ring-stone-200 gap-px">
                      <div className="bg-gradient-to-r from-rose-500 to-pink-600"     style={{ width: `${taxBreakdown.Taxable}%` }} />
                      <div className="bg-gradient-to-r from-amber-500 to-orange-600"  style={{ width: `${taxBreakdown.Partial}%` }} />
                      <div className="bg-gradient-to-r from-emerald-500 to-green-600" style={{ width: `${taxBreakdown.Exempt}%` }} />
                    </div>
                    <div className="mt-3 space-y-1.5 text-xs">
                      <TaxLegend color="from-rose-500 to-pink-600"     label="Taxable" value={`${taxBreakdown.Taxable}%`} />
                      <TaxLegend color="from-amber-500 to-orange-600"  label="Partial" value={`${taxBreakdown.Partial}%`} />
                      <TaxLegend color="from-emerald-500 to-green-600" label="Exempt"  value={`${taxBreakdown.Exempt}%`} />
                    </div>
                  </div>
                  <div className="rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/80 p-4 flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-amber-900">
                      <span className="font-semibold">Tip</span> · Use <b>Duplicate</b> to branch a variant without touching the live
                      structure. Changes reflow <span className="font-mono font-bold">{active.assignedCount}</span> employee(s) on the next cycle.
                    </div>
                  </div>
                </div>
              </SectionCard>
            )}
          </div>
        </div>
      )}

      {/* ── Create / Edit Modal ─────────────────────────────────────────────── */}
      <StructureModal
        open={creating || !!editing}
        title={editing ? 'Edit structure' : 'New salary structure'}
        draft={draft}
        setDraft={setDraft}
        pctSum={pctSum}
        saving={saving}
        onAddComponent={addComponent}
        onRemoveComponent={removeComponent}
        onUpdateComponent={updateComponent}
        onClose={() => { setCreating(false); setEditing(null); }}
        onSave={editing ? handleSaveEdit : handleSaveCreate}
      />

      {/* ── Confirm Delete ─────────────────────────────────────────────────── */}
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete salary structure"
        description={deleting
          ? deleting.assignedCount > 0
            ? `"${deleting.name}" has ${deleting.assignedCount} employee(s) assigned. Reassign them first before deleting.`
            : `Permanently delete "${deleting.name}"? This cannot be undone.`
          : ''}
        confirmLabel={saving ? 'Deleting…' : 'Delete'}
        destructive
      />
    </div>
  );
}

// ─── Structure Modal ──────────────────────────────────────────────────────────

function StructureModal({
  open, title, draft, setDraft, pctSum, saving,
  onAddComponent, onRemoveComponent, onUpdateComponent,
  onClose, onSave,
}: {
  open: boolean; title: string;
  draft: FormDraft; setDraft: React.Dispatch<React.SetStateAction<FormDraft>>;
  pctSum: number; saving: boolean;
  onAddComponent: () => void;
  onRemoveComponent: (i: number) => void;
  onUpdateComponent: (i: number, key: keyof SalaryComponent, val: unknown) => void;
  onClose: () => void; onSave: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} icon={Wallet} accent="amber" size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon={saving ? undefined : Check} onClick={onSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save structure'}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Basic info */}
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Structure name" required>
            <input value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              placeholder="e.g. Senior IC" className={inputClass} />
          </Field>
          <Field label="Code" required>
            <input value={draft.code} onChange={(e) => setDraft((d) => ({ ...d, code: e.target.value.toUpperCase() }))}
              placeholder="e.g. SAL-SENIOR" className={inputClass} />
          </Field>
        </div>
        <Field label="Description">
          <input value={draft.description} onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
            placeholder="Optional notes for this template" className={inputClass} />
        </Field>
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Effective from" required>
            <input type="date" value={draft.effectiveFrom} onChange={(e) => setDraft((d) => ({ ...d, effectiveFrom: e.target.value }))} className={inputClass} />
          </Field>
          <Field label="Effective till">
            <input type="date" value={draft.effectiveTill} onChange={(e) => setDraft((d) => ({ ...d, effectiveTill: e.target.value }))} className={inputClass} />
          </Field>
          <Field label="Status">
            <div className="relative">
              <select value={draft.active ? 'true' : 'false'} onChange={(e) => setDraft((d) => ({ ...d, active: e.target.value === 'true' }))}
                className={cx(inputClass, 'appearance-none pr-8')}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            </div>
          </Field>
        </div>

        {/* Components */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-bold text-stone-800">Components</p>
              <p className="text-xs text-stone-500 mt-0.5">
                % total:&nbsp;
                <span className={cx('font-mono font-bold', pctSum === 100 ? 'text-emerald-600' : pctSum > 100 ? 'text-rose-600' : 'text-amber-600')}>
                  {pctSum}%
                </span>
                {pctSum !== 100 && <span className="text-rose-500 ml-1">(should sum to 100%)</span>}
              </p>
            </div>
            <Button variant="secondary" size="sm" icon={Plus} onClick={onAddComponent}>Add row</Button>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1 -mr-1">
            {draft.components.map((c, i) => (
              <div key={i} className="bg-stone-50 rounded-xl border border-stone-200 p-2.5 hover:border-stone-300 transition-colors">
                {/* Row 1 — name + delete */}
                <div className="flex items-center gap-2">
                  <span className="flex-shrink-0 inline-flex w-6 h-6 items-center justify-center rounded-md bg-white text-[10px] font-bold text-stone-500 ring-1 ring-stone-200">
                    {i + 1}
                  </span>
                  <input
                    value={c.name}
                    onChange={(e) => onUpdateComponent(i, 'name', e.target.value)}
                    placeholder="Component name (e.g. Basic)"
                    className={cx(inputClass, 'text-xs py-1.5 flex-1 min-w-0')}
                  />
                  <button
                    onClick={() => onRemoveComponent(i)}
                    title="Remove component"
                    className="flex-shrink-0 p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Row 2 — code, type, value, tax (2x2 on mobile, 4-col on sm+) */}
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-3">
                    <input
                      value={c.code}
                      onChange={(e) => onUpdateComponent(i, 'code', e.target.value.toUpperCase())}
                      placeholder="CODE"
                      className={cx(inputClass, 'text-xs py-1.5 font-mono')}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <div className="relative">
                      <select
                        value={c.type}
                        onChange={(e) => onUpdateComponent(i, 'type', e.target.value)}
                        className={cx(inputClass, 'text-xs py-1.5 appearance-none pr-6 w-full')}
                      >
                        <option value="EARNING">Earning</option>
                        <option value="DEDUCTION">Deduction</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-stone-400" />
                    </div>
                  </div>
                  <div className="sm:col-span-3">
                    <div className="flex gap-1">
                      {/* Type toggle: % vs fixed */}
                      <button
                        type="button"
                        onClick={() => onUpdateComponent(i, 'calculationType', c.calculationType === 'PERCENTAGE' ? 'FIXED' : 'PERCENTAGE')}
                        className={cx(
                          'shrink-0 px-2 py-1.5 rounded-xl border text-[11px] font-bold transition-colors',
                          c.calculationType === 'PERCENTAGE'
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-stone-100 text-stone-600 border-stone-200 hover:border-brand-300'
                        )}
                        title={c.calculationType === 'PERCENTAGE' ? 'Switch to fixed amount' : 'Switch to percentage'}
                      >
                        {c.calculationType === 'PERCENTAGE' ? '%' : '#'}
                      </button>
                      <div className="relative flex items-center flex-1">
                        <input
                          type="number"
                          min={0}
                          max={c.calculationType === 'PERCENTAGE' ? 100 : undefined}
                          step={c.calculationType === 'PERCENTAGE' ? '0.5' : '1'}
                          value={c.calculationValue}
                          onChange={(e) => onUpdateComponent(i, 'calculationValue', Number(e.target.value))}
                          className={cx(inputClass, 'text-xs py-1.5 font-mono w-full')}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="sm:col-span-3 flex items-center">
                    <label className="flex items-center gap-1.5 cursor-pointer select-none w-full justify-center bg-white rounded-xl border border-stone-200 py-1.5 px-2 hover:border-brand-300 transition-colors">
                      <input
                        type="checkbox"
                        checked={c.taxable}
                        onChange={(e) => onUpdateComponent(i, 'taxable', e.target.checked)}
                        className="w-3.5 h-3.5 accent-brand-600 rounded"
                      />
                      <span className="text-[11px] font-medium text-stone-600">Taxable</span>
                    </label>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

// ─── Tax Legend ───────────────────────────────────────────────────────────────

function TaxLegend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="inline-flex items-center gap-2 text-stone-600">
        <span className={cx('w-2.5 h-2.5 rounded-full bg-gradient-to-br', color)} />
        {label}
      </span>
      <span className="font-mono font-bold text-stone-900">{value}</span>
    </div>
  );
}
