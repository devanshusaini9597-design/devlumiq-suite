'use client';

/**
 * Departments — HRMS departments management wired to /api/hrms/departments.
 * Real CRUD via PostgreSQL.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Building2, Users, Plus, Edit2, Trash2, MapPin, Hash, Clock, Loader2, Layers, LayoutGrid, ChevronDown, ChevronRight, GitBranch } from 'lucide-react';
import {
  PageHeader, SectionCard, Toolbar, Pill, Button, Modal, Field, inputClass, ConfirmDialog, EmptyState, cx,
} from '@/components/hrms/ui';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { api, emitAudit, toastError, toastSuccess, type ApiListResponse } from '@/lib/hrms-api';
import { useDebounce } from '@/hooks/useDebounce';
import { useLocale } from '@/components/providers/LocaleProvider';

interface Department {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  location?: string | null;
  costCenter?: string | null;
  headId?: string | null;
  parentDepartmentId?: string | null;
  createdAt: string;
  updatedAt: string;
  head?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
    email: string;
  } | null;
  parentDepartment?: { id: string; name: string; code: string } | null;
  _count?: { employees: number; subDepartments: number; designations: number };
}

const TONES = [
  'from-brand-500 to-teal-600',
  'from-violet-500 to-fuchsia-600',
  'from-amber-500 to-orange-600',
  'from-emerald-500 to-green-600',
  'from-sky-500 to-indigo-600',
  'from-pink-500 to-rose-600',
];

function toneFor(id: string) {
  const n = Array.from(id).reduce((a, c) => a + c.charCodeAt(0), 0);
  return TONES[n % TONES.length];
}

interface Draft { name: string; code: string; description: string; location: string; costCenter: string; parentDepartmentId: string; }
const EMPTY: Draft = { name: '', code: '', description: '', location: '', costCenter: '', parentDepartmentId: '' };

type ViewMode = 'grid' | 'tree';

// ── Recursive tree node ───────────────────────────────────────────────────
type DeptWithChildren = Department & { children: DeptWithChildren[] };

function buildTree(items: Department[]): DeptWithChildren[] {
  const map = new Map<string, DeptWithChildren>();
  items.forEach(d => map.set(d.id, { ...d, children: [] }));
  const roots: DeptWithChildren[] = [];
  map.forEach(node => {
    if (node.parentDepartmentId && map.has(node.parentDepartmentId)) {
      map.get(node.parentDepartmentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

function DeptTreeNode({ node, depth = 0, onEdit, onDelete, canEdit, canDelete, toneFor }: {
  node: DeptWithChildren; depth?: number;
  onEdit: (d: Department) => void; onDelete: (d: Department) => void;
  canEdit: boolean; canDelete: boolean; toneFor: (id: string) => string;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(depth === 0);
  const hasChildren = node.children.length > 0;
  return (
    <div className={cx('border-l-2 pl-4', depth === 0 ? 'border-stone-200 pl-0 border-l-0' : 'border-stone-200 ml-4')}>
      <div className="group flex items-center gap-2.5 py-2.5 px-3 rounded-xl hover:bg-stone-50 transition-colors">
        <button
          onClick={() => setOpen(v => !v)}
          className={cx('w-5 h-5 flex items-center justify-center text-stone-400 shrink-0', !hasChildren && 'invisible')}
        >
          {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>
        <div className={cx('w-8 h-8 rounded-lg bg-gradient-to-br flex items-center justify-center text-white shadow-sm shrink-0', toneFor(node.id))}>
          <Building2 className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-stone-900 text-sm">{node.name}</span>
            <span className="text-[11px] text-stone-400 font-mono border border-stone-200 rounded px-1.5 py-0.5">{node.code}</span>
            {hasChildren && (
              <span className="text-[10px] text-violet-600 bg-violet-50 border border-violet-200 rounded px-1.5 py-0.5 font-semibold">
                {t('departments.subDeptCount', { count: String(node.children.length) })}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-0.5 text-[11px] text-stone-500">
            <span className="inline-flex items-center gap-1"><Users className="w-3 h-3" />{node._count?.employees ?? 0} {t('departments.members')}</span>
            {node.location && <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{node.location}</span>}
            {node.head && <span>{t('departments.head', { name: `${node.head.firstName} ${node.head.lastName}` })}</span>}
          </div>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          {canEdit && (
            <button onClick={() => onEdit(node)} className="p-1.5 text-stone-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors" title={t('employees.action.edit')}>
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          )}
          {canDelete && (
            <button onClick={() => onDelete(node)} className="p-1.5 text-stone-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors" title={t('employees.action.delete')}>
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      {open && hasChildren && (
        <div className="ml-4 border-l-2 border-stone-100 pl-2">
          {node.children.map(child => (
            <DeptTreeNode key={child.id} node={child} depth={depth + 1}
              onEdit={onEdit} onDelete={onDelete} canEdit={canEdit} canDelete={canDelete} toneFor={toneFor} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function DepartmentsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [items, setItems] = useState<Department[]>([]);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState<Department | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Department | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const r = (localStorage.getItem('workflow-active-role') as HrmsRole | null) ?? null;
    setRole(r);
  }, []);

  const fetchDepartments = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<ApiListResponse<Department>>('/api/hrms/departments', {
        page: 1,
        limit: 200,
        search: debouncedQuery || undefined,
        includeStats: true,
      });
      setItems(r.data);
    } catch (err) {
      toastError(t('departments.toast.loadFailed'), (err as Error).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery]);

  useEffect(() => { fetchDepartments(); }, [fetchDepartments]);

  // Auto-scroll to results when search changes
  useEffect(() => {
    if (debouncedQuery && resultsRef.current && items.length > 0) {
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [debouncedQuery, items.length]);

  const canCreate = hasHrmsPermission(role, 'CREATE_DEPARTMENT');
  const canEdit   = hasHrmsPermission(role, 'EDIT_DEPARTMENT');
  const canDelete = hasHrmsPermission(role, 'DELETE_DEPARTMENT');

  const rows = items;

  const openCreate = () => { setDraft(EMPTY); setCreating(true); };
  const openEdit = (d: Department) => {
    setDraft({
      name: d.name,
      code: d.code,
      description: d.description ?? '',
      location: d.location ?? '',
      costCenter: d.costCenter ?? '',
      parentDepartmentId: d.parentDepartmentId ?? '',
    });
    setEditing(d);
  };

  async function submit() {
    if (!draft.name.trim() || !draft.code.trim()) {
      toastError(t('departments.toast.nameCodeRequired'));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: draft.name.trim(),
        code: draft.code.trim().toUpperCase(),
        description: draft.description.trim() || null,
        location: draft.location.trim() || null,
        costCenter: draft.costCenter.trim() || null,
        parentDepartmentId: draft.parentDepartmentId || null,
      };
      if (editing) {
        await api.put(`/api/hrms/departments/${editing.id}`, payload);
        toastSuccess(t('departments.toast.updated'), payload.name);
        emitAudit({ action: 'UPDATE', module: 'Departments', entityType: 'Department', entityId: editing.id, description: `Updated department ${payload.name}` });
        setEditing(null);
      } else {
        await api.post(`/api/hrms/departments`, payload);
        toastSuccess(t('departments.toast.created'), payload.name);
        emitAudit({ action: 'CREATE', module: 'Departments', entityType: 'Department', description: `Created department ${payload.name}` });
        setCreating(false);
      }
      setDraft(EMPTY);
      await fetchDepartments();
    } catch (err) {
      toastError(editing ? t('employees.toast.updateFailed') : t('employees.toast.createFailed'), (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/departments/${deleting.id}`);
      toastSuccess(t('departments.toast.deleted'), deleting.name);
      emitAudit({ action: 'DELETE', module: 'Departments', entityType: 'Department', entityId: deleting.id, description: `Deleted department ${deleting.name}` });
      setDeleting(null);
      await fetchDepartments();
    } catch (err) {
      toastError(t('departments.toast.deleteFailed'), (err as Error).message);
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('employees.eyebrow')}
        title={t('departments.title')}
        description={t('departments.description')}
        icon={Building2}
        accent="brand"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('nav.people') }, { label: t('departments.title') }]}
        actions={canCreate ? <Button variant="primary" icon={Plus} onClick={openCreate}>{t('departments.addDepartment')}</Button> : undefined}
        stats={[
          { label: t('departments.stats.departments'), value: items.length },
          { label: t('departments.stats.locations'),   value: new Set(items.map((i) => i.location).filter(Boolean)).size },
          { label: t('departments.stats.employees'),   value: items.reduce((a, d) => a + (d._count?.employees ?? 0), 0) },
          { label: t('departments.stats.designations'),value: items.reduce((a, d) => a + (d._count?.designations ?? 0), 0) },
        ]}
      />

      <SectionCard padding="sm">
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <Toolbar query={query} onQueryChange={setQuery} placeholder={t('departments.searchPlaceholder')} />
          </div>
          <div className="flex border border-stone-200 rounded-xl overflow-hidden shrink-0">
            <button
              onClick={() => setViewMode('grid')}
              className={cx('flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors', viewMode === 'grid' ? 'bg-brand-600 text-white' : 'bg-white text-stone-600 hover:bg-stone-50')}
            >
              <LayoutGrid className="w-3.5 h-3.5" />{t('departments.viewCards')}
            </button>
            <button
              onClick={() => setViewMode('tree')}
              className={cx('flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors border-l border-stone-200', viewMode === 'tree' ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-stone-600 hover:bg-stone-50')}
            >
              <GitBranch className="w-3.5 h-3.5" />{t('departments.viewTree')}
            </button>
          </div>
        </div>
      </SectionCard>

      <div ref={resultsRef}>
        {loading ? (
          <SectionCard><EmptyState icon={Building2} title={t('departments.loading')} /></SectionCard>
        ) : rows.length === 0 ? (
          <SectionCard>
            <EmptyState
              icon={Building2}
              title={items.length === 0 ? t('departments.noneYet') : t('departments.noMatches')}
              description={items.length === 0 ? t('departments.createFirst') : t('departments.tryDifferentSearch')}
              action={canCreate && items.length === 0 ? <Button variant="primary" icon={Plus} onClick={openCreate}>{t('departments.addDepartment')}</Button> : undefined}
            />
          </SectionCard>
        ) : viewMode === 'tree' ? (
          <SectionCard padding="md">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-stone-100">
              <Layers className="w-4 h-4 text-brand-600" />
              <h3 className="font-semibold text-stone-800 text-sm">{t('departments.hierarchy')}</h3>
              <span className="text-xs text-stone-500 ml-auto">{t('departments.count', { count: String(items.length) })}</span>
            </div>
            <div className="space-y-1">
              {buildTree(rows).map(root => (
                <DeptTreeNode key={root.id} node={root}
                  onEdit={openEdit} onDelete={setDeleting}
                  canEdit={canEdit} canDelete={canDelete}
                  toneFor={toneFor}
                />
              ))}
            </div>
          </SectionCard>
        ) : (
          <motion.div layout className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {rows.map((d, i) => (
              <motion.article
                key={d.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: i * 0.04, duration: 0.35 }}
                className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm hover:shadow-lg hover:shadow-stone-200/50 hover:border-stone-300 hover:-translate-y-0.5 transition-all duration-300 p-5"
              >
                <div className={cx('absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl opacity-15 bg-gradient-to-br group-hover:opacity-30 transition-opacity duration-500', toneFor(d.id))} />
                <div className="relative">
                  <div className="flex items-start justify-between">
                    <div className={cx('w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center text-white shadow-md ring-4 ring-white', toneFor(d.id))}>
                      <Building2 className="w-6 h-6" />
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      {canEdit && (
                        <button onClick={() => openEdit(d)} className="p-2 text-stone-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors" title={t('employees.action.edit')}>
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button onClick={() => setDeleting(d)} className="p-2 text-stone-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors" title={t('employees.action.delete')}>
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="mt-3 font-bold text-stone-900 truncate group-hover:text-brand-700 transition-colors">{d.name}</h3>
                  <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                    <Pill tone="stone" icon={Hash}>{d.code}</Pill>
                    {d.location && <Pill tone="sky" icon={MapPin}>{d.location}</Pill>}
                    {(d._count?.subDepartments ?? 0) > 0 && (
                      <Pill tone="violet" icon={Layers}>{d._count!.subDepartments} {t('departments.sub')}</Pill>
                    )}
                  </div>
                  {d.parentDepartment && (
                    <p className="mt-2 text-[11px] text-stone-500 flex items-center gap-1">
                      <GitBranch className="w-3 h-3" /> {t('departments.under', { name: d.parentDepartment.name })}
                    </p>
                  )}
                  {d.description && (
                    <p className="mt-2 text-[12px] text-stone-600 leading-relaxed line-clamp-2">{d.description}</p>
                  )}
                  <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
                    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-stone-50 border border-stone-100">
                      <Users className="w-3.5 h-3.5" />
                      <span className="font-semibold text-stone-700">{d._count?.employees ?? 0}</span> {t('departments.members')}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {t('departments.updated', { date: d.updatedAt ? new Date(d.updatedAt).toLocaleDateString() : '—' })}
                    </span>
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Create / Edit modal */}
      <Modal
        open={creating || editing !== null}
        onClose={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }}
        title={editing ? t('departments.modal.editTitle') : t('departments.modal.addTitle')}
        description={editing ? t('departments.modal.editDesc') : t('departments.modal.addDesc')}
        icon={Building2}
        accent="brand"
        size="md"
        footer={
          <>
            <Button variant="secondary" disabled={saving} onClick={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }}>{t('common.cancel')}</Button>
            <Button variant="primary" onClick={submit} disabled={saving || !draft.name.trim() || !draft.code.trim()}>
              {saving ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('employees.saving')}</span> : (editing ? t('employees.saveChanges') : t('departments.addDepartment'))}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label={t('departments.field.name')} required>
              <input className={inputClass} placeholder={t('departments.placeholder.engineeringExample')} value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </Field>
            <Field label={t('departments.field.code')} required hint={t('departments.field.codeHint')}>
              <input className={inputClass} placeholder="ENG" maxLength={12} value={draft.code}
                onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })} />
            </Field>
            <Field label={t('departments.field.location')}>
              <input className={inputClass} placeholder="Bangalore" value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
            </Field>
            <Field label={t('departments.field.costCentre')}>
              <input className={inputClass} placeholder="CC-ENG-001" value={draft.costCenter}
                onChange={(e) => setDraft({ ...draft, costCenter: e.target.value })} />
            </Field>
          </div>
          <Field label={t('departments.field.description')}>
            <textarea rows={3} className={cx(inputClass, 'resize-none')} placeholder={t('departments.placeholder.descriptionHint')}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          </Field>
          <Field label={t('departments.field.parentDepartment')} hint={t('departments.field.parentDeptHint')}>
            <select
              className={inputClass}
              value={draft.parentDepartmentId}
              onChange={e => setDraft({ ...draft, parentDepartmentId: e.target.value })}
            >
              <option value="">{t('departments.placeholder.noneTopLevel')}</option>
              {items
                .filter(d => !editing || d.id !== editing.id)
                .map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                ))}
            </select>
          </Field>
        </div>
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={t('departments.delete.title', { name: deleting?.name ?? t('departments.delete.fallbackName') })}
        description={t('departments.delete.desc')}
        confirmLabel={t('employees.action.delete')}
        destructive
      />
    </div>
  );
}
