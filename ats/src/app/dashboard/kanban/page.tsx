'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  DndContext,
  DragOverlay,
  DragStartEvent,
  DragEndEvent,
  useSensor,
  useSensors,
  PointerSensor,
  TouchSensor,
  closestCorners,
} from '@dnd-kit/core';
import { motion } from 'framer-motion';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';
import { ROLE_PERMISSIONS, Role } from '@/lib/roles';
import {
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  ArrowLeftRight,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Plus,
  Briefcase,
  UserPlus,
  Globe,
  Rows3,
  Grid3X3,
  Layers,
  Check,
  Users,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Modal } from '@/components/ui/Modal';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { KanbanColumn } from '@/components/kanban/KanbanColumn';
import { RejectKeepWarmModal, type RejectKeepWarmChoice } from '@/components/kanban/RejectKeepWarmModal';
import {
  loadFieldOptions,
  subscribeFieldOptions,
  DEFAULT_FIELD_OPTIONS,
} from '@/lib/candidate-field-options';
import { stageToDisplay } from '@/lib/api-helpers';
import { useDragScroll } from '@/hooks/useDragScroll';
import { PermissionGate } from '@/components/PermissionGate';

const CARDS_PER_PAGE = 8;
const JOBS_PER_PAGE = 3;

const FALLBACK_STAGE_COLORS = [
  { color: 'text-blue-600', bgColor: 'bg-blue-50', borderColor: 'border-blue-200', icon: 'blue' },
  { color: 'text-amber-600', bgColor: 'bg-amber-50', borderColor: 'border-amber-200', icon: 'amber' },
  { color: 'text-violet-600', bgColor: 'bg-violet-50', borderColor: 'border-violet-200', icon: 'violet' },
  { color: 'text-emerald-600', bgColor: 'bg-emerald-50', borderColor: 'border-emerald-200', icon: 'emerald' },
  { color: 'text-green-600', bgColor: 'bg-green-50', borderColor: 'border-green-200', icon: 'green' },
  { color: 'text-teal-600', bgColor: 'bg-teal-50', borderColor: 'border-teal-200', icon: 'teal' },
  { color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-200', icon: 'red' },
  { color: 'text-stone-600', bgColor: 'bg-stone-50', borderColor: 'border-stone-200', icon: 'stone' },
  { color: 'text-indigo-600', bgColor: 'bg-indigo-50', borderColor: 'border-indigo-200', icon: 'indigo' },
  { color: 'text-rose-600', bgColor: 'bg-rose-50', borderColor: 'border-rose-200', icon: 'rose' },
];

const KNOWN_STAGE_CONFIG: Record<
  string,
  { color: string; bgColor: string; borderColor: string; icon: string; descriptionKey: string }
> = {
  Applied: {
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    icon: 'blue',
    descriptionKey: 'kanban.descriptions.applied',
  },
  Screening: {
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    icon: 'amber',
    descriptionKey: 'kanban.descriptions.screening',
  },
  Interview: {
    color: 'text-violet-600',
    bgColor: 'bg-violet-50',
    borderColor: 'border-violet-200',
    icon: 'violet',
    descriptionKey: 'kanban.descriptions.interview',
  },
  Offer: {
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    icon: 'emerald',
    descriptionKey: 'kanban.descriptions.offer',
  },
  Hired: {
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    icon: 'green',
    descriptionKey: 'kanban.descriptions.hired',
  },
  Rejected: {
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    icon: 'red',
    descriptionKey: 'kanban.descriptions.rejected',
  },
  Joined: {
    color: 'text-teal-600',
    bgColor: 'bg-teal-50',
    borderColor: 'border-teal-200',
    icon: 'teal',
    descriptionKey: 'kanban.descriptions.joined',
  },
  Dropped: {
    color: 'text-stone-600',
    bgColor: 'bg-stone-50',
    borderColor: 'border-stone-200',
    icon: 'stone',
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

type KanbanCardItem = {
  id: string;
  candidateId: string;
  jobId: string;
  name: string;
  position: string;
  source: string;
  status: string;
  email?: string;
  phone?: string;
};

type JobBoard = {
  jobId: string;
  title: string;
  department?: string;
  status?: string;
  byStage: Record<string, KanbanCardItem[]>;
  total: number;
};

function resolveStageConfig(stage: string, index: number) {
  if (KNOWN_STAGE_CONFIG[stage]) return KNOWN_STAGE_CONFIG[stage];
  const palette = FALLBACK_STAGE_COLORS[index % FALLBACK_STAGE_COLORS.length];
  return { ...palette, descriptionKey: '' };
}

function droppableId(jobId: string, stage: string) {
  return `${jobId}::${stage}`;
}

function parseDroppableId(id: string): { jobId: string; stage: string } | null {
  const idx = id.indexOf('::');
  if (idx < 0) return null;
  return { jobId: id.slice(0, idx), stage: id.slice(idx + 2) };
}

function buildCard(a: RawApp, stage: string): KanbanCardItem {
  return {
    id: a.id,
    candidateId: a.candidateId,
    jobId: a.jobId,
    name: a.candidate.name,
    position: a.job?.title ?? '',
    source: a.candidate.source ?? '',
    status: stage,
    email: a.candidate.email,
    phone: a.candidate.phone ?? undefined,
  };
}

function emptyByStage(stages: string[]): Record<string, KanbanCardItem[]> {
  const map: Record<string, KanbanCardItem[]> = {};
  stages.forEach((s) => {
    map[s] = [];
  });
  return map;
}

function JobBoardScroll({
  children,
  boardId,
}: {
  children: React.ReactNode;
  boardId: string;
}) {
  const scrollRef = useDragScroll<HTMLDivElement>('x');
  return (
    <div className="relative group/board">
      <button
        type="button"
        data-no-drag-scroll
        onClick={() => {
          document.getElementById(boardId)?.scrollBy({ left: -280, behavior: 'smooth' });
        }}
        className="absolute left-1 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white shadow border border-stone-200 flex items-center justify-center text-stone-500 opacity-0 group-hover/board:opacity-100 transition-opacity"
        aria-label="Scroll left"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <button
        type="button"
        data-no-drag-scroll
        onClick={() => {
          document.getElementById(boardId)?.scrollBy({ left: 280, behavior: 'smooth' });
        }}
        className="absolute right-1 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white shadow border border-stone-200 flex items-center justify-center text-stone-500 opacity-0 group-hover/board:opacity-100 transition-opacity"
        aria-label="Scroll right"
      >
        <ArrowRight className="w-4 h-4" />
      </button>
      <div
        id={boardId}
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto overflow-y-hidden pb-2 pt-1 scrollbar-hide scroll-smooth"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {children}
      </div>
    </div>
  );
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
  const [activeId, setActiveId] = useState<string | null>(null);
  const [cardsPerPage, setCardsPerPage] = useState(CARDS_PER_PAGE);
  const [jobFilter, setJobFilter] = useState('');
  const [jobPage, setJobPage] = useState(0);
  const [rejectPrompt, setRejectPrompt] = useState<{
    applicationId: string;
    candidateId: string;
    candidateName: string;
  } | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addCandidateId, setAddCandidateId] = useState('');
  const [addJobId, setAddJobId] = useState('');
  const [addStage, setAddStage] = useState('Applied');
  const [adding, setAdding] = useState(false);

  const statsScrollRef = useDragScroll<HTMLDivElement>('x');
  const flowScrollRef = useDragScroll<HTMLDivElement>('x');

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

  const jobBoards: JobBoard[] = useMemo(() => {
    const stageLookup = new Map(stages.map((s) => [s.toLowerCase(), s]));
    const byJob = new Map<string, JobBoard>();

    // Seed active jobs (and any job that already has apps)
    jobs
      .filter((j) => j.status === 'Active' || rawApps.some((a) => a.jobId === j.id))
      .forEach((j) => {
        byJob.set(j.id, {
          jobId: j.id,
          title: j.title,
          department: j.department,
          status: j.status,
          byStage: emptyByStage(stages),
          total: 0,
        });
      });

    rawApps.forEach((a) => {
      const display = stageToDisplay(a.stage);
      const matched =
        stageLookup.get(display.toLowerCase()) || stageLookup.get(a.stage.toLowerCase());
      const stage = matched || stages[0] || 'Applied';
      const jobId = a.jobId;
      if (!byJob.has(jobId)) {
        byJob.set(jobId, {
          jobId,
          title: a.job?.title || 'Untitled role',
          department: a.job?.department,
          status: a.job?.status,
          byStage: emptyByStage(stages),
          total: 0,
        });
      }
      const board = byJob.get(jobId)!;
      if (!board.byStage[stage]) board.byStage[stage] = [];
      board.byStage[stage].push(buildCard(a, stage));
      board.total += 1;
    });

    let list = Array.from(byJob.values()).sort((a, b) => b.total - a.total || a.title.localeCompare(b.title));
    if (jobFilter) list = list.filter((b) => b.jobId === jobFilter);
    return list;
  }, [rawApps, jobs, stages, jobFilter]);

  const globalByStage = useMemo(() => {
    const map = emptyByStage(stages);
    jobBoards.forEach((board) => {
      stages.forEach((s) => {
        map[s] = [...(map[s] || []), ...(board.byStage[s] || [])];
      });
    });
    return map;
  }, [jobBoards, stages]);

  const totalCandidates = useMemo(
    () => jobBoards.reduce((s, b) => s + b.total, 0),
    [jobBoards],
  );

  const jobTotalPages = Math.max(1, Math.ceil(jobBoards.length / JOBS_PER_PAGE));
  const safeJobPage = Math.min(jobPage, jobTotalPages - 1);
  const pageBoards = jobBoards.slice(
    safeJobPage * JOBS_PER_PAGE,
    (safeJobPage + 1) * JOBS_PER_PAGE,
  );

  useEffect(() => {
    setJobPage(0);
  }, [jobFilter]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 10 } }),
  );

  const moveCardToStage = async (applicationId: string, targetStage: string) => {
    if (!canMoveApplication) {
      toast.error(t('kanban.noPermission') || 'You do not have permission to move applications');
      return;
    }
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
    await commitStageMove(applicationId, targetStage);
  };

  const commitStageMove = async (applicationId: string, targetStage: string) => {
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
        setRawApps((prev) =>
          prev.map((a) => (a.id === applicationId ? { ...a, stage: targetStage } : a)),
        );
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

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;
    if (!canMoveApplication) {
      toast.error(t('kanban.noPermission') || 'You do not have permission to move applications');
      return;
    }
    const applicationId = String(active.id);
    const overId = String(over.id);
    if (overId === applicationId) return;

    let targetStage: string | null = null;
    const parsed = parseDroppableId(overId);
    if (parsed) targetStage = parsed.stage;
    else if (stages.includes(overId)) targetStage = overId;
    else {
      const app = rawApps.find((a) => a.id === overId);
      if (app) targetStage = stageToDisplay(app.stage);
    }
    if (targetStage) await moveCardToStage(applicationId, targetStage);
  };

  const handleAddToPipeline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addCandidateId || !addJobId) {
      toast.error('Missing fields', 'Select a candidate and a job');
      return;
    }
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
      toast.success('Added to pipeline', 'Candidate placed on the job board');
      setAddOpen(false);
      setAddCandidateId('');
      setAddJobId('');
      setAddStage(stages[0] || 'Applied');
      await fetchApplications();
      setJobFilter(addJobId);
    } catch {
      toast.error('Could not add', 'Network error');
    } finally {
      setAdding(false);
    }
  };

  const activeCandidate = activeId ? rawApps.find((c) => c.id === activeId) : null;

  const stageTitle = (stage: string) => {
    const key = `kanban.stages.${stage.toLowerCase()}` as keyof typeof t;
    const translated = t(key);
    if (translated && translated !== key) return translated;
    return stage;
  };

  const paginate = (list: KanbanCardItem[]) => list.slice(0, cardsPerPage);

  const densityOptions = [
    {
      value: '4',
      label: '4 cards',
      description: 'Compact columns',
      icon: <Layers className="w-3.5 h-3.5" />,
    },
    {
      value: '6',
      label: '6 cards',
      description: 'Balanced view',
      icon: <Rows3 className="w-3.5 h-3.5" />,
    },
    {
      value: '8',
      label: '8 cards',
      description: 'Default density',
      icon: <Grid3X3 className="w-3.5 h-3.5" />,
    },
    {
      value: '10',
      label: '10 cards',
      description: 'Dense columns',
      icon: <LayoutGrid className="w-3.5 h-3.5" />,
    },
  ];

  const activeJobs = jobs.filter((j) => j.status === 'Active');

  return (
    <div className="space-y-3 overflow-x-hidden">
      <PageHeader icon={LayoutGrid} title={t('kanban.title')} subtitle={t('kanban.subtitle')}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-[180px]">
            <PremiumSelect
              value={String(cardsPerPage)}
              onChange={(v) => setCardsPerPage(Number(v) || CARDS_PER_PAGE)}
              options={densityOptions}
              placeholder="Cards per column"
            />
          </div>
          <PermissionGate permission="CREATE_CANDIDATE">
            <motion.button
              type="button"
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

      {/* Enterprise flow strip */}
      <div
        ref={flowScrollRef}
        className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {[
          {
            icon: Globe,
            title: '1. Attract',
            body: 'Candidates apply via careers page',
            href: '/careers',
          },
          {
            icon: UserPlus,
            title: '2. Capture',
            body: 'Or add manually from Candidates',
            href: '/dashboard/candidates',
          },
          {
            icon: Briefcase,
            title: '3. Assign job',
            body: 'Link to an open position → appears here',
            href: '/dashboard/jobs',
          },
          {
            icon: ArrowLeftRight,
            title: '4. Advance',
            body: 'Drag cards across stages to progress',
            href: null,
          },
        ].map((step) => {
          const Inner = (
            <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border border-stone-200/80 bg-white min-w-[200px] max-w-[240px] shadow-sm hover:border-brand-300 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-brand-50 border border-brand-200/70 flex items-center justify-center flex-shrink-0">
                <step.icon className="w-4 h-4 text-brand-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-stone-800">{step.title}</p>
                <p className="text-[11px] text-stone-500 leading-snug mt-0.5">{step.body}</p>
              </div>
            </div>
          );
          return step.href ? (
            <Link key={step.title} href={step.href} className="flex-shrink-0">
              {Inner}
            </Link>
          ) : (
            <div key={step.title} className="flex-shrink-0">
              {Inner}
            </div>
          );
        })}
      </div>

      {/* Filters + stats */}
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="w-full lg:w-64">
          <PremiumSelect
            value={jobFilter}
            onChange={setJobFilter}
            allowEmpty
            emptyLabel="All open positions"
            placeholder="Filter by job"
            options={jobBoards.map((b) => ({
              value: b.jobId,
              label: b.title,
              description: `${b.total} in pipeline${b.department ? ` · ${b.department}` : ''}`,
              icon: <Briefcase className="w-3.5 h-3.5" />,
            }))}
          />
        </div>
        <div className="flex items-center gap-2 text-xs text-stone-500">
          <Users className="w-3.5 h-3.5" />
          <span className="font-semibold text-stone-700">{totalCandidates}</span> applications ·{' '}
          <span className="font-semibold text-stone-700">{jobBoards.length}</span> job boards
        </div>
        <div className="lg:ml-auto flex items-center gap-2 text-[11px] text-stone-400">
          <ArrowLeftRight className="w-3.5 h-3.5" />
          Drag boards sideways · drag cards to move stage
        </div>
      </div>

      {/* Global stage stats — drag scroll, no scrollbar */}
      <div
        ref={statsScrollRef}
        className="flex gap-3 overflow-x-auto scrollbar-hide scroll-smooth"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {stages.map((stage, idx) => {
          const count = (globalByStage[stage] || []).length;
          const config = resolveStageConfig(stage, idx);
          return (
            <div
              key={stage}
              className={`flex-shrink-0 rounded-xl border ${config.borderColor} ${config.bgColor} p-3`}
              style={{ width: 'clamp(130px, calc((100vw - 12rem) / 4), 190px)' }}
            >
              <div className="flex items-center justify-between gap-2 min-w-0">
                <span className={`text-xs font-semibold truncate ${config.color}`}>
                  {stageTitle(stage)}
                </span>
                <span className={`text-lg font-bold flex-shrink-0 ${config.color}`}>{count}</span>
              </div>
              <p className="text-[10px] text-stone-500 mt-1 truncate">
                {config.descriptionKey ? t(config.descriptionKey) : 'Pipeline stage'}
              </p>
            </div>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
              <div className="h-5 w-48 bg-stone-200 rounded-lg" />
              <div className="flex gap-3 overflow-hidden">
                {[1, 2, 3, 4].map((j) => (
                  <div key={j} className="w-64 h-48 bg-stone-100 rounded-xl flex-shrink-0" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : jobBoards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50/50 p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-200 mx-auto flex items-center justify-center">
            <LayoutGrid className="w-7 h-7 text-brand-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-stone-900">No pipeline yet</h3>
            <p className="text-sm text-stone-500 mt-1 max-w-md mx-auto">
              Create an open position, then add candidates (or let them apply on careers). Each job
              gets its own pipeline board row below.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Link
              href="/dashboard/jobs?create=1"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-teal-600 text-white text-sm font-semibold"
            >
              <Briefcase className="w-4 h-4" /> Post a job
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
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="space-y-4">
            {pageBoards.map((board) => (
              <motion.section
                key={board.jobId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-stone-200/80 bg-white shadow-[var(--shadow-card)] overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-stone-100 bg-gradient-to-r from-stone-50/80 to-white">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center flex-shrink-0">
                      <Briefcase className="w-4 h-4 text-brand-600" />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/dashboard/jobs/${board.jobId}`}
                        className="font-bold text-stone-900 text-sm hover:text-brand-700 truncate block"
                      >
                        {board.title}
                      </Link>
                      <p className="text-[11px] text-stone-500 truncate">
                        {board.department || 'General'}
                        {board.status ? ` · ${board.status}` : ''} · {board.total} in pipeline
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/dashboard/jobs/${board.jobId}`}
                      className="text-xs font-semibold text-brand-600 hover:text-brand-700 px-2.5 py-1.5 rounded-lg hover:bg-brand-50"
                    >
                      Applicants
                    </Link>
                    <PermissionGate permission="CREATE_CANDIDATE">
                      <button
                        type="button"
                        onClick={() => {
                          setAddJobId(board.jobId);
                          setAddStage(stages[0] || 'Applied');
                          setAddOpen(true);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 hover:text-brand-700 px-2.5 py-1.5 rounded-lg border border-stone-200 hover:border-brand-300 hover:bg-brand-50"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </PermissionGate>
                  </div>
                </div>

                <div className="p-3">
                  <JobBoardScroll boardId={`board-${board.jobId}`}>
                    {stages.map((stage, idx) => {
                      const allInStage = board.byStage[stage] || [];
                      const shown = paginate(allInStage);
                      const config = resolveStageConfig(stage, idx);
                      const configWithTranslation = {
                        ...config,
                        description: config.descriptionKey
                          ? t(config.descriptionKey)
                          : 'Pipeline stage',
                      };
                      return (
                        <KanbanColumn
                          key={`${board.jobId}-${stage}`}
                          id={droppableId(board.jobId, stage)}
                          title={stageTitle(stage)}
                          config={configWithTranslation}
                          candidates={shown}
                          count={allInStage.length}
                          allStages={stages}
                          currentStage={stage}
                          canMove={canMoveApplication}
                          compact
                          onMoveToStage={(cardId, targetStage) =>
                            moveCardToStage(cardId, targetStage)
                          }
                          footer={
                            allInStage.length > shown.length ? (
                              <button
                                type="button"
                                onClick={() => setCardsPerPage(Math.max(allInStage.length, 10))}
                                className="w-full text-center text-[11px] font-semibold text-brand-600 hover:text-brand-700"
                              >
                                View all {allInStage.length}
                              </button>
                            ) : null
                          }
                        />
                      );
                    })}
                  </JobBoardScroll>
                </div>
              </motion.section>
            ))}
          </div>

          {/* Job-board pagination */}
          {jobTotalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 py-2">
              <p className="text-sm text-stone-500">
                Job boards {safeJobPage * JOBS_PER_PAGE + 1}–
                {Math.min((safeJobPage + 1) * JOBS_PER_PAGE, jobBoards.length)} of{' '}
                {jobBoards.length}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setJobPage((p) => Math.max(0, p - 1))}
                  disabled={safeJobPage === 0}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm font-medium disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: jobTotalPages }, (_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setJobPage(i)}
                      className={`w-8 h-8 rounded-lg text-sm font-semibold ${
                        i === safeJobPage
                          ? 'bg-brand-500 text-white'
                          : 'text-stone-600 hover:bg-stone-100'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setJobPage((p) => Math.min(jobTotalPages - 1, p + 1))}
                  disabled={safeJobPage >= jobTotalPages - 1}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm font-medium disabled:opacity-40"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <DragOverlay>
            {activeCandidate ? (
              <div className="w-64 rounded-xl border-2 border-brand-500/50 bg-white shadow-2xl p-4 cursor-grabbing">
                <p className="font-semibold text-stone-900 truncate">
                  {activeCandidate.candidate.name}
                </p>
                <p className="text-xs text-stone-500 truncate">
                  {activeCandidate.job?.title || ''}
                </p>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Add to pipeline modal */}
      <Modal
        open={addOpen}
        onClose={() => !adding && setAddOpen(false)}
        title="Add to pipeline"
        description="Place an existing candidate onto a job board at a starting stage."
        size="md"
      >
        <form onSubmit={handleAddToPipeline} className="space-y-4">
          <div className="rounded-xl border border-brand-100 bg-brand-50/40 p-3 text-xs text-stone-600 space-y-1">
            <p className="font-semibold text-brand-800 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> How the pipeline works
            </p>
            <p>
              Applications only appear when a candidate is linked to a job (careers apply, Add
              Candidate with a job, or this form). Each open position has its own board row.
            </p>
          </div>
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
              placeholder="Select candidate"
            />
            {candidates.length === 0 && (
              <p className="text-xs text-stone-400 mt-1">
                No candidates yet —{' '}
                <Link href="/dashboard/candidates" className="text-brand-600 font-semibold">
                  add one first
                </Link>
              </p>
            )}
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
              placeholder="Select job"
            />
            {activeJobs.length === 0 && (
              <p className="text-xs text-stone-400 mt-1">
                No active jobs —{' '}
                <Link href="/dashboard/jobs?create=1" className="text-brand-600 font-semibold">
                  post a job
                </Link>
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-semibold text-stone-700 mb-1.5">Start stage</label>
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
                  <Check className="w-4 h-4" /> Add to board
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
    </div>
  );
}
