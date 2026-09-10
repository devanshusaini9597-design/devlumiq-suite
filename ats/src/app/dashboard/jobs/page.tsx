'use client';

import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase,
  Plus,
  Search,
  MapPin,
  Building2,
  Users,
  MoreHorizontal,
  Eye,
  Edit3,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ChevronDown,
  Clock,
  Filter,
  X,
  Copy,
  PauseCircle,
  PlayCircle,
  Globe,
  LayoutGrid,
  LayoutList,
  ArrowRightLeft,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useToast } from '@/components/ui/Toast';
import { PermissionGate } from '@/components/PermissionGate';
import { required } from '@/lib/validation';
import { useDragScroll } from '@/hooks/useDragScroll';
import { JobsTour } from '@/components/dashboard/JobsTour';
import { stageToDisplay } from '@/lib/api-helpers';

const TYPE_CONFIG: Record<string, { bg: string; text: string; border: string }> = {
  'Full-time': { bg: 'bg-brand-50', text: 'text-brand-700', border: 'border-brand-200/70' },
  'Full Time': { bg: 'bg-brand-50', text: 'text-brand-700', border: 'border-brand-200/70' },
  Remote: { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200/70' },
  Contract: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200/70' },
  'Part-time': { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200/70' },
  'Part Time': { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200/70' },
  Internship: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200/70' },
};

const STATUS_CONFIG: Record<string, { bg: string; text: string; dot: string }> = {
  Active: { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  Closed: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500' },
  Draft: { bg: 'bg-stone-100', text: 'text-stone-600', dot: 'bg-stone-400' },
  Paused: { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500' },
};

const STATUS_TABS = ['All', 'Active', 'Closed', 'Draft', 'Paused'] as const;
type StatusTab = (typeof STATUS_TABS)[number];

const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'];

function relativeDate(iso: string, t: (k: string, vars?: Record<string, string>) => string) {
  const ms = Date.now() - new Date(iso).getTime();
  const days = Math.floor(ms / 86400000);
  if (days === 0) return t('dashboard.today');
  if (days === 1) return t('dashboard.yesterday');
  if (days < 7) return t('dashboard.daysAgo', { days: String(days) });
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return t('dashboard.weeksAgo', { weeks: String(weeks) });
  return t('dashboard.monthsAgo', { months: String(Math.floor(days / 30)) });
}

function JobActionDropdownPortal({
  isOpen,
  onClose,
  jobId,
  jobStatus,
  onDeleteClick,
  onToggleStatus,
  onDuplicate,
  onOpenPipeline,
  onCopyLink,
  router,
}: {
  isOpen: boolean;
  onClose: () => void;
  jobId: string;
  jobStatus: string;
  onDeleteClick: () => void;
  onToggleStatus: () => void;
  onDuplicate: () => void;
  onOpenPipeline: () => void;
  onCopyLink: () => void;
  router: ReturnType<typeof useRouter>;
}) {
  const [position, setPosition] = useState<{ top?: number; bottom?: number; right: number }>({
    right: 20,
  });

  useEffect(() => {
    if (!isOpen) return;
    const button = document.getElementById(`job-action-btn-${jobId}`);
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const dropdownHeight = 320;
    const viewportHeight = window.innerHeight;
    const spaceBelow = viewportHeight - rect.bottom;
    const spaceAbove = rect.top;
    if (spaceBelow < dropdownHeight && spaceAbove > spaceBelow) {
      setPosition({
        bottom: viewportHeight - rect.top + 8,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    } else {
      setPosition({
        top: rect.bottom + 8,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    }
  }, [isOpen, jobId]);

  if (!isOpen) return null;

  const isActive = jobStatus === 'Active';

  return createPortal(
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden />
      <div
        className="fixed w-64 rounded-2xl border border-stone-200 bg-white shadow-2xl z-50 overflow-hidden"
        style={{
          ...(position.top !== undefined ? { top: position.top } : {}),
          ...(position.bottom !== undefined ? { bottom: position.bottom } : {}),
          right: position.right,
          maxHeight: 'calc(100vh - 40px)',
          maxWidth: 'calc(100vw - 16px)',
        }}
      >
        <div className="px-4 py-3 bg-gradient-to-r from-brand-600 via-teal-600 to-brand-700">
          <p className="text-xs font-semibold text-white flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-white/80" />
            Job actions
          </p>
        </div>

        <div className="py-2">
          <div className="px-3 space-y-0.5">
            <p className="px-1 pb-1 pt-0.5 text-[10px] font-bold text-stone-400 uppercase tracking-widest">
              Manage
            </p>
            <button
              type="button"
              onClick={() => {
                router.push(`/dashboard/jobs/${jobId}`);
                onClose();
              }}
              className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-stone-50 rounded-lg text-sm text-stone-700 text-left transition-colors"
            >
              <div className="w-7 h-7 rounded-lg bg-brand-50 flex items-center justify-center flex-shrink-0">
                <Eye className="w-3.5 h-3.5 text-brand-600" />
              </div>
              <span className="flex-1 font-medium">View details</span>
            </button>
            <button
              type="button"
              onClick={() => {
                router.push(`/dashboard/jobs/${jobId}/edit`);
                onClose();
              }}
              className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-stone-50 rounded-lg text-sm text-stone-700 text-left transition-colors"
            >
              <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
                <Edit3 className="w-3.5 h-3.5 text-amber-600" />
              </div>
              <span className="flex-1 font-medium">Edit job</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleStatus();
                onClose();
              }}
              className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-stone-50 rounded-lg text-sm text-stone-700 text-left transition-colors"
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  isActive ? 'bg-amber-50' : 'bg-emerald-50'
                }`}
              >
                {isActive ? (
                  <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
                )}
              </div>
              <span className="flex-1 font-medium">{isActive ? 'Close role' : 'Reopen role'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenPipeline();
                onClose();
              }}
              className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-stone-50 rounded-lg text-sm text-stone-700 text-left transition-colors"
            >
              <div className="w-7 h-7 rounded-lg bg-violet-50 flex items-center justify-center flex-shrink-0">
                <ArrowRightLeft className="w-3.5 h-3.5 text-violet-600" />
              </div>
              <span className="flex-1 font-medium">Open in Pipeline</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onDuplicate();
                onClose();
              }}
              className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-stone-50 rounded-lg text-sm text-stone-700 text-left transition-colors"
            >
              <div className="w-7 h-7 rounded-lg bg-stone-100 flex items-center justify-center flex-shrink-0">
                <Copy className="w-3.5 h-3.5 text-stone-600" />
              </div>
              <span className="flex-1 font-medium">Duplicate</span>
            </button>
          </div>

          <div className="px-3 mt-1.5 pt-1.5 border-t border-stone-100 space-y-0.5">
            <p className="px-1 pb-1 text-[10px] font-bold text-stone-400 uppercase tracking-widest">
              External
            </p>
            <button
              type="button"
              onClick={() => {
                router.push(`/careers/${jobId}`);
                onClose();
              }}
              className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-stone-50 rounded-lg text-sm text-stone-700 text-left transition-colors group"
            >
              <div className="w-7 h-7 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0">
                <Globe className="w-3.5 h-3.5 text-teal-600" />
              </div>
              <span className="flex-1 font-medium">Public careers page</span>
              <ExternalLink className="w-3 h-3 text-stone-300 group-hover:text-stone-500 flex-shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => {
                onCopyLink();
                onClose();
              }}
              className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-stone-50 rounded-lg text-sm text-stone-700 text-left transition-colors"
            >
              <div className="w-7 h-7 rounded-lg bg-stone-100 flex items-center justify-center flex-shrink-0">
                <Copy className="w-3.5 h-3.5 text-stone-600" />
              </div>
              <span className="flex-1 font-medium">Copy apply link</span>
            </button>
          </div>

          <PermissionGate permission="DELETE_JOB">
            <div className="border-t border-red-100 bg-gradient-to-r from-red-50/40 to-rose-50/40 mt-2 pt-0.5">
              <div className="px-3 py-1">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteClick();
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-red-100/70 text-sm text-red-600 text-left transition-colors rounded-lg"
                >
                  <div className="w-7 h-7 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
                    <Trash2 className="w-3.5 h-3.5 text-red-600" />
                  </div>
                  <span className="font-semibold">Delete job</span>
                </button>
              </div>
            </div>
          </PermissionGate>
        </div>
      </div>
    </>,
    document.body,
  );
}

type JobRow = {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  applicants?: number;
  status: string;
  postedAt: string;
  description?: string;
};

type JobFunnel = {
  total: number;
  byStage: Record<string, number>;
};

const JOBS_PER_PAGE = 10;
const FUNNEL_STAGES = ['Applied', 'Screening', 'Interview', 'Offer', 'Hired'] as const;

export default function JobsPage() {
  const router = useRouter();
  const { t } = useLocale();
  const toast = useToast();
  const tableScrollRef = useDragScroll<HTMLDivElement>('x');

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<StatusTab>('All');
  const [activeDept, setActiveDept] = useState('');
  const [activeType, setActiveType] = useState('');
  const [activeLocation, setActiveLocation] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [funnels, setFunnels] = useState<Record<string, JobFunnel>>({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [actionMenuOpen, setActionMenuOpen] = useState<string | null>(null);

  const [deleteModal, setDeleteModal] = useState<{
    open: boolean;
    jobId: string;
    jobTitle: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formDepartment, setFormDepartment] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formType, setFormType] = useState('Full-time');
  const [formStatus, setFormStatus] = useState('Active');
  const [formDescription, setFormDescription] = useState('');
  const [titleError, setTitleError] = useState<string | null>(null);

  const departments = useMemo(() => {
    const s = new Set(jobs.map((j) => j.department).filter(Boolean));
    return Array.from(s).sort();
  }, [jobs]);

  const locations = useMemo(() => {
    const s = new Set(jobs.map((j) => j.location).filter(Boolean));
    return Array.from(s).sort();
  }, [jobs]);

  const openPositions = useMemo(
    () => jobs.filter((j) => j.status === 'Active').length,
    [jobs],
  );

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        fetch('/api/jobs', { credentials: 'include', cache: 'no-store' }),
        fetch('/api/applications', { credentials: 'include', cache: 'no-store' }),
      ]);
      if (!jobsRes.ok) throw new Error('Failed');
      const json = await jobsRes.json();
      const list = Array.isArray(json) ? json : json.jobs ?? [];

      const funnelMap: Record<string, JobFunnel> = {};
      if (appsRes.ok) {
        const appsJson = await appsRes.json();
        const apps = (appsJson.applications ?? []) as { jobId: string; stage: string }[];
        for (const a of apps) {
          const jobId = String(a.jobId);
          if (!funnelMap[jobId]) funnelMap[jobId] = { total: 0, byStage: {} };
          funnelMap[jobId].total += 1;
          const stage = stageToDisplay(a.stage) || a.stage || 'Applied';
          funnelMap[jobId].byStage[stage] = (funnelMap[jobId].byStage[stage] ?? 0) + 1;
        }
      }
      setFunnels(funnelMap);

      const mapped: JobRow[] = (
        list as {
          id: string;
          title: string;
          department: string;
          location: string;
          type: string;
          applicants?: number;
          status: string;
          postedAt: string;
        }[]
      ).map((j) => {
        const id = String(j.id);
        return {
          id,
          title: j.title,
          department: j.department,
          location: j.location,
          type: j.type,
          applicants: funnelMap[id]?.total ?? j.applicants ?? 0,
          status: j.status,
          postedAt: j.postedAt,
        };
      });
      setJobs(mapped);
    } catch {
      setJobs([]);
      setFunnels({});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchJobs();
  }, [fetchJobs]);

  const copyApplyLink = useCallback(
    (jobId: string) => {
      const url = `${window.location.origin}/careers/${jobId}`;
      void navigator.clipboard?.writeText(url).then(
        () => toast.success('Apply link copied'),
        () => toast.error('Could not copy link'),
      );
    },
    [toast],
  );

  const openInPipeline = useCallback(
    (jobId: string) => {
      router.push(`/dashboard/kanban?job=${encodeURIComponent(jobId)}`);
    },
    [router],
  );

  // Deep-link: /dashboard/jobs?create=1 opens create modal
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('create') === '1') {
      setCreateOpen(true);
      const url = new URL(window.location.href);
      url.searchParams.delete('create');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }, []);

  const handleDeleteClick = (jobId: string, jobTitle: string) => {
    setDeleteModal({ open: true, jobId, jobTitle });
    setActionMenuOpen(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteModal) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/jobs/${deleteModal.jobId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        setJobs((prev) => prev.filter((j) => j.id !== deleteModal.jobId));
        toast.success(`"${deleteModal.jobTitle}" has been deleted`);
        setDeleteModal(null);
      } else {
        throw new Error('Failed to delete');
      }
    } catch {
      toast.error('Failed to delete job. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleStatus = async (job: JobRow) => {
    const next = job.status === 'Active' ? 'Closed' : 'Active';
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: next } : j)));
    try {
      const res = await fetch(`/api/jobs/${job.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
        credentials: 'include',
      });
      if (!res.ok) throw new Error();
      toast.success(`"${job.title}" is now ${next}`);
    } catch {
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: job.status } : j)));
      toast.error('Failed to update status');
    }
  };

  const handleDuplicate = async (job: JobRow) => {
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: `${job.title} (Copy)`,
          department: job.department,
          location: job.location,
          type: job.type,
          status: 'Draft',
        }),
      });
      if (!res.ok) throw new Error();
      toast.success('Job duplicated as Draft');
      await fetchJobs();
    } catch {
      toast.error('Could not duplicate job');
    }
  };

  const resetCreateForm = () => {
    setFormTitle('');
    setFormDepartment('');
    setFormLocation('');
    setFormType('Full-time');
    setFormStatus('Active');
    setFormDescription('');
    setTitleError(null);
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = required(formTitle, t('jobEditor.jobTitle'));
    if (err) {
      setTitleError(t('validation.titleRequired') || 'Title is required');
      return;
    }
    setTitleError(null);
    setCreating(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: formTitle.trim(),
          department: formDepartment.trim() || 'General',
          location: formLocation.trim() || 'Remote',
          type: formType,
          status: formStatus,
          description: formDescription.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(t('jobEditor.publish') + ' failed', data?.error ?? t('common.error'));
        setCreating(false);
        return;
      }
      toast.success(t('jobEditor.publish') ?? 'Published', formTitle.trim());
      resetCreateForm();
      setCreateOpen(false);
      await fetchJobs();
      if (data?.id) {
        // stay on list; user can click into the new job
      }
    } catch {
      toast.error(t('common.error'), t('jobEditor.publish') + ' failed');
    } finally {
      setCreating(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = () => setActionMenuOpen(null);
    if (actionMenuOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [actionMenuOpen]);

  const filtered = useMemo(
    () =>
      jobs.filter((j) => {
        const q = searchQuery.trim().toLowerCase();
        const matchSearch =
          !q ||
          j.title.toLowerCase().includes(q) ||
          (j.department && j.department.toLowerCase().includes(q)) ||
          (j.location && j.location.toLowerCase().includes(q));
        const matchStatus = activeTab === 'All' || j.status === activeTab;
        const matchDept = !activeDept || j.department === activeDept;
        const matchType = !activeType || j.type === activeType;
        const matchLoc = !activeLocation || j.location === activeLocation;
        return matchSearch && matchStatus && matchDept && matchType && matchLoc;
      }),
    [jobs, searchQuery, activeTab, activeDept, activeType, activeLocation],
  );

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { All: jobs.length };
    jobs.forEach((j) => {
      counts[j.status] = (counts[j.status] ?? 0) + 1;
    });
    return counts;
  }, [jobs]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / JOBS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const pageJobs = filtered.slice(safePage * JOBS_PER_PAGE, (safePage + 1) * JOBS_PER_PAGE);

  useEffect(() => {
    setPage(0);
  }, [searchQuery, activeTab, activeDept, activeType, activeLocation]);

  const activeFilterCount = [activeDept, activeType, activeLocation].filter(Boolean).length;

  const clearAdvanced = () => {
    setActiveDept('');
    setActiveType('');
    setActiveLocation('');
  };

  const renderFunnel = (jobId: string) => {
    const f = funnels[jobId];
    const total = f?.total ?? 0;
    if (!total) {
      return (
        <p className="text-[10px] text-stone-400 font-medium">No applicants yet</p>
      );
    }
    const known = FUNNEL_STAGES.filter((s) => (f?.byStage[s] ?? 0) > 0);
    const extras = Object.keys(f?.byStage ?? {}).filter(
      (s) => !(FUNNEL_STAGES as readonly string[]).includes(s) && (f?.byStage[s] ?? 0) > 0,
    );
    const stages = [...known, ...extras].slice(0, 6);
    const palette = [
      'bg-blue-400',
      'bg-amber-400',
      'bg-violet-400',
      'bg-emerald-400',
      'bg-teal-500',
      'bg-rose-400',
    ];
    return (
      <div className="space-y-1 min-w-0">
        <div className="flex h-1.5 rounded-full overflow-hidden bg-stone-100">
          {stages.map((stage, idx) => {
            const n = f?.byStage[stage] ?? 0;
            const pct = Math.max(4, Math.round((n / total) * 100));
            return (
              <div
                key={stage}
                className={`${palette[idx % palette.length]} h-full`}
                style={{ width: `${pct}%` }}
                title={`${stage}: ${n}`}
              />
            );
          })}
        </div>
        <div className="flex flex-wrap gap-x-2 gap-y-0.5">
          {stages.map((stage) => (
            <span key={stage} className="text-[10px] font-semibold text-stone-500">
              {stage.length > 8 ? `${stage.slice(0, 7)}…` : stage} {f?.byStage[stage] ?? 0}
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-3 overflow-x-hidden"
    >
      <JobsTour />
      <PageHeader
        icon={Briefcase}
        title={t('jobs.title')}
        subtitle={
          loading
            ? '...'
            : `${openPositions} ${t('jobs.activeRolesTotal')} · ${jobs.length} ${t('jobs.totalListings')}`
        }
      >
        <div className="flex items-center gap-2">
          <div className="hidden sm:inline-flex rounded-xl border border-stone-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                viewMode === 'table'
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
              title="Table view"
            >
              <LayoutList className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                viewMode === 'cards'
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
              title="Card view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
          <PermissionGate permission="CREATE_JOB">
            <motion.button
              type="button"
              data-tour="jobs-create"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setCreateOpen(true)}
              className="flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-brand-600 via-teal-600 to-brand-700 text-white shadow-lg shadow-brand-500/25 hover:shadow-brand-500/35 transition-all"
            >
              <Plus className="w-5 h-5" />
              {t('jobs.postNewJob')}
            </motion.button>
          </PermissionGate>
        </div>
      </PageHeader>

      <div data-tour="jobs-stats" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            label: t('jobs.activeRoles'),
            value: openPositions,
            color: 'text-brand-600',
            icon: Briefcase,
          },
          {
            label: t('jobs.totalApplicants'),
            value: jobs.reduce((s, j) => s + (j.applicants ?? 0), 0),
            color: 'text-emerald-600',
            icon: Users,
          },
          {
            label: t('jobs.avgPerRole'),
            value: jobs.length
              ? Math.round(jobs.reduce((s, j) => s + (j.applicants ?? 0), 0) / jobs.length)
              : 0,
            color: 'text-amber-600',
            icon: Sparkles,
          },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-xl border border-stone-200/80 bg-white p-4 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-elevated)] transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-stone-500">{stat.label}</p>
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
            </div>
            <p className={`text-2xl font-extrabold mt-1 ${stat.color}`}>{stat.value}</p>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        data-tour="jobs-list"
        className="rounded-2xl border border-stone-200/80 bg-white overflow-hidden shadow-[var(--shadow-card)]"
      >
        <div data-tour="jobs-filters" className="border-b border-stone-100">
          <div className="p-4 sm:p-5 flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('jobs.searchPlaceholder')}
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium text-stone-900 placeholder:text-stone-400"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition-all ${
                showAdvancedFilters || activeFilterCount
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-stone-200 bg-stone-50/50 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Filter className="w-4 h-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-brand-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          <AnimatePresence>
            {showAdvancedFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="px-4 sm:px-5 pb-4 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-gradient-to-r from-brand-50/40 to-teal-50/30 border-t border-stone-100 pt-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1.5">
                      Department
                    </label>
                    <PremiumSelect
                      value={activeDept}
                      onChange={setActiveDept}
                      allowEmpty
                      emptyLabel="All departments"
                      options={departments.map((d) => ({ value: d, label: d }))}
                      placeholder="All departments"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1.5">
                      Type
                    </label>
                    <PremiumSelect
                      value={activeType}
                      onChange={setActiveType}
                      allowEmpty
                      emptyLabel="All types"
                      options={JOB_TYPES.map((d) => ({ value: d, label: d }))}
                      placeholder="All types"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1.5">
                      Location
                    </label>
                    <PremiumSelect
                      value={activeLocation}
                      onChange={setActiveLocation}
                      allowEmpty
                      emptyLabel="All locations"
                      options={locations.map((d) => ({ value: d, label: d }))}
                      placeholder="All locations"
                    />
                  </div>
                  {activeFilterCount > 0 && (
                    <div className="sm:col-span-3 flex justify-end">
                      <button
                        type="button"
                        onClick={clearAdvanced}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-500 hover:text-stone-800"
                      >
                        <X className="w-3.5 h-3.5" /> Clear filters
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-1 px-4 sm:px-5 pb-0 overflow-x-auto scrollbar-hide">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === tab
                    ? 'border-brand-500 text-brand-700'
                    : 'border-transparent text-stone-500 hover:text-stone-700'
                }`}
              >
                {tab}
                <span
                  className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                    activeTab === tab
                      ? 'bg-brand-100 text-brand-700'
                      : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  {tabCounts[tab] ?? 0}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden divide-y divide-stone-100">
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 bg-stone-50 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : pageJobs.length === 0 ? (
            <div className="py-16 text-center">
              <EmptyState message={t('common.noRecordFound') ?? 'No record found.'} />
            </div>
          ) : (
            pageJobs.map((job, i) => {
              const sc = STATUS_CONFIG[job.status] ?? STATUS_CONFIG.Draft;
              const tc =
                TYPE_CONFIG[job.type] ?? {
                  bg: 'bg-stone-50',
                  text: 'text-stone-600',
                  border: 'border-stone-200',
                };
              return (
                <motion.div
                  key={job.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="p-4 active:bg-stone-50"
                  onClick={() => router.push(`/dashboard/jobs/${job.id}`)}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Briefcase className="w-5 h-5 text-brand-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-stone-900 text-sm leading-tight truncate">
                          {job.title}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold flex-shrink-0 ${sc.bg} ${sc.text}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                          {job.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${tc.bg} ${tc.text} ${tc.border}`}
                        >
                          {job.type}
                        </span>
                        {job.department && (
                          <span className="text-xs text-stone-500">{job.department}</span>
                        )}
                        {job.location && (
                          <span className="flex items-center gap-0.5 text-xs text-stone-400">
                            <MapPin className="w-3 h-3" />
                            {job.location}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-2.5">
                        <span className="flex items-center gap-1 text-xs font-semibold text-brand-600 bg-brand-50 px-2 py-1 rounded-lg">
                          <Users className="w-3 h-3" />
                          {job.applicants ?? 0} applicants
                        </span>
                        <div
                          className="flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => openInPipeline(job.id)}
                            className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center"
                            title="Pipeline"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => router.push(`/dashboard/jobs/${job.id}`)}
                            className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => router.push(`/dashboard/jobs/${job.id}/edit`)}
                            className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <PermissionGate permission="DELETE_JOB">
                            <button
                              type="button"
                              onClick={() => handleDeleteClick(job.id, job.title)}
                              className="w-8 h-8 rounded-lg bg-red-50 text-red-500 flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </PermissionGate>
                        </div>
                      </div>
                      <div className="mt-2.5" onClick={(e) => e.stopPropagation()}>
                        {renderFunnel(job.id)}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {/* Desktop: cards or table */}
        {viewMode === 'cards' ? (
          <div className="hidden md:block p-4 sm:p-5">
            {loading ? (
              <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-48 rounded-2xl bg-stone-50 animate-pulse" />
                ))}
              </div>
            ) : pageJobs.length === 0 ? (
              <div className="py-16 text-center">
                <EmptyState message={t('common.noRecordFound') ?? 'No record found.'} />
              </div>
            ) : (
              <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
                {pageJobs.map((job, i) => {
                  const sc = STATUS_CONFIG[job.status] ?? STATUS_CONFIG.Draft;
                  const tc =
                    TYPE_CONFIG[job.type] ?? {
                      bg: 'bg-stone-50',
                      text: 'text-stone-600',
                      border: 'border-stone-200',
                    };
                  return (
                    <motion.div
                      key={job.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="rounded-2xl border border-stone-200 bg-white p-4 hover:border-brand-300 hover:shadow-md transition-all cursor-pointer group"
                      onClick={() => router.push(`/dashboard/jobs/${job.id}`)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center flex-shrink-0">
                          <Briefcase className="w-5 h-5 text-brand-600" />
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold ${sc.bg} ${sc.text}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                          {job.status}
                        </span>
                      </div>
                      <h3 className="mt-3 font-bold text-stone-900 text-sm leading-snug line-clamp-2 group-hover:text-brand-700">
                        {job.title}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md border font-medium ${tc.bg} ${tc.text} ${tc.border}`}
                        >
                          {job.type}
                        </span>
                        {job.department && <span>{job.department}</span>}
                        {job.location && (
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="w-3 h-3" />
                            {job.location}
                          </span>
                        )}
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 bg-brand-50 px-2 py-1 rounded-lg">
                          <Users className="w-3.5 h-3.5" />
                          {job.applicants ?? 0}
                        </span>
                        <span className="text-[11px] text-stone-400">
                          {relativeDate(job.postedAt, t)}
                        </span>
                      </div>
                      <div className="mt-3">{renderFunnel(job.id)}</div>
                      <div
                        className="mt-3 flex items-center gap-1.5 pt-3 border-t border-stone-100"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => router.push(`/dashboard/jobs/${job.id}`)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs font-semibold bg-brand-50 text-brand-700 hover:bg-brand-100"
                        >
                          <Users className="w-3.5 h-3.5" /> Applicants
                        </button>
                        <button
                          type="button"
                          onClick={() => openInPipeline(job.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs font-semibold bg-violet-50 text-violet-700 hover:bg-violet-100"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" /> Pipeline
                        </button>
                        <button
                          type="button"
                          onClick={() => window.open(`/careers/${job.id}`, '_blank')}
                          className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center hover:bg-teal-100"
                          title="Public page"
                        >
                          <Globe className="w-3.5 h-3.5" />
                        </button>
                        <div className="relative">
                          <button
                            type="button"
                            id={`job-action-btn-${job.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActionMenuOpen(actionMenuOpen === job.id ? null : job.id);
                            }}
                            className={`w-9 h-9 rounded-lg flex items-center justify-center border ${
                              actionMenuOpen === job.id
                                ? 'bg-stone-800 text-white border-stone-700'
                                : 'bg-stone-50 text-stone-500 border-stone-200'
                            }`}
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                          <JobActionDropdownPortal
                            isOpen={actionMenuOpen === job.id}
                            onClose={() => setActionMenuOpen(null)}
                            jobId={job.id}
                            jobStatus={job.status}
                            onDeleteClick={() => handleDeleteClick(job.id, job.title)}
                            onToggleStatus={() => handleToggleStatus(job)}
                            onDuplicate={() => void handleDuplicate(job)}
                            onOpenPipeline={() => openInPipeline(job.id)}
                            onCopyLink={() => copyApplyLink(job.id)}
                            router={router}
                          />
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
        <div
          ref={tableScrollRef}
          className="hidden md:block overflow-x-auto scrollbar-thin"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <table className="w-full border-collapse table-fixed" style={{ minWidth: '980px' }}>
            <colgroup>
              <col style={{ width: '24%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '14%' }} />
            </colgroup>
            <thead>
              <tr className="bg-stone-50/90 border-b border-stone-200">
                {[
                  { icon: Briefcase, label: 'Job Title', align: 'left' as const },
                  { icon: Building2, label: 'Department', align: 'left' as const },
                  { icon: MapPin, label: 'Location', align: 'left' as const },
                  { icon: Users, label: 'Pipeline', align: 'left' as const },
                  { icon: CheckCircle2, label: 'Status', align: 'center' as const },
                  { icon: Clock, label: 'Posted', align: 'center' as const },
                  { icon: MoreHorizontal, label: 'Actions', align: 'center' as const },
                ].map(({ icon: Icon, label, align }) => (
                  <th
                    key={label}
                    className={`py-3.5 px-4 text-xs font-bold text-stone-600 uppercase tracking-wider border-r border-stone-200/80 last:border-r-0 ${
                      align === 'center' ? 'text-center' : 'text-left'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center gap-2 ${
                        align === 'center' ? 'justify-center w-full' : ''
                      }`}
                    >
                      <span className="flex items-center justify-center w-5 h-5 rounded-md bg-brand-50 border border-brand-200/70 flex-shrink-0">
                        <Icon className="w-3 h-3 text-brand-600" />
                      </span>
                      {label}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-6">
                    <div className="space-y-3">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="h-14 bg-stone-50 rounded-lg w-full animate-pulse" />
                      ))}
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <EmptyState
                      message={t('common.noRecordFound') ?? 'No record found.'}
                      subMessage={jobs.length === 0 ? undefined : t('jobs.noMatchSearch')}
                    />
                  </td>
                </tr>
              ) : (
                pageJobs.map((job, i) => {
                  const tc =
                    TYPE_CONFIG[job.type] ?? {
                      bg: 'bg-stone-50',
                      text: 'text-stone-600',
                      border: 'border-stone-200',
                    };
                  const sc = STATUS_CONFIG[job.status] ?? STATUS_CONFIG.Draft;
                  return (
                    <motion.tr
                      key={job.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.03 + i * 0.02 }}
                      onClick={() => router.push(`/dashboard/jobs/${job.id}`)}
                      className="border-b border-stone-100 last:border-b-0 hover:bg-brand-50/30 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 border-r border-stone-100 align-middle">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center flex-shrink-0">
                            <Briefcase className="w-4 h-4 text-brand-600" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-stone-900 text-sm truncate" title={job.title}>
                              {job.title}
                            </h3>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border mt-0.5 ${tc.bg} ${tc.text} ${tc.border}`}
                            >
                              {job.type}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-sm text-stone-600 font-medium border-r border-stone-100 align-middle truncate">
                        {job.department || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-sm text-stone-500 border-r border-stone-100 align-middle">
                        <span className="flex items-center gap-1 min-w-0">
                          <MapPin className="w-3.5 h-3.5 flex-shrink-0 text-stone-400" />
                          <span className="truncate">{job.location || '—'}</span>
                        </span>
                      </td>
                      <td
                        className="py-3.5 px-4 border-r border-stone-100 align-middle"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => router.push(`/dashboard/jobs/${job.id}`)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 text-xs font-bold hover:bg-brand-100 transition-colors mb-1.5"
                        >
                          <Users className="w-3.5 h-3.5" />
                          {job.applicants ?? 0}
                        </button>
                        {renderFunnel(job.id)}
                      </td>
                      <td
                        className="py-3.5 px-4 text-center border-r border-stone-100 align-middle"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(job)}
                          title="Click to toggle status"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all hover:opacity-80 ${sc.bg} ${sc.text}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                          {job.status}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-center border-r border-stone-100 align-middle">
                        <span className="inline-flex items-center justify-center gap-1 text-xs text-stone-400 whitespace-nowrap">
                          <Clock className="w-3 h-3" />
                          {relativeDate(job.postedAt, t)}
                        </span>
                      </td>
                      <td
                        className="py-3.5 px-4 align-middle"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openInPipeline(job.id)}
                            className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-50 to-violet-100 hover:from-violet-100 hover:to-violet-200 text-violet-600 flex items-center justify-center transition-all border border-violet-200/50"
                            title="Open in Pipeline"
                          >
                            <ArrowRightLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => router.push(`/dashboard/jobs/${job.id}`)}
                            className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-50 to-brand-100 hover:from-brand-100 hover:to-brand-200 text-brand-600 flex items-center justify-center transition-all border border-brand-200/50"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => router.push(`/dashboard/jobs/${job.id}/edit`)}
                            className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-50 to-amber-100 hover:from-amber-100 hover:to-amber-200 text-amber-600 flex items-center justify-center transition-all border border-amber-200/50"
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <div className="relative">
                            <button
                              type="button"
                              id={`job-action-btn-${job.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActionMenuOpen(actionMenuOpen === job.id ? null : job.id);
                              }}
                              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all border ${
                                actionMenuOpen === job.id
                                  ? 'bg-stone-800 text-white border-stone-700'
                                  : 'bg-gradient-to-br from-stone-50 to-stone-100 text-stone-500 border-stone-200/50 hover:from-stone-100'
                              }`}
                              title="More actions"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                            <JobActionDropdownPortal
                              isOpen={actionMenuOpen === job.id}
                              onClose={() => setActionMenuOpen(null)}
                              jobId={job.id}
                              jobStatus={job.status}
                              onDeleteClick={() => handleDeleteClick(job.id, job.title)}
                              onToggleStatus={() => handleToggleStatus(job)}
                              onDuplicate={() => void handleDuplicate(job)}
                              onOpenPipeline={() => openInPipeline(job.id)}
                              onCopyLink={() => copyApplyLink(job.id)}
                              router={router}
                            />
                          </div>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        )}

        {!loading && filtered.length > 0 && totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 py-4 border-t border-stone-200 bg-stone-50/50">
            <p className="text-sm font-medium text-stone-500">
              Showing {safePage * JOBS_PER_PAGE + 1}–
              {Math.min((safePage + 1) * JOBS_PER_PAGE, filtered.length)} of {filtered.length}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={safePage === 0}
                className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-700 font-medium text-sm hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (safePage < 2) pageNum = i + 1;
                  else if (safePage > totalPages - 3) pageNum = totalPages - 4 + i;
                  else pageNum = safePage - 1 + i;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setPage(pageNum - 1)}
                      className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                        pageNum === safePage + 1
                          ? 'bg-brand-500 text-white'
                          : 'hover:bg-stone-200 text-stone-600'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={safePage >= totalPages - 1}
                className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-700 font-medium text-sm hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </motion.div>

      {/* Create Job Modal */}
      <Modal
        open={createOpen}
        onClose={() => {
          if (!creating) {
            setCreateOpen(false);
            resetCreateForm();
          }
        }}
        title={t('jobs.postNewJob') || 'Post New Job'}
        description="Create a new open position. Applicants can apply via the public careers page."
        size="lg"
      >
        <form onSubmit={handleCreateJob} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                {t('jobEditor.jobTitle')}
              </label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => {
                  setFormTitle(e.target.value);
                  setTitleError(null);
                }}
                placeholder={t('jobEditor.jobTitlePlaceholder')}
                className={`w-full px-4 py-3 rounded-xl border bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 outline-none transition-all ${
                  titleError ? 'border-red-400' : 'border-stone-200 focus:border-brand-500'
                }`}
              />
              {titleError && <p className="text-sm text-red-600 mt-1">{titleError}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                {t('jobEditor.department')}
              </label>
              <input
                type="text"
                value={formDepartment}
                onChange={(e) => setFormDepartment(e.target.value)}
                placeholder={t('jobEditor.departmentPlaceholder')}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                {t('jobEditor.location')}
              </label>
              <input
                type="text"
                value={formLocation}
                onChange={(e) => setFormLocation(e.target.value)}
                placeholder={t('jobEditor.locationPlaceholder')}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                {t('jobEditor.type')}
              </label>
              <PremiumSelect
                value={formType}
                onChange={setFormType}
                options={JOB_TYPES.map((x) => ({ value: x, label: x }))}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Status</label>
              <PremiumSelect
                value={formStatus}
                onChange={setFormStatus}
                options={[
                  { value: 'Active', label: 'Active' },
                  { value: 'Draft', label: 'Draft' },
                  { value: 'Paused', label: 'Paused' },
                ]}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                {t('jobEditor.description')}
              </label>
              <textarea
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                rows={5}
                placeholder={t('jobEditor.descriptionPlaceholder')}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-white text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all resize-y min-h-[120px]"
              />
            </div>
          </div>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              disabled={creating}
              onClick={() => {
                setCreateOpen(false);
                resetCreateForm();
              }}
              className="px-5 py-2.5 rounded-xl border-2 border-stone-200 text-stone-700 font-semibold hover:bg-stone-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating || !formTitle.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-semibold bg-gradient-to-r from-brand-600 to-teal-600 text-white shadow-lg shadow-brand-500/20 disabled:opacity-60"
            >
              <Briefcase className="w-4 h-4" />
              {creating
                ? t('jobEditor.publishing') ?? 'Publishing...'
                : t('jobEditor.publish')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <AnimatePresence>
        {deleteModal?.open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setDeleteModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-red-500 to-red-600 p-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Delete Job</h3>
                    <p className="text-red-100 text-sm">This action cannot be undone</p>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <p className="text-stone-600 mb-6">
                  Are you sure you want to delete{' '}
                  <span className="font-semibold text-stone-900">
                    &quot;{deleteModal?.jobTitle}&quot;
                  </span>
                  ?
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setDeleteModal(null)}
                    className="flex-1 px-5 py-2.5 border border-stone-200 text-stone-700 rounded-xl font-medium hover:bg-stone-50"
                    disabled={deleting}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    disabled={deleting}
                    className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-semibold disabled:opacity-50"
                  >
                    {deleting ? 'Deleting...' : (
                      <>
                        <Trash2 className="w-4 h-4" /> Delete
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
