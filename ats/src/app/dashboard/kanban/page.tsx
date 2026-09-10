'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';
import { ROLE_PERMISSIONS, Role } from '@/lib/roles';
import {
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Plus,
  Briefcase,
  Rows3,
  Grid3X3,
  Layers,
  Check,
  Users,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Modal } from '@/components/ui/Modal';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { CandidatePipelineRow } from '@/components/kanban/CandidatePipelineRow';
import { PipelineTour } from '@/components/kanban/PipelineTour';
import { RejectKeepWarmModal, type RejectKeepWarmChoice } from '@/components/kanban/RejectKeepWarmModal';
import {
  loadFieldOptions,
  subscribeFieldOptions,
  DEFAULT_FIELD_OPTIONS,
} from '@/lib/candidate-field-options';
import { stageToDisplay } from '@/lib/api-helpers';
import { useDragScroll } from '@/hooks/useDragScroll';
import { PermissionGate } from '@/components/PermissionGate';

const ROWS_PER_PAGE = 8;

const FALLBACK_STAGE_COLORS = [
  { color: 'text-blue-600', bgColor: 'bg-blue-50', borderColor: 'border-blue-200' },
  { color: 'text-amber-600', bgColor: 'bg-amber-50', borderColor: 'border-amber-200' },
  { color: 'text-violet-600', bgColor: 'bg-violet-50', borderColor: 'border-violet-200' },
  { color: 'text-emerald-600', bgColor: 'bg-emerald-50', borderColor: 'border-emerald-200' },
  { color: 'text-green-600', bgColor: 'bg-green-50', borderColor: 'border-green-200' },
  { color: 'text-teal-600', bgColor: 'bg-teal-50', borderColor: 'border-teal-200' },
  { color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-200' },
  { color: 'text-stone-600', bgColor: 'bg-stone-50', borderColor: 'border-stone-200' },
  { color: 'text-indigo-600', bgColor: 'bg-indigo-50', borderColor: 'border-indigo-200' },
  { color: 'text-rose-600', bgColor: 'bg-rose-50', borderColor: 'border-rose-200' },
];

const KNOWN_STAGE_CONFIG: Record<
  string,
  { color: string; bgColor: string; borderColor: string; descriptionKey: string }
> = {
  Applied: {
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    descriptionKey: 'kanban.descriptions.applied',
  },
  Screening: {
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    descriptionKey: 'kanban.descriptions.screening',
  },
  Interview: {
    color: 'text-violet-600',
    bgColor: 'bg-violet-50',
    borderColor: 'border-violet-200',
    descriptionKey: 'kanban.descriptions.interview',
  },
  Offer: {
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    descriptionKey: 'kanban.descriptions.offer',
  },
  Hired: {
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    descriptionKey: 'kanban.descriptions.hired',
  },
  Rejected: {
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    descriptionKey: 'kanban.descriptions.rejected',
  },
  Joined: {
    color: 'text-teal-600',
    bgColor: 'bg-teal-50',
    borderColor: 'border-teal-200',
    descriptionKey: 'kanban.descriptions.joined',
  },
  Dropped: {
    color: 'text-stone-600',
    bgColor: 'bg-stone-50',
    borderColor: 'border-stone-200',
    descriptionKey: 'kanban.descriptions.dropped',
  },
};

type RawApp = {
  id: string;
  candidateId: string;
  jobId: string;
  stage: string;
  candidate: { name: string; source?: string; email?: string; phone?: string };
  job: { id: string; title: string; status?: string; department?: string } | null;
};

type RowItem = {
  id: string;
  candidateId: string;
  jobId: string;
  name: string;
  email?: string;
  phone?: string;
  jobTitle: string;
  source?: string;
  stage: string;
};

function resolveStageConfig(stage: string, index: number) {
  if (KNOWN_STAGE_CONFIG[stage]) return KNOWN_STAGE_CONFIG[stage];
  const palette = FALLBACK_STAGE_COLORS[index % FALLBACK_STAGE_COLORS.length];
  return { ...palette, descriptionKey: '' };
}

export default function KanbanPage() {
  const { t } = useLocale();
  const toast = useToast();
  const { user } = useAuth();
  const userRole = user?.role as Role | undefined;
  const userPermissions = userRole ? (ROLE_PERMISSIONS[userRole] ?? []) : [];
  const canMoveApplication = userPermissions.includes('MOVE_APPLICATION');

  const [stages, setStages] = useState<string[]>(() =>
    typeof window !== 'undefined'
      ? loadFieldOptions().statuses
      : [...DEFAULT_FIELD_OPTIONS.statuses],
  );
  const [rawApps, setRawApps] = useState<RawApp[]>([]);
  const [jobs, setJobs] = useState<
    { id: string; title: string; status: string; department?: string }[]
  >([]);
  const [candidates, setCandidates] = useState<{ id: string; name: string; email: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [rowsPerPage, setRowsPerPage] = useState(ROWS_PER_PAGE);
  const [jobFilter, setJobFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [page, setPage] = useState(0);
  const [rejectPrompt, setRejectPrompt] = useState<{
    applicationId: string;
    candidateId: string;
    candidateName: string;
  } | null>(null);
  const [moveConfirm, setMoveConfirm] = useState<{
    applicationId: string;
    candidateName: string;
    fromStage: string;
    toStage: string;
  } | null>(null);
  const [moving, setMoving] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [addCandidateId, setAddCandidateId] = useState('');
  const [addJobId, setAddJobId] = useState('');
  const [addStage, setAddStage] = useState('Applied');
  const [adding, setAdding] = useState(false);

  const statsScrollRef = useDragScroll<HTMLDivElement>('x');

  const syncStages = useCallback((nextStages: string[]) => {
    const list = nextStages.length > 0 ? nextStages : [...DEFAULT_FIELD_OPTIONS.statuses];
    setStages(list);
  }, []);

  useEffect(() => {
    syncStages(loadFieldOptions().statuses);
    return subscribeFieldOptions((opts) => syncStages(opts.statuses));
  }, [syncStages]);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const [appsRes, jobsRes] = await Promise.all([
        fetch('/api/applications', { credentials: 'include', cache: 'no-store' }),
        fetch('/api/jobs', { credentials: 'include', cache: 'no-store' }),
      ]);
      if (!appsRes.ok) throw new Error('Failed');
      const appsJson = await appsRes.json();
      const list = (appsJson.applications ?? []) as RawApp[];
      setRawApps(list);

      if (jobsRes.ok) {
        const jobsJson = await jobsRes.json();
        const jobList = (Array.isArray(jobsJson) ? jobsJson : jobsJson.jobs ?? []) as {
          id: string;
          title: string;
          status: string;
          department?: string;
        }[];
        setJobs(jobList);
      }

      const fromData = new Set<string>();
      list.forEach((a) => fromData.add(stageToDisplay(a.stage)));
      const opts = loadFieldOptions().statuses;
      const merged = [...opts];
      fromData.forEach((s) => {
        if (!merged.some((x) => x.toLowerCase() === s.toLowerCase())) merged.push(s);
      });
      if (merged.length !== opts.length) syncStages(merged);
    } catch {
      setRawApps([]);
    } finally {
      setLoading(false);
    }
  }, [syncStages]);

  useEffect(() => {
    void fetchApplications();
  }, [fetchApplications]);

  // Deep-link from Open Positions: /dashboard/kanban?job=<id>
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const job = params.get('job');
    if (job) {
      setJobFilter(job);
      const url = new URL(window.location.href);
      url.searchParams.delete('job');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }, []);

  useEffect(() => {
    if (!addOpen) return;
    fetch('/api/candidates?limit=200', { credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = (data?.candidates ?? data ?? []) as {
          id: string;
          name: string;
          email: string;
        }[];
        if (Array.isArray(list)) {
          setCandidates(
            list.map((c) => ({ id: String(c.id), name: c.name, email: c.email || '' })),
          );
        }
      })
      .catch(() => setCandidates([]));
  }, [addOpen]);

  const rows: RowItem[] = useMemo(() => {
    const stageLookup = new Map(stages.map((s) => [s.toLowerCase(), s]));
    return rawApps.map((a) => {
      const display = stageToDisplay(a.stage);
      const matched =
        stageLookup.get(display.toLowerCase()) || stageLookup.get(a.stage.toLowerCase());
      return {
        id: a.id,
        candidateId: a.candidateId,
        jobId: a.jobId,
        name: a.candidate.name,
        email: a.candidate.email,
        phone: a.candidate.phone,
        jobTitle: a.job?.title || 'Untitled role',
        source: a.candidate.source,
        stage: matched || stages[0] || display,
      };
    });
  }, [rawApps, stages]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (jobFilter && r.jobId !== jobFilter) return false;
      if (stageFilter && r.stage.toLowerCase() !== stageFilter.toLowerCase()) return false;
      return true;
    });
  }, [rows, jobFilter, stageFilter]);

  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    stages.forEach((s) => {
      counts[s] = 0;
    });
    filteredRows.forEach((r) => {
      counts[r.stage] = (counts[r.stage] ?? 0) + 1;
    });
    return counts;
  }, [filteredRows, stages]);

  const jobOptions = useMemo(() => {
    const map = new Map<string, { title: string; count: number }>();
    rows.forEach((r) => {
      const cur = map.get(r.jobId);
      if (cur) cur.count += 1;
      else map.set(r.jobId, { title: r.jobTitle, count: 1 });
    });
    jobs
      .filter((j) => j.status === 'Active')
      .forEach((j) => {
        if (!map.has(j.id)) map.set(j.id, { title: j.title, count: 0 });
      });
    return Array.from(map.entries()).map(([id, v]) => ({
      id,
      title: v.title,
      count: v.count,
    }));
  }, [rows, jobs]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = filteredRows.slice(
    safePage * rowsPerPage,
    (safePage + 1) * rowsPerPage,
  );

  useEffect(() => {
    setPage(0);
  }, [jobFilter, stageFilter, rowsPerPage]);

  const moveCardToStage = async (applicationId: string, targetStage: string) => {
    if (!canMoveApplication) {
      toast.error(t('kanban.noPermission') || 'You do not have permission to move applications');
      return;
    }
    const row = rows.find((r) => r.id === applicationId);
    if (row && row.stage === targetStage) return;

    if (targetStage === 'Rejected') {
      const card = rawApps.find((c) => c.id === applicationId);
      if (card?.candidateId) {
        setRejectPrompt({
          applicationId,
          candidateId: card.candidateId,
          candidateName: card.candidate.name,
        });
        return;
      }
    }

    setMoveConfirm({
      applicationId,
      candidateName: row?.name || 'this candidate',
      fromStage: row?.stage || 'Current',
      toStage: targetStage,
    });
  };

  const confirmStageMove = async () => {
    if (!moveConfirm) return;
    setMoving(true);
    try {
      await commitStageMove(moveConfirm.applicationId, moveConfirm.toStage);
      setMoveConfirm(null);
    } finally {
      setMoving(false);
    }
  };

  const commitStageMove = async (applicationId: string, targetStage: string) => {
    // Optimistic update
    setRawApps((prev) =>
      prev.map((a) => (a.id === applicationId ? { ...a, stage: targetStage } : a)),
    );
    try {
      const res = await fetch(`/api/applications/${applicationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ stage: targetStage }),
      });
      if (res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          hrmsSynced?: boolean;
          hrmsEmployeeCode?: string | null;
          hrmsOnboardingId?: string | null;
          hrmsError?: string | null;
        };
        toast.success(t('kanban.title'), t('kanban.stageUpdated', { stage: targetStage }));
        if (targetStage === 'Hired') {
          if (data.hrmsSynced) {
            const code = data.hrmsEmployeeCode ? ` (${data.hrmsEmployeeCode})` : '';
            toast.success(
              'HRMS sync',
              data.hrmsOnboardingId
                ? `Employee + onboarding created${code}`
                : `Employee created${code}`,
            );
          } else {
            toast.warning(
              'HRMS sync',
              data.hrmsError || 'Hired in ATS, but HRMS sync did not complete.',
            );
          }
        }
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(
          t('common.error'),
          (data as { error?: string })?.error ?? t('kanban.updateFailed'),
        );
        fetchApplications();
      }
    } catch {
      toast.error(t('common.error'), t('kanban.updateFailed'));
      fetchApplications();
    }
  };

  const handleRejectKeepWarm = async (choice: RejectKeepWarmChoice) => {
    const prompt = rejectPrompt;
    setRejectPrompt(null);
    if (!prompt) return;
    await commitStageMove(prompt.applicationId, 'Rejected');
    if (!choice.addToTalentPool) return;
    try {
      const res = await fetch('/api/talent-pools/add-on-reject', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId: prompt.candidateId,
          grantConsent: choice.grantConsent,
          poolType: 'silver_medalist',
          reason: 'rejected_keep_warm',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) toast.success('Talent pool', 'Candidate kept warm in Silver medalists');
      else if (data.code === 'CONSENT_REQUIRED') {
        toast.warning('Not added to pool', 'Rejected without talent-pool consent.');
      } else toast.warning('Pool skipped', data.error || 'Could not add to talent pool');
    } catch {
      toast.warning('Pool skipped', 'Rejected, but talent-pool update failed');
    }
  };

  const handleAddToPipeline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addCandidateId || !addJobId) {
      toast.error('Missing fields', 'Select a candidate and a job');
      return;
    }
    const jobIdToFilter = addJobId;
    setAdding(true);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateId: addCandidateId,
          jobId: addJobId,
          stage: addStage || 'Applied',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error('Could not add', data?.error || 'Failed to add to pipeline');
        setAdding(false);
        return;
      }
      toast.success('Added to pipeline', 'Candidate is now on the board');
      setAddOpen(false);
      setAddCandidateId('');
      setAddJobId('');
      setAddStage(stages[0] || 'Applied');
      await fetchApplications();
      setJobFilter(jobIdToFilter);
    } catch {
      toast.error('Could not add', 'Network error');
    } finally {
      setAdding(false);
    }
  };

  const stageTitle = (stage: string) => {
    const key = `kanban.stages.${stage.toLowerCase()}` as keyof typeof t;
    const translated = t(key);
    if (translated && translated !== key) return translated;
    return stage;
  };

  const densityOptions = [
    {
      value: '5',
      label: '5 candidates',
      description: 'Fewer per page',
      icon: <Layers className="w-3.5 h-3.5" />,
    },
    {
      value: '8',
      label: '8 candidates',
      description: 'Recommended',
      icon: <Rows3 className="w-3.5 h-3.5" />,
    },
    {
      value: '12',
      label: '12 candidates',
      description: 'More per page',
      icon: <Grid3X3 className="w-3.5 h-3.5" />,
    },
    {
      value: '20',
      label: '20 candidates',
      description: 'Dense list',
      icon: <LayoutGrid className="w-3.5 h-3.5" />,
    },
  ];

  const activeJobs = jobs.filter((j) => j.status === 'Active');

  return (
    <div className="space-y-3 overflow-x-hidden pb-16">
      <PageHeader icon={LayoutGrid} title={t('kanban.title')} subtitle={t('kanban.subtitle')}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-[180px]" data-tour="pipeline-density">
            <PremiumSelect
              value={String(rowsPerPage)}
              onChange={(v) => setRowsPerPage(Number(v) || ROWS_PER_PAGE)}
              options={densityOptions}
              placeholder="Candidates per page"
            />
          </div>
          <PermissionGate permission="CREATE_CANDIDATE">
            <motion.button
              type="button"
              data-tour="pipeline-add"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setAddStage(stages[0] || 'Applied');
                setAddOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold bg-gradient-to-r from-brand-600 to-teal-600 text-white text-sm shadow-lg shadow-brand-500/20"
            >
              <Plus className="w-4 h-4" />
              Add to pipeline
            </motion.button>
          </PermissionGate>
        </div>
      </PageHeader>

      {/* Filters */}
      <div
        data-tour="pipeline-filters"
        className="flex flex-col lg:flex-row gap-3 lg:items-center rounded-xl border border-stone-200/80 bg-white p-3 shadow-sm"
      >
        <div className="w-full lg:w-64">
          <PremiumSelect
            value={jobFilter}
            onChange={setJobFilter}
            allowEmpty
            emptyLabel="All open positions"
            placeholder="Filter by position"
            options={jobOptions.map((b) => ({
              value: b.id,
              label: b.title,
              description: `${b.count} in pipeline`,
              icon: <Briefcase className="w-3.5 h-3.5" />,
            }))}
          />
        </div>
        <div className="w-full lg:w-52">
          <PremiumSelect
            value={stageFilter}
            onChange={setStageFilter}
            allowEmpty
            emptyLabel="All stages"
            placeholder="Filter by stage"
            options={stages.map((s, i) => ({
              value: s,
              label: stageTitle(s),
              description: `${stageCounts[s] ?? 0} candidates`,
              icon: (
                <span
                  className={`w-2 h-2 rounded-full ${resolveStageConfig(s, i).bgColor.replace('50', '500')}`}
                />
              ),
            }))}
          />
        </div>
        <div className="flex items-center gap-2 text-xs text-stone-500 lg:ml-auto">
          <Users className="w-3.5 h-3.5" />
          <span className="font-semibold text-stone-700">{filteredRows.length}</span>
          {filteredRows.length === 1 ? ' candidate' : ' candidates'} on the board
        </div>
      </div>

      {/* Live stage stats */}
      <div
        ref={statsScrollRef}
        data-tour="pipeline-stats"
        className="flex gap-3 overflow-x-auto scrollbar-hide scroll-smooth"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {stages.map((stage, idx) => {
          const count = stageCounts[stage] ?? 0;
          const config = resolveStageConfig(stage, idx);
          const active = stageFilter === stage;
          return (
            <button
              type="button"
              key={stage}
              onClick={() => setStageFilter(active ? '' : stage)}
              className={`flex-shrink-0 rounded-xl border p-3 text-left transition-all ${config.borderColor} ${config.bgColor} ${
                active ? 'ring-2 ring-brand-400' : ''
              }`}
              style={{ width: 'clamp(120px, calc((100vw - 12rem) / 4), 180px)' }}
            >
              <div className="flex items-center justify-between gap-2 min-w-0">
                <span className={`text-xs font-semibold truncate ${config.color}`}>
                  {stageTitle(stage)}
                </span>
                <span className={`text-lg font-bold flex-shrink-0 ${config.color}`}>{count}</span>
              </div>
              <p className="text-[10px] text-stone-500 mt-1 truncate">
                {config.descriptionKey ? t(config.descriptionKey) : 'In this stage'}
              </p>
            </button>
          );
        })}
      </div>

      {/* One row per candidate */}
      <div data-tour="pipeline-rows" className="space-y-2.5 min-h-[240px]">
        {loading ? (
          <div className="space-y-2.5 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-[72px] rounded-2xl border border-stone-200 bg-stone-50" />
            ))}
          </div>
        ) : pageRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50/50 p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-200 mx-auto flex items-center justify-center">
              <LayoutGrid className="w-7 h-7 text-brand-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-stone-900">No candidates in the pipeline</h3>
              <p className="text-sm text-stone-500 mt-1 max-w-md mx-auto">
                Candidates appear here when they apply through Careers, when you add them with a job
                selected, or when you use Add to pipeline.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Link
                href="/dashboard/jobs?create=1"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-teal-600 text-white text-sm font-semibold"
              >
                <Briefcase className="w-4 h-4" /> Create a position
              </Link>
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-stone-200 text-stone-700 text-sm font-semibold hover:bg-white"
              >
                <Plus className="w-4 h-4" /> Add to pipeline
              </button>
            </div>
          </div>
        ) : (
          pageRows.map((row) => (
            <CandidatePipelineRow
              key={row.id}
              applicationId={row.id}
              candidateId={row.candidateId}
              name={row.name}
              email={row.email}
              phone={row.phone}
              jobTitle={row.jobTitle}
              source={row.source}
              currentStage={row.stage}
              stages={stages}
              stageConfig={resolveStageConfig}
              canMove={canMoveApplication}
              onMoveToStage={moveCardToStage}
            />
          ))
        )}
      </div>

      {!loading && filteredRows.length > 0 && totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 py-2">
          <p className="text-sm text-stone-500">
            Showing {safePage * rowsPerPage + 1}–
            {Math.min((safePage + 1) * rowsPerPage, filteredRows.length)} of {filteredRows.length}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={safePage === 0}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm font-medium disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                let pageNum = i;
                if (totalPages > 7) {
                  if (safePage < 3) pageNum = i;
                  else if (safePage > totalPages - 4) pageNum = totalPages - 7 + i;
                  else pageNum = safePage - 3 + i;
                }
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    className={`w-8 h-8 rounded-lg text-sm font-semibold ${
                      pageNum === safePage
                        ? 'bg-brand-500 text-white'
                        : 'text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    {pageNum + 1}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={safePage >= totalPages - 1}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm font-medium disabled:opacity-40"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <Modal
        open={addOpen}
        onClose={() => !adding && setAddOpen(false)}
        title="Add to pipeline"
        description="Assign a candidate to an open position and choose their starting stage."
        size="md"
      >
        <form onSubmit={handleAddToPipeline} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Candidate</label>
            <PremiumSelect
              value={addCandidateId}
              onChange={setAddCandidateId}
              options={candidates.map((c) => ({
                value: c.id,
                label: c.name,
                description: c.email,
                icon: <Users className="w-3.5 h-3.5" />,
              }))}
              placeholder="Select a candidate"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Open position</label>
            <PremiumSelect
              value={addJobId}
              onChange={setAddJobId}
              options={activeJobs.map((j) => ({
                value: j.id,
                label: j.title,
                description: j.department,
                icon: <Briefcase className="w-3.5 h-3.5" />,
              }))}
              placeholder="Select a position"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Starting stage</label>
            <PremiumSelect
              value={addStage}
              onChange={setAddStage}
              options={stages.map((s, i) => ({
                value: s,
                label: s,
                icon: (
                  <span
                    className={`w-2 h-2 rounded-full ${resolveStageConfig(s, i).bgColor.replace('50', '500')}`}
                  />
                ),
              }))}
            />
          </div>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              disabled={adding}
              onClick={() => setAddOpen(false)}
              className="px-5 py-2.5 rounded-xl border-2 border-stone-200 text-stone-700 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={adding || !addCandidateId || !addJobId}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold bg-gradient-to-r from-brand-600 to-teal-600 text-white disabled:opacity-60"
            >
              {adding ? (
                'Adding…'
              ) : (
                <>
                  <Check className="w-4 h-4" /> Add to pipeline
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {rejectPrompt && (
        <RejectKeepWarmModal
          candidateName={rejectPrompt.candidateName}
          onConfirm={(choice) => void handleRejectKeepWarm(choice)}
          onCancel={() => setRejectPrompt(null)}
        />
      )}

      <Modal
        open={!!moveConfirm}
        onClose={() => !moving && setMoveConfirm(null)}
        title="Confirm stage change"
        description="Please confirm before updating this candidate’s hiring stage."
        size="sm"
        closeOnBackdrop
        zClassName="z-[200]"
      >
        {moveConfirm && (
          <div className="space-y-4">
            <p className="text-sm text-stone-600 leading-relaxed">
              Move <span className="font-semibold text-stone-900">{moveConfirm.candidateName}</span>{' '}
              from <span className="font-semibold text-stone-800">{moveConfirm.fromStage}</span> to{' '}
              <span className="font-semibold text-brand-700">{moveConfirm.toStage}</span>?
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                disabled={moving}
                onClick={() => setMoveConfirm(null)}
                className="px-4 py-2.5 rounded-xl border-2 border-stone-200 text-stone-700 font-semibold text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={moving}
                onClick={() => void confirmStageMove()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm bg-gradient-to-r from-brand-600 to-teal-600 text-white disabled:opacity-60"
              >
                {moving ? 'Updating…' : 'Confirm move'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <PipelineTour />
    </div>
  );
}
