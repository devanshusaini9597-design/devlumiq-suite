'use client';

/**
 * Workflows — wired to /api/hrms/settings/workflows.
 * Workflows are stored as JSON in CompanySettings.workflowsJson.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings, Plus, CheckCircle2, Clock, ArrowRight, FileCheck, AlertTriangle,
  Edit3, Trash2, Play, Pause, GitBranch, RefreshCw, Lock, Save,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Toolbar, Pill, Button, EmptyState, Skeleton,
  Modal, Field, inputClass, ConfirmDialog, Combobox, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, toastError, toastSuccess } from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

type WorkflowStatus = 'Active' | 'Paused' | 'Draft';
type TriggerType = 'manual' | 'auto' | 'scheduled';
type ModuleType = 'Leave' | 'Payroll' | 'Recruitment' | 'Expenses' | 'Attendance';

interface WorkflowStep {
  id: string;
  name: string;
  type: 'approval' | 'notification' | 'action' | 'condition';
  assignee?: string;
}

interface Workflow {
  id: string;
  name: string;
  description: string;
  module: ModuleType;
  status: WorkflowStatus;
  trigger: TriggerType;
  steps: WorkflowStep[];
  lastRun?: string | null;
  createdAt: string;
  updatedAt?: string;
}

interface WorkflowsStats {
  total: number;
  active: number;
  paused: number;
  draft: number;
  modules: number;
  autoTriggered: number;
  scheduled: number;
}

const MODULE_COLORS: Record<ModuleType, { bg: string; text: string }> = {
  Leave:       { bg: 'bg-amber-100', text: 'text-amber-700' },
  Payroll:     { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  Recruitment: { bg: 'bg-violet-100', text: 'text-violet-700' },
  Expenses:    { bg: 'bg-rose-100', text: 'text-rose-700' },
  Attendance:  { bg: 'bg-sky-100', text: 'text-sky-700' },
};

const STATUS_TONE: Record<WorkflowStatus, PillTone> = {
  Active: 'emerald',
  Paused: 'amber',
  Draft: 'stone',
};

const STATUS_ICON: Record<WorkflowStatus, typeof Play> = {
  Active: Play,
  Paused: Pause,
  Draft: Edit3,
};

const STEP_ICONS: Record<WorkflowStep['type'], typeof FileCheck> = {
  approval: FileCheck,
  notification: AlertTriangle,
  action: Play,
  condition: GitBranch,
};

const MODULE_FILTERS: Array<'All' | ModuleType> = ['All', 'Leave', 'Payroll', 'Recruitment', 'Expenses', 'Attendance'];
const STATUS_FILTERS: Array<'All' | WorkflowStatus> = ['All', 'Active', 'Paused', 'Draft'];

interface FormState {
  name: string;
  description: string;
  module: ModuleType;
  status: WorkflowStatus;
  trigger: TriggerType;
  stepsText: string;
}

const blankForm = (): FormState => ({
  name: '',
  description: '',
  module: 'Leave',
  status: 'Draft',
  trigger: 'manual',
  stepsText: 'Manager Review (approval, Reporting Manager)\nHR Verification (approval, HR Team)\nNotify Employee (notification)',
});

function parseStepsText(text: string): WorkflowStep[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, i) => {
      const m = line.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      let name = line;
      let type: WorkflowStep['type'] = 'action';
      let assignee: string | undefined;
      if (m) {
        name = m[1].trim();
        const parts = m[2].split(',').map((p) => p.trim());
        const t = parts[0]?.toLowerCase();
        if (t === 'approval' || t === 'notification' || t === 'action' || t === 'condition') {
          type = t;
        }
        assignee = parts[1] || undefined;
      }
      return { id: `s${i + 1}`, name, type, assignee };
    });
}

function stringifySteps(steps: WorkflowStep[]): string {
  return steps
    .map((s) => `${s.name} (${s.type}${s.assignee ? `, ${s.assignee}` : ''})`)
    .join('\n');
}

export default function WorkflowsPage() {
  const { t } = useLocale();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [stats, setStats] = useState<WorkflowsStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState<'All' | ModuleType>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | WorkflowStatus>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Workflow | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Workflow | null>(null);
  const [activeRole, setActiveRole] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const canEdit = useMemo(
    () => activeRole === 'SUPER_ADMIN' || activeRole === 'HR_ADMIN',
    [activeRole],
  );

  useEffect(() => { setActiveRole(getActiveRole()); }, []);

  const fetchWorkflows = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await api.get<{ data: Workflow[]; stats: WorkflowsStats }>('/api/hrms/settings/workflows');
      setWorkflows(res.data ?? []);
      setStats(res.stats ?? null);
    } catch (e) {
      const msg = (e as Error).message || 'Failed to load workflows';
      setError(msg);
      toastError('Workflows', msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchWorkflows(); }, [fetchWorkflows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workflows.filter((w) => {
      if (moduleFilter !== 'All' && w.module !== moduleFilter) return false;
      if (statusFilter !== 'All' && w.status !== statusFilter) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q)
      );
    });
  }, [workflows, query, moduleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  useEffect(() => { setPage(1); }, [query, moduleFilter, statusFilter, pageSize]);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);
  const paginated = useMemo(() => filtered.slice((page - 1) * pageSize, page * pageSize), [filtered, page, pageSize]);

  const handleCreate = async (form: FormState) => {
    try {
      const steps = parseStepsText(form.stepsText);
      await api.post('/api/hrms/settings/workflows', {
        name: form.name,
        description: form.description,
        module: form.module,
        status: form.status,
        trigger: form.trigger,
        steps,
      });
      toastSuccess('Workflow created', form.name);
      setCreating(false);
      fetchWorkflows();
    } catch (e) {
      toastError('Create failed', (e as Error).message);
    }
  };

  const handleUpdate = async (form: FormState) => {
    if (!editing) return;
    try {
      const steps = parseStepsText(form.stepsText);
      await api.patch('/api/hrms/settings/workflows', {
        id: editing.id,
        name: form.name,
        description: form.description,
        module: form.module,
        status: form.status,
        trigger: form.trigger,
        steps,
      });
      toastSuccess('Workflow updated', form.name);
      setEditing(null);
      fetchWorkflows();
    } catch (e) {
      toastError('Update failed', (e as Error).message);
    }
  };

  const toggleStatus = async (w: Workflow) => {
    if (!canEdit) {
      toastError('Permission denied', 'Only HR Admin / Super Admin can change workflow status.');
      return;
    }
    const nextStatus: WorkflowStatus = w.status === 'Active' ? 'Paused' : 'Active';
    try {
      await api.patch('/api/hrms/settings/workflows', { id: w.id, status: nextStatus });
      toastSuccess('Status changed', `${w.name} → ${nextStatus}`);
      fetchWorkflows();
    } catch (e) {
      toastError('Update failed', (e as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(`/api/hrms/settings/workflows?id=${encodeURIComponent(deleting.id)}`);
      toastSuccess('Workflow deleted', deleting.name);
      setDeleting(null);
      fetchWorkflows();
    } catch (e) {
      toastError('Delete failed', (e as Error).message);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
        <div className="text-sm text-amber-800">
          <span className="font-semibold">Workflow Designer — Beta.</span>{' '}
          You can build and save workflow definitions here. Automated execution (triggers, scheduled runs, auto-approvals) ships in v2. Existing workflows are stored and will activate when the engine is live.
        </div>
      </div>
      <PageHeader
        eyebrow={t('settingsWorkflows.eyebrow')}
        title={t('settingsWorkflows.title')}
        description={t('settingsWorkflows.description')}
        icon={Settings}
        accent="sky"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Settings', href: '/hrms/settings' },
          { label: 'Workflows' },
        ]}
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={fetchWorkflows} disabled={refreshing}>
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </Button>
            {canEdit ? (
              <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
                Create workflow
              </Button>
            ) : (
              <Pill tone="stone" icon={Lock}>Read-only</Pill>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Active" value={stats?.active ?? 0} icon={Play} accent="emerald" hint="Running now" />
        <StatCard label="Auto-triggered" value={stats?.autoTriggered ?? 0} icon={Clock} accent="sky" hint="Event based" />
        <StatCard label="Scheduled" value={stats?.scheduled ?? 0} icon={Settings} accent="violet" hint="Time based" />
        <StatCard label="Total" value={stats?.total ?? 0} icon={CheckCircle2} accent="brand" hint="All workflows" />
      </div>

      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder="Search workflows by name or description…" />
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap gap-1.5 overflow-x-auto -mx-1 px-1 pb-1 scrollbar-thin scrollbar-thumb-sky-300 scrollbar-track-transparent">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 self-center mr-1">Module</span>
            {MODULE_FILTERS.map((m) => (
              <button
                key={m}
                onClick={() => setModuleFilter(m)}
                className={cx(
                  'inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-full border transition-all whitespace-nowrap',
                  moduleFilter === m
                    ? 'bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-500/20'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-sky-300 hover:text-stone-800',
                )}
              >{m}</button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5 overflow-x-auto -mx-1 px-1 pb-1 scrollbar-thin scrollbar-thumb-sky-300 scrollbar-track-transparent">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 self-center mr-1">Status</span>
            {STATUS_FILTERS.map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cx(
                  'inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-full border transition-all whitespace-nowrap',
                  statusFilter === s
                    ? 'bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-500/20'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-sky-300 hover:text-stone-800',
                )}
              >{s === 'All' ? 'All statuses' : s}</button>
            ))}
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title={`${filtered.length} workflow${filtered.length === 1 ? '' : 's'}`}
        description={loading ? 'Loading…' : `Page ${page} of ${totalPages} · ${pageSize} per page`}
        padding="none"
        actions={
          <div className="flex items-center gap-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 hidden sm:block">Per page</label>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-2 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none transition cursor-pointer"
            >
              {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        }
      >
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
          </div>
        ) : error ? (
          <EmptyState
            icon={AlertTriangle}
            title="Couldn’t load workflows"
            description={error}
            action={<Button variant="primary" onClick={fetchWorkflows}>Retry</Button>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Settings}
            title="No workflows found"
            description={canEdit ? 'Create one to get started.' : 'Try adjusting your filters.'}
          />
        ) : (
          <div className="divide-y divide-stone-100">
            <AnimatePresence>
              {paginated.map((w, i) => {
                const moduleConfig = MODULE_COLORS[w.module];
                const StatusIcon = STATUS_ICON[w.status];
                const isExpanded = expandedId === w.id;
                return (
                  <motion.div
                    key={w.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: Math.min(i * 0.03, 0.3) }}
                    className="hover:bg-stone-50/70 transition-colors"
                  >
                    <div
                      className="p-4 sm:p-5 cursor-pointer"
                      onClick={() => setExpandedId(isExpanded ? null : w.id)}
                    >
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="flex items-start gap-4 min-w-0 flex-1">
                          <div className={cx(
                            'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                            moduleConfig.bg,
                          )}>
                            <Settings className={cx('w-5 h-5', moduleConfig.text)} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-stone-900">{w.name}</h3>
                              <span className={cx(
                                'px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider',
                                moduleConfig.bg, moduleConfig.text,
                              )}>{w.module}</span>
                              <Pill tone={STATUS_TONE[w.status]} icon={StatusIcon}>{w.status}</Pill>
                            </div>
                            <p className="text-sm text-stone-500 mt-1">{w.description}</p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-stone-400 flex-wrap">
                              <span className="flex items-center gap-1">
                                <GitBranch className="w-3.5 h-3.5" />
                                {w.steps.length} steps
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {w.trigger === 'auto' ? 'Auto-triggered' : w.trigger === 'scheduled' ? 'Scheduled' : 'Manual'}
                              </span>
                              {w.updatedAt && (
                                <span className="flex items-center gap-1">
                                  Updated {new Date(w.updatedAt).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => { e.stopPropagation(); toggleStatus(w); }}
                            disabled={!canEdit}
                            className="p-2 text-stone-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
                            title={w.status === 'Active' ? 'Pause' : 'Activate'}
                          >{w.status === 'Active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}</button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setEditing(w); }}
                            disabled={!canEdit}
                            className="p-2 text-stone-400 hover:text-stone-600 hover:bg-stone-100 rounded-lg transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
                            title="Edit"
                          ><Edit3 className="w-4 h-4" /></button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setDeleting(w); }}
                            disabled={!canEdit}
                            className="p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
                            title="Delete"
                          ><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="pt-4 mt-4 border-t border-stone-100">
                              <p className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-3">Workflow steps</p>
                              <div className="flex flex-col gap-3">
                                {w.steps.map((step, idx) => {
                                  const StepIcon = STEP_ICONS[step.type];
                                  return (
                                    <div key={step.id} className="flex items-center gap-3 flex-wrap">
                                      <div className="flex items-center gap-2 flex-1 min-w-0">
                                        <div className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center flex-shrink-0">
                                          <StepIcon className="w-4 h-4 text-stone-500" />
                                        </div>
                                        <div className="min-w-0">
                                          <p className="text-sm font-medium text-stone-900 truncate">{step.name}</p>
                                          {step.assignee && (
                                            <p className="text-xs text-stone-500 truncate">Assigned to: {step.assignee}</p>
                                          )}
                                        </div>
                                      </div>
                                      {idx < w.steps.length - 1 && (
                                        <ArrowRight className="w-4 h-4 text-stone-300" />
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-t border-stone-100">
                <p className="text-xs text-stone-500 whitespace-nowrap">
                  Showing <span className="font-semibold text-stone-700">{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)}</span> of {filtered.length}
                </p>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" icon={ChevronsLeft} disabled={page === 1} onClick={() => setPage(1)} />
                  <Button variant="ghost" size="sm" icon={ChevronLeft} disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))} />
                  <div className="hidden sm:flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const start = Math.max(1, Math.min(page - 2, totalPages - 4));
                      return start + i;
                    }).map((pg) => (
                      <button
                        key={pg}
                        onClick={() => setPage(pg)}
                        className={cx(
                          'w-8 h-8 rounded-lg text-xs font-semibold transition-all',
                          pg === page
                            ? 'bg-sky-600 text-white shadow-sm shadow-sky-500/20'
                            : 'text-stone-600 hover:bg-stone-100',
                        )}
                      >{pg}</button>
                    ))}
                  </div>
                  <span className="sm:hidden text-xs font-semibold text-stone-700 px-2">{page}/{totalPages}</span>
                  <Button variant="ghost" size="sm" icon={ChevronRight} disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} />
                  <Button variant="ghost" size="sm" icon={ChevronsRight} disabled={page >= totalPages} onClick={() => setPage(totalPages)} />
                </div>
              </div>
            )}
          </div>
        )}
      </SectionCard>

      <WorkflowFormModal
        open={creating}
        title="Create workflow"
        initial={blankForm()}
        onClose={() => setCreating(false)}
        onSubmit={handleCreate}
        submitLabel="Create"
      />
      <WorkflowFormModal
        open={!!editing}
        title="Edit workflow"
        initial={editing ? {
          name: editing.name,
          description: editing.description,
          module: editing.module,
          status: editing.status,
          trigger: editing.trigger,
          stepsText: stringifySteps(editing.steps),
        } : blankForm()}
        onClose={() => setEditing(null)}
        onSubmit={handleUpdate}
        submitLabel="Save changes"
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title={`Delete "${deleting?.name ?? ''}"?`}
        description="This workflow definition will be removed. In-flight runs are not affected."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

function WorkflowFormModal({
  open, title, initial, onClose, onSubmit, submitLabel,
}: {
  open: boolean;
  title: string;
  initial: FormState;
  onClose: () => void;
  onSubmit: (form: FormState) => void;
  submitLabel: string;
}) {
  const [form, setForm] = useState<FormState>(initial);
  useEffect(() => { if (open) setForm(initial); }, [open, initial]);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description="Define the steps and trigger for this approval/automation flow."
      icon={Settings}
      accent="sky"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            icon={Save}
            onClick={() => {
              if (!form.name.trim()) {
                toastError('Validation', 'Workflow name is required.');
                return;
              }
              onSubmit(form);
            }}
          >{submitLabel}</Button>
        </>
      }
    >
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Name" required>
          <input className={inputClass} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Leave Approval" />
        </Field>
        <Field label="Module" required>
          <Combobox
            value={form.module}
            onChange={(v) => set('module', v as ModuleType)}
            options={(['Leave', 'Payroll', 'Recruitment', 'Expenses', 'Attendance'] as ModuleType[]).map((m) => ({ value: m, label: m }))}
            placeholder="Select module…"
          />
        </Field>
        <Field label="Status">
          <Combobox
            value={form.status}
            onChange={(v) => set('status', v as WorkflowStatus)}
            options={[
              { value: 'Draft', label: 'Draft' },
              { value: 'Active', label: 'Active' },
              { value: 'Paused', label: 'Paused' },
            ]}
            placeholder="Select status…"
          />
        </Field>
        <Field label="Trigger">
          <Combobox
            value={form.trigger}
            onChange={(v) => set('trigger', v as TriggerType)}
            options={[
              { value: 'manual', label: 'Manual' },
              { value: 'auto', label: 'Auto (event-based)' },
              { value: 'scheduled', label: 'Scheduled' },
            ]}
            placeholder="Select trigger…"
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description">
            <input className={inputClass} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Short summary of what this workflow does" />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field
            label="Steps"
            hint="One per line. Format: Step name (type, assignee). type ∈ approval | notification | action | condition"
          >
            <textarea
              className={cx(inputClass, 'min-h-[140px] font-mono text-xs')}
              value={form.stepsText}
              onChange={(e) => set('stepsText', e.target.value)}
            />
          </Field>
        </div>
      </div>
    </Modal>
  );
}
