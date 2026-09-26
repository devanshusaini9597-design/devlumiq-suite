'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardList, Plus, Clock, CheckCircle, XCircle, Users, FileText, Star, Award,
  Target, Search, Filter, MoreHorizontal,
  Brain, Puzzle, MessageSquare, Sparkles, Crown, ArrowRight, Loader2, X, Trash2,
  Send, Copy, AlertCircle, Shield, RefreshCw, Eye,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import StatCard from '@/components/ui/StatCard';
import { useToast } from '@/components/ui/Toast';
import { format } from 'date-fns';
import { AssignmentDetailModal } from '@/components/dashboard/AssignmentDetailModal';
import { IntegrityReportModal } from '@/components/dashboard/IntegrityReportModal';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';
import PremiumSelect from '@/components/ui/PremiumSelect';
import { CandidateSelector } from '@/components/ui/CandidateSelector';

type QuestionFormData = {
  id: string;
  type: 'multiple_choice' | 'open_ended' | 'coding';
  question: string;
  description: string;
  options: string[];
  correctAnswer: string;
  points: number;
  language?: string;
};

type AssessmentFormData = {
  name: string;
  description: string;
  category: 'technical' | 'cognitive' | 'personality' | 'language';
  type: 'MULTIPLE_CHOICE' | 'CODING' | 'OPEN_ENDED' | 'PERSONALITY' | 'LOGICAL_REASONING' | 'LANGUAGE';
  duration: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  passingScore: number;
  questions: QuestionFormData[];
  proctoringEnabled: boolean;
  proctoringStrictness: 'lenient' | 'standard' | 'strict';
  requireFullscreen: boolean;
  snapshotIntervalSec: number;
};

type AssessmentTemplate = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  type: string;
  duration: number | null;
  difficulty: string;
  passingScore: number;
  isActive: boolean;
  _count?: { questions: number; assignments: number };
};

type AssessmentAssignment = {
  id: string;
  candidateId: string;
  candidate: { name: string; email: string };
  template: { name: string; category: string };
  status: string;
  startedAt: string | null;
  submittedAt: string | null;
  score: number | null;
  maxScore: number | null;
  percentage: number | null;
  passed: boolean | null;
  createdAt: string;
  takeUrl?: string | null;
  hasAccessToken?: boolean;
  reviewStatus?: string | null;
  proctoringSession?: { riskScore: number; flagged: boolean; tabSwitchCount: number } | null;
};

type CandidateOption = { id: string; name: string; email: string; position?: string };

const CATEGORY_META = [
  { id: 'all', name: 'All disciplines', icon: Filter, description: 'Every library in the workspace' },
  { id: 'technical', name: 'Technical', icon: Brain, description: 'Engineering and product skills' },
  { id: 'cognitive', name: 'Cognitive', icon: Target, description: 'Reasoning and aptitude' },
  { id: 'personality', name: 'Personality', icon: Users, description: 'Behavioural and culture fit' },
  { id: 'language', name: 'Language', icon: MessageSquare, description: 'Written and verbal fluency' },
  { id: 'coding', name: 'Coding', icon: Puzzle, description: 'Timed programming challenges' },
] as const;

const TYPES_BY_CATEGORY: Record<AssessmentFormData['category'], AssessmentFormData['type'][]> = {
  technical: ['MULTIPLE_CHOICE', 'CODING', 'OPEN_ENDED'],
  cognitive: ['LOGICAL_REASONING', 'MULTIPLE_CHOICE', 'OPEN_ENDED'],
  personality: ['PERSONALITY', 'OPEN_ENDED'],
  language: ['LANGUAGE', 'MULTIPLE_CHOICE', 'OPEN_ENDED'],
};

const TYPE_OPTIONS: { value: AssessmentFormData['type']; label: string; description: string }[] = [
  { value: 'MULTIPLE_CHOICE', label: 'Multiple choice', description: 'Auto-scored knowledge items' },
  { value: 'CODING', label: 'Coding challenge', description: 'Language-specific programming task' },
  { value: 'OPEN_ENDED', label: 'Open response', description: 'Manual review by hiring team' },
  { value: 'PERSONALITY', label: 'Personality inventory', description: 'Behavioural preference items' },
  { value: 'LOGICAL_REASONING', label: 'Logical reasoning', description: 'Structured aptitude problems' },
  { value: 'LANGUAGE', label: 'Language proficiency', description: 'Comprehension and expression' },
];

const DIFFICULTY_OPTIONS = [
  { value: 'beginner', label: 'Foundation', description: 'Entry-level proficiency' },
  { value: 'intermediate', label: 'Practitioner', description: 'Independent delivery' },
  { value: 'advanced', label: 'Expert', description: 'Senior and specialised' },
];

const DURATION_OPTIONS = [
  { value: '15', label: '15 minutes', description: 'Screening pulse check' },
  { value: '30', label: '30 minutes', description: 'Standard evaluation' },
  { value: '45', label: '45 minutes', description: 'Deep technical review' },
  { value: '60', label: '60 minutes', description: 'Full case or coding session' },
  { value: '90', label: '90 minutes', description: 'Extended assessment window' },
];

const PASSING_OPTIONS = [
  { value: '60', label: '60% — qualifying', description: 'Minimum bar' },
  { value: '70', label: '70% — recommended', description: 'Typical enterprise threshold' },
  { value: '80', label: '80% — competitive', description: 'High-bar roles' },
  { value: '90', label: '90% — exceptional', description: 'Specialist hire bar' },
];

const LANGUAGE_OPTIONS = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'csharp', label: 'C#' },
  { value: 'go', label: 'Go' },
  { value: 'sql', label: 'SQL' },
];

const QUESTION_TYPE_OPTIONS = [
  { value: 'multiple_choice', label: 'Multiple choice', description: 'Select the correct option' },
  { value: 'open_ended', label: 'Open response', description: 'Requires reviewer scoring' },
  { value: 'coding', label: 'Coding', description: 'Submit a working solution' },
];

const STRICTNESS_OPTIONS = [
  { value: 'lenient', label: 'Advisory', description: 'Log events without blocking' },
  { value: 'standard', label: 'Standard', description: 'Recommended enterprise default' },
  { value: 'strict', label: 'Strict', description: 'Fullscreen and higher sensitivity' },
];

const SNAPSHOT_OPTIONS = [
  { value: '15', label: 'Every 15 seconds' },
  { value: '30', label: 'Every 30 seconds' },
  { value: '60', label: 'Every 60 seconds' },
];

