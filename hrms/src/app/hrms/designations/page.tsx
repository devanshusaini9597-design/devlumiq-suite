'use client';

/**
 * Designations — backend-wired titles and bands grouped by department.
 * Uses /api/hrms/designations + /api/hrms/lookups (PostgreSQL).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, Plus, BadgeCheck, Edit2, Trash2, Loader2 } from 'lucide-react';
import { PageHeader, SectionCard, Toolbar, Pill, Button, EmptyState, Modal, Field, inputClass, ConfirmDialog, Combobox, cx, type PillTone } from '@/components/hrms/ui';
import { ChipRow, chipClass } from '@/components/hrms/ChipRow';
import { HrmsRole } from '@/lib/hrms-db';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import { api, emitAudit, toastError, toastSuccess, type ApiListResponse } from '@/lib/hrms-api';
import { useDebounce } from '@/hooks/useDebounce';
import { useLocale } from '@/components/providers/LocaleProvider';

interface Department { id: string; name: string; code: string; location: string | null; }
interface Designation {
  id: string;
  title: string;
  code: string;
  level: number;
  description: string | null;
  departmentId: string;
  department?: { id: string; name: string; code: string };
  _count?: { employees: number };
  createdAt: string;
  updatedAt: string;
}

type Band = 'Junior' | 'Mid' | 'Senior' | 'Lead' | 'Manager' | 'Director';
function bandFromLevel(level: number): Band {
  if (level <= 1) return 'Junior';
  if (level === 2) return 'Mid';
  if (level === 3) return 'Senior';
  if (level === 4) return 'Lead';
  if (level === 5) return 'Manager';
  return 'Director';
}

const LEVEL_TONE: Record<Band, PillTone> = {
  Junior:   'sky',
  Mid:      'brand',
  Senior:   'violet',
  Lead:     'amber',
  Manager:  'emerald',
  Director: 'rose',
};

interface Draft { title: string; code: string; departmentId: string; level: number; description: string; }
const EMPTY: Draft = { title: '', code: '', departmentId: '', level: 2, description: '' };

export default function DesignationsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  const [deptId, setDeptId] = useState<'all' | string>('all');
  const [items, setItems] = useState<Designation[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Designation | null>(null);
  const [deleting, setDeleting] = useState<Designation | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setRole((localStorage.getItem('workflow-active-role') as HrmsRole | null) ?? null);
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [list, lookups] = await Promise.all([
        api.get<ApiListResponse<Designation>>('/api/hrms/designations', {
          page: 1,
          limit: 500,
          search: debouncedQuery || undefined,
          departmentId: deptId === 'all' ? undefined : deptId,
        }),
        api.get<{ data: { departments: Department[] } }>('/api/hrms/lookups'),
      ]);
      setItems(list.data);
      setDepartments(lookups.data.departments);
    } catch (err) {
      toastError(t('designations.toast.loadFailed'), (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, deptId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Auto-scroll to results when search or filter changes
  useEffect(() => {
    if ((debouncedQuery || deptId !== 'all') && resultsRef.current && items.length > 0) {
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [debouncedQuery, deptId, items.length]);

  const canCreate = hasHrmsPermission(role, 'CREATE_DESIGNATION');
  const canEdit   = hasHrmsPermission(role, 'EDIT_DESIGNATION');
  const canDelete = hasHrmsPermission(role, 'DELETE_DESIGNATION');

  const grouped = useMemo(() => {
    const map = new Map<string, Designation[]>();
    items.forEach((r) => {
      const k = r.departmentId;
      map.set(k, [...(map.get(k) ?? []), r]);
    });
    return Array.from(map.entries());
  }, [items]);

  const totalRoles = items.reduce((a, r) => a + (r._count?.employees ?? 0), 0);

  const openCreate = () => {
    setDraft({ ...EMPTY, departmentId: departments[0]?.id ?? '' });
    setCreating(true);
  };
  const openEdit = (d: Designation) => {
    setDraft({
      title: d.title,
      code: d.code,
      departmentId: d.departmentId,
      level: d.level,
      description: d.description ?? '',
    });
    setEditing(d);
  };

  async function submit() {
    if (!draft.title.trim() || !draft.code.trim() || !draft.departmentId) {
      toastError(t('designations.toast.requiredFields'));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: draft.title.trim(),
        code: draft.code.trim().toUpperCase(),
        level: Number(draft.level) || 1,
        description: draft.description.trim() || null,
        departmentId: draft.departmentId,
      };
      if (editing) {
        await api.put(`/api/hrms/designations/${editing.id}`, payload);
        toastSuccess(t('designations.toast.updated'), payload.title);
        emitAudit({ action: 'UPDATE', module: 'Designations', entityType: 'Designation', entityId: editing.id, description: `Updated designation ${payload.title}` });
        setEditing(null);
      } else {
        await api.post(`/api/hrms/designations`, payload);
        toastSuccess(t('designations.toast.created'), payload.title);
        emitAudit({ action: 'CREATE', module: 'Designations', entityType: 'Designation', description: `Created designation ${payload.title}` });
        setCreating(false);
      }
      setDraft(EMPTY);
      await fetchAll();
    } catch (err) {
      toastError(editing ? t('employees.toast.updateFailed') : t('employees.toast.createFailed'), (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/designations/${deleting.id}`);
      toastSuccess(t('designations.toast.deleted'), deleting.title);
      emitAudit({ action: 'DELETE', module: 'Designations', entityType: 'Designation', entityId: deleting.id, description: `Deleted designation ${deleting.title}` });
      setDeleting(null);
      await fetchAll();
    } catch (err) {
      toastError(t('employees.toast.permanentDeleteFailed'), (err as Error).message);
    }
  }

  function findDepartment(id: string) {
    return departments.find((d) => d.id === id);
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('employees.eyebrow')}
        title={t('designations.title')}
        description={t('designations.description')}
        icon={Award}
        accent="violet"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: t('nav.people') }, { label: t('designations.title') }]}
        actions={canCreate ? <Button variant="primary" icon={Plus} onClick={openCreate}>{t('designations.addDesignation')}</Button> : undefined}
        stats={[
          { label: t('designations.stats.uniqueTitles'), value: items.length },
          { label: t('designations.stats.totalRoles'),   value: totalRoles },
          { label: t('departments.stats.departments'),   value: departments.length },
          { label: t('designations.stats.managerPlusRoles'),value: items.filter((d) => d.level >= 4).reduce((a,d)=>a+(d._count?.employees ?? 0),0) },
        ]}
      />

      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder={t('designations.searchPlaceholder')}>
          <ChipRow className="sm:max-w-[60%]">
            <button onClick={() => setDeptId('all')} className={chipClass(deptId === 'all')}>{t('employees.statusAll')}</button>
            {departments.map((d) => (
              <button key={d.id} onClick={() => setDeptId(d.id)} className={chipClass(deptId === d.id)}>{d.name}</button>
            ))}
          </ChipRow>
        </Toolbar>
      </SectionCard>

      <div ref={resultsRef}>
        {loading ? (
          <SectionCard><EmptyState icon={Award} title={t('designations.loading')} /></SectionCard>
        ) : grouped.length === 0 ? (
          <SectionCard>
            <EmptyState
              icon={Award}
              title={t('designations.noneFound')}
              description={t('designations.tryDifferentOrAdd')}
              action={canCreate ? <Button variant="primary" icon={Plus} onClick={openCreate}>{t('designations.addDesignation')}</Button> : undefined}
            />
          </SectionCard>
        ) : (
          <div className="space-y-5">
          {grouped.map(([dId, list]) => {
            const dept = findDepartment(dId);
            const totalForDept = list.reduce((a, i) => a + (i._count?.employees ?? 0), 0);
            return (
              <SectionCard
                key={dId}
                title={dept?.name ?? t('designations.deptFallback')}
                description={t('designations.sectionDesc', { titles: String(list.length), roles: String(totalForDept) })}
              >
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <AnimatePresence>
                    {list.map((it, i) => {
                      const band = bandFromLevel(it.level);
                      const count = it._count?.employees ?? 0;
                      return (
                        <motion.div
                          key={it.id}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          transition={{ delay: i * 0.04, duration: 0.3 }}
                          className="group relative overflow-hidden rounded-xl border border-stone-200 bg-gradient-to-br from-white to-stone-50/60 p-4 hover:border-stone-300 hover:shadow-md hover:shadow-stone-200/30 hover:-translate-y-0.5 transition-all duration-300"
                        >
                          <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-0 group-hover:opacity-20 bg-gradient-to-br from-brand-400 to-teal-400 transition-opacity duration-500" />
                          <div className="relative">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="font-bold text-stone-900 truncate group-hover:text-brand-700 transition-colors">{it.title}</h3>
                                <p className="text-[11px] text-stone-500 mt-0.5 font-mono">{it.code}</p>
                              </div>
                              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                {canEdit && (
                                  <button onClick={() => openEdit(it)} className="p-1.5 rounded-md text-stone-400 hover:text-emerald-700 hover:bg-emerald-50" title={t('employees.action.edit')}>
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {canDelete && (
                                  <button onClick={() => setDeleting(it)} className="p-1.5 rounded-md text-stone-400 hover:text-rose-700 hover:bg-rose-50" title={t('employees.action.delete')}>
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <BadgeCheck className="w-5 h-5 text-stone-300 group-hover:text-brand-400 transition-colors flex-shrink-0" />
                              </div>
                            </div>
                            <div className="mt-3 flex items-center gap-2 flex-wrap">
                              <Pill tone={LEVEL_TONE[band]}>{t(`designations.band.${band}`)} · L{it.level}</Pill>
                              <Pill tone="stone">{t('designations.activeCount', { count: String(count) })}</Pill>
                            </div>
                            {it.description && (
                              <p className="mt-2 text-[12px] text-stone-600 line-clamp-2">{it.description}</p>
                            )}
                            <div className="mt-3 pt-2 border-t border-stone-100">
                              <div className="h-1.5 rounded-full bg-stone-100 overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${Math.min((count / 20) * 100, 100)}%` }}
                                  transition={{ delay: 0.2 + i * 0.05, duration: 0.5, ease: 'easeOut' }}
                                  className={cx('h-full rounded-full',
                                    band === 'Junior' ? 'bg-sky-400' :
                                    band === 'Mid' ? 'bg-brand-400' :
                                    band === 'Senior' ? 'bg-violet-400' :
                                    band === 'Lead' ? 'bg-amber-400' :
                                    band === 'Manager' ? 'bg-emerald-400' :
                                    'bg-rose-400'
                                  )}
                                />
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </SectionCard>
            );
          })}
          </div>
        )}
      </div>

      <Modal
        open={creating || editing !== null}
        onClose={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }}
        title={editing ? t('designations.modal.editTitle') : t('designations.modal.addTitle')}
        description={editing ? t('designations.modal.editDesc') : t('designations.modal.addDesc')}
        icon={Award}
        accent="violet"
        size="md"
        footer={
          <>
            <Button variant="secondary" disabled={saving} onClick={() => { setCreating(false); setEditing(null); setDraft(EMPTY); }}>{t('common.cancel')}</Button>
            <Button variant="primary" onClick={submit} disabled={saving || !draft.title.trim() || !draft.code.trim() || !draft.departmentId}>
              {saving ? <span className="inline-flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {t('employees.saving')}</span> : (editing ? t('employees.saveChanges') : t('designations.saveDesignation'))}
            </Button>
          </>
        }
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('designations.field.title')} required>
            <input className={inputClass} placeholder={t('designations.field.titlePlaceholder')} value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </Field>
          <Field label={t('departments.field.code')} required hint={t('designations.field.codeHint')}>
            <input className={inputClass} maxLength={20} placeholder="ENG-SSE" value={draft.code}
              onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })} />
          </Field>
          <Field label={t('employees.field.department')} required>
            <Combobox
              value={draft.departmentId}
              onChange={(v) => setDraft({ ...draft, departmentId: v })}
              options={[
                { value: '', label: t('employees.placeholder.selectDepartment') },
                ...departments.map((d) => ({ value: d.id, label: d.name, description: d.code })),
              ]}
              placeholder={t('designations.placeholder.searchDept')}
            />
          </Field>
          <Field label={t('designations.field.level')} hint={t('designations.field.levelHint')}>
            <select className={inputClass} value={draft.level}
              onChange={(e) => setDraft({ ...draft, level: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6].map((l) => (
                <option key={l} value={l}>L{l} · {t(`designations.band.${bandFromLevel(l)}`)}</option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label={t('departments.field.description')}>
              <textarea rows={3} className={cx(inputClass, 'resize-none')}
                placeholder={t('designations.field.descPlaceholder')}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </Field>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={t('designations.delete.title', { name: deleting?.title ?? t('designations.delete.fallback') })}
        description={t('designations.delete.desc')}
        confirmLabel={t('employees.action.delete')}
        destructive
      />
    </div>
  );
}
