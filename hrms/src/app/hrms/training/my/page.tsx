'use client';

/**
 * My Training — personal learning dashboard wired to /api/hrms/training.
 * Fetches real enrollments, allows progress updates and rating via PATCH.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GraduationCap, Play, CheckCircle2, Clock, Award,
  Star, BookOpen, Calendar, TrendingUp, Search, X,
  AlertCircle, RefreshCw, Loader2, AlertTriangle, FileText, Package, BadgeCheck,
} from 'lucide-react';
import Link from 'next/link';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, Modal, Field,
  inputClass, EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import {
  api, getCurrentEmployeeId, fetchCurrentEmployee,
  toastError, toastSuccess, type ApiListResponse,
} from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

type ApiStatus = 'ENROLLED' | 'IN_PROGRESS' | 'COMPLETED' | 'DROPPED' | 'NO_SHOW';

interface Training {
  id: string;
  title: string;
  description: string | null;
  category: string;
  deliveryMode: string;
  duration: number | null;
  provider: string | null;
  providerName: string | null;
  startDate: string | null;
  endDate: string | null;
  status: string;
}

interface Enrollment {
  id: string;
  training: Training;
  status: ApiStatus;
  progressPercentage: number;
  assessmentScore: number | null;
  passed: boolean | null;
  certificateUrl: string | null;
  certificateIssuedAt: string | null;
  mandatory: boolean;
  completionDate: string | null;
  enrolledAt: string;
  rating?: number | null;
  feedback?: string | null;
}

const STATUS_CFG: Record<ApiStatus, { tone: PillTone; label: string; icon: React.ElementType }> = {
  ENROLLED:   { tone: 'sky',     label: 'Enrolled',    icon: BookOpen },
  IN_PROGRESS:{ tone: 'amber',   label: 'In Progress', icon: Play },
  COMPLETED:  { tone: 'emerald', label: 'Completed',   icon: CheckCircle2 },
  DROPPED:    { tone: 'rose',    label: 'Dropped',     icon: AlertCircle },
  NO_SHOW:    { tone: 'stone',   label: 'No Show',     icon: AlertCircle },
};

interface RateModal { enrollment: Enrollment; rating: number; feedback: string }

export default function MyTrainingPage() {
  const { t } = useLocale();
  const [enrollments, setEnrollments]   = useState<Enrollment[]>([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'All' | ApiStatus>('All');
  const [catFilter, setCatFilter]       = useState<string>('All');
  const [searchQuery, setSearchQuery]   = useState('');
  const [savingId, setSavingId]         = useState<string | null>(null);
  const [rateModal, setRateModal]       = useState<RateModal | null>(null);
  const [progModal, setProgModal]       = useState<{ enrollment: Enrollment; value: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      let userId = getCurrentEmployeeId();
      if (!userId) { const me = await fetchCurrentEmployee(); userId = me?.id ?? null; }
      if (!userId) throw new Error('Could not resolve employee ID.');
      const json = await api.get<ApiListResponse<Enrollment>>('/api/hrms/training', {
        type: 'enrollments',
        limit: 100,
      });
      setEnrollments(json.data ?? []);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load training';
      setError(msg); toastError('Error', msg);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const categories = useMemo(() =>
    Array.from(new Set(enrollments.map((e) => e.training.category))).sort(),
  [enrollments]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrollments.filter((e) => {
      const okStatus = statusFilter === 'All' || e.status === statusFilter;
      const okCat    = catFilter    === 'All' || e.training.category === catFilter;
      const okSearch = !q || e.training.title.toLowerCase().includes(q) || e.training.category.toLowerCase().includes(q);
      return okStatus && okCat && okSearch;
    });
  }, [enrollments, statusFilter, catFilter, searchQuery]);

  const stats = useMemo(() => ({
    completed:       enrollments.filter((e) => e.status === 'COMPLETED').length,
    inProgress:      enrollments.filter((e) => e.status === 'IN_PROGRESS').length,
    totalHours:      enrollments.reduce((a, e) => a + (e.training.duration ?? 0), 0),
    mandatoryPending:enrollments.filter((e) => e.mandatory && e.status !== 'COMPLETED').length,
  }), [enrollments]);

  const mandatoryDue = useMemo(() =>
    enrollments
      .filter((e) => {
        if (!e.mandatory || e.status === 'COMPLETED') return false;
        if (!e.training.endDate) return false;
        const d = Math.ceil((new Date(e.training.endDate).getTime() - Date.now()) / 86400000);
        return d <= 30;
      })
      .sort((a, b) =>
        new Date(a.training.endDate!).getTime() - new Date(b.training.endDate!).getTime()
      ),
    [enrollments]
  );

  const patchEnrollment = async (id: string, body: Record<string, unknown>) => {
    setSavingId(id);
    try {
      let userId = getCurrentEmployeeId() ?? '';
      const updated = await api.patch<{ data: Enrollment }>(
        `/api/hrms/training/${id}?type=enrollment`, body,
      );
      setEnrollments((prev) => prev.map((e) => e.id === id ? (updated as any).data ?? { ...e, ...body } : e));
      toastSuccess('Saved', 'Training progress updated.');
    } catch (e) {
      toastError('Save failed', (e as Error).message);
    } finally { setSavingId(null); }
  };

  const handleStart = (e: Enrollment) => patchEnrollment(e.id, { status: 'IN_PROGRESS', progressPercentage: 1 });
  const handleMarkComplete = (e: Enrollment) => patchEnrollment(e.id, { progressPercentage: 100 });
  const handleSaveProgress = async () => {
    if (!progModal) return;
    await patchEnrollment(progModal.enrollment.id, { progressPercentage: progModal.value });
    setProgModal(null);
  };
  const handleSaveRating = async () => {
    if (!rateModal) return;
    await patchEnrollment(rateModal.enrollment.id, { rating: rateModal.rating, feedback: rateModal.feedback });
    setRateModal(null);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">

      <PageHeader
        eyebrow={t('trainingMy.eyebrow')}
        title={t('trainingMy.title')}
        description={t('trainingMy.description')}
        icon={GraduationCap}
        accent="violet"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Training', href: '/hrms/training' },
          { label: 'My training' },
        ]}
        actions={
          <Link href="/hrms/training"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 transition-colors">
            <BookOpen className="w-4 h-4" /> Browse catalog
          </Link>
        }
      />

      {/* KPIs */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard label="Completed"      value={stats.completed}        icon={CheckCircle2} accent="emerald" hint="Courses finished" />
          <StatCard label="In Progress"    value={stats.inProgress}       icon={Play}         accent="amber"   hint="Resume learning" />
          <StatCard label="Hours Enrolled" value={`${stats.totalHours}h`} icon={Clock}        accent="sky"     hint="Total time enrolled" />
          <StatCard label="Mandatory Due"  value={stats.mandatoryPending} icon={AlertCircle}  accent={stats.mandatoryPending > 0 ? 'rose' : 'emerald'} hint={stats.mandatoryPending > 0 ? 'Action required' : 'All caught up'} />
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <SectionCard>
          <EmptyState icon={AlertTriangle} title="Failed to load training" description={error}
            action={<Button variant="secondary" icon={RefreshCw} onClick={load}>Retry</Button>} />
        </SectionCard>
      )}

      {/* ── Action required ───────────────────────────────────── */}
      {mandatoryDue.length > 0 && (
        <SectionCard
          title="Action required"
          description="Mandatory trainings with approaching or missed deadlines"
          actions={<Pill tone="rose" icon={AlertTriangle}>{mandatoryDue.length} due</Pill>}
        >
          <ul className="space-y-2">
            {mandatoryDue.map((e) => {
              const d = e.training.endDate
                ? Math.ceil((new Date(e.training.endDate).getTime() - Date.now()) / 86400000)
                : null;
              const overdue = d !== null && d < 0;
              return (
                <li key={e.id}
                  className={cx(
                    'flex items-center gap-3 p-3 rounded-xl border backdrop-blur-sm hover:shadow-sm transition-all',
                    overdue ? 'border-rose-200/60 bg-rose-50/60' : 'border-amber-200/60 bg-amber-50/60',
                  )}>
                  <span className={cx(
                    'w-8 h-8 rounded-lg bg-gradient-to-br flex items-center justify-center flex-shrink-0 shadow-sm',
                    overdue ? 'from-rose-500 to-pink-600' : 'from-amber-500 to-orange-600',
                  )}>
                    <AlertCircle className="w-4 h-4 text-white" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-stone-900 truncate">{e.training.title}</p>
                    <p className="text-[11px] text-stone-500">{e.training.category} · {Math.round(e.progressPercentage ?? 0)}% done</p>
                  </div>
                  <Pill tone={overdue ? 'rose' : 'amber'}>
                    {d === null ? 'No date' : overdue ? `${Math.abs(d)}d overdue` : `Due in ${d}d`}
                  </Pill>
                </li>
              );
            })}
          </ul>
        </SectionCard>
      )}

      {/* Filters */}
      <SectionCard padding="sm">
        <div className="flex flex-col gap-3">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses…"
              className={cx(inputClass, 'pl-9 pr-8')}
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 transition-colors">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'ENROLLED', 'IN_PROGRESS', 'COMPLETED', 'DROPPED'] as const).map((s) => (
                <button key={s} onClick={() => setStatusFilter(s)}
                  className={cx('px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap',
                    statusFilter === s
                      ? 'bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-500/25'
                      : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50 hover:border-stone-300 hover:shadow-sm')}>
                  {s === 'All' ? 'All status' : STATUS_CFG[s as ApiStatus]?.label ?? s}
                </button>
              ))}
            </div>
            {categories.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {['All', ...categories].map((c) => (
                  <button key={c} onClick={() => setCatFilter(c)}
                    className={cx('px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap',
                      catFilter === c
                        ? 'bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-500/25'
                        : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50 hover:border-stone-300 hover:shadow-sm')}>
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </SectionCard>

      {/* Enrollment list */}
      <SectionCard title={`${filtered.length} enrollment${filtered.length !== 1 ? 's' : ''}`} padding="none">
        {filtered.length === 0 ? (
          <EmptyState icon={BookOpen} title="No enrollments found"
            description="Try adjusting your filters or browse the training catalog."
            action={<Link href="/hrms/training"><Button variant="primary" icon={BookOpen}>Browse Catalog</Button></Link>} />
        ) : (
          <div className="divide-y divide-stone-100">
            <AnimatePresence>
              {filtered.map((enrollment, i) => {
                const cfg = STATUS_CFG[enrollment.status] ?? STATUS_CFG.ENROLLED;
                const StatusIcon = cfg.icon;
                const pct = Math.round(enrollment.progressPercentage ?? 0);
                const dueDate = enrollment.training.endDate;
                const isOverdue = dueDate && enrollment.status !== 'COMPLETED' && new Date(dueDate) < new Date();
                return (
                  <motion.div key={enrollment.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }} transition={{ delay: i * 0.02 }}
                    className="p-4 sm:p-5 hover:bg-stone-50/70 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1 min-w-0">
                        <div className={cx('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0',
                          enrollment.status === 'COMPLETED' ? 'bg-gradient-to-br from-emerald-500 to-green-600'
                          : enrollment.status === 'IN_PROGRESS' ? 'bg-gradient-to-br from-amber-500 to-orange-600'
                          : 'bg-gradient-to-br from-stone-400 to-stone-600')}>
                          <StatusIcon className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-stone-900 truncate">{enrollment.training.title}</h3>
                            {enrollment.mandatory && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold uppercase flex-shrink-0">Mandatory</span>
                            )}
                            <Pill tone={cfg.tone} className="!text-[10px]">{cfg.label}</Pill>
                          </div>
                          <p className="text-sm text-stone-500 mt-0.5">
                            {enrollment.training.category} · {enrollment.training.deliveryMode.replace('_', ' ')}
                            {enrollment.training.duration ? ` · ${enrollment.training.duration}h` : ''}
                            {enrollment.training.providerName ? ` · ${enrollment.training.providerName}` : ''}
                          </p>

                          {/* Progress bar for active enrollments */}
                          {enrollment.status === 'IN_PROGRESS' && (
                            <div className="mt-3 max-w-xs">
                              <div className="flex items-center justify-between text-xs mb-1">
                                <span className="text-stone-500">{pct}% complete</span>
                              </div>
                              <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                                <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                                  className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full" />
                              </div>
                            </div>
                          )}

                          {/* Due date */}
                          {dueDate && enrollment.status !== 'COMPLETED' && (
                            <p className={cx('text-xs mt-2 flex items-center gap-1',
                              isOverdue ? 'text-rose-600 font-semibold' : 'text-stone-500')}>
                              <Calendar className="w-3.5 h-3.5" />
                              Due: {new Date(dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                              {isOverdue && ' (Overdue)'}
                            </p>
                          )}

                          {/* Completion info */}
                          {enrollment.status === 'COMPLETED' && (
                            <div className="flex items-center gap-3 mt-2 text-xs flex-wrap">
                              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Completed {enrollment.completionDate
                                  ? new Date(enrollment.completionDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                                  : ''}
                              </span>
                              {enrollment.assessmentScore != null && (
                                <span className="text-sky-600 flex items-center gap-1">
                                  <Award className="w-3.5 h-3.5" />
                                  Score: {enrollment.assessmentScore}%
                                </span>
                              )}
                              {enrollment.rating != null && (
                                <span className="flex items-center gap-1 text-amber-600">
                                  <Star className="w-3.5 h-3.5 fill-amber-500" />
                                  {enrollment.rating}/5
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
                        {savingId === enrollment.id && (
                          <Loader2 className="w-4 h-4 animate-spin text-stone-400" />
                        )}
                        {enrollment.status === 'ENROLLED' && savingId !== enrollment.id && (
                          <Button variant="secondary" size="sm" icon={Play} onClick={() => handleStart(enrollment)}>
                            Start
                          </Button>
                        )}
                        {enrollment.status === 'IN_PROGRESS' && savingId !== enrollment.id && (
                          <>
                            <Button variant="ghost" size="sm" icon={TrendingUp}
                              onClick={() => setProgModal({ enrollment, value: pct })}>
                              Update progress
                            </Button>
                            <Button variant="primary" size="sm" icon={CheckCircle2}
                              onClick={() => handleMarkComplete(enrollment)}>
                              Mark complete
                            </Button>
                          </>
                        )}
                        {enrollment.status === 'COMPLETED' && savingId !== enrollment.id && (
                          <>
                            {enrollment.certificateUrl && (
                              <a href={enrollment.certificateUrl} target="_blank" rel="noreferrer">
                                <Button variant="secondary" size="sm" icon={Award}>Certificate</Button>
                              </a>
                            )}
                            {enrollment.rating == null && (
                              <Button variant="ghost" size="sm" icon={Star}
                                onClick={() => setRateModal({ enrollment, rating: 4, feedback: '' })}>
                                Rate
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </SectionCard>

      {/* Certifications earned */}
      {enrollments.some((e) => e.certificateUrl) && (
        <SectionCard title="Certifications earned" description="Courses you completed with a certificate">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {enrollments.filter((e) => e.status === 'COMPLETED' && e.certificateUrl).map((e) => (
              <a
                key={e.id}
                href={e.certificateUrl!}
                target="_blank"
                rel="noreferrer"
                className="group flex items-start gap-3 rounded-2xl border border-emerald-200/60 bg-emerald-50/60 backdrop-blur-sm p-4 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
              >
                <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-sm flex-shrink-0">
                  <BadgeCheck className="w-5 h-5 text-white" />
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-stone-900 truncate text-sm">{e.training.title}</p>
                  <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                    {e.completionDate ? new Date(e.completionDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Completed'}
                  </p>
                  {e.assessmentScore != null && (
                    <p className="text-[11px] text-stone-500 mt-0.5">Score: {e.assessmentScore}%</p>
                  )}
                </div>
                <Award className="w-4 h-4 text-emerald-400 group-hover:text-emerald-600 transition-colors flex-shrink-0 mt-0.5" />
              </a>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Quick links */}
      <SectionCard title="Quick links" description="Jump to related HRMS modules">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <QuickLink icon={BookOpen}   label="Training catalog" href="/hrms/training"        color="violet" />
          <QuickLink icon={TrendingUp} label="Performance hub"  href="/hrms/performance"     color="emerald" />
          <QuickLink icon={FileText}   label="My documents"     href="/hrms/documents/my"    color="amber" />
          <QuickLink icon={Package}    label="My assets"        href="/hrms/assets/my"       color="sky" />
        </div>
      </SectionCard>

      {/* Update progress modal */}
      {progModal && (
        <Modal open title="Update progress" onClose={() => setProgModal(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setProgModal(null)}>Cancel</Button>
              <Button variant="primary" onClick={handleSaveProgress}
                icon={savingId ? Loader2 : undefined} disabled={!!savingId}>
                Save
              </Button>
            </>
          }>
          <Field label={`Progress: ${progModal.value}%`}>
            <input type="range" min={0} max={100} step={5}
              value={progModal.value}
              onChange={(e) => setProgModal({ ...progModal, value: parseInt(e.target.value) })}
              className="w-full accent-violet-600" />
          </Field>
          <p className="text-sm text-stone-500 mt-2">{progModal.enrollment.training.title}</p>
        </Modal>
      )}

      {/* Rate modal */}
      {rateModal && (
        <Modal open title="Rate this course" onClose={() => setRateModal(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setRateModal(null)}>Cancel</Button>
              <Button variant="primary" onClick={handleSaveRating}
                icon={savingId ? Loader2 : undefined} disabled={!!savingId}>
                Submit rating
              </Button>
            </>
          }>
          <p className="text-sm font-semibold text-stone-700 mb-4">{rateModal.enrollment.training.title}</p>
          <Field label="Rating (1–5)">
            <div className="flex items-center gap-2">
              {[1,2,3,4,5].map((n) => (
                <button key={n} type="button" onClick={() => setRateModal({ ...rateModal, rating: n })}>
                  <Star className={cx('w-7 h-7 transition-colors', n <= rateModal.rating ? 'fill-amber-500 text-amber-500' : 'text-stone-300')} />
                </button>
              ))}
              <span className="text-sm text-stone-500 ml-2">{rateModal.rating}/5</span>
            </div>
          </Field>
          <div className="mt-4">
            <Field label="Feedback (optional)">
              <textarea rows={3} className={inputClass}
                placeholder="Share your thoughts about this course…"
                value={rateModal.feedback}
                onChange={(e) => setRateModal({ ...rateModal, feedback: e.target.value })} />
            </Field>
          </div>
        </Modal>
      )}
    </div>
  );
}

function QuickLink({ href, icon: Icon, label, hint, color = 'violet' }: {
  href: string; icon: React.ElementType; label: string; hint?: string;
  color?: 'violet' | 'emerald' | 'amber' | 'sky';
}) {
  const cls = {
    violet:  { icon: 'text-violet-600',  bg: 'bg-violet-50',  border: 'border-violet-200/60' },
    emerald: { icon: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200/60' },
    amber:   { icon: 'text-amber-600',   bg: 'bg-amber-50',   border: 'border-amber-200/60' },
    sky:     { icon: 'text-sky-600',     bg: 'bg-sky-50',     border: 'border-sky-200/60' },
  }[color];
  return (
    <Link href={href}
      className={cx(
        'flex flex-col items-center gap-2 p-4 rounded-xl border bg-white/80 backdrop-blur-sm text-center',
        'hover:shadow-md hover:-translate-y-0.5 transition-all duration-200',
        cls.border,
      )}>
      <span className={cx('w-10 h-10 rounded-xl flex items-center justify-center', cls.bg)}>
        <Icon className={cx('w-5 h-5', cls.icon)} />
      </span>
      <span className="text-sm font-semibold text-stone-800">{label}</span>
      {hint && <span className="text-[11px] text-stone-400 leading-tight">{hint}</span>}
    </Link>
  );
}