const EXPIRY_OPTIONS = [
  { value: '1', label: '24 hours', description: 'Urgent same-day invite' },
  { value: '3', label: '3 days', description: 'Short screening window' },
  { value: '7', label: '7 days', description: 'Standard invitation' },
  { value: '14', label: '14 days', description: 'Extended candidate window' },
  { value: '30', label: '30 days', description: 'Long-cycle hiring' },
];

const STATUS_FILTERS = [
  { value: 'all', label: 'All activity' },
  { value: 'pending', label: 'Awaiting start' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Submitted' },
  { value: 'expired', label: 'Expired' },
];

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'Assessment operations',
    body: 'This workspace is where hiring teams author evaluations, issue them to candidates, and review scored results with integrity signals.',
    target: '[data-tour="assess-header"]',
  },
  {
    id: 'kpis',
    title: 'Live operating metrics',
    body: 'Library size, issued assignments, completion, and pass rate refresh automatically as candidates progress.',
    target: '[data-tour="assess-stats"]',
  },
  {
    id: 'controls',
    title: 'Search and discipline filters',
    body: 'Every control is live. Category chips, status filters, and search update the workspace immediately — no page reload.',
    target: '[data-tour="assess-filters"]',
  },
  {
    id: 'library',
    title: 'Template library & assignments',
    body: 'Switch between the reusable library and issued work. Open a template menu to assign, duplicate, or retire an evaluation.',
    target: '[data-tour="assess-workspace"]',
  },
  {
    id: 'create',
    title: 'Author or issue',
    body: 'Create Assessment opens a two-step designer whose fields cascade as you change discipline and format. Issue assignment lets you select a live candidate and expiry window.',
    target: '[data-tour="assess-create"]',
  },
];

function questionTypeForAssessment(type: AssessmentFormData['type']): QuestionFormData['type'] {
  if (type === 'CODING') return 'coding';
  if (type === 'OPEN_ENDED' || type === 'PERSONALITY' || type === 'LANGUAGE') return 'open_ended';
  return 'multiple_choice';
}

function suggestedDuration(type: AssessmentFormData['type']): number {
  if (type === 'CODING') return 45;
  if (type === 'PERSONALITY') return 20;
  if (type === 'LOGICAL_REASONING') return 30;
  return 30;
}

