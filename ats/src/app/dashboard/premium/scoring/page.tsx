/**
 * Interview Scoring — enterprise scorecard workspace
 * Single page scroll (no dual nested scroll), templates, weighted criteria, tour.
 */
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Star, Target, Award, Save, TrendingUp, Loader2, ClipboardList,
  ThumbsUp, ThumbsDown, Minus, Sparkles, CheckCircle2, HelpCircle,
} from 'lucide-react';
import Link from 'next/link';
import { CandidateSelector } from '@/components/ui/CandidateSelector';
import PremiumSelect from '@/components/ui/PremiumSelect';
import { useToast } from '@/components/ui/Toast';
import { InterviewTranscriptPanel, type ScorecardSuggestion } from '@/components/dashboard/InterviewTranscriptPanel';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';

type Candidate = { id: string; name: string; email: string; position?: string };

type CriteriaRow = {
  id: string;
  name: string;
  description?: string;
  maxScore: number;
  weight: number;
  score: number;
  notes: string;
};

type Template = {
  id: string;
  name: string;
  description?: string | null;
  category?: string | null;
  criteria: {
    id: string;
    name: string;
    description?: string | null;
    maxScore: number;
    weight: number;
    whatToLookFor?: string | null;
  }[];
};

type Recommendation = 'STRONG_HIRE' | 'HIRE' | 'NO_HIRE' | 'STRONG_NO' | '';

const DEFAULT_CRITERIA: CriteriaRow[] = [
  { id: 'technical', name: 'Technical Skills', description: 'Knowledge and expertise in required technologies', maxScore: 5, weight: 1.2, score: 0, notes: '' },
  { id: 'communication', name: 'Communication', description: 'Clarity and articulation of ideas', maxScore: 5, weight: 1, score: 0, notes: '' },
  { id: 'problemSolving', name: 'Problem Solving', description: 'Analytical thinking and approach to challenges', maxScore: 5, weight: 1.1, score: 0, notes: '' },
  { id: 'culturalFit', name: 'Cultural Fit', description: 'Alignment with company values and team dynamics', maxScore: 5, weight: 1, score: 0, notes: '' },
  { id: 'experience', name: 'Experience', description: 'Relevant background and past achievements', maxScore: 5, weight: 0.9, score: 0, notes: '' },
];

const REC_OPTIONS = [
  { value: 'STRONG_HIRE', label: 'Strong hire', description: 'Clear top-of-funnel yes' },
  { value: 'HIRE', label: 'Hire', description: 'Recommend advancing / offer' },
  { value: 'NO_HIRE', label: 'No hire', description: 'Does not meet the bar' },
  { value: 'STRONG_NO', label: 'Strong no', description: 'Clear reject' },
];

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'Interview Scoring',
    body: 'Score candidates on a weighted scorecard, pick a hire recommendation, and save. Optional AI suggestions appear when an interview is linked on the calendar.',
  },
  {
    id: 'candidate',
    title: 'Pick a candidate',
    body: 'Search and select who you interviewed. Their previous evaluations load automatically.',
    target: '[data-tour="score-candidate"]',
  },
  {
    id: 'template',
    title: 'Scorecard template',
    body: 'Use your org’s scorecard template or the default five criteria. Weights feed the overall %.',
    target: '[data-tour="score-template"]',
  },
    {
      id: 'criteria',
      title: 'Rate criteria',
      body: 'Each row has its own stars and notes. Click Save scorecard to persist every rated criterion separately — notes are not combined into one blob.',
      target: '[data-tour="score-criteria"]',
    },
  {
    id: 'save',
    title: 'Recommend & save',
    body: 'Choose Strong hire / Hire / No hire, then save the scorecard to the candidate record.',
    target: '[data-tour="score-save"]',
  },
];

