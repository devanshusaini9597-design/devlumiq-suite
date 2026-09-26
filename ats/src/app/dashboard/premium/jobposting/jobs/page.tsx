'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase, Plus, Eye, Users, FileText, Trash2, Pencil, Loader2,
  Pause, Play, Copy, Search, X, Globe, ListChecks,
} from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/ui/Toast';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import PremiumSelect from '@/components/ui/PremiumSelect';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import StatCard from '@/components/ui/StatCard';
import { useLocale } from '@/components/providers/LocaleProvider';

type JobRow = {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  status: string;
  postedAt: string;
  applications: number;
  views: number;
  salaryMin?: number | null;
  salaryMax?: number | null;
  currency?: string | null;
  description?: string | null;
  requirements?: string | null;
  responsibilities?: string | null;
};

type ModalMode = 'create' | 'view' | 'edit';

const DEPARTMENTS = ['Engineering', 'Design', 'Marketing', 'Sales', 'Product', 'HR', 'Finance', 'Operations', 'Customer Success', 'Data', 'Legal', 'Security'];
const TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship'] as const;
const STATUSES = ['Draft', 'Active', 'Paused', 'Closed'] as const;
const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AED', 'CAD', 'AUD', 'SGD'];

const inputCls =
  'w-full h-[46px] px-4 py-3 border border-stone-200 rounded-xl text-sm text-stone-900 focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none bg-white';
const areaCls =
  'w-full px-4 py-3 border border-stone-200 rounded-xl text-sm text-stone-900 focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none bg-white resize-none min-h-[96px]';

const emptyForm = {
  title: '',
  department: 'Engineering',
  location: 'Remote',
  type: 'Full-time',
  status: 'Draft',
  salaryMin: '',
  salaryMax: '',
  currency: 'USD',
  description: '',
  requirements: '',
  responsibilities: '',
};