function TemplateMenuPortal({
  isOpen, onClose, triggerId, onAssign, onDuplicate, onDelete,
}: {
  isOpen: boolean; onClose: () => void; triggerId: string;
  onAssign: () => void; onDuplicate: () => void; onDelete: () => void;
}) {
  const [pos, setPos] = useState<{ top?: number; bottom?: number; right: number }>({ right: 20 });

  useEffect(() => {
    if (!isOpen) return;
    const btn = document.getElementById(triggerId);
    if (btn) {
      const r = btn.getBoundingClientRect();
      const spaceBelow = window.innerHeight - r.bottom;
      if (spaceBelow < 180 && r.top > spaceBelow) {
        setPos({ bottom: window.innerHeight - r.top + 4, right: Math.max(8, window.innerWidth - r.right) });
      } else {
        setPos({ top: r.bottom + 4, right: Math.max(8, window.innerWidth - r.right) });
      }
    }
  }, [isOpen, triggerId]);

  if (!isOpen) return null;

  return createPortal(
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        className="fixed w-56 bg-white rounded-xl shadow-2xl border border-stone-200 z-50 overflow-hidden"
        style={{
          ...(pos.top !== undefined ? { top: pos.top } : {}),
          ...(pos.bottom !== undefined ? { bottom: pos.bottom } : {}),
          right: pos.right,
          maxWidth: 'calc(100vw - 16px)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-3 py-2 bg-gradient-to-r from-brand-600 to-teal-600">
          <p className="text-xs font-semibold text-white flex items-center gap-1.5">
            <Sparkles className="w-3 h-3" />Template actions
          </p>
        </div>
        <div className="py-1">
          <button
            onClick={() => { onAssign(); onClose(); }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-stone-700 hover:bg-brand-50 hover:text-brand-700 transition-colors"
          >
            <span className="w-6 h-6 rounded-md bg-brand-100 flex items-center justify-center flex-shrink-0">
              <Send className="w-3 h-3 text-brand-600" />
            </span>
            Issue to candidate
          </button>
          <button
            onClick={() => { onDuplicate(); onClose(); }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-stone-700 hover:bg-stone-50 transition-colors"
          >
            <span className="w-6 h-6 rounded-md bg-stone-100 flex items-center justify-center flex-shrink-0">
              <Copy className="w-3 h-3 text-stone-600" />
            </span>
            Duplicate library item
          </button>
        </div>
        <div className="border-t border-red-100 bg-gradient-to-r from-red-50/50 to-rose-50/50">
          <button
            onClick={() => { onDelete(); onClose(); }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-red-600 hover:bg-red-100/70 transition-colors"
          >
            <span className="w-6 h-6 rounded-md bg-red-100 flex items-center justify-center flex-shrink-0">
              <Trash2 className="w-3 h-3 text-red-600" />
            </span>
            <span className="font-semibold">Retire template</span>
          </button>
        </div>
      </div>
    </>,
    document.body
  );
}

const BLANK_QUESTION = (type: QuestionFormData['type'] = 'multiple_choice'): QuestionFormData => ({
  id: String(Date.now() + Math.random()),
  type,
  question: '',
  description: '',
  options: ['', ''],
  correctAnswer: '',
  points: type === 'coding' ? 20 : 10,
  language: type === 'coding' ? 'javascript' : undefined,
});

const BLANK_FORM = (): AssessmentFormData => ({
  name: '',
  description: '',
  category: 'technical',
  type: 'MULTIPLE_CHOICE',
  duration: 30,
  difficulty: 'intermediate',
  passingScore: 70,
  questions: [BLANK_QUESTION('multiple_choice')],
  proctoringEnabled: false,
  proctoringStrictness: 'standard',
  requireFullscreen: false,
  snapshotIntervalSec: 30,
});

function CreateAssessmentModal({
  open, onClose, onCreated,
}: {
  open: boolean; onClose: () => void; onCreated: () => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<AssessmentFormData>(BLANK_FORM);

  useEffect(() => {
    if (open) { setStep(1); setFormData(BLANK_FORM()); }
  }, [open]);

  const allowedTypes = TYPES_BY_CATEGORY[formData.category];
  const typeOptions = TYPE_OPTIONS.filter((opt) => allowedTypes.includes(opt.value));
  const questionTypes = useMemo(() => {
    if (formData.type === 'CODING') return QUESTION_TYPE_OPTIONS.filter((o) => o.value === 'coding' || o.value === 'open_ended');
    if (formData.type === 'PERSONALITY' || formData.type === 'LANGUAGE') {
      return QUESTION_TYPE_OPTIONS.filter((o) => o.value !== 'coding');
    }
    return QUESTION_TYPE_OPTIONS;
  }, [formData.type]);

  const applyCategory = (category: AssessmentFormData['category']) => {
    const nextTypes = TYPES_BY_CATEGORY[category];
    const nextType = nextTypes.includes(formData.type) ? formData.type : nextTypes[0];
    const qType = questionTypeForAssessment(nextType);
    setFormData((prev) => ({
      ...prev,
      category,
      type: nextType,
      duration: suggestedDuration(nextType),
      questions: prev.questions.map((q) => ({
        ...q,
        type: nextType === 'CODING' ? 'coding' : q.type === 'coding' ? qType : q.type,
        language: nextType === 'CODING' || q.type === 'coding' ? q.language || 'javascript' : undefined,
      })),
    }));
  };

  const applyType = (type: AssessmentFormData['type']) => {
    const qType = questionTypeForAssessment(type);
    setFormData((prev) => ({
      ...prev,
      type,
      duration: suggestedDuration(type),
      questions: prev.questions.map((q) => ({
        ...q,
        type: type === 'CODING' ? 'coding' : qType,
        language: type === 'CODING' ? q.language || 'javascript' : undefined,
        points: type === 'CODING' ? Math.max(q.points, 20) : q.points,
      })),
    }));
  };

  if (!open) return null;

  const addQuestion = () =>
    setFormData((prev) => ({
      ...prev,
      questions: [...prev.questions, BLANK_QUESTION(questionTypeForAssessment(prev.type))],
    }));

  const removeQuestion = (i: number) =>
    setFormData((prev) => ({ ...prev, questions: prev.questions.filter((_, idx) => idx !== i) }));

  const updateQuestion = (i: number, field: keyof QuestionFormData, value: unknown) =>
    setFormData((prev) => ({
      ...prev,
      questions: prev.questions.map((q, idx) => {
        if (idx !== i) return q;
        const next = { ...q, [field]: value };
        if (field === 'type' && value === 'coding' && !next.language) next.language = 'javascript';
        return next;
      }),
    }));

  const addOption = (qi: number) =>
    setFormData((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) =>
        i === qi ? { ...q, options: [...q.options, ''] } : q
      ),
    }));

  const updateOption = (qi: number, oi: number, val: string) =>
    setFormData((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== qi) return q;
        const options = q.options.map((o, j) => (j === oi ? val : o));
        const correctAnswer = q.correctAnswer === q.options[oi] ? val : q.correctAnswer;
        return { ...q, options, correctAnswer };
      }),
    }));

  const removeOption = (qi: number, oi: number) =>
    setFormData((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== qi) return q;
        const removed = q.options[oi];
        const options = q.options.filter((_, j) => j !== oi);
        return {
          ...q,
          options,
          correctAnswer: q.correctAnswer === removed ? '' : q.correctAnswer,
        };
      }),
    }));

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/assessments/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        toast.success('Assessment published to the library');
        onCreated();
        onClose();
      } else {
        toast.error('Unable to publish assessment');
      }
    } catch {
      toast.error('The request could not be completed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isStep1Valid = formData.name.trim() && formData.description.trim();
  const isStep2Valid = formData.questions.every(
    (q) => q.question.trim() && (q.type !== 'multiple_choice' || (q.options.every((o) => o.trim()) && q.correctAnswer))
  );
  const totalPoints = formData.questions.reduce((sum, q) => sum + (q.points || 0), 0);
  const typeLabel = TYPE_OPTIONS.find((t) => t.value === formData.type)?.label ?? formData.type;
  const difficultyLabel = DIFFICULTY_OPTIONS.find((d) => d.value === formData.difficulty)?.label ?? formData.difficulty;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col"
        >
          <div className="flex items-center justify-between p-5 sm:p-6 border-b border-stone-200 bg-gradient-to-r from-brand-50 to-teal-50 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-brand-600 text-white"><ClipboardList className="w-5 h-5" /></div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-stone-900">Design assessment</h2>
                <p className="text-xs sm:text-sm text-stone-500">
                  {step === 1 ? 'Configure the evaluation blueprint' : 'Author scored items'} · Step {step} of 2
                </p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/80 rounded-lg transition-colors">
              <X className="w-5 h-5 text-stone-500" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 sm:p-6">
            {step === 1 ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1.5">Assessment title <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Senior frontend proficiency review"
                      className="w-full px-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1.5">Purpose and scope <span className="text-red-500">*</span></label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Describe the competencies this evaluation measures and how results will be used."
                      rows={3}
                      className="w-full px-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-stone-700 mb-1.5">Discipline</label>
                      <PremiumSelect
                        value={formData.category}
                        onChange={(v) => applyCategory(v as AssessmentFormData['category'])}
                        options={CATEGORY_META.filter((c) => c.id !== 'all' && c.id !== 'coding').map((c) => ({
                          value: c.id,
                          label: c.name,
                          description: c.description,
                        }))}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-stone-700 mb-1.5">Format</label>
                      <PremiumSelect
                        value={formData.type}
                        onChange={(v) => applyType(v as AssessmentFormData['type'])}
                        options={typeOptions}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-stone-700 mb-1.5">Timed window</label>
                      <PremiumSelect
                        value={String(formData.duration)}
                        onChange={(v) => setFormData((p) => ({ ...p, duration: parseInt(v, 10) || 30 }))}
                        options={DURATION_OPTIONS}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-stone-700 mb-1.5">Proficiency level</label>
                      <PremiumSelect
                        value={formData.difficulty}
                        onChange={(v) => setFormData((p) => ({ ...p, difficulty: v as AssessmentFormData['difficulty'] }))}
                        options={DIFFICULTY_OPTIONS}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-stone-700 mb-1.5">Passing threshold</label>
                      <PremiumSelect
                        value={String(formData.passingScore)}
                        onChange={(v) => setFormData((p) => ({ ...p, passingScore: parseInt(v, 10) || 70 }))}
                        options={PASSING_OPTIONS}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-stone-700 mb-1.5">Integrity monitoring</label>
                      <PremiumSelect
                        value={formData.proctoringEnabled ? 'on' : 'off'}
                        onChange={(v) => setFormData((p) => ({
                          ...p,
                          proctoringEnabled: v === 'on',
                          requireFullscreen: v === 'on' ? p.requireFullscreen : false,
                        }))}
                        options={[
                          { value: 'off', label: 'Disabled', description: 'Standard take-home delivery' },
                          { value: 'on', label: 'Enabled', description: 'Session signals and risk scoring' },
                        ]}
                      />
                    </div>
                  </div>

                  {formData.proctoringEnabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-amber-100 bg-amber-50/60">
                      <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1.5">Monitoring policy</label>
                        <PremiumSelect
                          value={formData.proctoringStrictness}
                          onChange={(v) => setFormData((p) => ({
                            ...p,
                            proctoringStrictness: v as AssessmentFormData['proctoringStrictness'],
                            requireFullscreen: v === 'strict' ? true : p.requireFullscreen,
                          }))}
                          options={STRICTNESS_OPTIONS}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1.5">Integrity snapshots</label>
                        <PremiumSelect
                          value={String(formData.snapshotIntervalSec)}
                          onChange={(v) => setFormData((p) => ({ ...p, snapshotIntervalSec: parseInt(v, 10) || 30 }))}
                          options={SNAPSHOT_OPTIONS}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-stone-700 mb-1.5">Fullscreen requirement</label>
                        <PremiumSelect
                          value={formData.requireFullscreen ? 'required' : 'optional'}
                          onChange={(v) => setFormData((p) => ({ ...p, requireFullscreen: v === 'required' }))}
                          options={[
                            { value: 'optional', label: 'Optional', description: 'Candidate may leave fullscreen' },
                            { value: 'required', label: 'Required', description: 'Exits are recorded as events' },
                          ]}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <aside className="rounded-2xl border border-stone-200 bg-stone-50/80 p-4 space-y-3 h-fit">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-400">Live blueprint</p>
                  <h3 className="font-semibold text-stone-900">{formData.name.trim() || 'Untitled evaluation'}</h3>
                  <p className="text-sm text-stone-500 line-clamp-4">{formData.description.trim() || 'Purpose will appear here as you write.'}</p>
                  <div className="space-y-2 text-xs text-stone-600">
                    <p><span className="font-semibold text-stone-800">Discipline:</span> {formData.category}</p>
                    <p><span className="font-semibold text-stone-800">Format:</span> {typeLabel}</p>
                    <p><span className="font-semibold text-stone-800">Window:</span> {formData.duration} minutes</p>
                    <p><span className="font-semibold text-stone-800">Level:</span> {difficultyLabel}</p>
                    <p><span className="font-semibold text-stone-800">Pass mark:</span> {formData.passingScore}%</p>
                    <p className="flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5" />
                      {formData.proctoringEnabled ? `${formData.proctoringStrictness} monitoring` : 'Integrity monitoring off'}
                    </p>
                  </div>
                </aside>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-stone-900">Scored items ({formData.questions.length})</h3>
                    <p className="text-xs text-stone-500">{totalPoints} points · item types follow the selected format</p>
                  </div>
                  <button onClick={addQuestion} className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-brand-600 hover:bg-brand-50 rounded-lg transition-colors">
                    <Plus className="w-4 h-4" />Add item
                  </button>
                </div>
                <div className="space-y-4">
                  {formData.questions.map((question, qi) => (
                    <motion.div key={question.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-semibold flex-shrink-0">{qi + 1}</span>
                          <div className="flex-1 min-w-0">
                            <PremiumSelect
                              value={question.type}
                              onChange={(v) => updateQuestion(qi, 'type', v)}
                              options={questionTypes}
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            value={question.points}
                            onChange={(e) => updateQuestion(qi, 'points', parseInt(e.target.value) || 0)}
                            aria-label="Points"
                            className="w-20 px-2 py-1.5 bg-white border border-stone-200 rounded-lg text-sm text-center"
                          />
                          <button onClick={() => removeQuestion(qi)} disabled={formData.questions.length <= 1} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <input type="text" value={question.question} onChange={(e) => updateQuestion(qi, 'question', e.target.value)} placeholder="Prompt the candidate will see" className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
                      <input type="text" value={question.description} onChange={(e) => updateQuestion(qi, 'description', e.target.value)} placeholder="Optional guidance or scoring hint for reviewers" className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg text-sm text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-500" />
                      {question.type === 'multiple_choice' && (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-stone-500">Answer options — select the keyed response</p>
                          {question.options.map((option, oi) => (
                            <div key={oi} className="flex items-center gap-2">
                              <input type="radio" name={`correct-${qi}`} checked={question.correctAnswer === option && option !== ''} onChange={() => option && updateQuestion(qi, 'correctAnswer', option)} className="w-4 h-4 text-brand-600" />
                              <input type="text" value={option} onChange={(e) => updateOption(qi, oi, e.target.value)} placeholder={`Option ${oi + 1}`} className="flex-1 px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
                              {question.options.length > 2 && (
                                <button onClick={() => removeOption(qi, oi)} className="p-1 text-stone-400 hover:text-red-500 transition-colors"><X className="w-4 h-4" /></button>
                              )}
                            </div>
                          ))}
                          <button onClick={() => addOption(qi)} className="text-sm text-brand-600 hover:text-brand-700 font-medium">Add option</button>
                        </div>
                      )}
                      {question.type === 'coding' && (
                        <PremiumSelect
                          value={question.language || 'javascript'}
                          onChange={(v) => updateQuestion(qi, 'language', v)}
                          options={LANGUAGE_OPTIONS}
                        />
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between p-5 sm:p-6 border-t border-stone-200 bg-stone-50 flex-shrink-0">
            <button onClick={onClose} className="px-4 py-2 text-stone-600 hover:text-stone-800 font-medium text-sm">Dismiss</button>
            <div className="flex items-center gap-3">
              {step === 2 && <button onClick={() => setStep(1)} className="px-4 py-2.5 text-stone-600 font-medium text-sm">Back</button>}
              {step === 1 ? (
                <button onClick={() => setStep(2)} disabled={!isStep1Valid} className="px-6 py-2.5 bg-brand-600 text-white rounded-xl font-semibold text-sm hover:bg-brand-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  Continue to items
                </button>
              ) : (
                <button onClick={handleSubmit} disabled={!isStep2Valid || isSubmitting} className="flex items-center gap-2 px-6 py-2.5 bg-brand-600 text-white rounded-xl font-semibold text-sm hover:bg-brand-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Publish to library
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function AssignModal({
  open, template, templates, onClose, onAssigned,
}: {
  open: boolean;
  template: AssessmentTemplate | null;
  templates: AssessmentTemplate[];
  onClose: () => void;
  onAssigned: () => void;
}) {
  const toast = useToast();
  const [candidates, setCandidates] = useState<CandidateOption[]>([]);
  const [selected, setSelected] = useState<CandidateOption | null>(null);
  const [templateId, setTemplateId] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('7');
  const [isAssigning, setIsAssigning] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelected(null);
    setExpiresInDays('7');
    setTemplateId(template?.id || '');
    fetch('/api/candidates?limit=200', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { candidates: [] }))
      .then((d) => setCandidates(d.candidates || []))
      .catch(() => {});
  }, [open, template]);

  if (!open) return null;

  const activeTemplate = templates.find((t) => t.id === templateId) || template;
  const templateOptions = templates.map((t) => ({
    value: t.id,
    label: t.name,
    description: `${t.category} · ${t.duration ?? '—'} min · pass ${t.passingScore}%`,
  }));

  const handleAssign = async () => {
    if (!selected?.id || !templateId) return;
    setIsAssigning(true);
    try {
      const res = await fetch('/api/assessments/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          templateId,
          candidateId: selected.id,
          expiresInDays: parseInt(expiresInDays, 10) || 7,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const takeUrl = typeof data.takeUrl === 'string' ? data.takeUrl : '';
        if (takeUrl && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(takeUrl).catch(() => {});
        }
        toast.success(
          data.emailSent ? 'Invitation delivered' : 'Assignment created',
          takeUrl
            ? `Candidate link copied${data.emailSent ? '' : ' — email was not sent; verify SMTP'}`
            : 'The candidate can use the emailed access link',
        );
        onAssigned();
        onClose();
      } else {
        toast.error('Assignment unsuccessful', data.error || 'The evaluation could not be issued');
      }
    } catch {
      toast.error('The request could not be completed');
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-visible"
        >
          <div className="flex items-center justify-between p-5 sm:p-6 border-b border-stone-200 bg-gradient-to-r from-brand-50 to-teal-50 rounded-t-2xl">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-brand-600 text-white"><Send className="w-5 h-5" /></div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-stone-900">Issue assignment</h2>
                <p className="text-xs sm:text-sm text-stone-500 line-clamp-1 max-w-[220px]">
                  {activeTemplate?.name || 'Select a library item'}
                </p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/80 rounded-lg transition-colors"><X className="w-5 h-5 text-stone-500" /></button>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Evaluation</label>
              <PremiumSelect
                value={templateId}
                onChange={setTemplateId}
                options={templateOptions}
                placeholder="Select an assessment"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Candidate <span className="text-red-500">*</span>
              </label>
              <CandidateSelector
                candidates={candidates}
                selected={selected}
                onSelect={(c) => setSelected(c as CandidateOption)}
                subtitle="position"
                placeholder="Search the talent pipeline"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Access window</label>
              <PremiumSelect
                value={expiresInDays}
                onChange={setExpiresInDays}
                options={EXPIRY_OPTIONS}
              />
            </div>

            {activeTemplate && (
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-stone-900">Delivery summary</p>
                    <p className="text-xs text-stone-500 mt-1">
                      {activeTemplate.duration ?? '—'} minute window · {activeTemplate.passingScore}% pass mark · expires in {expiresInDays} day{expiresInDays === '1' ? '' : 's'}
                    </p>
                    <p className="text-xs text-stone-500 mt-1">
                      {selected
                        ? `${selected.name} will receive a secure access link${selected.email ? ` at ${selected.email}` : ''}.`
                        : 'Select a candidate to preview delivery.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between p-5 sm:p-6 border-t border-stone-200 bg-stone-50 rounded-b-2xl">
            <button onClick={onClose} className="px-4 py-2 text-stone-600 hover:text-stone-800 font-medium text-sm">Dismiss</button>
            <button
              onClick={handleAssign}
              disabled={!selected?.id || !templateId || isAssigning}
              className="flex items-center gap-2 px-6 py-2.5 bg-brand-600 text-white rounded-xl font-semibold text-sm hover:bg-brand-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAssigning && <Loader2 className="w-4 h-4 animate-spin" />}
              Issue assignment
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function DeleteModal({
  deleteModal, isDeleting, onCancel, onConfirm,
}: {
  deleteModal: { open: boolean; id: string; name: string } | null;
  isDeleting: boolean; onCancel: () => void; onConfirm: () => void;
}) {
  return (
    <AnimatePresence>
      {deleteModal?.open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-red-500 to-red-600 p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <Trash2 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Retire template</h3>
                  <p className="text-red-100 text-sm">This permanently removes the library item</p>
                </div>
              </div>
            </div>
            <div className="p-6">
              <p className="text-stone-600">
                Confirm retirement of{' '}
                <span className="font-semibold text-stone-900">&ldquo;{deleteModal?.name}&rdquo;</span>.
                Associated assignment history remains for audit, but this template can no longer be issued.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 pb-6">
              <button onClick={onCancel} className="px-4 py-2.5 text-stone-600 font-medium text-sm border border-stone-200 rounded-xl hover:bg-stone-50 transition-colors">
                Keep template
              </button>
              <button
                onClick={onConfirm}
                disabled={isDeleting}
                className="flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white rounded-xl font-semibold text-sm hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
                Retire template
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function AssessmentsPage() {
  const [activeTab, setActiveTab] = useState<'templates' | 'assignments'>('templates');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [templates, setTemplates] = useState<AssessmentTemplate[]>([]);
  const [assignments, setAssignments] = useState<AssessmentAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [assignmentStatus, setAssignmentStatus] = useState('all');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignTemplate, setAssignTemplate] = useState<AssessmentTemplate | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [detailAssignmentId, setDetailAssignmentId] = useState<string | null>(null);
  const [integrityAssignmentId, setIntegrityAssignmentId] = useState<string | null>(null);

  const toast = useToast();

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await fetch('/api/assessments/templates', { credentials: 'include' });
      if (res.ok) setTemplates((await res.json()).templates || []);
    } catch { /* keep current snapshot */ }
  }, []);

  const fetchAssignments = useCallback(async () => {
    try {
      const res = await fetch('/api/assessments/assign?status=all', { credentials: 'include' });
      if (res.ok) setAssignments((await res.json()).assignments || []);
    } catch { /* keep current snapshot */ }
  }, []);

  const refreshWorkspace = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    await Promise.all([fetchTemplates(), fetchAssignments()]);
    setLoading(false);
    setRefreshing(false);
  }, [fetchAssignments, fetchTemplates]);

  useEffect(() => {
    void refreshWorkspace();
    const id = window.setInterval(() => void refreshWorkspace(true), 20000);
    return () => window.clearInterval(id);
  }, [refreshWorkspace]);

  const handleDeleteTemplate = (id: string, name: string) => {
    setDeleteModal({ open: true, id, name });
    setOpenMenuId(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteModal) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/assessments/templates/${deleteModal.id}`, { method: 'DELETE', credentials: 'include' });
      if (res.ok) { toast.success('Template retired'); void fetchTemplates(); setDeleteModal(null); }
      else if (res.status === 404) { toast.error('Sample templates cannot be retired'); setDeleteModal(null); }
      else toast.error('Unable to retire template');
    } catch { toast.error('The request could not be completed'); }
    finally { setIsDeleting(false); }
  };

  const handleDuplicateTemplate = async (template: AssessmentTemplate) => {
    setOpenMenuId(null);
    try {
      const res = await fetch(`/api/assessments/templates/${template.id}`, { credentials: 'include' });
      if (!res.ok) {
        toast.error(res.status === 404 ? 'Sample templates cannot be duplicated — author a library item first' : 'Unable to load template');
        return;
      }
      const data = await res.json();
      const dupRes = await fetch('/api/assessments/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data.template, name: `${data.template.name} (Copy)`, isActive: true }),
      });
      if (dupRes.ok) { toast.success('Library item duplicated'); void fetchTemplates(); }
      else toast.error('Unable to duplicate template');
    } catch { toast.error('Unable to duplicate template'); }
  };

  const difficultyClass = (d: string) =>
    d === 'beginner' ? 'bg-green-100 text-green-700' :
    d === 'intermediate' ? 'bg-amber-100 text-amber-700' :
    d === 'advanced' ? 'bg-red-100 text-red-700' : 'bg-stone-100 text-stone-700';

  const difficultyLabel = (d: string) =>
    DIFFICULTY_OPTIONS.find((opt) => opt.value === d)?.label ?? d;

  const categoryIcon = (cat: string) => {
    switch (cat.toLowerCase()) {
      case 'technical': return <Star className="w-4 h-4" />;
      case 'cognitive': return <Award className="w-4 h-4" />;
      case 'personality': return <Users className="w-4 h-4" />;
      case 'language': return <FileText className="w-4 h-4" />;
      case 'coding': return <Puzzle className="w-4 h-4" />;
      default: return <ClipboardList className="w-4 h-4" />;
    }
  };

  const statusIcon = (s: string) => {
    switch (s) {
      case 'completed': case 'clear': return <CheckCircle className="w-4 h-4 text-emerald-500" />;
      case 'in_progress': return <Clock className="w-4 h-4 text-blue-500" />;
      case 'expired': case 'failed': return <XCircle className="w-4 h-4 text-red-500" />;
      default: return <Clock className="w-4 h-4 text-amber-500" />;
    }
  };

  const statusLabel = (s: string) => {
    switch (s) {
      case 'pending': return 'Awaiting start';
      case 'in_progress': return 'In progress';
      case 'completed': return 'Submitted';
      case 'expired': return 'Expired';
      default: return s.replace('_', ' ');
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: templates.length };
    for (const tmpl of templates) {
      const key = tmpl.category.toLowerCase();
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [templates]);

  const visibleCategories = useMemo(
    () => CATEGORY_META.filter((cat) => cat.id === 'all' || (categoryCounts[cat.id] || 0) > 0 || cat.id === selectedCategory),
    [categoryCounts, selectedCategory],
  );

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return templates.filter((tmpl) => {
      const matchesQuery = !q
        || tmpl.name.toLowerCase().includes(q)
        || tmpl.description?.toLowerCase().includes(q)
        || tmpl.type.toLowerCase().includes(q);
      const matchesCategory = selectedCategory === 'all' || tmpl.category.toLowerCase() === selectedCategory;
      return matchesQuery && matchesCategory;
    });
  }, [templates, searchQuery, selectedCategory]);

  const filteredAssignments = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return assignments.filter((assignment) => {
      const matchesStatus = assignmentStatus === 'all' || assignment.status === assignmentStatus;
      const matchesQuery = !q
        || assignment.candidate.name.toLowerCase().includes(q)
        || assignment.candidate.email.toLowerCase().includes(q)
        || assignment.template.name.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [assignments, assignmentStatus, searchQuery]);

  const completionRate = assignments.length > 0
    ? Math.round((assignments.filter((a) => a.status === 'completed').length / assignments.length) * 100) : 0;
  const completedA = assignments.filter((a) => a.status === 'completed');
  const passRate = completedA.length > 0
    ? Math.round((assignments.filter((a) => a.passed).length / completedA.length) * 100) : 0;

  return (
    <PageShell>
      <PageTour steps={TOUR_STEPS} storageKey="ats-assessments-tour-seen-v1" />

      <div data-tour="assess-header">
        <PageHeader
          icon={ClipboardList}
          title="Assessment operations"
          subtitle="Author structured evaluations, issue them to the pipeline, and review scored outcomes with integrity signals — the workspace updates as activity occurs."
        >
          <span className="px-2 py-0.5 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-700 rounded-lg text-xs font-bold shrink-0">
            <Crown className="w-3 h-3 inline mr-1" />Enterprise
          </span>
          <button
            type="button"
            onClick={() => void refreshWorkspace()}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-600 hover:bg-stone-50"
            title="Refresh workspace"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => { setAssignTemplate(null); setAssignOpen(true); }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            <Send className="w-4 h-4" />Issue assignment
          </motion.button>
          <motion.button
            data-tour="assess-create"
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => setShowCreateModal(true)}
            className="btn-primary !px-4 !py-2.5 !text-sm"
          >
            <Plus className="w-4 h-4" />Create assessment
          </motion.button>
        </PageHeader>
      </div>

      <div data-tour="assess-stats" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Library items" value={templates.length} icon={ClipboardList} iconClassName="text-brand-600 bg-brand-50" sub="Published" />
        <StatCard label="Issued assignments" value={assignments.length} icon={Users} iconClassName="text-sky-600 bg-sky-50" sub="Pipeline" />
        <StatCard label="Completion rate" value={`${completionRate}%`} icon={Target} iconClassName="text-emerald-600 bg-emerald-50" sub="Submitted" />
        <StatCard label="Pass rate" value={`${passRate}%`} icon={Award} iconClassName="text-amber-600 bg-amber-50" sub="Qualified" />
      </div>

      <motion.div data-tour="assess-filters" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
            <input
              type="text"
              placeholder={activeTab === 'templates' ? 'Search the library by title, purpose, or format…' : 'Search assignments by candidate, email, or evaluation…'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            />
          </div>
          {activeTab === 'assignments' && (
            <div className="w-full sm:w-56">
              <PremiumSelect
                value={assignmentStatus}
                onChange={setAssignmentStatus}
                options={STATUS_FILTERS.filter((opt) =>
                  opt.value === 'all' || assignments.some((a) => a.status === opt.value)
                )}
              />
            </div>
          )}
        </div>
        {activeTab === 'templates' && (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide" style={{ WebkitOverflowScrolling: 'touch' }}>
            {visibleCategories.map((cat) => {
              const Icon = cat.icon;
              const count = categoryCounts[cat.id] || 0;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all flex-shrink-0 ${
                    selectedCategory === cat.id
                      ? 'bg-brand-600 text-white shadow-lg shadow-brand-500/25'
                      : 'bg-white text-stone-600 hover:bg-stone-50 border border-stone-200'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{cat.name}</span>
                  <span className={`px-1.5 py-0.5 rounded-md text-[11px] font-semibold ${
                    selectedCategory === cat.id ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-500'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </motion.div>

      <div className="flex border-b border-stone-200 overflow-x-auto scrollbar-hide">
        {([
          { id: 'templates' as const, label: 'Library', icon: ClipboardList, count: templates.length },
          { id: 'assignments' as const, label: 'Assignments', icon: Users, count: assignments.length },
        ]).map((tab) => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id); setSearchQuery(''); }}
            className={`flex items-center gap-2 px-4 sm:px-5 py-3 text-sm font-semibold border-b-2 transition-all whitespace-nowrap flex-shrink-0 ${
              activeTab === tab.id
                ? 'border-brand-500 text-brand-600 bg-brand-50/50'
                : 'border-transparent text-stone-500 hover:text-stone-700 hover:bg-stone-50'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
            <span className={`px-2 py-0.5 text-xs rounded-full font-semibold ${
              activeTab === tab.id ? 'bg-brand-100 text-brand-700' : 'bg-stone-100 text-stone-600'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      <motion.div
        data-tour="assess-workspace"
        key={activeTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-stone-200/80 bg-white overflow-hidden"
      >
        {loading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-stone-100 rounded-xl animate-pulse" />)}
          </div>
        ) : activeTab === 'templates' ? (
          <div className="divide-y divide-stone-100">
            {filteredTemplates.length === 0 ? (
              <EmptyState
                message={searchQuery || selectedCategory !== 'all' ? 'No library items match the current filters' : 'The assessment library is empty'}
                icon={ClipboardList}
                subMessage={searchQuery || selectedCategory !== 'all' ? 'Adjust search or discipline filters to broaden results' : 'Publish the first evaluation to begin issuing assignments'}
              />
            ) : (
              filteredTemplates.map((template, index) => (
                <motion.div
                  key={template.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="p-4 sm:p-5 hover:bg-stone-50/50 transition-colors group"
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      template.category.toLowerCase() === 'technical' ? 'bg-blue-50 border border-blue-100 text-blue-600' :
                      template.category.toLowerCase() === 'cognitive' ? 'bg-purple-50 border border-purple-100 text-purple-600' :
                      template.category.toLowerCase() === 'personality' ? 'bg-rose-50 border border-rose-100 text-rose-600' :
                      template.category.toLowerCase() === 'language' ? 'bg-emerald-50 border border-emerald-100 text-emerald-600' :
                      template.category.toLowerCase() === 'coding' ? 'bg-indigo-50 border border-indigo-100 text-indigo-600' :
                      'bg-brand-50 border border-brand-100 text-brand-600'
                    }`}>
                      {categoryIcon(template.category)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-stone-900 group-hover:text-brand-600 transition-colors">{template.name}</h3>
                            {template.isActive && (
                              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium whitespace-nowrap">Published</span>
                            )}
                          </div>
                          <p className="text-sm text-stone-500 mt-0.5 line-clamp-1">{template.description || 'No purpose statement on file'}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={`px-2.5 py-1 text-xs font-medium rounded-lg hidden sm:inline ${difficultyClass(template.difficulty)}`}>
                            {difficultyLabel(template.difficulty)}
                          </span>
                          <div>
                            <button
                              id={`template-menu-${template.id}`}
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === template.id ? null : template.id); }}
                              className="p-2 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-stone-600 transition-all"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                            <TemplateMenuPortal
                              isOpen={openMenuId === template.id}
                              onClose={() => setOpenMenuId(null)}
                              triggerId={`template-menu-${template.id}`}
                              onAssign={() => { setAssignTemplate(template); setAssignOpen(true); }}
                              onDuplicate={() => handleDuplicateTemplate(template)}
                              onDelete={() => handleDeleteTemplate(template.id, template.name)}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-stone-500">
                        <span className="flex items-center gap-1.5 px-2 py-1 bg-stone-100 rounded-md whitespace-nowrap">
                          <Clock className="w-3.5 h-3.5" />{template.duration} min
                        </span>
                        <span className="flex items-center gap-1.5 px-2 py-1 bg-stone-100 rounded-md whitespace-nowrap">
                          <Target className="w-3.5 h-3.5" />Pass mark {template.passingScore}%
                        </span>
                        <span className="flex items-center gap-1.5 px-2 py-1 bg-stone-100 rounded-md whitespace-nowrap">
                          <FileText className="w-3.5 h-3.5" />{template._count?.questions || 0} items
                        </span>
                        <span className="flex items-center gap-1.5 px-2 py-1 bg-stone-100 rounded-md whitespace-nowrap">
                          <Users className="w-3.5 h-3.5" />{template._count?.assignments || 0} issued
                        </span>
                        <span className={`sm:hidden px-2 py-1 rounded-md ${difficultyClass(template.difficulty)}`}>
                          {difficultyLabel(template.difficulty)}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {filteredAssignments.length === 0 ? (
              <EmptyState
                message={searchQuery || assignmentStatus !== 'all' ? 'No assignments match the current view' : 'No assignments have been issued'}
                icon={Users}
                subMessage={searchQuery || assignmentStatus !== 'all' ? 'Clear search or status filters to see the full pipeline' : 'Issue an evaluation from the library or the Issue assignment action'}
              />
            ) : (
              filteredAssignments.map((assignment, index) => (
                <motion.div
                  key={assignment.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="p-4 sm:p-5 hover:bg-stone-50/50 transition-colors group"
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      assignment.status === 'completed'
                        ? assignment.passed ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'
                        : assignment.status === 'in_progress' ? 'bg-blue-50 border border-blue-200'
                        : 'bg-amber-50 border border-amber-200'
                    }`}>
                      {statusIcon(assignment.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-stone-900 group-hover:text-brand-600 transition-colors truncate">{assignment.candidate.name}</h3>
                          <p className="text-sm text-stone-500 truncate">{assignment.candidate.email}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg whitespace-nowrap ${
                            assignment.status === 'completed'
                              ? assignment.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                              : assignment.status === 'pending' ? 'bg-amber-100 text-amber-700'
                              : assignment.status === 'in_progress' ? 'bg-blue-100 text-blue-700'
                              : 'bg-stone-100 text-stone-700'
                          }`}>
                            {statusIcon(assignment.status)}
                            <span className="hidden xs:inline">{statusLabel(assignment.status)}</span>
                          </span>
                          <Link
                            href={`/dashboard/candidates/${assignment.candidateId}`}
                            className="p-2 hover:bg-brand-50 rounded-lg text-stone-400 hover:text-brand-600 opacity-0 group-hover:opacity-100 transition-all"
                            title="Open candidate record"
                          >
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 mt-2.5 text-xs text-stone-500">
                        <span className="font-medium text-stone-700 truncate max-w-[180px]">{assignment.template.name}</span>
                        <span className="capitalize px-1.5 py-0.5 bg-stone-100 rounded-md">{assignment.template.category}</span>
                        <span>Issued {format(new Date(assignment.createdAt), 'MMM d, yyyy')}</span>
                        {assignment.takeUrl && assignment.status !== 'completed' && assignment.status !== 'expired' && (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 text-brand-600 hover:text-brand-700 font-medium"
                            onClick={() => {
                              void navigator.clipboard?.writeText(assignment.takeUrl!).then(
                                () => toast.success('Access link copied'),
                                () => toast.error('Unable to copy link'),
                              );
                            }}
                          >
                            <Copy className="w-3 h-3" /> Copy access link
                          </button>
                        )}
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 text-stone-600 hover:text-brand-700 font-medium"
                          onClick={() => setDetailAssignmentId(assignment.id)}
                        >
                          <Eye className="w-3 h-3" /> Review submission
                        </button>
                        {(assignment.status === 'completed' || assignment.proctoringSession) && (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 text-amber-700 hover:text-amber-800 font-medium"
                            onClick={() => setIntegrityAssignmentId(assignment.id)}
                          >
                            Integrity report
                          </button>
                        )}
                      </div>
                      {assignment.score !== null && (
                        <div className="flex items-center gap-3 mt-3">
                          <div className="flex-1 max-w-xs">
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="text-stone-500">Result</span>
                              <span className="font-medium">{Number(assignment.percentage ?? 0).toFixed(0)}%</span>
                            </div>
                            <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${assignment.passed ? 'bg-emerald-500' : 'bg-red-500'}`}
                                style={{ width: `${Number(assignment.percentage ?? 0)}%` }}
                              />
                            </div>
                          </div>
                          {assignment.passed !== null && (
                            <span className={`flex items-center gap-1 text-xs font-medium ${assignment.passed ? 'text-emerald-600' : 'text-red-600'}`}>
                              {assignment.passed
                                ? <><CheckCircle className="w-3.5 h-3.5" />Qualified</>
                                : <><XCircle className="w-3.5 h-3.5" />Below threshold</>}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { id: 'technical', icon: Brain, colorClass: 'from-blue-50 to-indigo-50 border-blue-100', iconColor: 'text-blue-600', title: 'Technical evaluations', desc: 'Knowledge screens, system design prompts, and coding challenges' },
          { id: 'cognitive', icon: Puzzle, colorClass: 'from-purple-50 to-pink-50 border-purple-100', iconColor: 'text-purple-600', title: 'Cognitive measures', desc: 'Problem solving, logical reasoning, and aptitude batteries' },
          { id: 'personality', icon: Users, colorClass: 'from-emerald-50 to-teal-50 border-emerald-100', iconColor: 'text-emerald-600', title: 'Behavioural fit', desc: 'Culture alignment, communication style, and collaboration signals' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              onClick={() => { setActiveTab('templates'); setSelectedCategory(item.id); }}
              className={`p-5 rounded-xl bg-gradient-to-br border ${item.colorClass} text-left hover:shadow-md transition-shadow`}
            >
              <div className="w-10 h-10 rounded-lg bg-white shadow-sm flex items-center justify-center mb-3">
                <Icon className={`w-5 h-5 ${item.iconColor}`} />
              </div>
              <h4 className="font-semibold text-stone-900 mb-1">{item.title}</h4>
              <p className="text-sm text-stone-500">{item.desc}</p>
            </button>
          );
        })}
      </motion.div>

      <CreateAssessmentModal open={showCreateModal} onClose={() => setShowCreateModal(false)} onCreated={() => void fetchTemplates()} />
      <AssignModal
        open={assignOpen}
        template={assignTemplate}
        templates={templates}
        onClose={() => { setAssignOpen(false); setAssignTemplate(null); }}
        onAssigned={() => void fetchAssignments()}
      />
      <DeleteModal deleteModal={deleteModal} isDeleting={isDeleting} onCancel={() => setDeleteModal(null)} onConfirm={handleConfirmDelete} />
      <AssignmentDetailModal
        assignmentId={detailAssignmentId}
        open={!!detailAssignmentId}
        onClose={() => setDetailAssignmentId(null)}
        onGraded={() => void fetchAssignments()}
      />
      <IntegrityReportModal
        assignmentId={integrityAssignmentId}
        open={!!integrityAssignmentId}
        onClose={() => setIntegrityAssignmentId(null)}
      />
    </PageShell>
  );
}