export default function InterviewScoringPage() {
  const toast = useToast();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [scores, setScores] = useState<CriteriaRow[]>(DEFAULT_CRITERIA);
  const [recommendation, setRecommendation] = useState<Recommendation>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedScores, setSavedScores] = useState<any[]>([]);
  const [interviewId, setInterviewId] = useState<string | null>(null);
  const [showAssist, setShowAssist] = useState(false);

  const applyTemplate = useCallback((tpl: Template | null) => {
    if (!tpl?.criteria?.length) {
      setScores(DEFAULT_CRITERIA.map((c) => ({ ...c, score: 0, notes: '' })));
      return;
    }
    setScores(
      tpl.criteria.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description || c.whatToLookFor || '',
        maxScore: c.maxScore || 5,
        weight: c.weight || 1,
        score: 0,
        notes: '',
      })),
    );
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [candRes, tplRes] = await Promise.all([
          fetch('/api/candidates?limit=200', { credentials: 'include' }),
          fetch('/api/scorecards/templates', { credentials: 'include' }),
        ]);
        const candData = await candRes.json();
        const list: Candidate[] = candData.candidates || [];
        setCandidates(list);

        let tpls: Template[] = [];
        if (tplRes.ok) {
          const raw = await tplRes.json();
          tpls = Array.isArray(raw) ? raw : raw.templates || [];
        }
        setTemplates(tpls);
        if (tpls[0]) {
          setTemplateId(tpls[0].id);
          applyTemplate(tpls[0]);
        }
        if (list[0]) setSelectedCandidate(list[0]);
      } catch {
        toast.error('Failed to load scoring workspace');
      } finally {
        setLoading(false);
      }
    })();
  }, [applyTemplate, toast]);

  const fetchScores = useCallback(async (candidateId: string) => {
    try {
      const res = await fetch(`/api/candidates/${candidateId}/scores`, { credentials: 'include' });
      const data = await res.json();
      const rows = data.scores || [];
      setSavedScores(rows);
      if (rows.length > 0) {
        setScores((prev) =>
          prev.map((c) => {
            const saved = rows.find((s: any) => s.criteria === c.name);
            return saved ? { ...c, score: saved.score || 0, notes: saved.notes || '' } : c;
          }),
        );
      }
    } catch {
      setSavedScores([]);
    }
  }, []);

  useEffect(() => {
    if (!selectedCandidate) {
      setInterviewId(null);
      return;
    }
    fetchScores(selectedCandidate.id);
    fetch(
      `/api/calendar/events?start=${new Date(0).toISOString()}&end=${new Date(Date.now() + 365 * 86400000).toISOString()}`,
      { credentials: 'include' },
    )
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        const events = Array.isArray(list) ? list : [];
        const match = events.find((e: { candidateId?: string }) => e.candidateId === selectedCandidate.id);
        setInterviewId(match?.id ?? null);
      })
      .catch(() => setInterviewId(null));
  }, [selectedCandidate, fetchScores]);

  const onTemplateChange = (id: string) => {
    setTemplateId(id);
    applyTemplate(templates.find((t) => t.id === id) || null);
    if (selectedCandidate) fetchScores(selectedCandidate.id);
  };

  const updateScore = (index: number, score: number) => {
    setScores((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], score };
      return next;
    });
  };

  const updateNotes = (index: number, notes: string) => {
    setScores((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], notes };
      return next;
    });
  };

  const applyAiSuggestions = (suggestions: ScorecardSuggestion[]) => {
    setScores((prev) =>
      prev.map((row) => {
        const match = suggestions.find(
          (s) =>
            s.name.trim().toLowerCase() === row.name.toLowerCase() ||
            row.name.toLowerCase().includes(s.name.trim().toLowerCase()) ||
            s.name.trim().toLowerCase().includes(row.name.toLowerCase()),
        );
        if (!match) return row;
        const score = Math.max(0, Math.min(row.maxScore, Math.round(Number(match.suggestedScore) || 0)));
        return {
          ...row,
          score: score || row.score,
          notes: match.rationale
            ? row.notes
              ? `${row.notes}\n\nAI: ${match.rationale}`
              : match.rationale
            : row.notes,
        };
      }),
    );
    toast.success('AI suggestions applied');
  };

  const { weightedPct, ratedCount } = useMemo(() => {
    const earned = scores.reduce((sum, s) => sum + s.score * s.weight, 0);
    const max = scores.reduce((sum, s) => sum + s.maxScore * s.weight, 0) || 1;
    return {
      weightedPct: Math.round((earned / max) * 100),
      ratedCount: scores.filter((s) => s.score > 0).length,
    };
  }, [scores]);

  const saveScores = async () => {
    if (!selectedCandidate) return;
    setSaving(true);
    try {
      for (const row of scores) {
        if (row.score > 0) {
          const res = await fetch(`/api/candidates/${selectedCandidate.id}/scores`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              criteria: row.name,
              score: row.score,
              maxScore: row.maxScore,
              notes: row.notes,
              recommendation: recommendation || undefined,
            }),
          });
          if (!res.ok) throw new Error('Save failed');
        }
      }
      if (interviewId && recommendation) {
        await fetch('/api/scorecards/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            interviewId,
            recommendation,
            overallScore: weightedPct,
            scores: scores
              .filter((s) => s.score > 0)
              .map((s) => ({
                criteriaId: s.id,
                criteriaName: s.name,
                criteriaDescription: s.description,
                score: s.score,
                maxScore: s.maxScore,
                weight: s.weight,
                notes: s.notes,
              })),
          }),
        }).catch(() => {});
      }
      toast.success('Scorecard saved');
      fetchScores(selectedCandidate.id);
    } catch {
      toast.error('Failed to save scores');
    } finally {
      setSaving(false);
    }
  };

  const templateOptions = templates.map((t) => ({
    value: t.id,
    label: t.name,
    description: t.category || t.description || `${t.criteria?.length || 0} criteria`,
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="w-full min-w-0 space-y-4">
      <PageTour steps={TOUR_STEPS} storageKey="ats-scoring-tour-seen-v1" />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
        <div className="p-3 rounded-2xl bg-gradient-to-br from-brand-500 to-teal-600 shadow-lg shadow-brand-500/20 flex-shrink-0">
          <ClipboardList className="w-6 h-6 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight break-words">Interview Scoring</h1>
          <p className="text-sm text-stone-500 break-words">Weighted scorecard · one page · save when done</p>
        </div>
      </div>

      {/* Single grid — page scrolls as one; no nested panel scroll wars */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 min-w-0 items-start">
        <aside className="xl:col-span-4 space-y-3 min-w-0 xl:sticky xl:top-4">
          <div data-tour="score-candidate" className="p-3.5 rounded-2xl bg-white border border-stone-200/80 shadow-sm min-w-0 space-y-2.5">
            <h3 className="font-bold text-stone-900 text-sm">Candidate</h3>
            <CandidateSelector
              candidates={candidates}
              selected={selectedCandidate}
              onSelect={(c) => setSelectedCandidate(c as Candidate)}
              subtitle="position"
            />
            {selectedCandidate && (
              <Link href={`/dashboard/candidates/${selectedCandidate.id}`} className="text-xs font-semibold text-brand-600 hover:text-brand-700">
                View profile →
              </Link>
            )}
          </div>

          <div data-tour="score-template" className="p-3.5 rounded-2xl bg-white border border-stone-200/80 shadow-sm min-w-0 space-y-2.5">
            <h3 className="font-bold text-stone-900 text-sm flex items-center gap-2">
              <Award className="w-4 h-4 text-brand-600" /> Template
            </h3>
            {templateOptions.length > 0 ? (
              <PremiumSelect value={templateId} onChange={onTemplateChange} options={templateOptions} placeholder="Select template" />
            ) : (
              <p className="text-xs text-stone-500">Default 5-criteria card in use.</p>
            )}
          </div>

          <div className="p-4 rounded-2xl border border-stone-200/80 bg-gradient-to-br from-brand-50/60 to-white min-w-0">
            <div className="flex items-center justify-between mb-2 gap-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-brand-600" />
                <h3 className="font-bold text-stone-900 text-sm">Overall</h3>
              </div>
              <span className={`px-2 py-0.5 rounded-lg text-xs font-bold tabular-nums ${
                weightedPct >= 80 ? 'bg-emerald-100 text-emerald-700' :
                weightedPct >= 60 ? 'bg-amber-100 text-amber-800' : 'bg-stone-200 text-stone-700'
              }`}>{weightedPct}%</span>
            </div>
            <div className="h-2 bg-stone-100 rounded-full overflow-hidden mb-3">
              <div
                className={`h-full rounded-full transition-all ${weightedPct >= 80 ? 'bg-emerald-500' : 'bg-brand-500'}`}
                style={{ width: `${Math.min(weightedPct, 100)}%` }}
              />
            </div>
            <p className="text-[11px] text-stone-500 mb-2">{ratedCount}/{scores.length} criteria rated</p>
            <label className="block text-[10px] font-semibold text-stone-500 mb-1 uppercase tracking-wide">Recommendation</label>
            <PremiumSelect
              value={recommendation}
              onChange={(v) => setRecommendation(v as Recommendation)}
              allowEmpty
              emptyLabel="Select recommendation"
              options={REC_OPTIONS}
            />
            <div className="flex gap-2 mt-2 text-[10px] text-stone-500">
              <span className="inline-flex items-center gap-0.5"><ThumbsUp className="w-3 h-3 text-emerald-600" /> Hire</span>
              <span className="inline-flex items-center gap-0.5"><Minus className="w-3 h-3" /> —</span>
              <span className="inline-flex items-center gap-0.5"><ThumbsDown className="w-3 h-3 text-red-500" /> No</span>
            </div>
          </div>

          <button
            data-tour="score-save"
            type="button"
            onClick={saveScores}
            disabled={saving || !selectedCandidate || ratedCount === 0}
            className="w-full py-3 bg-gradient-to-r from-brand-600 to-teal-600 text-white rounded-xl font-bold hover:from-brand-700 hover:to-teal-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-md shadow-brand-500/20"
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            {saving ? 'Saving…' : 'Save scorecard'}
          </button>
        </aside>

        <section className="xl:col-span-8 min-w-0 space-y-3">
          <div data-tour="score-criteria" className="rounded-2xl bg-white border border-stone-200/80 shadow-sm p-3.5 sm:p-4 min-w-0">
            <h3 className="font-bold text-stone-900 flex items-center gap-2 mb-1 text-sm">
              <Star className="w-4 h-4 text-brand-600" /> Rate criteria
            </h3>
            <p className="text-xs text-stone-500 mb-3 break-words">
              Each criterion keeps its own score and notes. Nothing is stored until you click <span className="font-semibold text-stone-700">Save scorecard</span> — then every rated row is saved separately (not merged into one note).
            </p>
            <div className="space-y-2.5">
              {scores.map((criterion, index) => (
                <div key={criterion.id} className="p-3 rounded-xl bg-stone-50/80 border border-stone-100 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4 className="font-semibold text-sm text-stone-900 break-words">{criterion.name}</h4>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-100">×{criterion.weight}</span>
                      </div>
                      {criterion.description && (
                        <p className="text-xs text-stone-500 mt-0.5 break-words line-clamp-2">{criterion.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {Array.from({ length: criterion.maxScore }, (_, i) => i + 1).map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => updateScore(index, star === criterion.score ? 0 : star)}
                          className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
                            star <= criterion.score
                              ? 'bg-brand-500 text-white'
                              : 'bg-white text-stone-300 border border-stone-200 hover:border-brand-300 hover:text-brand-500'
                          }`}
                          aria-label={`Score ${star}`}
                        >
                          <Star className={`w-3.5 h-3.5 ${star <= criterion.score ? 'fill-current' : ''}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    value={criterion.notes}
                    onChange={(e) => updateNotes(index, e.target.value)}
                    placeholder="Short evidence note…"
                    rows={2}
                    className="mt-2 w-full min-w-0 px-2.5 py-2 rounded-lg border border-stone-200 bg-white text-xs text-stone-900 caret-brand-600 placeholder:text-stone-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none resize-y cursor-text"
                  />
                </div>
              ))}
            </div>
          </div>

          {interviewId ? (
            <div className="rounded-2xl border border-stone-200/80 bg-white shadow-sm min-w-0">
              <button
                type="button"
                onClick={() => setShowAssist((v) => !v)}
                className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left"
              >
                <span className="text-sm font-bold text-stone-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brand-600" /> Transcript AI assist
                </span>
                <span className="text-xs font-semibold text-brand-600">{showAssist ? 'Hide' : 'Show'}</span>
              </button>
              {showAssist && (
                <div className="px-3 pb-3 border-t border-stone-100 pt-3">
                  <InterviewTranscriptPanel interviewId={interviewId} onApplySuggestions={applyAiSuggestions} />
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 rounded-xl border border-dashed border-stone-200 bg-stone-50/50 text-xs text-stone-500 flex items-start gap-2">
              <HelpCircle className="w-3.5 h-3.5 text-brand-500 flex-shrink-0 mt-0.5" />
              <p className="break-words">Schedule an interview for this candidate to unlock transcript AI suggestions.</p>
            </div>
          )}

          {savedScores.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-white border border-stone-200/80 shadow-sm min-w-0">
              <h3 className="font-bold text-stone-900 mb-2 flex items-center gap-2 text-sm">
                <TrendingUp className="w-4 h-4 text-brand-600" /> Recent evaluations
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {savedScores.slice(0, 4).map((score, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-stone-50 border border-stone-100 min-w-0">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-stone-800 break-words flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-brand-500 flex-shrink-0" />
                        {score.criteria}
                      </p>
                    </div>
                    <div className="flex gap-0.5 flex-shrink-0">
                      {[...Array(Math.min(score.score || 0, 5))].map((_, si) => (
                        <Star key={si} className="w-3 h-3 text-brand-500 fill-brand-500" />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
}
