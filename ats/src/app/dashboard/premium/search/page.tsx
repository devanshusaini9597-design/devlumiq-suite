/**
 * Smart Search — Premium job-fit discovery
 * Not a Candidates CRM duplicate: ranks talent against a role (AI / skill match),
 * with strengths, gaps, and reasoning. Candidates page stays ops list + filters.
 */
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, Briefcase, Sparkles, Loader2, Eye, Star, Users, Target,
  TrendingUp, Award, ChevronRight, RefreshCw, Zap, AlertCircle,
  CheckCircle2, XCircle, Layers, ArrowRight,
} from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/ui/Toast';
import { useLocale } from '@/components/providers/LocaleProvider';
import PremiumSelect from '@/components/ui/PremiumSelect';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';

type JobOption = {
  id: string;
  title: string;
  department: string;
  location: string;
  status: string;
  applicants: number;
};

type CandidateCard = {
  id: string;
  name: string;
  email: string;
  position?: string;
  experience?: number | null;
  skills?: string[];
  status?: string;
  source?: string;
};

type Ranking = {
  candidateId: string;
  score: number;
  reasoning?: string;
  strengths?: string[];
  gaps?: string[];
};

type Scope = 'applicants' | 'pool';

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'Smart Search',
    body: 'This is job-fit discovery — not the Candidates list. Pick a role, rank applicants or the full talent pool, and see strengths and gaps.',
  },
  {
    id: 'controls',
    title: 'Rank controls',
    body: 'Choose the target job, scope (pool vs applicants), and optional minimum fit score, then tap Rank.',
    target: '[data-tour="search-controls"]',
  },
  {
    id: 'kpis',
    title: 'Fit metrics',
    body: 'Live counts for ranked fits, average score, and strong matches (85%+).',
    target: '[data-tour="search-kpis"]',
  },
  {
    id: 'results',
    title: 'Ranked results',
    body: 'Each card shows fit %, reasoning, strengths, and skill gaps. Open the profile to continue hiring.',
    target: '[data-tour="search-results"]',
  },
];

function matchTone(score: number) {
  if (score >= 85) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (score >= 70) return 'bg-amber-50 text-amber-800 border-amber-200';
  return 'bg-stone-100 text-stone-600 border-stone-200';
}

