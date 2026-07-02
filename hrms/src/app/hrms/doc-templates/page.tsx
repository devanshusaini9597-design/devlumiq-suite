'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Plus, Edit2, Trash2, Loader2, Send, Search, ChevronDown, Check } from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Toolbar, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, fetchCurrentEmployee, toastSuccess, toastError } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

interface DocTemplate {
  id: string; name: string; type: string; description?: string | null;
  content: string; variables?: string | null; isActive: boolean;
  createdAt: string; _count?: { signatureRequests: number };
}

const TYPE_CONFIG: Record<string, { tone: PillTone; label: string }> = {
  OFFER_LETTER: { tone: 'brand',   label: 'Offer Letter' },
  NDA:          { tone: 'violet',  label: 'NDA' },
  POLICY:       { tone: 'rose',    label: 'Policy' },
  CONTRACT:     { tone: 'amber',   label: 'Contract' },
  APPRAISAL:    { tone: 'sky',     label: 'Appraisal' },
  RELIEVING:    { tone: 'emerald', label: 'Relieving' },
  OTHER:        { tone: 'stone',   label: 'Other' },
};

const BLANK = { name: '', type: 'OFFER_LETTER', description: '', content: '', isActive: true };

export default function DocTemplatesPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentEmployee, setCurrentEmployee] = useState<{ id: string } | null>(null);
  const [items, setItems] = useState<DocTemplate[]>([]);
  const [employees, setEmployees] = useState<{ id: string; firstName: string; lastName: string; employeeCode: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<DocTemplate | null>(null);
  const [deleting, setDeleting] = useState<DocTemplate | null>(null);
  const [generateModal, setGenerateModal] = useState<DocTemplate | null>(null);
  const [genEmployeeId, setGenEmployeeId] = useState('');
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const r = getActiveRole() as HrmsRole | null;
    setRole(r);
    fetchCurrentEmployee().then(e => { if (e) setCurrentEmployee(e as { id: string }); });
    api.get<{ data: typeof employees }>('/api/hrms/employees', { limit: '200' }).then(res => setEmployees(res.data ?? [])).catch(() => {});
  }, []);

  const canManage = role ? hasHrmsPermission(role, 'MANAGE_DOCUMENT_TEMPLATES') : false;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { ...(filterType && { type: filterType }) };
      const res = await api.get<{ data: DocTemplate[] }>('/api/hrms/doc-templates', params);
      setItems(res.data ?? []);
    } catch { toastError('Failed to load templates'); }
    finally { setLoading(false); }
  }, [filterType]);

  useEffect(() => { if (role) load(); }, [load, role]);

  function openCreate() { setEditing(null); setForm(BLANK); setModal(true); }
  function openEdit(t: DocTemplate) {
    setEditing(t);
    setForm({ name: t.name, type: t.type, description: t.description ?? '', content: t.content, isActive: t.isActive });
    setModal(true);
  }

  async function save() {
    if (!form.name.trim() || !form.content.trim()) return toastError('Name and content are required');
    if (!editing && !currentEmployee) return toastError('Could not resolve your profile');
    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/api/hrms/doc-templates/${editing.id}`, { name: form.name, type: form.type, description: form.description, content: form.content, isActive: form.isActive });
        toastSuccess('Template updated');
      } else {
        await api.post('/api/hrms/doc-templates', { name: form.name, type: form.type, description: form.description, content: form.content, createdById: currentEmployee!.id });
        toastSuccess('Template created');
      }
      setModal(false); load();
    } catch { toastError('Failed to save template'); }
    finally { setSaving(false); }
  }

  async function doDelete() {
    if (!deleting) return;
    try { await api.delete(`/api/hrms/doc-templates/${deleting.id}`); toastSuccess('Deleted'); setDeleting(null); load(); }
    catch { toastError('Failed to delete'); }
  }

  async function generate() {
    if (!generateModal || !genEmployeeId) return toastError('Select an employee');
    try {
      await api.post('/api/hrms/doc-templates', { action: 'send', templateId: generateModal.id, employeeId: genEmployeeId, title: generateModal.name });
      toastSuccess('Document sent successfully');
      setGenerateModal(null); setGenEmployeeId('');
    } catch { toastError('Failed to send document'); }
  }

  const [query, setQuery] = useState('');
  const active = items.filter(i => i.isActive).length;
  const sentCount = items.reduce((s, i) => s + (i._count?.signatureRequests ?? 0), 0);
  const filteredItems = useMemo(() => {
    let list = filterType ? items.filter(i => i.type === filterType) : items;
    if (query.trim()) { const q = query.toLowerCase(); list = list.filter(i => i.name.toLowerCase().includes(q) || (i.description ?? '').toLowerCase().includes(q)); }
    return list;
  }, [items, filterType, query]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('docTemplates.eyebrow')}
        title={t('docTemplates.title')}
        description={t('docTemplates.description')}
        icon={FileText}
        accent="sky"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Documents' }, { label: 'Templates' }]}
        actions={canManage ? <Button variant="primary" icon={Plus} onClick={openCreate}>New Template</Button> : undefined}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total Templates" value={items.length} icon={FileText} accent="sky" />
        <StatCard label="Active" value={active} icon={FileText} accent="emerald" />
        <StatCard label="Inactive" value={items.length - active} icon={Edit2} accent="stone" />
        <StatCard label="Sent Documents" value={sentCount} icon={Send} accent="amber" />
      </div>

      <SectionCard padding="sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 mb-4">
          <Toolbar query={query} onQueryChange={setQuery} placeholder="Search templates…" />
          <div className="flex gap-1.5 flex-wrap shrink-0">
            {(['', ...Object.keys(TYPE_CONFIG)] as string[]).map(c => (
              <button key={c} onClick={() => setFilterType(c)}
                className={cx('px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap', filterType === c ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300 hover:text-brand-600')}>
                {c ? TYPE_CONFIG[c]?.label : 'All'}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}</div>
        ) : filteredItems.length === 0 ? (
          <EmptyState icon={FileText} title="No templates" description={canManage ? 'Create the first document template' : 'No templates available'} />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map(tmpl => {
              const cfg = TYPE_CONFIG[tmpl.type] ?? TYPE_CONFIG.OTHER;
              const vars: string[] = tmpl.variables ? (() => { try { return JSON.parse(tmpl.variables!); } catch { return []; } })() : [];
              return (
                <div key={tmpl.id} className={cx('rounded-2xl border bg-white/80 backdrop-blur-sm p-5 flex flex-col gap-3 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200', tmpl.isActive ? 'border-stone-200/60' : 'border-stone-100 opacity-60')}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-stone-900 leading-snug">{tmpl.name}</p>
                      {tmpl.description && <p className="text-xs text-stone-500 mt-0.5 line-clamp-2">{tmpl.description}</p>}
                    </div>
                    <Pill tone={cfg.tone}>{cfg.label}</Pill>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap text-xs text-stone-500">
                    <span>{tmpl._count?.signatureRequests ?? 0} sent</span>
                    {vars.length > 0 && <><span>·</span><span>{vars.length} variables</span></>}
                  </div>
                  {vars.length > 0 && (
                    <div className="flex gap-1 flex-wrap">
                      {vars.slice(0, 4).map(v => <code key={v} className="text-[10px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-mono">{`{{${v}}}`}</code>)}
                      {vars.length > 4 && <span className="text-[10px] text-stone-400">+{vars.length - 4} more</span>}
                    </div>
                  )}
                  <div className="flex items-center gap-2 mt-auto pt-2 border-t border-stone-100">
                    {canManage && (
                      <Button size="sm" variant="secondary" onClick={() => { setGenerateModal(tmpl); setGenEmployeeId(''); }}>
                        <Send className="w-3 h-3 mr-1" />Generate
                      </Button>
                    )}
                    {canManage && (
                      <div className="flex items-center gap-1 ml-auto">
                        <button onClick={() => openEdit(tmpl)} className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-all"><Edit2 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => setDeleting(tmpl)} className="p-1.5 rounded-lg text-stone-400 hover:text-rose-500 hover:bg-rose-50 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      {/* Create/Edit Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Template' : 'New Document Template'} size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Template Name" required><input className={inputClass} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Offer Letter - Engineering" /></Field>
            <Field label="Type" required>
              <SearchableSelect
                value={form.type}
                onChange={v => setForm(f => ({ ...f, type: v }))}
                options={Object.entries(TYPE_CONFIG).map(([k, v]) => ({ key: k, label: v.label }))}
                getKey={o => o.key} getLabel={o => o.label} getSearchText={o => o.label}
                placeholder="Select type…"
              />
            </Field>
          </div>
          <Field label="Description"><input className={inputClass} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Brief description..." /></Field>
          <Field label="Content" required>
            <textarea className={cx(inputClass, 'min-h-[160px] resize-y font-mono text-xs')} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} placeholder="Template content. Use {{variable_name}} for dynamic values e.g. {{employee_name}}, {{joining_date}}" />
          </Field>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} className="rounded" />
              <span className="text-sm text-stone-700">Active</span>
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={save} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}{editing ? 'Update' : 'Create Template'}</Button>
          </div>
        </div>
      </Modal>

      {/* Generate Modal */}
      <Modal open={!!generateModal} onClose={() => setGenerateModal(null)} title={`Generate — ${generateModal?.name}`} size="sm">
        <div className="space-y-4">
          <p className="text-sm text-stone-600">Select an employee to generate this document for. Variables will be filled automatically from their profile.</p>
          <Field label="Employee" required>
            <SearchableSelect
              value={genEmployeeId}
              onChange={setGenEmployeeId}
              options={employees}
              getKey={e => e.id}
              getLabel={e => `${e.firstName} ${e.lastName} · ${e.employeeCode}`}
              getSearchText={e => `${e.firstName} ${e.lastName} ${e.employeeCode}`}
              placeholder="Search employee…"
            />
          </Field>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setGenerateModal(null)}>Cancel</Button>
            <Button variant="primary" onClick={generate}><Send className="w-4 h-4 mr-1" />Generate Document</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={doDelete} title="Delete Template" description={`Delete "${deleting?.name}"? All generated instances will be preserved.`} confirmLabel="Delete" destructive />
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
