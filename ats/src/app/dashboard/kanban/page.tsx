'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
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
import { motion, AnimatePresence } from 'framer-motion';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';
import { ROLE_PERMISSIONS, Role } from '@/lib/roles';
import {
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowLeftRight,
  Sparkles,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { KanbanColumn } from '@/components/kanban/KanbanColumn';
import { RejectKeepWarmModal, type RejectKeepWarmChoice } from '@/components/kanban/RejectKeepWarmModal';
import {
  loadFieldOptions,
  subscribeFieldOptions,
  DEFAULT_FIELD_OPTIONS,
} from '@/lib/candidate-field-options';
import { stageToDisplay } from '@/lib/api-helpers';
import { useDragScroll } from '@/hooks/useDragScroll';

const CARDS_PER_PAGE = 8;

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
  { color: 'text-cyan-600', bgColor: 'bg-cyan-50', borderColor: 'border-cyan-200', icon: 'cyan' },
  { color: 'text-orange-600', bgColor: 'bg-orange-50', borderColor: 'border-orange-200', icon: 'orange' },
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

type KanbanCardItem = {
  id: string;
  candidateId: string;
  name: string;
  position: string;
  source: string;
  status: string;
  email?: string;
  phone?: string;
};

function resolveStageConfig(stage: string, index: number) {
  if (KNOWN_STAGE_CONFIG[stage]) return KNOWN_STAGE_CONFIG[stage];
  const palette = FALLBACK_STAGE_COLORS[index % FALLBACK_STAGE_COLORS.length];
  return { ...palette, descriptionKey: '' };
}

function buildByStage(
  applications: {
    id: string;
    candidateId: string;
    stage: string;
    candidate: { name: string; source?: string; email?: string; phone?: string };
    job: { title: string } | null;
  }[],
  stages: string[],
): Record<string, KanbanCardItem[]> {
  const map: Record<string, KanbanCardItem[]> = {};
  stages.forEach((s) => {
    map[s] = [];
  });
  const stageLookup = new Map(stages.map((s) => [s.toLowerCase(), s]));

  applications.forEach((a) => {
    const display = stageToDisplay(a.stage);
    const matched = stageLookup.get(display.toLowerCase()) || stageLookup.get(a.stage.toLowerCase());
    const stage = matched || (stages[0] ?? 'Applied');
    if (!map[stage]) map[stage] = [];
    map[stage].push({
      id: a.id,
      candidateId: a.candidateId,
      name: a.candidate.name,
      position: a.job?.title ?? '',
      source: a.candidate.source ?? '',
      status: stage,
      email: a.candidate.email,
      phone: a.candidate.phone ?? undefined,
    });
  });
  return map;
}

function emptyByStage(stages: string[]): Record<string, KanbanCardItem[]> {
  const map: Record<string, KanbanCardItem[]> = {};
  stages.forEach((s) => {
    map[s] = [];
  });
  return map;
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
  const [byStage, setByStage] = useState<Record<string, KanbanCardItem[]>>(() =>
    emptyByStage(stages),
  );
  const [rawApps, setRawApps] = useState<
    {
      id: string;
      candidateId: string;
      stage: string;
      candidate: { name: string; source?: string; email?: string; phone?: string };
      job: { title: string } | null;
    }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pagination, setPagination] = useState<Record<string, { page: number; cardsPerPage: number }>>(
    () => Object.fromEntries(stages.map((s) => [s, { page: 1, cardsPerPage: CARDS_PER_PAGE }])),
  );
  const [cardsPerPageOptions] = useState([4, 6, 8, 10]);
  const [showCardsPerPage, setShowCardsPerPage] = useState(false);
  const [rejectPrompt, setRejectPrompt] = useState<{
    applicationId: string;
    candidateId: string;
    candidateName: string;
  } | null>(null);

  const boardScrollRef = useDragScroll<HTMLDivElement>('x');
  const statsScrollRef = useDragScroll<HTMLDivElement>('x');

  const syncStages = useCallback((nextStages: string[]) => {
    const list =
      nextStages.length > 0 ? nextStages : [...DEFAULT_FIELD_OPTIONS.statuses];
    setStages(list);
    setPagination((prev) => {
      const next: Record<string, { page: number; cardsPerPage: number }> = {};
      list.forEach((s) => {
        next[s] = prev[s] ?? { page: 1, cardsPerPage: CARDS_PER_PAGE };
      });
      return next;
    });
  }, []);

  useEffect(() => {
    syncStages(loadFieldOptions().statuses);
    return subscribeFieldOptions((opts) => syncStages(opts.statuses));
  }, [syncStages]);

  useEffect(() => {
    setByStage(rawApps.length ? buildByStage(rawApps, stages) : emptyByStage(stages));
  }, [stages, rawApps]);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/applications', { credentials: 'include', cache: 'no-store' });
      if (!res.ok) throw new Error('Failed');
      const json = await res.json();
      const list = json.applications ?? [];
      setRawApps(list);
      // Ensure any stages present in data but missing from field options still appear
      const fromData = new Set<string>();
      list.forEach((a: { stage: string }) => {
        fromData.add(stageToDisplay(a.stage));
      });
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
  };

  useEffect(() => {
    fetchApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getPaginatedCandidates = (stage: string) => {
    const allCandidates = byStage[stage] || [];
    const { page, cardsPerPage } = pagination[stage] ?? { page: 1, cardsPerPage: CARDS_PER_PAGE };
    const startIndex = (page - 1) * cardsPerPage;
    return allCandidates.slice(startIndex, startIndex + cardsPerPage);
  };

  const getTotalPages = (stage: string) => {
    const allCandidates = byStage[stage] || [];
    const { cardsPerPage } = pagination[stage] ?? { cardsPerPage: CARDS_PER_PAGE };
    return Math.max(1, Math.ceil(allCandidates.length / cardsPerPage));
  };

  const goToPage = (stage: string, page: number) => {
    setPagination((prev) => ({
      ...prev,
      [stage]: {
        ...(prev[stage] ?? { cardsPerPage: CARDS_PER_PAGE }),
        page: Math.max(1, Math.min(page, getTotalPages(stage))),
      },
    }));
  };

  const setCardsPerPageForStage = (stage: string, count: number) => {
    setPagination((prev) => ({
      ...prev,
      [stage]: { page: 1, cardsPerPage: count },
    }));
  };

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
      const card = Object.values(byStage)
        .flat()
        .find((c) => c.id === applicationId);
      if (card?.candidateId) {
        setRejectPrompt({
          applicationId,
          candidateId: card.candidateId,
          candidateName: card.name,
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
        setByStage((prev) => {
          const next = JSON.parse(JSON.stringify(prev)) as Record<string, KanbanCardItem[]>;
          let card: KanbanCardItem | null = null;
          for (const stage of Object.keys(next)) {
            const idx = next[stage]?.findIndex((c) => c.id === applicationId) ?? -1;
            if (idx >= 0) {
              card = next[stage][idx];
              next[stage] = next[stage].filter((c) => c.id !== applicationId);
              break;
            }
          }
          if (card) {
            if (!next[targetStage]) next[targetStage] = [];
            next[targetStage] = [...next[targetStage], { ...card, status: targetStage }];
          }
          return next;
        });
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
              data.hrmsError ||
                'Hired in ATS, but HRMS employee was not created. Check HRMS sync settings.',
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
      if (res.ok) {
        toast.success('Talent pool', 'Candidate kept warm in Silver medalists');
      } else if (data.code === 'CONSENT_REQUIRED') {
        toast.warning(
          'Not added to pool',
          'Rejected without talent-pool consent. You can grant consent later from Talent pools.',
        );
      } else {
        toast.warning('Pool skipped', data.error || 'Could not add to talent pool');
      }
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
    const overId = String(over.id);
    const applicationId = String(active.id);
    if (overId === applicationId) return;
    let targetStage: string | null = stages.includes(overId) ? overId : null;
    if (!targetStage) {
      for (const [stage, list] of Object.entries(byStage)) {
        if (list.some((c) => c.id === overId)) {
          targetStage = stage;
          break;
        }
      }
    }
    if (targetStage) {
      await moveCardToStage(applicationId, targetStage);
    }
  };

  const activeCandidate = activeId
    ? Object.values(byStage)
        .flat()
        .find((c) => c.id === activeId)
    : null;

  const totalCandidates = useMemo(() => Object.values(byStage).flat().length, [byStage]);
  const defaultCardsPerPage = pagination[stages[0]]?.cardsPerPage || CARDS_PER_PAGE;

  const stageTitle = (stage: string) => {
    const key = `kanban.stages.${stage.toLowerCase()}` as keyof typeof t;
    const translated = t(key);
    if (translated && translated !== key) return translated;
    return stage;
  };

  return (
    <div className="space-y-3 overflow-x-hidden">
      <PageHeader icon={LayoutGrid} title={t('kanban.title')} subtitle={t('kanban.subtitle')}>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowCardsPerPage(!showCardsPerPage)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-stone-200 hover:border-brand-300 bg-white text-stone-700 text-sm font-medium transition-all"
          >
            <span>
              {t('kanban.cards.label')}: {defaultCardsPerPage}
            </span>
            <ChevronDown className="w-4 h-4" />
          </button>
          <AnimatePresence>
            {showCardsPerPage && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="absolute right-0 top-full mt-1 py-2 rounded-xl border border-stone-200 bg-white shadow-xl z-50 min-w-[140px]"
              >
                <p className="px-3 py-1 text-xs font-semibold text-stone-400 uppercase tracking-wider">
                  {t('kanban.cards.perColumn')}
                </p>
                {cardsPerPageOptions.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => {
                      stages.forEach((stage) => setCardsPerPageForStage(stage, count));
                      setShowCardsPerPage(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                      defaultCardsPerPage === count
                        ? 'bg-brand-50 text-brand-700 font-medium'
                        : 'text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {t('kanban.cards.count', { count: String(count) })}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </PageHeader>

      {/* Stats — ~4 visible, drag-scroll for the rest */}
      <div
        ref={statsScrollRef}
        className="flex gap-3 overflow-x-auto pb-1 scrollbar-thin scroll-smooth"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {stages.map((stage, idx) => {
          const count = (byStage[stage] || []).length;
          const config = resolveStageConfig(stage, idx);
          return (
            <motion.button
              type="button"
              key={stage}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex-shrink-0 rounded-xl border ${config.borderColor} ${config.bgColor} p-3 text-left hover:shadow-md transition-shadow`}
              style={{ width: 'clamp(140px, calc((100vw - 12rem) / 4), 200px)' }}
              onClick={() => {
                const element = document.getElementById(`column-${stage}`);
                element?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
              }}
            >
              <div className="flex items-center justify-between gap-2 min-w-0">
                <span className={`text-xs font-semibold truncate ${config.color}`}>
                  {stageTitle(stage)}
                </span>
                <span className={`text-lg font-bold flex-shrink-0 ${config.color}`}>{count}</span>
              </div>
              {config.descriptionKey ? (
                <p className="text-[10px] text-stone-500 mt-1 truncate">{t(config.descriptionKey)}</p>
              ) : (
                <p className="text-[10px] text-stone-500 mt-1">Pipeline stage</p>
              )}
            </motion.button>
          );
        })}
      </div>

      <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-hide">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-stone-100 text-stone-600 text-xs font-medium whitespace-nowrap">
          <ArrowLeftRight className="w-3.5 h-3.5" />
          {t('kanban.dragHint')}
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-brand-50 text-brand-600 text-xs font-medium whitespace-nowrap">
          <Sparkles className="w-3.5 h-3.5" />
          {t('kanban.totalCandidates', { count: String(totalCandidates) })}
        </div>
        <div className="text-[11px] text-stone-400 whitespace-nowrap">
          {stages.length} stages · drag board to scroll
        </div>
      </div>

      {loading ? (
        <div className="flex gap-4 overflow-x-auto pb-4 min-h-[420px] animate-pulse">
          {stages.slice(0, 4).map((stage) => (
            <div
              key={stage}
              className="w-72 flex-shrink-0 rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3"
            >
              <div className="h-6 w-24 bg-stone-200 rounded-lg" />
              <div className="h-24 bg-stone-100 rounded-lg" />
              <div className="h-24 bg-stone-100 rounded-lg" />
              <div className="h-24 bg-stone-100 rounded-lg" />
            </div>
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="relative group">
            <button
              type="button"
              onClick={() => {
                const container = document.getElementById('kanban-board');
                container?.scrollBy({ left: -320, behavior: 'smooth' });
              }}
              className="absolute left-1 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white shadow-lg border border-stone-200 flex items-center justify-center text-stone-600 hover:text-brand-600 hover:border-brand-300 transition-all opacity-0 group-hover:opacity-100"
              aria-label="Scroll left"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                const container = document.getElementById('kanban-board');
                container?.scrollBy({ left: 320, behavior: 'smooth' });
              }}
              className="absolute right-1 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white shadow-lg border border-stone-200 flex items-center justify-center text-stone-600 hover:text-brand-600 hover:border-brand-300 transition-all opacity-0 group-hover:opacity-100"
              aria-label="Scroll right"
            >
              <ArrowRight className="w-5 h-5" />
            </button>

            <div
              id="kanban-board"
              ref={boardScrollRef}
              className="flex gap-4 overflow-x-auto overflow-y-hidden pb-4 pt-1 min-h-[calc(100vh-340px)] scrollbar-thin scroll-smooth"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {stages.map((stage, idx) => {
                const totalPages = getTotalPages(stage);
                const currentPage = pagination[stage]?.page ?? 1;
                const paginatedCandidates = getPaginatedCandidates(stage);
                const totalCount = (byStage[stage] || []).length;
                const showingCount = paginatedCandidates.length;
                const config = resolveStageConfig(stage, idx);
                const configWithTranslation = {
                  ...config,
                  description: config.descriptionKey ? t(config.descriptionKey) : 'Pipeline stage',
                };

                return (
                  <KanbanColumn
                    key={stage}
                    id={stage}
                    title={stageTitle(stage)}
                    config={configWithTranslation}
                    candidates={paginatedCandidates}
                    count={totalCount}
                    allStages={stages}
                    currentStage={stage}
                    canMove={canMoveApplication}
                    onMoveToStage={(cardId, targetStage) => moveCardToStage(cardId, targetStage)}
                    footer={
                      totalPages > 1 ? (
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between text-xs text-stone-500">
                            <span>
                              {t('common.page')} {currentPage} {t('common.of')} {totalPages}
                            </span>
                            <span>
                              {showingCount} {t('common.of')} {totalCount}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => goToPage(stage, currentPage - 1)}
                              disabled={currentPage <= 1}
                              className="p-1.5 rounded-lg hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <div className="flex items-center gap-0.5 flex-1 justify-center">
                              {Array.from({ length: Math.min(3, totalPages) }, (_, i) => {
                                let pageNum: number;
                                if (totalPages <= 3) pageNum = i + 1;
                                else if (currentPage === 1) pageNum = i + 1;
                                else if (currentPage === totalPages) pageNum = totalPages - 2 + i;
                                else pageNum = currentPage - 1 + i;
                                return (
                                  <button
                                    key={pageNum}
                                    type="button"
                                    onClick={() => goToPage(stage, pageNum)}
                                    className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors ${
                                      pageNum === currentPage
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
                              onClick={() => goToPage(stage, currentPage + 1)}
                              disabled={currentPage >= totalPages}
                              className="p-1.5 rounded-lg hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : totalCount > showingCount ? (
                        <div className="flex items-center justify-between text-xs text-stone-500">
                          <span>
                            {t('kanban.showing', {
                              showing: String(showingCount),
                              total: String(totalCount),
                            })}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setCardsPerPageForStage(stage, Math.max(totalCount, CARDS_PER_PAGE));
                            }}
                            className="text-brand-600 hover:text-brand-700 font-medium"
                          >
                            {t('kanban.viewAll')}
                          </button>
                        </div>
                      ) : null
                    }
                  />
                );
              })}
            </div>
          </div>

          <DragOverlay>
            {activeCandidate ? (
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                className="w-72 rounded-xl border-2 border-brand-500/50 bg-white shadow-2xl p-4 cursor-grabbing"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-brand-100 flex items-center justify-center font-bold text-brand-700 text-sm">
                    {activeCandidate.name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-stone-900 truncate">{activeCandidate.name}</p>
                    <p className="text-xs text-stone-500 truncate">{activeCandidate.position}</p>
                    <p className="text-[10px] text-stone-400 mt-1">{activeCandidate.source}</p>
                  </div>
                </div>
              </motion.div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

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