export default function SmartSearchPage() {
  const { t } = useLocale();
  const toast = useToast();

  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [jobId, setJobId] = useState('');
  const [scope, setScope] = useState<Scope>('pool');
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [ranking, setRanking] = useState(false);
  const [method, setMethod] = useState<string | null>(null);
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [profiles, setProfiles] = useState<Record<string, CandidateCard>>({});
  const [minScore, setMinScore] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoadingJobs(true);
      try {
        const res = await fetch('/api/jobs', { credentials: 'include', cache: 'no-store' });
        const data = await res.json();
        const list: JobOption[] = (data.jobs || []).filter(
          (j: JobOption) => j.status === 'Active' || j.status === 'OPEN' || j.status === 'Published' || !j.status,
        );
        const fallback = list.length ? list : (data.jobs || []);
        setJobs(fallback);
        if (fallback[0]) setJobId(fallback[0].id);
      } catch {
        toast.error('Failed to load jobs');
      } finally {
        setLoadingJobs(false);
      }
    })();
  }, [toast]);

  const jobOptions = useMemo(
    () =>
      jobs.map((j) => ({
        value: j.id,
        label: j.title,
        description: `${j.department || 'General'} · ${j.applicants} applicants${j.location ? ` · ${j.location}` : ''}`,
      })),
    [jobs],
  );

  const selectedJob = jobs.find((j) => j.id === jobId);

  const runRank = useCallback(async () => {
    if (!jobId) {
      toast.error('Select a job to rank against');
      return;
    }
    setRanking(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/rank', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, scope }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || 'Ranking failed');
      }

      const list: Ranking[] = data.rankings || [];
      setRankings(list);
      setMethod(data.method || 'rule-based');

      // Hydrate candidate cards for ranked IDs
      const ids = list.map((r) => r.candidateId);
      if (ids.length > 0) {
        const searchRes = await fetch('/api/candidates/search?limit=150', {
          credentials: 'include',
          cache: 'no-store',
        });
        const searchData = await searchRes.json();
        const map: Record<string, CandidateCard> = {};
        for (const c of searchData.candidates || []) {
          if (ids.includes(c.id)) map[c.id] = c;
        }
        // Fetch missing individually is heavy — also try candidates list
        if (Object.keys(map).length < ids.length) {
          const allRes = await fetch('/api/candidates?limit=200', { credentials: 'include' });
          const allData = await allRes.json();
          for (const c of allData.candidates || []) {
            if (ids.includes(c.id)) map[c.id] = c;
          }
        }
        setProfiles(map);
      } else {
        setProfiles({});
      }

      if (list.length === 0) {
        toast.info('No candidates to rank for this scope');
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Ranking failed';
      setError(msg);
      toast.error(msg);
    } finally {
      setRanking(false);
    }
  }, [jobId, scope, toast]);

  const filtered = useMemo(() => {
    const min = minScore ? parseInt(minScore, 10) : 0;
    return rankings
      .filter((r) => r.score >= (isNaN(min) ? 0 : min))
      .sort((a, b) => b.score - a.score);
  }, [rankings, minScore]);

  const stats = useMemo(() => {
    const avg =
      filtered.length > 0
        ? Math.round(filtered.reduce((s, r) => s + r.score, 0) / filtered.length)
        : 0;
    const high = filtered.filter((r) => r.score >= 85).length;
    return { total: filtered.length, avg, high };
  }, [filtered]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 sm:space-y-5 w-full min-w-0 max-w-full"
    >
      <PageTour steps={TOUR_STEPS} storageKey="ats-smart-search-tour-seen-v1" />

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 min-w-0">
        <div className="flex items-start gap-3 min-w-0">
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-brand-500 to-teal-600 shadow-lg shadow-brand-500/20 flex-shrink-0">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight break-words">
              {t('premium.smartSearch.title')}
            </h1>
            <p className="text-sm text-stone-500 mt-1 break-words">
              Job-fit ranking for a role — strengths, gaps, and relevance. Candidates page stays your CRM list &amp; filters.
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/candidates"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-brand-700 flex-shrink-0"
        >
          Open Candidates CRM <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Value strip */}
      <div className="rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50/80 via-white to-teal-50/50 p-4 sm:p-5 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
          <Sparkles className="w-5 h-5 text-brand-600 flex-shrink-0" />
          <p className="text-sm text-stone-700 break-words min-w-0">
            <span className="font-semibold text-stone-900">Premium capability:</span> pick an open role,
            rank applicants <em>or</em> the full talent pool against that job’s requirements — not the same as filtering the candidates table.
          </p>
        </div>
      </div>

      {/* Rank controls */}
      <div data-tour="search-controls" className="rounded-2xl bg-white border border-stone-200/80 shadow-sm p-4 sm:p-5 min-w-0 space-y-4">
        <div className="flex items-center gap-2 min-w-0">
          <Briefcase className="w-4 h-4 text-brand-600 flex-shrink-0" />
          <h2 className="font-bold text-stone-900 break-words">Rank against a job</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 min-w-0">
          <div className="lg:col-span-5 min-w-0">
            <label className="block text-[11px] font-semibold text-stone-500 mb-1.5 uppercase tracking-wide">Target role</label>
            <PremiumSelect
              value={jobId}
              onChange={setJobId}
              options={jobOptions}
              placeholder={loadingJobs ? 'Loading jobs…' : 'Select open job'}
              disabled={loadingJobs || jobs.length === 0}
            />
          </div>

          <div className="lg:col-span-3 min-w-0">
            <label className="block text-[11px] font-semibold text-stone-500 mb-1.5 uppercase tracking-wide">Scope</label>
            <PremiumSelect
              value={scope}
              onChange={(v) => setScope(v as Scope)}
              options={[
                { value: 'pool', label: 'Full talent pool', description: 'Best fits across all candidates' },
                { value: 'applicants', label: 'Job applicants only', description: 'Only people applied to this role' },
              ]}
            />
          </div>

          <div className="lg:col-span-2 min-w-0">
            <label className="block text-[11px] font-semibold text-stone-500 mb-1.5 uppercase tracking-wide">Min fit</label>
            <PremiumSelect
              value={minScore}
              onChange={setMinScore}
              allowEmpty
              emptyLabel="Any score"
              options={[
                { value: '60', label: '60%+' },
                { value: '70', label: '70%+' },
                { value: '80', label: '80%+' },
                { value: '85', label: '85%+' },
                { value: '90', label: '90%+' },
              ]}
            />
          </div>

          <div className="lg:col-span-2 flex items-end min-w-0">
            <button
              type="button"
              onClick={runRank}
              disabled={ranking || !jobId}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-teal-600 text-white text-sm font-semibold hover:from-brand-700 hover:to-teal-700 disabled:opacity-50 shadow-md shadow-brand-500/20 transition-all"
            >
              {ranking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              {ranking ? 'Ranking…' : 'Rank'}
            </button>
          </div>
        </div>

        {selectedJob && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-stone-50 border border-stone-200 font-medium text-stone-700">
              <Layers className="w-3 h-3" /> {selectedJob.department || 'General'}
            </span>
            <span className="px-2 py-1 rounded-lg bg-stone-50 border border-stone-200">{selectedJob.applicants} applicants on role</span>
            {selectedJob.location && (
              <span className="px-2 py-1 rounded-lg bg-stone-50 border border-stone-200 break-words">{selectedJob.location}</span>
            )}
          </div>
        )}
      </div>

      {/* KPIs */}
      <div data-tour="search-kpis" className="grid grid-cols-1 sm:grid-cols-3 gap-3 min-w-0">
        {[
          { label: 'Ranked fits', value: stats.total, icon: Target, sub: method ? `via ${method}` : 'Run a rank to begin' },
          { label: 'Avg fit score', value: `${stats.avg}%`, icon: TrendingUp, sub: 'Against selected job' },
          { label: 'Strong matches', value: stats.high, icon: Award, sub: '85%+ job fit' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="rounded-2xl border border-stone-200/80 bg-gradient-to-br from-brand-50/40 to-white p-4 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-brand-100 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-brand-600" />
                </div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 break-words">{kpi.label}</p>
              </div>
              <p className="text-2xl font-extrabold text-stone-900 tabular-nums">{kpi.value}</p>
              <p className="text-xs text-stone-500 mt-1 break-words">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-700 min-w-0">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="break-words">{error}</span>
        </div>
      )}

      {/* Results */}
      <div data-tour="search-results" className="rounded-2xl bg-white border border-stone-200/80 shadow-sm min-w-0">
        <div className="p-4 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0">
          <h3 className="font-bold text-stone-900 flex items-center gap-2 min-w-0">
            <Users className="w-5 h-5 text-brand-600 flex-shrink-0" />
            <span className="break-words">Job-fit results ({filtered.length})</span>
          </h3>
          {rankings.length > 0 && (
            <button
              type="button"
              onClick={runRank}
              disabled={ranking}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-brand-700"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ranking ? 'animate-spin' : ''}`} /> Re-run
            </button>
          )}
        </div>

        {ranking && rankings.length === 0 ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 text-brand-600 animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-stone-700">Scoring candidates against the role…</p>
            <p className="text-xs text-stone-500 mt-1">AI when enabled · skill match fallback otherwise</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 sm:p-14 text-center px-4">
            <div className="w-14 h-14 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto mb-3">
              <Brain className="w-7 h-7 text-stone-400" />
            </div>
            <p className="text-stone-800 font-semibold">No rankings yet</p>
            <p className="text-sm text-stone-500 mt-1 max-w-md mx-auto break-words">
              Choose a job and click Rank. Use <strong>Full talent pool</strong> to find hidden fits who haven’t applied yet.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            <AnimatePresence mode="popLayout">
              {filtered.map((row, index) => {
                const c = profiles[row.candidateId];
                return (
                  <motion.div
                    key={row.candidateId}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 sm:p-5 hover:bg-stone-50/60 transition-colors min-w-0"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start gap-4 min-w-0">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-500 flex items-center justify-center text-sm font-bold flex-shrink-0 tabular-nums">
                          #{index + 1}
                        </div>
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center font-bold text-brand-700 flex-shrink-0">
                          {(c?.name || '?')[0]?.toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/dashboard/candidates/${row.candidateId}`}
                            className="font-semibold text-stone-900 hover:text-brand-700 break-words"
                          >
                            {c?.name || 'Candidate'}
                          </Link>
                          <p className="text-xs text-stone-500 mt-0.5 break-words">
                            {c?.position || 'No linked role'} · {c?.experience != null ? `${c.experience} yrs` : 'Exp —'}
                          </p>
                          {row.reasoning && (
                            <p className="text-sm text-stone-600 mt-2 break-words leading-relaxed">{row.reasoning}</p>
                          )}
                          <div className="flex flex-wrap gap-1.5 mt-2.5">
                            {(row.strengths || []).map((s) => (
                              <span key={`s-${s}`} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-medium border border-emerald-100 break-words">
                                <CheckCircle2 className="w-3 h-3 flex-shrink-0" /> {s}
                              </span>
                            ))}
                            {(row.gaps || []).map((g) => (
                              <span key={`g-${g}`} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-50 text-stone-500 text-[11px] font-medium border border-stone-200 break-words">
                                <XCircle className="w-3 h-3 flex-shrink-0" /> gap: {g}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 flex-shrink-0 lg:flex-col lg:items-end">
                        <span className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-sm font-bold border tabular-nums ${matchTone(row.score)}`}>
                          <Star className="w-3.5 h-3.5" /> {row.score}%
                        </span>
                        <div className="w-24 h-1.5 bg-stone-100 rounded-full overflow-hidden hidden sm:block">
                          <div className="h-full bg-brand-500 rounded-full" style={{ width: `${Math.min(row.score, 100)}%` }} />
                        </div>
                        <Link
                          href={`/dashboard/candidates/${row.candidateId}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                        >
                          <Eye className="w-3.5 h-3.5" /> Profile <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}