export default function AllJobsPage() {
  const toast = useToast();
  const { t } = useLocale();
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [modal, setModal] = useState<null | { mode: ModalMode; jobId?: string }>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; title: string } | null>(null);

  const tourSteps: PageTourStep[] = useMemo(
    () => [
      {
        id: 'welcome',
        title: t('jobposting.jobs.tour.welcomeTitle'),
        body: t('jobposting.jobs.tour.welcomeBody'),
      },
      {
        id: 'list',
        title: t('jobposting.jobs.tour.listTitle'),
        body: t('jobposting.jobs.tour.listBody'),
        target: '[data-tour="all-jobs-list"]',
      },
    ],
    [t],
  );

  const statusLabel = useCallback(
    (s: string) => t(`jobposting.status.${s}` as 'jobposting.status.Draft') || s,
    [t],
  );
  const typeLabel = useCallback(
    (ty: string) => t(`jobposting.type.${ty}` as 'jobposting.type.Full-time') || ty,
    [t],
  );

  const fetchJobs = useCallback(async () => {
    try {
      const res = await fetch('/api/jobs', { credentials: 'include' });
      const data = await res.json();
      const rows = ((data.jobs || []) as Record<string, unknown>[]).map((j) => ({
        id: String(j.id),
        title: String(j.title || ''),
        department: String(j.department || ''),
        location: String(j.location || ''),
        type: String(j.type || ''),
        status: String(j.status || 'Draft'),
        postedAt: String(j.postedAt || new Date().toISOString()),
        applications: Number(j.applicants ?? j.applications ?? 0),
        views: Number(j.views ?? 0),
        salaryMin: (j.salaryMin as number | null) ?? null,
        salaryMax: (j.salaryMax as number | null) ?? null,
        currency: (j.currency as string | null) ?? null,
        description: (j.description as string | null) ?? '',
        requirements: (j.requirements as string | null) ?? '',
        responsibilities: (j.responsibilities as string | null) ?? '',
      }));
      setJobs(rows);
    } catch {
      toast.error(t('jobposting.jobs.toast.loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [toast, t]);

  useEffect(() => {
    void fetchJobs();
  }, [fetchJobs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((j) => {
      if (status && j.status !== status) return false;
      if (!q) return true;
      return [j.title, j.department, j.location, j.type].join(' ').toLowerCase().includes(q);
    });
  }, [jobs, query, status]);

  const openCreate = () => {
    setForm(emptyForm);
    setModal({ mode: 'create' });
  };

  const openView = async (job: JobRow) => {
    setForm({
      title: job.title,
      department: job.department || 'Engineering',
      location: job.location || 'Remote',
      type: job.type || 'Full-time',
      status: job.status || 'Draft',
      salaryMin: job.salaryMin != null ? String(job.salaryMin) : '',
      salaryMax: job.salaryMax != null ? String(job.salaryMax) : '',
      currency: job.currency || 'USD',
      description: job.description || '',
      requirements: job.requirements || '',
      responsibilities: job.responsibilities || '',
    });
    setModal({ mode: 'view', jobId: job.id });
    try {
      const res = await fetch(`/api/jobs/${job.id}`, { credentials: 'include' });
      if (!res.ok) return;
      const full = await res.json();
      setForm((prev) => ({
        ...prev,
        description: String(full.description || prev.description),
        requirements: String(full.requirements || prev.requirements),
        responsibilities: String(full.responsibilities || prev.responsibilities),
        salaryMin: full.salaryMin != null ? String(full.salaryMin) : prev.salaryMin,
        salaryMax: full.salaryMax != null ? String(full.salaryMax) : prev.salaryMax,
        currency: full.currency || prev.currency,
      }));
    } catch { /* list fields already loaded */ }
  };

  const openEdit = async (job: JobRow) => {
    await openView(job);
    setModal({ mode: 'edit', jobId: job.id });
  };

  const saveJob = async () => {
    if (!form.title.trim()) {
      toast.error(t('jobposting.jobs.toast.titleRequired'));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        department: form.department,
        location: form.location,
        type: form.type,
        status: form.status,
        description: form.description,
        requirements: form.requirements,
        responsibilities: form.responsibilities,
        salaryMin: form.salaryMin || null,
        salaryMax: form.salaryMax || null,
        currency: form.currency,
      };
      const editing = modal?.mode === 'edit' && modal.jobId;
      const res = await fetch(editing ? `/api/jobs/${modal.jobId}` : '/api/jobs', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('jobposting.jobs.toast.saveFailed'));
      toast.success(
        editing ? t('jobposting.jobs.toast.jobUpdated') : t('jobposting.jobs.toast.jobCreated'),
        form.title,
      );
      setModal(null);
      await fetchJobs();
    } catch (err: unknown) {
      toast.error(t('jobposting.jobs.toast.saveFailed'), err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const duplicateJob = async (job: JobRow) => {
    await openView(job);
    const suffix = t('jobposting.jobs.copySuffix');
    setForm((prev) => ({
      ...prev,
      title: prev.title.endsWith(suffix) || prev.title.endsWith('(Copy)')
        ? prev.title
        : `${prev.title} ${suffix}`,
      status: 'Draft',
    }));
    setModal({ mode: 'create' });
  };

  const toggleStatus = async (job: JobRow) => {
    const next = job.status === 'Active' ? 'Paused' : 'Active';
    try {
      const res = await fetch(`/api/jobs/${job.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) throw new Error('Failed');
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: next } : j)));
      toast.success(next === 'Active' ? t('jobposting.jobs.toast.activated') : t('jobposting.jobs.toast.paused'));
    } catch {
      toast.error(t('jobposting.jobs.toast.statusFailed'));
    }
  };

  const deleteJob = async (id: string) => {
    try {
      const res = await fetch(`/api/jobs/${id}`, { method: 'DELETE', credentials: 'include' });
      if (!res.ok) throw new Error('Failed');
      setJobs((prev) => prev.filter((j) => j.id !== id));
      if (modal?.jobId === id) setModal(null);
      toast.success(t('jobposting.jobs.toast.deleted'));
    } catch {
      toast.error(t('jobposting.jobs.toast.deleteFailed'));
    }
  };

  const activeCount = jobs.filter((j) => j.status === 'Active').length;
  const draftCount = jobs.filter((j) => j.status === 'Draft').length;
  const totalApps = jobs.reduce((s, j) => s + j.applications, 0);
  const readonly = modal?.mode === 'view';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  return (
    <PageShell>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        <PageTour steps={tourSteps} storageKey="ats-all-jobs-tour-v1" />
        <PageHeader
          icon={ListChecks}
          title={t('jobposting.allJobs')}
          subtitle={t('jobposting.jobs.subtitle')}
        >
          <Link
            href="/dashboard/premium/jobposting"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            {t('jobposting.jobs.openStudio')}
          </Link>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-teal-600 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> {t('jobposting.jobs.newJob')}
          </button>
        </PageHeader>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label={t('jobposting.jobs.statActive')} value={activeCount} icon={Briefcase} iconClassName="text-brand-600 bg-brand-50" sub={t('jobposting.jobs.statActiveSub')} />
          <StatCard label={t('jobposting.jobs.statDrafts')} value={draftCount} icon={FileText} iconClassName="text-stone-600 bg-stone-100" sub={t('jobposting.jobs.statDraftsSub')} />
          <StatCard label={t('jobposting.jobs.statApplications')} value={totalApps} icon={Users} iconClassName="text-emerald-600 bg-emerald-50" sub={t('jobposting.jobs.statApplicationsSub')} />
          <StatCard label={t('jobposting.jobs.statTotal')} value={jobs.length} icon={ListChecks} iconClassName="text-sky-600 bg-sky-50" sub={t('jobposting.jobs.statTotalSub')} />
        </div>

        <div data-tour="all-jobs-list" className="rounded-2xl bg-white border border-stone-200/80 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-stone-100 flex flex-col lg:flex-row lg:items-center gap-3">
            <h3 className="font-bold text-stone-900 flex-1">{t('jobposting.jobs.rolesCount', { count: String(filtered.length) })}</h3>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('jobposting.jobs.searchPlaceholder')}
                className="pl-8 pr-3 h-[42px] rounded-xl border border-stone-200 text-sm w-52 outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
            <div className="w-40">
              <PremiumSelect
                value={status}
                onChange={setStatus}
                allowEmpty
                emptyLabel={t('jobposting.jobs.allStatuses')}
                options={STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))}
                placeholder={t('jobposting.status')}
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-14 text-center">
              <Briefcase className="w-10 h-10 text-stone-300 mx-auto mb-3" />
              <p className="font-semibold text-stone-800">{t('jobposting.jobs.emptyTitle')}</p>
              <p className="text-sm text-stone-500 mt-1">{t('jobposting.jobs.emptyDesc')}</p>
              <button type="button" onClick={openCreate} className="mt-4 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold">
                {t('jobposting.jobs.newJob')}
              </button>
            </div>
          ) : (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {filtered.map((job) => (
                <div key={job.id} className="card-ats-bordered p-4 flex flex-col gap-3 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <button type="button" onClick={() => void openView(job)} className="min-w-0 text-left">
                      <h4 className="font-semibold text-stone-900 truncate hover:text-brand-700">{job.title}</h4>
                      <p className="text-xs text-stone-500 mt-1 truncate">{job.department} · {job.location}</p>
                    </button>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex-shrink-0 ${
                      job.status === 'Active' ? 'bg-emerald-50 text-emerald-700'
                        : job.status === 'Draft' ? 'bg-stone-100 text-stone-600'
                          : job.status === 'Paused' ? 'bg-amber-50 text-amber-700'
                            : 'bg-stone-100 text-stone-600'
                    }`}>
                      {statusLabel(job.status)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-stone-50 px-2 py-2 text-center">
                      <p className="text-sm font-bold text-stone-900 tabular-nums">{job.applications}</p>
                      <p className="text-[10px] text-stone-500">{t('jobposting.jobs.apps')}</p>
                    </div>
                    <div className="rounded-xl bg-stone-50 px-2 py-2 text-center">
                      <p className="text-sm font-bold text-stone-900 tabular-nums">{job.views}</p>
                      <p className="text-[10px] text-stone-500">{t('jobposting.jobs.views')}</p>
                    </div>
                    <div className="rounded-xl bg-stone-50 px-2 py-2 text-center">
                      <p className="text-sm font-bold text-stone-900 truncate">{job.type ? typeLabel(job.type) : '—'}</p>
                      <p className="text-[10px] text-stone-500">{t('jobposting.jobs.type')}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-auto">
                    <button type="button" onClick={() => void openView(job)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-200 hover:bg-stone-50 inline-flex items-center gap-1">
                      <Eye className="w-3 h-3" /> {t('jobposting.jobs.view')}
                    </button>
                    <button type="button" onClick={() => void openEdit(job)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-200 hover:bg-stone-50 inline-flex items-center gap-1">
                      <Pencil className="w-3 h-3" /> {t('jobposting.jobs.edit')}
                    </button>
                    <button type="button" onClick={() => void duplicateJob(job)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-200 hover:bg-stone-50 inline-flex items-center gap-1">
                      <Copy className="w-3 h-3" /> {t('jobposting.jobs.copy')}
                    </button>
                    <button type="button" onClick={() => void toggleStatus(job)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-200 hover:bg-stone-50 inline-flex items-center gap-1">
                      {job.status === 'Active' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      {job.status === 'Active' ? t('jobposting.jobs.pause') : t('jobposting.jobs.activate')}
                    </button>
                    <Link href={`/careers/${job.id}`} target="_blank" className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-200 hover:bg-stone-50 inline-flex items-center gap-1">
                      <Globe className="w-3 h-3" /> {t('jobposting.jobs.public')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm({ id: job.id, title: job.title })}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-red-100 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {modal && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-stone-900/55 backdrop-blur-sm"
              onClick={() => setModal(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="relative w-full max-w-2xl max-h-[88vh] rounded-2xl bg-white border border-stone-200 shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-stone-900">
                    {modal.mode === 'create'
                      ? t('jobposting.jobs.modalCreate')
                      : modal.mode === 'edit'
                        ? t('jobposting.jobs.modalEdit')
                        : t('jobposting.jobs.modalDetails')}
                  </p>
                  <p className="text-xs text-stone-500">{t('jobposting.jobs.modalSubtitle')}</p>
                </div>
                <button type="button" onClick={() => setModal(null)} className="p-2 rounded-lg hover:bg-stone-50">
                  <X className="w-4 h-4 text-stone-500" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="sm:col-span-2 text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
                    {t('jobposting.jobs.titleLabel')}
                    <input disabled={readonly} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={`${inputCls} mt-1.5`} />
                  </label>
                  <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
                    {t('premium.jobPosting.department')}
                    <div className="mt-1.5">
                      <PremiumSelect disabled={readonly} value={form.department} onChange={(v) => setForm({ ...form, department: v })} options={DEPARTMENTS.map((d) => ({ value: d, label: t(`jobposting.dept.${d}` as 'jobposting.dept.Engineering') || d }))} />
                    </div>
                  </label>
                  <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
                    {t('jobposting.jobs.type')}
                    <div className="mt-1.5">
                      <PremiumSelect disabled={readonly} value={form.type} onChange={(v) => setForm({ ...form, type: v })} options={TYPES.map((ty) => ({ value: ty, label: typeLabel(ty) }))} />
                    </div>
                  </label>
                  <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
                    {t('premium.jobPosting.location')}
                    <input disabled={readonly} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={`${inputCls} mt-1.5`} />
                  </label>
                  <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
                    {t('jobposting.status')}
                    <div className="mt-1.5">
                      <PremiumSelect disabled={readonly} value={form.status} onChange={(v) => setForm({ ...form, status: v })} options={STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))} />
                    </div>
                  </label>
                  <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
                    {t('jobposting.jobs.salaryMin')}
                    <input disabled={readonly} value={form.salaryMin} onChange={(e) => setForm({ ...form, salaryMin: e.target.value.replace(/[^\d]/g, '') })} className={`${inputCls} mt-1.5`} />
                  </label>
                  <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
                    {t('jobposting.jobs.salaryMax')}
                    <input disabled={readonly} value={form.salaryMax} onChange={(e) => setForm({ ...form, salaryMax: e.target.value.replace(/[^\d]/g, '') })} className={`${inputCls} mt-1.5`} />
                  </label>
                  <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
                    {t('jobposting.currency')}
                    <div className="mt-1.5">
                      <PremiumSelect disabled={readonly} value={form.currency} onChange={(v) => setForm({ ...form, currency: v })} options={CURRENCIES.map((c) => ({ value: c, label: c }))} />
                    </div>
                  </label>
                </div>
                <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
                  {t('jobposting.overview')}
                  <textarea disabled={readonly} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`${areaCls} mt-1.5`} />
                </label>
                <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
                  {t('premium.jobPosting.requirements')}
                  <textarea disabled={readonly} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} className={`${areaCls} mt-1.5`} />
                </label>
                <label className="block text-[11px] font-semibold text-stone-500 uppercase tracking-wide">
                  {t('jobposting.responsibilities')}
                  <textarea disabled={readonly} value={form.responsibilities} onChange={(e) => setForm({ ...form, responsibilities: e.target.value })} className={`${areaCls} mt-1.5`} />
                </label>
              </div>
              <div className="px-5 py-4 border-t border-stone-100 flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => setModal(null)} className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold">
                  {t('jobposting.jobs.close')}
                </button>
                {readonly && modal.jobId ? (
                  <button type="button" onClick={() => setModal({ mode: 'edit', jobId: modal.jobId })} className="px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
                    {t('jobposting.jobs.edit')}
                  </button>
                ) : (
                  <button type="button" onClick={() => void saveJob()} disabled={saving} className="px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50">
                    {saving
                      ? t('common.saving')
                      : modal.mode === 'create'
                        ? t('jobposting.jobs.createJob')
                        : t('jobposting.jobs.saveChanges')}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={!!deleteConfirm}
        title={t('jobposting.jobs.deleteTitle')}
        description={t('jobposting.jobs.deleteDesc', { title: deleteConfirm?.title || '' })}
        confirmLabel={t('jobposting.jobs.deleteConfirm')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        onConfirm={() => {
          if (deleteConfirm) void deleteJob(deleteConfirm.id);
          setDeleteConfirm(null);
        }}
        onClose={() => setDeleteConfirm(null)}
      />
    </PageShell>
  );
}
