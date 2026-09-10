'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  MapPin,
  Users,
  UserCircle,
  Globe,
  Calendar,
  Clock,
  CheckCircle2,
  Mail,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Target,
  Eye,
  ExternalLink,
  Edit3,
  Search,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { useLocale } from '@/components/providers/LocaleProvider';
import { stageToDisplay } from '@/lib/api-helpers';
import { JobBoardIntegration } from '@/components/premium/JobBoardIntegration';
import { useDragScroll } from '@/hooks/useDragScroll';
import { loadFieldOptions } from '@/lib/candidate-field-options';

type JobDetail = {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  status: string;
  applicants: number;
  postedAt: string;
  applications: {
    id: string;
    candidateId: string;
    candidateName: string;
    candidateEmail: string;
    stage: string;
  }[];
};

const statusColors: Record<string, string> = {
  APPLIED: 'bg-blue-50 text-blue-700 border-blue-200',
  SCREENING: 'bg-amber-50 text-amber-700 border-amber-200',
  INTERVIEW: 'bg-violet-50 text-violet-700 border-violet-200',
  OFFER: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  HIRED: 'bg-green-50 text-green-700 border-green-200',
  JOINED: 'bg-teal-50 text-teal-700 border-teal-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
  DROPPED: 'bg-stone-50 text-stone-600 border-stone-200',
};

const statusIcons: Record<string, React.ReactNode> = {
  APPLIED: <Target className="w-3 h-3" />,
  SCREENING: <Eye className="w-3 h-3" />,
  INTERVIEW: <Clock className="w-3 h-3" />,
  OFFER: <Sparkles className="w-3 h-3" />,
  HIRED: <CheckCircle2 className="w-3 h-3" />,
};

const PER_PAGE = 10;

export default function JobDetailPage() {
  const params = useParams();
  const { t } = useLocale();
  const id = typeof params.id === 'string' ? params.id : '';
  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [activeTab, setActiveTab] = useState<'applicants' | 'boards'>('applicants');
  const [stageFilter, setStageFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const tableScrollRef = useDragScroll<HTMLDivElement>('x');

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/jobs/${id}`, { credentials: 'include', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: JobDetail | null) => {
        if (!cancelled && data) setJob(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const pipelineStages = useMemo(() => {
    const fromOptions = loadFieldOptions().statuses;
    const fromApps = new Set<string>();
    (job?.applications ?? []).forEach((a) => fromApps.add(stageToDisplay(a.stage)));
    const merged = [...fromOptions];
    fromApps.forEach((s) => {
      if (!merged.some((x) => x.toLowerCase() === s.toLowerCase())) merged.push(s);
    });
    return merged;
  }, [job]);

  const applications = job?.applications ?? [];

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((a) => {
      const display = stageToDisplay(a.stage);
      const matchStage =
        !stageFilter ||
        display.toLowerCase() === stageFilter.toLowerCase() ||
        a.stage.toLowerCase() === stageFilter.toLowerCase();
      const matchSearch =
        !q ||
        a.candidateName.toLowerCase().includes(q) ||
        (a.candidateEmail || '').toLowerCase().includes(q);
      return matchStage && matchSearch;
    });
  }, [applications, stageFilter, searchQuery]);

  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    applications.forEach((a) => {
      const d = stageToDisplay(a.stage);
      counts[d] = (counts[d] ?? 0) + 1;
    });
    return counts;
  }, [applications]);

  useEffect(() => {
    setPage(0);
  }, [stageFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredApps.length / PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const pageApplications = filteredApps.slice(safePage * PER_PAGE, (safePage + 1) * PER_PAGE);

  if (loading && !job) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <Link
          href="/dashboard/jobs"
          className="inline-flex items-center gap-2 text-brand-600 font-semibold hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> {t('jobs.backToJobs') ?? 'Back to Open Positions'}
        </Link>
        <div className="rounded-2xl border border-stone-200/80 bg-white overflow-hidden shadow-[var(--shadow-card)] animate-pulse">
          <div className="p-6 sm:p-8 border-b border-stone-100">
            <div className="h-8 w-64 bg-stone-200 rounded-lg" />
            <div className="h-4 w-48 bg-stone-100 rounded mt-3" />
          </div>
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 bg-stone-50 rounded-xl w-full" />
            ))}
          </div>
        </div>
      </motion.div>
    );
  }

  if (!job) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <Link
          href="/dashboard/jobs"
          className="inline-flex items-center gap-2 text-brand-600 font-semibold hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> {t('jobs.backToJobs') ?? 'Back to Open Positions'}
        </Link>
        <EmptyState message={t('common.noRecordFound') ?? 'No record found.'} />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6 overflow-x-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/jobs"
          className="inline-flex items-center gap-2 text-brand-600 font-semibold hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> {t('jobs.backToJobs') ?? 'Back to Open Positions'}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/dashboard/kanban?job=${encodeURIComponent(job.id)}`}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-violet-200 bg-violet-50 text-violet-700 text-sm font-semibold hover:bg-violet-100"
          >
            <Target className="w-4 h-4" /> Pipeline
          </Link>
          <Link
            href={`/dashboard/jobs/${job.id}/edit`}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-stone-700 text-sm font-semibold hover:bg-stone-50"
          >
            <Edit3 className="w-4 h-4" /> Edit
          </Link>
          <Link
            href={`/careers/${job.id}`}
            target="_blank"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-teal-200 bg-teal-50 text-teal-700 text-sm font-semibold hover:bg-teal-100"
          >
            <ExternalLink className="w-4 h-4" /> Public page
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200/80 bg-white overflow-hidden shadow-lg shadow-stone-200/50">
        <div className="h-1.5 bg-gradient-to-r from-brand-500 via-teal-500 to-emerald-500" />

        <div className="p-6 sm:p-8 border-b border-stone-100">
          <div className="flex flex-col lg:flex-row lg:items-start gap-6">
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center flex-shrink-0 shadow-lg shadow-brand-100">
                <Briefcase className="w-8 h-8 text-brand-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight truncate">
                  {job.title}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-sm text-stone-600">
                  <span className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-stone-400" />
                    {job.department}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-stone-400" />
                    {job.location}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-stone-400" />
                    {job.type}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 lg:ml-auto">
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200/50">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-sm font-bold text-emerald-700">{job.status}</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-brand-50 to-blue-50 border border-brand-200/50">
                <Users className="w-4 h-4 text-brand-600" />
                <span className="text-sm font-bold text-brand-700">
                  {job.applicants} Applicants
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-b border-stone-100 bg-stone-50/50">
          <nav className="flex flex-col sm:flex-row gap-2 sm:gap-1 px-4 sm:px-8 py-2 sm:py-0">
            <button
              type="button"
              onClick={() => setActiveTab('applicants')}
              className={`flex items-center justify-center sm:justify-start gap-2 px-4 sm:px-5 py-3 sm:py-4 text-sm font-semibold border-2 sm:border-b-2 sm:border-t-0 sm:border-x-0 rounded-xl sm:rounded-none transition-all ${
                activeTab === 'applicants'
                  ? 'border-brand-500 text-brand-600 bg-white shadow-sm sm:shadow-none'
                  : 'border-transparent text-stone-500 hover:text-stone-700 hover:bg-white/50'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Applicants</span>
              <span className="ml-1 px-2 py-0.5 rounded-full text-xs bg-stone-100 text-stone-600">
                {applications.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('boards')}
              className={`flex items-center justify-center sm:justify-start gap-2 px-4 sm:px-5 py-3 sm:py-4 text-sm font-semibold border-2 sm:border-b-2 sm:border-t-0 sm:border-x-0 rounded-xl sm:rounded-none transition-all ${
                activeTab === 'boards'
                  ? 'border-brand-500 text-brand-600 bg-white shadow-sm sm:shadow-none'
                  : 'border-transparent text-stone-500 hover:text-stone-700 hover:bg-white/50'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Job Boards</span>
            </button>
          </nav>
        </div>

        <div className="p-4 sm:p-6">
          {activeTab === 'applicants' ? (
            applications.length === 0 ? (
              <div className="py-10 text-center space-y-4">
                <EmptyState
                  message={t('jobs.noApplicantsYet') ?? 'No applicants for this job yet.'}
                  subMessage="Share the public careers page so candidates can apply."
                  icon={Users}
                />
                <Link
                  href={`/careers/${job.id}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-teal-600 text-white text-sm font-semibold shadow-lg shadow-brand-500/20"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open careers apply page
                </Link>
              </div>
            ) : (
              <>
                <div className="flex flex-col lg:flex-row gap-3 mb-4">
                  <div className="relative flex-1 min-w-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search applicants…"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none text-sm font-medium"
                    />
                  </div>
                  <div className="w-full lg:w-56">
                    <PremiumSelect
                      value={stageFilter}
                      onChange={setStageFilter}
                      allowEmpty
                      emptyLabel="All stages"
                      placeholder="All stages"
                      options={pipelineStages.map((s) => ({
                        value: s,
                        label: `${s}${stageCounts[s] ? ` (${stageCounts[s]})` : ''}`,
                      }))}
                    />
                  </div>
                </div>

                <div
                  className="flex gap-2 overflow-x-auto pb-3 mb-2 scrollbar-hide"
                  style={{ WebkitOverflowScrolling: 'touch' }}
                >
                  {pipelineStages.map((stage) => {
                    const count = stageCounts[stage] ?? 0;
                    if (count === 0) return null;
                    const code = stage.toUpperCase().replace(/\s+/g, '_');
                    return (
                      <button
                        key={stage}
                        type="button"
                        onClick={() =>
                          setStageFilter(stageFilter === stage ? '' : stage)
                        }
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-all ${
                          stageFilter === stage
                            ? 'ring-2 ring-brand-400 ' +
                              (statusColors[code] ?? 'bg-brand-50 text-brand-700 border-brand-200')
                            : statusColors[code] ??
                              'bg-stone-50 text-stone-600 border-stone-200'
                        }`}
                      >
                        {statusIcons[code]}
                        {count} {stage}
                      </button>
                    );
                  })}
                </div>

                <div
                  ref={tableScrollRef}
                  className="overflow-x-auto rounded-xl border border-stone-200"
                  style={{ WebkitOverflowScrolling: 'touch' }}
                >
                  <table className="w-full border-collapse table-fixed" style={{ minWidth: '640px' }}>
                    <colgroup>
                      <col style={{ width: '32%' }} />
                      <col style={{ width: '30%' }} />
                      <col style={{ width: '22%' }} />
                      <col style={{ width: '16%' }} />
                    </colgroup>
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-200">
                        <th className="text-left py-3.5 px-4 text-xs font-bold text-stone-600 uppercase tracking-wider border-r border-stone-200/80">
                          {t('candidates.candidate') ?? 'Candidate'}
                        </th>
                        <th className="text-left py-3.5 px-4 text-xs font-bold text-stone-600 uppercase tracking-wider border-r border-stone-200/80">
                          Email
                        </th>
                        <th className="text-left py-3.5 px-4 text-xs font-bold text-stone-600 uppercase tracking-wider border-r border-stone-200/80">
                          {t('candidates.status') ?? 'Stage'}
                        </th>
                        <th className="text-center py-3.5 px-4 text-xs font-bold text-stone-600 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <AnimatePresence mode="wait">
                        {pageApplications.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-12 text-center text-sm text-stone-500">
                              No applicants match your filters.
                            </td>
                          </tr>
                        ) : (
                          pageApplications.map((app, idx) => {
                            const display = stageToDisplay(app.stage);
                            const colorKey = app.stage.toUpperCase().replace(/\s+/g, '_');
                            return (
                              <motion.tr
                                key={app.id}
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.03 }}
                                className="border-b border-stone-100 last:border-b-0 hover:bg-brand-50/30 transition-colors"
                              >
                                <td className="py-3.5 px-4 border-r border-stone-100 align-middle">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center text-brand-700 font-bold text-sm flex-shrink-0">
                                      {app.candidateName.charAt(0)}
                                    </div>
                                    <span className="font-semibold text-stone-900 truncate">
                                      {app.candidateName}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 border-r border-stone-100 align-middle">
                                  <div className="flex items-center gap-2 text-stone-600 min-w-0">
                                    <Mail className="w-4 h-4 text-stone-400 flex-shrink-0" />
                                    <span className="text-sm truncate">{app.candidateEmail}</span>
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 border-r border-stone-100 align-middle">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border ${
                                      statusColors[colorKey] ??
                                      'bg-stone-50 text-stone-600 border-stone-200'
                                    }`}
                                  >
                                    {statusIcons[colorKey]}
                                    {display}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-center align-middle">
                                  <Link
                                    href={`/dashboard/candidates/${app.candidateId}`}
                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-brand-50 to-brand-100 text-brand-700 font-semibold text-sm hover:from-brand-100 hover:to-brand-200 transition-all border border-brand-200/50"
                                  >
                                    <UserCircle className="w-4 h-4" />
                                    View
                                  </Link>
                                </td>
                              </motion.tr>
                            );
                          })
                        )}
                      </AnimatePresence>
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-4 border-t border-stone-200">
                    <p className="text-sm text-stone-500">
                      Showing{' '}
                      <span className="font-semibold text-stone-700">
                        {safePage * PER_PAGE + 1}–
                        {Math.min((safePage + 1) * PER_PAGE, filteredApps.length)}
                      </span>{' '}
                      of{' '}
                      <span className="font-semibold text-stone-700">{filteredApps.length}</span>
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                        disabled={safePage === 0}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-700 font-medium text-sm hover:bg-stone-50 disabled:opacity-50"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                        disabled={safePage >= totalPages - 1}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-700 font-medium text-sm hover:bg-stone-50 disabled:opacity-50"
                      >
                        Next
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )
          ) : (
            <JobBoardIntegration jobId={job.id} jobTitle={job.title} />
          )}
        </div>
      </div>
    </motion.div>
  );
}
