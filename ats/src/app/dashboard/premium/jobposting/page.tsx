/**
 * Job Posting Studio — step-by-step role composer with aligned fields,
 * autosaved drafts, live preview, and role library.
 */
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase, Plus, Building2, MapPin, Clock, CheckCircle, Sparkles,
  Eye, Users, FileText, Loader2,
  Wand2, RotateCcw, Copy, Share2, ExternalLink,
  X, Check, Globe, DollarSign, ListChecks, Layers, ArrowUpRight,
  ArrowLeft, ArrowRight, Save,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/Toast';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import PremiumSelect from '@/components/ui/PremiumSelect';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import StatCard from '@/components/ui/StatCard';
import { loadFieldOptions, subscribeFieldOptions } from '@/lib/candidate-field-options';
import { useLocale } from '@/components/providers/LocaleProvider';

const DRAFT_KEY = 'ats-jobposting-draft-v3';

function getTourSteps(t: (key: string, vars?: Record<string, string>) => string): PageTourStep[] {
  return [
    {
      id: 'welcome',
      title: t('jobposting.tour.welcomeTitle'),
      body: t('jobposting.tour.welcomeBody'),
    },
    {
      id: 'steps',
      title: t('jobposting.tour.stepsTitle'),
      body: t('jobposting.tour.stepsBody'),
      target: '[data-tour="jp-steps"]',
    },
    {
      id: 'composer',
      title: t('jobposting.tour.composerTitle'),
      body: t('jobposting.tour.composerBody'),
      target: '[data-tour="jp-composer"]',
    },
    {
      id: 'preview',
      title: t('jobposting.tour.previewTitle'),
      body: t('jobposting.tour.previewBody'),
      target: '[data-tour="jp-preview"]',
    },
    {
      id: 'library',
      title: t('jobposting.tour.libraryTitle'),
      body: t('jobposting.tour.libraryBody'),
    },
  ];
}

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

type ComposeStep = 0 | 1 | 2 | 3;

type JobTemplate = {
  titleKey: string;
  title: string;
  department: string;
  level: string;
  skills: string[];
  description: string;
  responsibilities: string;
  requirements: string;
  benefits: string;
};

/** Template JD bodies stay English (content seed); button titles use titleKey via t(). */
const TEMPLATES: JobTemplate[] = [
  {
    titleKey: 'jobposting.template.sse',
    title: 'Senior Software Engineer',
    department: 'Engineering',
    level: 'Senior',
    skills: ['TypeScript', 'React', 'Node.js', 'AWS', 'System Design'],
    description:
      'We are hiring a Senior Software Engineer to own product features end-to-end. You will partner with product and design to ship reliable, high-impact software.',
    responsibilities: [
      'Design and ship production features across the stack',
      'Raise engineering quality through reviews and mentoring',
      'Improve reliability, observability, and delivery speed',
      'Collaborate with product on roadmap trade-offs',
    ].join('\n'),
    requirements: [
      '5+ years professional software engineering',
      'Strong TypeScript / Node experience',
      'Cloud architecture (AWS or GCP)',
      'Clear written and verbal communication',
    ].join('\n'),
    benefits: 'Competitive salary · Equity · Remote-friendly · Health benefits · Learning budget',
  },
  {
    titleKey: 'jobposting.template.pd',
    title: 'Product Designer',
    department: 'Design',
    level: 'Mid-level',
    skills: ['Figma', 'Design Systems', 'User Research', 'Prototyping'],
    description:
      'Join our design team to craft intuitive product experiences. You will run research, systems work, and delivery with product and engineering partners.',
    responsibilities: [
      'Own UX/UI for key product surfaces',
      'Maintain and evolve the design system',
      'Run lightweight research and usability tests',
      'Partner with engineering through implementation',
    ].join('\n'),
    requirements: [
      '3+ years product design experience',
      'Expert Figma and systems thinking',
      'Strong portfolio of shipped work',
      'Comfortable collaborating in agile teams',
    ].join('\n'),
    benefits: 'Creative autonomy · Learning budget · Latest tools · Hybrid work',
  },
  {
    titleKey: 'jobposting.template.ae',
    title: 'Account Executive',
    department: 'Sales',
    level: 'Mid-level',
    skills: ['B2B Sales', 'Salesforce', 'Negotiation', 'Pipeline Management'],
    description:
      'Drive new revenue by owning the full sales cycle for mid-market accounts. You will prospect, demo, negotiate, and close with support from marketing and CS.',
    responsibilities: [
      'Own a pipeline of mid-market opportunities',
      'Run discovery, demos, and commercial negotiations',
      'Forecast accurately and keep CRM hygiene high',
      'Partner with CS on handoffs and expansion',
    ].join('\n'),
    requirements: [
      '3+ years B2B SaaS sales',
      'Proven quota attainment',
      'CRM fluency (Salesforce or HubSpot)',
      'Excellent discovery and storytelling skills',
    ].join('\n'),
    benefits: 'Uncapped commission · Benefits · Quota accelerators · Hybrid',
  },
];

const DEPARTMENTS = ['Engineering', 'Design', 'Marketing', 'Sales', 'Product', 'HR', 'Finance', 'Operations', 'Customer Success', 'Data', 'Legal', 'Security'];
const LOCATIONS = ['Remote', 'Hybrid', 'On-site', 'San Francisco, CA', 'New York, NY', 'London, UK', 'Berlin, Germany', 'Singapore', 'Bengaluru, India', 'Dubai, UAE', 'Toronto, CA', 'Sydney, AU'];
const TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship'];
const LEVELS = ['Entry', 'Junior', 'Mid-level', 'Senior', 'Lead', 'Director', 'VP'];
const STATUSES = ['Draft', 'Active', 'Paused', 'Closed'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AED', 'CAD', 'AUD', 'SGD', 'JPY'];
const WORK_MODES = ['Remote', 'Hybrid', 'On-site'];
const PRIORITIES = ['Standard', 'High', 'Critical'];

/** Match PremiumSelect trigger height (py-3 px-4) so grids align */
const inputCls =
  'w-full h-[46px] px-4 py-3 border border-stone-200 rounded-xl text-sm text-stone-900 caret-brand-600 focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none bg-white min-w-0';
const areaCls =
  'w-full px-4 py-3 border border-stone-200 rounded-xl text-sm text-stone-900 caret-brand-600 focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none bg-white min-w-0 resize-none';

function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 flex flex-col gap-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2 min-h-[16px]">
        <label className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">{label}</label>
        {hint ? <span className="text-[10px] text-stone-400 truncate">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

function Grid2({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">{children}</div>;
}

function linesToList(s: string) {
  return s.split('\n').map((l) => l.trim()).filter(Boolean);
}

function formatSalary(
  min: string | undefined,
  max: string | undefined,
  currency: string,
  period: string,
  perHr: string,
  perMo: string,
  perYr: string,
) {
  const a = min?.replace(/[^\d]/g, '');
  const b = max?.replace(/[^\d]/g, '');
  if (!a && !b) return '';
  const fmt = (n: string) => Number(n).toLocaleString();
  const range = a && b ? `${fmt(a)} – ${fmt(b)}` : fmt(a || b || '');
  const per = period === 'hourly' ? perHr : period === 'monthly' ? perMo : perYr;
  return `${currency} ${range} ${per}`;
}

export default function JobPostingPage() {
  const { t } = useLocale();
  const toast = useToast();
  const router = useRouter();
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [companyLogo, setCompanyLogo] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [copied, setCopied] = useState(false);
  const [previewTab, setPreviewTab] = useState<'candidate' | 'internal'>('candidate');
  const [skillInput, setSkillInput] = useState('');
  const [step, setStep] = useState<ComposeStep>(0);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [draftSaving, setDraftSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [location, setLocation] = useState('Remote');
  const [workMode, setWorkMode] = useState('Remote');
  const [type, setType] = useState('Full-time');
  const [level, setLevel] = useState('Mid-level');
  const [status, setStatus] = useState('Active');
  const [priority, setPriority] = useState('Standard');
  const [headcount, setHeadcount] = useState('1');
  const [hiringManager, setHiringManager] = useState('');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [salaryPeriod, setSalaryPeriod] = useState('yearly');
  const [description, setDescription] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [requirements, setRequirements] = useState('');
  const [benefits, setBenefits] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [aiNotes, setAiNotes] = useState('');
  const [aiStatus, setAiStatus] = useState<{ enabled: boolean; model: string | null; sourceLabel: string | null } | null>(null);
  const [titleSuggestions, setTitleSuggestions] = useState<string[]>([]);
  const [skillSuggestions, setSkillSuggestions] = useState<string[]>([]);

  const displayCompany = companyName || t('jobposting.yourCompany');
  const tourSteps = useMemo(() => getTourSteps(t), [t]);
  const STEPS = useMemo(
    () => [
      { id: 0 as const, label: t('jobposting.step.basics'), hint: t('jobposting.step.basicsHint') },
      { id: 1 as const, label: t('jobposting.step.pay'), hint: t('jobposting.step.payHint') },
      { id: 2 as const, label: t('jobposting.step.description'), hint: t('jobposting.step.descriptionHint') },
      { id: 3 as const, label: t('jobposting.step.publish'), hint: t('jobposting.step.publishHint') },
    ],
    [t],
  );
  const PERIODS = useMemo(
    () => [
      { value: 'yearly', label: t('jobposting.period.yearly') },
      { value: 'monthly', label: t('jobposting.period.monthly') },
      { value: 'hourly', label: t('jobposting.period.hourly') },
    ],
    [t],
  );
  const deptOpts = useMemo(
    () => DEPARTMENTS.map((d) => ({ value: d, label: t(`jobposting.dept.${d}`) })),
    [t],
  );
  const typeOpts = useMemo(
    () => TYPES.map((v) => ({ value: v, label: t(`jobposting.type.${v}`) })),
    [t],
  );
  const levelOpts = useMemo(
    () => LEVELS.map((v) => ({ value: v, label: t(`jobposting.level.${v}`) })),
    [t],
  );
  const statusOpts = useMemo(
    () => STATUSES.map((v) => ({ value: v, label: t(`jobposting.status.${v}`) })),
    [t],
  );
  const workModeOpts = useMemo(
    () => WORK_MODES.map((v) => ({ value: v, label: t(`jobposting.workMode.${v}`) })),
    [t],
  );
  const priorityOpts = useMemo(
    () => PRIORITIES.map((v) => ({ value: v, label: t(`jobposting.priority.${v}`) })),
    [t],
  );
  const locationOpts = useMemo(
    () =>
      LOCATIONS.map((l) => ({
        value: l,
        label: WORK_MODES.includes(l) ? t(`jobposting.workMode.${l}`) : l,
      })),
    [t],
  );

  const draftPayload = useMemo(
    () => ({
      step,
      title,
      department,
      location,
      workMode,
      type,
      level,
      status,
      priority,
      headcount,
      hiringManager,
      salaryMin,
      salaryMax,
      currency,
      salaryPeriod,
      description,
      responsibilities,
      requirements,
      benefits,
      skills,
      aiNotes,
      editingId,
      savedAt: new Date().toISOString(),
    }),
    [
      step, title, department, location, workMode, type, level, status, priority, headcount,
      hiringManager, salaryMin, salaryMax, currency, salaryPeriod, description, responsibilities,
      requirements, benefits, skills, aiNotes, editingId,
    ],
  );

  const fetchJobs = useCallback(async () => {
    try {
      const res = await fetch('/api/jobs', { credentials: 'include' });
      const data = await res.json();
      const list: JobRow[] = ((data.jobs || []) as Array<Record<string, unknown>>).map((j) => ({
        id: String(j.id),
        title: String(j.title || ''),
        department: String(j.department || ''),
        location: String(j.location || ''),
        type: String(j.type || ''),
        status: String(j.status || 'Active'),
        postedAt: String(j.postedAt || new Date().toISOString()),
        applications: Number(j.applicants ?? j.applications ?? 0),
        views: Number(j.views ?? 0),
        salaryMin: (j.salaryMin as number | null) ?? null,
        salaryMax: (j.salaryMax as number | null) ?? null,
        currency: (j.currency as string | null) ?? null,
        description: (j.description as string | null) ?? null,
        requirements: (j.requirements as string | null) ?? null,
        responsibilities: (j.responsibilities as string | null) ?? null,
      }));
      setJobs(list);
    } catch {
      toast.error(t('jobposting.toast.loadFailed'));
    } finally {
      setLoading(false);
    }
  }, [toast, t]);

  useEffect(() => {
    setTitleSuggestions(loadFieldOptions().positions);
    return subscribeFieldOptions((opts) => setTitleSuggestions(opts.positions));
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/skills?limit=80', { credentials: 'include' });
        const data = await res.json().catch(() => ({}));
        if (res.ok && Array.isArray(data.skills)) {
          setSkillSuggestions(data.skills.map((s: { name?: string }) => String(s.name || '')).filter(Boolean));
        }
      } catch { /* ignore */ }
    })();
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/ai/status', { credentials: 'include' });
        if (res.ok) {
          const s = await res.json();
          setAiStatus({ enabled: !!s.enabled, model: s.model || null, sourceLabel: s.sourceLabel || null });
        }
      } catch { /* ignore */ }
    })();
  }, []);

  useEffect(() => {
    void fetchJobs();
    void (async () => {
      try {
        const res = await fetch('/api/company', { credentials: 'include' });
        if (res.ok) {
          const co = await res.json();
          if (co?.name) setCompanyName(co.name);
          if (co?.logoUrl) setCompanyLogo(co.logoUrl);
        }
      } catch { /* ignore */ }
    })();
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw) as Record<string, unknown>;
        if (typeof d.step === 'number') setStep(Math.min(3, Math.max(0, d.step)) as ComposeStep);
        if (d.title) setTitle(String(d.title));
        if (d.department) setDepartment(String(d.department));
        if (d.location) setLocation(String(d.location));
        if (d.workMode) setWorkMode(String(d.workMode));
        if (d.type) setType(String(d.type));
        if (d.level) setLevel(String(d.level));
        if (d.status) setStatus(String(d.status));
        if (d.priority) setPriority(String(d.priority));
        if (d.headcount) setHeadcount(String(d.headcount));
        if (d.hiringManager) setHiringManager(String(d.hiringManager));
        if (d.salaryMin) setSalaryMin(String(d.salaryMin));
        if (d.salaryMax) setSalaryMax(String(d.salaryMax));
        if (d.currency) setCurrency(String(d.currency));
        if (d.salaryPeriod) setSalaryPeriod(String(d.salaryPeriod));
        if (d.description) setDescription(String(d.description));
        if (d.responsibilities) setResponsibilities(String(d.responsibilities));
        if (d.requirements) setRequirements(String(d.requirements));
        if (d.benefits) setBenefits(String(d.benefits));
        if (Array.isArray(d.skills)) setSkills(d.skills.map(String));
        if (d.aiNotes) setAiNotes(String(d.aiNotes));
        if (d.savedAt) setDraftSavedAt(String(d.savedAt));
      }
    } catch { /* ignore */ }
  }, [fetchJobs]);

  // Autosave draft (debounced)
  useEffect(() => {
    if (editingId) return;
    const hasContent = !!(title.trim() || description.trim() || requirements.trim() || skills.length);
    if (!hasContent && step === 0) return;
    setDraftSaving(true);
    const timer = setTimeout(() => {
      try {
        const payload = { ...draftPayload, savedAt: new Date().toISOString() };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
        setDraftSavedAt(payload.savedAt);
      } catch { /* ignore */ }
      setDraftSaving(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [draftPayload, editingId, step, title, description, requirements, skills.length]);

  const resetForm = (clearDraft = true) => {
    setEditingId(null);
    setStep(0);
    setTitle('');
    setDepartment('Engineering');
    setLocation('Remote');
    setWorkMode('Remote');
    setType('Full-time');
    setLevel('Mid-level');
    setStatus('Active');
    setPriority('Standard');
    setHeadcount('1');
    setHiringManager('');
    setSalaryMin('');
    setSalaryMax('');
    setCurrency('USD');
    setSalaryPeriod('yearly');
    setDescription('');
    setResponsibilities('');
    setRequirements('');
    setBenefits('');
    setSkills([]);
    setAiNotes('');
    setDraftSavedAt(null);
    if (clearDraft) {
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    }
  };

  const applyTemplate = (tpl: JobTemplate) => {
    setTitle(tpl.title);
    setDepartment(tpl.department);
    setLevel(tpl.level);
    setDescription(tpl.description);
    setResponsibilities(tpl.responsibilities);
    setRequirements(tpl.requirements);
    setBenefits(tpl.benefits);
    setSkills(tpl.skills);
    setStep(2);
    toast.success(t('jobposting.toast.templateLoaded'), t('jobposting.toast.templateLoadedDesc'));
  };

  const addSkill = () => {
    const s = skillInput.trim();
    if (!s || skills.includes(s)) return;
    setSkills((prev) => [...prev, s].slice(0, 30));
    setSkillInput('');
  };

  const generateAI = async () => {
    if (!title.trim()) {
      toast.error(t('jobposting.toast.enterTitleFirst'));
      setStep(0);
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/generate-jd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: title.trim(),
          department,
          level,
          type,
          notes: [aiNotes, skills.length ? t('jobposting.mustHaveSkills', { skills: skills.join(', ') }) : '', workMode]
            .filter(Boolean)
            .join('. ') || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('jobposting.toast.generationFailed'));
      if (data.description) setDescription(String(data.description));
      if (Array.isArray(data.responsibilities)) setResponsibilities(data.responsibilities.join('\n'));
      if (Array.isArray(data.requirements)) setRequirements(data.requirements.join('\n'));
      if (Array.isArray(data.niceToHave) && data.niceToHave.length) {
        setRequirements((prev) => {
          const nice = data.niceToHave.map((n: string) => t('jobposting.niceToHave', { item: n })).join('\n');
          return prev ? `${prev}\n${nice}` : nice;
        });
      }
      if (Array.isArray(data.skills) && data.skills.length) {
        setSkills((prev) => Array.from(new Set([...prev, ...data.skills.map(String)])).slice(0, 30));
      }
      toast.success(data.method === 'ai' ? t('jobposting.toast.aiDraftReady') : t('jobposting.toast.templateJdReady'));
    } catch (err: unknown) {
      toast.error(t('jobposting.toast.generateFailed'), err instanceof Error ? err.message : undefined);
    } finally {
      setGenerating(false);
    }
  };

  const composedDescription = useMemo(() => {
    const parts: string[] = [];
    if (description.trim()) parts.push(description.trim());
    if (level) parts.push(`\n\n${t('jobposting.meta.level', { level })}`);
    if (skills.length) parts.push(`\n\n${t('jobposting.meta.keySkills', { skills: skills.join(', ') })}`);
    if (benefits.trim()) {
      parts.push(
        `\n\n${t('jobposting.meta.whatWeOffer')}\n` +
          benefits
            .split(/[·\n,]/)
            .map((l) => l.trim())
            .filter(Boolean)
            .map((l) => `• ${l}`)
            .join('\n'),
      );
    }
    // Persist studio-only fields for round-trip edit (strip before public careers display)
    const meta = {
      level,
      priority,
      headcount,
      hiringManager,
      skills,
      benefits: benefits.trim(),
    };
    parts.push(`\n\n<<<ATS_INTERNAL>>>\n${JSON.stringify(meta)}\n<<<END_ATS_INTERNAL>>>`);
    return parts.join('').trim();
  }, [description, skills, benefits, level, priority, headcount, hiringManager, t]);

  const buildLocation = () => {
    const loc = location.trim();
    const mode = workMode.trim();
    if (!loc || loc === mode) return mode || 'Remote';
    if (loc.includes(mode)) return loc;
    return `${mode} · ${loc}`;
  };

  const stepComplete = useMemo(() => {
    return [
      title.trim().length >= 3 && !!department,
      !!(salaryMin || salaryMax || true), // pay optional but step visited
      description.trim().length >= 20 || linesToList(requirements).length >= 1,
      title.trim().length >= 3,
    ];
  }, [title, department, salaryMin, salaryMax, description, requirements]);

  const checklist = useMemo(() => {
    const items = [
      { id: 'title', label: t('jobposting.check.title'), ok: title.trim().length >= 3 },
      { id: 'dept', label: t('jobposting.check.dept'), ok: !!department },
      { id: 'overview', label: t('jobposting.check.overview'), ok: description.trim().length >= 40 },
      { id: 'resp', label: t('jobposting.check.resp'), ok: linesToList(responsibilities).length >= 2 },
      { id: 'req', label: t('jobposting.check.req'), ok: linesToList(requirements).length >= 2 },
      { id: 'skills', label: t('jobposting.check.skills'), ok: skills.length >= 2 },
      { id: 'comp', label: t('jobposting.check.payBand'), ok: !!(salaryMin || salaryMax) },
    ];
    const ready = items.filter((i) => i.ok).length;
    return { items, ready, total: items.length, pct: Math.round((ready / items.length) * 100) };
  }, [title, department, description, responsibilities, requirements, skills, salaryMin, salaryMax, t]);

  const canNext = () => {
    if (step === 0) return title.trim().length >= 3;
    return true;
  };

  const goNext = () => {
    if (!canNext()) {
      toast.error(t('jobposting.toast.addTitleContinue'));
      return;
    }
    setStep((s) => Math.min(3, s + 1) as ComposeStep);
  };

  const goBack = () => setStep((s) => Math.max(0, s - 1) as ComposeStep);

  const publish = async (forceStatus?: string) => {
    if (!title.trim() || !department.trim()) {
      toast.error(t('jobposting.toast.titleDeptRequired'));
      setStep(0);
      return;
    }
    const nextStatus = forceStatus || status;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        department,
        location: buildLocation(),
        type,
        status: nextStatus,
        description: composedDescription || description,
        requirements: linesToList(requirements).join('\n'),
        responsibilities: linesToList(responsibilities).join('\n'),
        salaryMin: salaryMin || null,
        salaryMax: salaryMax || null,
        currency,
        salaryPeriod,
      };

      const res = await fetch(editingId ? `/api/jobs/${editingId}` : '/api/jobs', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('jobposting.toast.saveFailed'));

      const statusLabel = t(`jobposting.status.${nextStatus}`);
      toast.success(
        editingId
          ? t('jobposting.toast.jobUpdated')
          : nextStatus === 'Draft'
            ? t('jobposting.toast.draftSaved')
            : t('jobposting.toast.jobPublished'),
        t('jobposting.toast.nowStatus', { title, status: statusLabel }),
      );
      resetForm(true);
      await fetchJobs();
      router.push('/dashboard/premium/jobposting/jobs');
    } catch (err: unknown) {
      toast.error(t('jobposting.toast.publishFailed'), err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const careersUrl = (id: string) =>
    typeof window !== 'undefined' ? `${window.location.origin}/careers/${id}` : `/careers/${id}`;

  const copyLink = async (id?: string) => {
    const url = id ? careersUrl(id) : editingId ? careersUrl(editingId) : '';
    if (!url) {
      toast.info(t('jobposting.toast.publishFirst'), t('jobposting.toast.publishFirstDesc'));
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(t('jobposting.toast.linkCopied'));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t('jobposting.toast.copyFailed'));
    }
  };

  const shareJob = async () => {
    if (!editingId) {
      toast.info(t('jobposting.toast.publishFirstShare'));
      return;
    }
    const url = careersUrl(editingId);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: `${title} at ${displayCompany}`, text: description.slice(0, 160), url });
        return;
      } catch { /* cancelled */ }
    }
    await copyLink(editingId);
  };

  const salaryLabel = formatSalary(
    salaryMin,
    salaryMax,
    currency,
    salaryPeriod,
    t('jobposting.per.hr'),
    t('jobposting.per.mo'),
    t('jobposting.per.yr'),
  );
  const respList = linesToList(responsibilities);
  const reqList = linesToList(requirements);
  const benefitList = benefits.split(/[·\n,]/).map((l) => l.trim()).filter(Boolean);

  const activeCount = jobs.filter((j) => j.status === 'Active').length;
  const draftCount = jobs.filter((j) => j.status === 'Draft').length;
  const totalApps = jobs.reduce((s, j) => s + j.applications, 0);
  const totalViews = jobs.reduce((s, j) => s + j.views, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  return (
    <PageShell>
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 w-full min-w-0">
      <PageTour steps={tourSteps} storageKey="ats-jobposting-tour-seen-v4" />

      <PageHeader
        icon={Briefcase}
        title={t('jobposting.studioTitle')}
        subtitle={t('jobposting.studioSubtitle')}
      >
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 px-2.5 py-1.5 rounded-lg bg-stone-50 border border-stone-200">
          <Building2 className="w-3.5 h-3.5 text-brand-600" />
          {displayCompany}
        </span>
        <Link
          href="/dashboard/premium/jobposting/jobs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50"
        >
          <ListChecks className="w-3.5 h-3.5" /> {t('jobposting.allJobs')}
        </Link>
        {editingId ? (
          <button
            type="button"
            onClick={() => resetForm(false)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 px-3 py-2 rounded-xl border border-brand-100 bg-brand-50 hover:bg-brand-100"
          >
            <Plus className="w-3.5 h-3.5" /> {t('jobposting.newRole')}
          </button>
        ) : null}
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label={t('jobposting.stat.activeRoles')} value={activeCount} icon={Briefcase} iconClassName="text-brand-600 bg-brand-50" sub={t('jobposting.stat.activeRolesSub')} />
        <StatCard label={t('jobposting.stat.drafts')} value={draftCount} icon={FileText} iconClassName="text-stone-600 bg-stone-100" sub={t('jobposting.stat.draftsSub')} />
        <StatCard label={t('jobposting.stat.applications')} value={totalApps} icon={Users} iconClassName="text-emerald-600 bg-emerald-50" sub={t('jobposting.stat.applicationsSub')} />
        <StatCard label={t('jobposting.stat.totalViews')} value={totalViews} icon={Eye} iconClassName="text-sky-600 bg-sky-50" sub={t('jobposting.stat.totalViewsSub')} />
      </div>

      <div
        className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 ${
          aiStatus?.enabled ? 'border-emerald-200 bg-emerald-50/70' : 'border-amber-200 bg-amber-50/80'
        }`}
      >
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-stone-900">
            {aiStatus?.enabled
              ? t('jobposting.ai.onTitle', { model: aiStatus.model || 'OpenAI' })
              : t('jobposting.ai.offTitle')}
          </p>
          <p className="text-xs text-stone-600 mt-0.5">
            {aiStatus?.enabled
              ? t('jobposting.ai.onDesc', { source: aiStatus.sourceLabel || 'BYOK' })
              : t('jobposting.ai.offDesc')}
          </p>
        </div>
        <Link
          href="/dashboard/settings/api-keys"
          className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl text-xs font-semibold border border-stone-200 bg-white text-stone-700 flex-shrink-0"
        >
          {aiStatus?.enabled ? t('jobposting.ai.manageKey') : t('jobposting.ai.addKey')}
        </Link>
      </div>

      <div data-tour="jp-steps" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="contents">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id || (stepComplete[s.id] && step >= s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id > 0 && !title.trim()) {
                    toast.error(t('jobposting.toast.addTitleFirst'));
                    setStep(0);
                    return;
                  }
                  setStep(s.id);
                }}
                className={`card-ats-bordered text-left px-4 py-4 transition-colors min-w-0 ${
                  active
                    ? 'border-brand-400 ring-1 ring-brand-200 bg-brand-50/40'
                    : done
                      ? 'border-emerald-200 bg-emerald-50/30 hover:border-emerald-300'
                      : 'hover:border-stone-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center flex-shrink-0 ${
                      active
                        ? 'bg-brand-600 text-white'
                        : done
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-stone-500 border border-stone-200'
                    }`}
                  >
                    {done && !active ? <Check className="w-3.5 h-3.5" /> : s.id + 1}
                  </span>
                  <span className="text-sm font-bold text-stone-900 truncate">{s.label}</span>
                </div>
                <p className="text-[11px] text-stone-500 pl-8 truncate">{s.hint}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch min-w-0 lg:h-[min(78vh,820px)]">
        <div data-tour="jp-composer" className="min-w-0 h-full min-h-[480px] lg:min-h-0">
          <div className="rounded-2xl bg-white border border-stone-200/80 shadow-sm overflow-hidden h-full flex flex-col min-h-0">
            <div className="px-5 py-4 border-b border-stone-100 flex items-start justify-between gap-3 flex-shrink-0 min-h-[60px]">
              <div className="min-w-0">
                <h2 className="font-bold text-stone-900 text-sm">
                  {editingId ? t('jobposting.editRole') : t('jobposting.composeRole')} · {t('jobposting.stepOf', { current: String(step + 1), total: '4' })}
                </h2>
                <p className="text-[11px] text-stone-500 mt-0.5 flex items-center gap-1.5">
                  {editingId ? (
                    t('jobposting.editingExisting')
                  ) : draftSaving ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" /> {t('jobposting.savingDraft')}
                    </>
                  ) : draftSavedAt ? (
                    <>
                      <Save className="w-3 h-3 text-emerald-600" />
                      {t('jobposting.draftAutosaved', { time: new Date(draftSavedAt).toLocaleTimeString() })}
                    </>
                  ) : (
                    t('jobposting.draftAutosaves')
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetConfirm(true)}
                className="text-xs text-stone-500 hover:text-stone-800 inline-flex items-center gap-1 flex-shrink-0"
              >
                <RotateCcw className="w-3 h-3" /> {t('jobposting.reset')}
              </button>
            </div>

            <div className="p-5 space-y-4 min-w-0 flex-1 overflow-y-auto min-h-0">
              <AnimatePresence mode="wait">
                {step === 0 && (
                  <motion.div key="s0" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-4">
                    <div>
                      <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-2">{t('jobposting.quickStart')}</p>
                      <div className="flex flex-wrap gap-2">
                        {TEMPLATES.map((tpl) => (
                          <button
                            key={tpl.title}
                            type="button"
                            onClick={() => applyTemplate(tpl)}
                            className="px-3 py-2 rounded-xl text-xs font-semibold border border-brand-100 bg-brand-50 text-brand-800 hover:bg-brand-100"
                          >
                            {t(tpl.titleKey)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <Field label={t('jobposting.jobTitleLabel')}>
                      <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} placeholder={t('jobposting.placeholder.title')} list="jp-title-suggestions" />
                      <datalist id="jp-title-suggestions">
                        {titleSuggestions.map((p) => (
                          <option key={p} value={p} />
                        ))}
                      </datalist>
                    </Field>

                    <Grid2>
                      <Field label={t('premium.jobPosting.department')}>
                        <PremiumSelect value={department} onChange={setDepartment} options={deptOpts} />
                      </Field>
                      <Field label={t('jobposting.level')}>
                        <PremiumSelect value={level} onChange={setLevel} options={levelOpts} />
                      </Field>
                      <Field label={t('jobposting.employmentType')}>
                        <PremiumSelect value={type} onChange={setType} options={typeOpts} />
                      </Field>
                      <Field label={t('jobposting.workMode')}>
                        <PremiumSelect value={workMode} onChange={setWorkMode} options={workModeOpts} />
                      </Field>
                      <Field label={t('premium.jobPosting.location')}>
                        <PremiumSelect value={location} onChange={setLocation} options={locationOpts} />
                      </Field>
                      <Field label={t('jobposting.status')}>
                        <PremiumSelect value={status} onChange={setStatus} options={statusOpts} />
                      </Field>
                    </Grid2>
                    <button
                      type="button"
                      onClick={() => {
                        if (!title.trim()) {
                          toast.error(t('jobposting.toast.enterTitle'));
                          return;
                        }
                        setStep(2);
                        void generateAI();
                      }}
                      disabled={generating}
                      className="w-full h-[46px] rounded-xl bg-gradient-to-r from-brand-600 to-teal-600 text-white text-sm font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-2"
                    >
                      {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                      {generating ? t('jobposting.writingAi') : t('jobposting.writeJdAi')}
                    </button>
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div key="s1" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-4">
                    <Grid2>
                      <Field label={t('jobposting.priority')}>
                        <PremiumSelect value={priority} onChange={setPriority} options={priorityOpts} />
                      </Field>
                      <Field label={t('jobposting.openings')}>
                        <input
                          value={headcount}
                          onChange={(e) => setHeadcount(e.target.value.replace(/[^\d]/g, '').slice(0, 3))}
                          className={inputCls}
                          placeholder="1"
                        />
                      </Field>
                    </Grid2>

                    <Field label={t('jobposting.hiringManager')}>
                      <input value={hiringManager} onChange={(e) => setHiringManager(e.target.value)} className={inputCls} placeholder={t('jobposting.placeholder.hiringManager')} />
                    </Field>

                    <div className="rounded-xl border border-stone-200 bg-stone-50/40 p-4 space-y-3">
                      <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-brand-600" /> {t('jobposting.compensation')}
                      </p>
                      <Grid2>
                        <Field label={t('jobposting.min')}>
                          <input
                            value={salaryMin}
                            onChange={(e) => setSalaryMin(e.target.value.replace(/[^\d]/g, ''))}
                            className={inputCls}
                            placeholder="80000"
                          />
                        </Field>
                        <Field label={t('jobposting.max')}>
                          <input
                            value={salaryMax}
                            onChange={(e) => setSalaryMax(e.target.value.replace(/[^\d]/g, ''))}
                            className={inputCls}
                            placeholder="120000"
                          />
                        </Field>
                        <Field label={t('jobposting.currency')}>
                          <PremiumSelect value={currency} onChange={setCurrency} options={CURRENCIES.map((c) => ({ value: c, label: c }))} />
                        </Field>
                        <Field label={t('jobposting.period')}>
                          <PremiumSelect value={salaryPeriod} onChange={setSalaryPeriod} options={PERIODS} />
                        </Field>
                      </Grid2>
                      {salaryLabel ? (
                        <p className="text-sm font-semibold text-brand-800 pt-1">{salaryLabel}</p>
                      ) : (
                        <p className="text-xs text-stone-400">{t('jobposting.payOptional')}</p>
                      )}
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div key="s2" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-4">
                    <div className="rounded-xl border border-brand-100 bg-brand-50/50 p-3 space-y-2">
                      <p className="text-xs font-semibold text-brand-800 flex items-center gap-1.5">
                        <Wand2 className="w-3.5 h-3.5" /> {t('jobposting.generateWithAi')}
                      </p>
                      <input
                        value={aiNotes}
                        onChange={(e) => setAiNotes(e.target.value)}
                        className={inputCls}
                        placeholder={t('jobposting.placeholder.aiNotes')}
                      />
                      <button
                        type="button"
                        onClick={() => void generateAI()}
                        disabled={generating}
                        className="w-full h-[46px] rounded-xl border border-brand-200 bg-white text-brand-800 text-sm font-semibold hover:bg-brand-50 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                      >
                        {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        {generating ? t('jobposting.generating') : t('jobposting.generateFull')}
                      </button>
                    </div>

                    <Field label={t('jobposting.overview')}>
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={4}
                        className={areaCls}
                        placeholder={t('jobposting.placeholder.overview')}
                      />
                    </Field>

                    <Field label={t('jobposting.responsibilities')} hint={t('jobposting.hint.onePerLine')}>
                      <textarea
                        value={responsibilities}
                        onChange={(e) => setResponsibilities(e.target.value)}
                        rows={4}
                        className={areaCls}
                        placeholder={t('jobposting.placeholder.responsibilities')}
                      />
                    </Field>

                    <Field label={t('premium.jobPosting.requirements')} hint={t('jobposting.hint.onePerLine')}>
                      <textarea
                        value={requirements}
                        onChange={(e) => setRequirements(e.target.value)}
                        rows={4}
                        className={areaCls}
                        placeholder={t('jobposting.placeholder.requirements')}
                      />
                    </Field>

                    <Field label={t('jobposting.skills')}>
                      <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                        {skills.map((s) => (
                          <span
                            key={s}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-brand-50 text-brand-800 rounded-lg text-xs font-medium border border-brand-100"
                          >
                            {s}
                            <button type="button" onClick={() => setSkills((prev) => prev.filter((x) => x !== s))} className="hover:text-red-500">
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2 mt-2">
                        <input
                          value={skillInput}
                          onChange={(e) => setSkillInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addSkill();
                            }
                          }}
                          className={`${inputCls} flex-1`}
                          placeholder={t('jobposting.placeholder.skill')}
                          list="jp-skill-suggestions"
                        />
                        <datalist id="jp-skill-suggestions">
                          {skillSuggestions.map((s) => (
                            <option key={s} value={s} />
                          ))}
                        </datalist>
                        <button
                          type="button"
                          onClick={addSkill}
                          className="h-[46px] w-[46px] flex items-center justify-center bg-brand-600 text-white rounded-xl hover:bg-brand-700 flex-shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </Field>

                    <Field label={t('jobposting.benefits')}>
                      <textarea
                        value={benefits}
                        onChange={(e) => setBenefits(e.target.value)}
                        rows={2}
                        className={areaCls}
                        placeholder={t('jobposting.placeholder.benefits')}
                      />
                    </Field>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div key="s3" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-4">
                    <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 space-y-2 text-sm">
                      <p className="font-bold text-stone-900">{title || t('jobposting.untitledRole')}</p>
                      <p className="text-xs text-stone-500">
                        {t(`jobposting.dept.${department}`)} · {t(`jobposting.workMode.${workMode}`)} · {WORK_MODES.includes(location) ? t(`jobposting.workMode.${location}`) : location} · {t(`jobposting.type.${type}`)} · {t(`jobposting.level.${level}`)}
                      </p>
                      {salaryLabel && <p className="text-xs font-semibold text-brand-800">{salaryLabel}</p>}
                      <p className="text-xs text-stone-600 line-clamp-3">{description || t('jobposting.noOverviewYet')}</p>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-2">
                        {t('jobposting.readiness', { ready: String(checklist.ready), total: String(checklist.total) })}
                      </p>
                      <div className="h-2 rounded-full bg-stone-100 overflow-hidden mb-2">
                        <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-500" style={{ width: `${checklist.pct}%` }} />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {checklist.items.map((item) => (
                          <span
                            key={item.id}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border ${
                              item.ok
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-stone-50 text-stone-500 border-stone-200'
                            }`}
                          >
                            {item.ok ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                            {item.label}
                          </span>
                        ))}
                      </div>
                    </div>

                    <Grid2>
                      <Field label={t('jobposting.publishStatus')}>
                        <PremiumSelect value={status} onChange={setStatus} options={statusOpts} />
                      </Field>
                      <Field label={t('jobposting.priority')}>
                        <PremiumSelect value={priority} onChange={setPriority} options={priorityOpts} />
                      </Field>
                    </Grid2>

                    <div className="flex flex-col gap-2 pt-1">
                      <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        onClick={() => void publish()}
                        disabled={saving}
                        className="w-full h-[46px] bg-gradient-to-r from-brand-600 to-teal-600 text-white rounded-xl font-semibold hover:from-brand-700 hover:to-teal-700 disabled:opacity-50 shadow-lg shadow-brand-500/20 inline-flex items-center justify-center gap-2"
                      >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                        {saving
                          ? t('jobposting.saving')
                          : editingId
                            ? t('jobposting.updateJob')
                            : status === 'Draft'
                              ? t('jobposting.saveDraftAts')
                              : t('jobposting.publishJob')}
                      </motion.button>
                      {!editingId && status !== 'Draft' && (
                        <button
                          type="button"
                          onClick={() => void publish('Draft')}
                          disabled={saving}
                          className="w-full h-[46px] rounded-xl border border-stone-200 text-stone-700 text-sm font-semibold hover:bg-stone-50"
                        >
                          {t('jobposting.saveAsDraft')}
                        </button>
                      )}
                      <Link
                        href="/dashboard/premium/jobboards"
                        className="w-full h-[46px] rounded-xl border border-stone-200 text-stone-700 text-sm font-semibold hover:bg-stone-50 inline-flex items-center justify-center gap-2"
                      >
                        <ExternalLink className="w-4 h-4" /> {t('jobposting.postToBoards')}
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Step footer nav */}
            <div className="px-5 py-4 border-t border-stone-100 flex items-center justify-between gap-2 bg-stone-50/50">
              <button
                type="button"
                onClick={goBack}
                disabled={step === 0}
                className="h-[42px] px-4 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-white disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <span className="text-[11px] text-stone-400 font-medium">
                {STEPS[step].label}
              </span>
              {step < 3 ? (
                <button
                  type="button"
                  onClick={goNext}
                  className="h-[42px] px-4 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 inline-flex items-center gap-1.5"
                >
                  Continue <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void publish()}
                  disabled={saving}
                  className="h-[42px] px-4 rounded-xl bg-gradient-to-r from-brand-600 to-teal-600 text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Finish'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live preview */}
        <div className="min-w-0 h-full min-h-[480px] lg:min-h-0">
          <div data-tour="jp-preview" className="rounded-2xl bg-white border border-stone-200/80 shadow-sm h-full flex flex-col min-h-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-stone-100 flex-shrink-0 min-h-[60px]">
              <h3 className="font-bold text-stone-900 flex items-center gap-2">
                <Eye className="w-4 h-4 text-brand-600" />
                Live preview
              </h3>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100">
                {(
                  [
                    { id: 'candidate' as const, label: 'Careers', icon: Globe },
                    { id: 'internal' as const, label: 'Internal', icon: Layers },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPreviewTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                      previewTab === tab.id ? 'bg-white text-brand-800 shadow-sm' : 'text-stone-500'
                    }`}
                  >
                    <tab.icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 min-h-0">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void copyLink()} className="px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold hover:bg-stone-50 inline-flex items-center gap-1.5">
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                Copy link
              </button>
              <button type="button" onClick={() => void shareJob()} className="px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold hover:bg-stone-50 inline-flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5" /> Share
              </button>
              {editingId && (
                <Link href={`/careers/${editingId}`} target="_blank" className="px-3 py-2 rounded-xl border border-brand-100 bg-brand-50 text-brand-800 text-xs font-semibold inline-flex items-center gap-1.5">
                  <ArrowUpRight className="w-3.5 h-3.5" /> Public page
                </Link>
              )}
            </div>

            <AnimatePresence mode="wait">
              {previewTab === 'candidate' ? (
                <motion.article
                  key="candidate"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-2xl border border-stone-100 bg-gradient-to-b from-stone-50/90 to-white p-5 sm:p-6 space-y-5"
                >
                  <div className="flex items-start gap-3">
                    {companyLogo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={companyLogo} alt="" className="w-12 h-12 rounded-xl object-cover border border-stone-200" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-500 to-teal-600 text-white flex items-center justify-center font-bold">
                        {companyName.slice(0, 1)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-brand-700 uppercase tracking-wide">{companyName}</p>
                      <h2 className="text-2xl font-bold text-stone-900 tracking-tight">{title || 'Untitled role'}</h2>
                      <p className="text-sm text-stone-500 mt-1 flex flex-wrap gap-x-2 gap-y-1">
                        <span className="inline-flex items-center gap-1"><Building2 className="w-3.5 h-3.5" />{department}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{workMode} · {location}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{type}</span>
                        {level ? (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-brand-700 font-medium">{level}</span>
                          </>
                        ) : null}
                      </p>
                      {salaryLabel && <p className="mt-2 text-sm font-semibold text-stone-800">{salaryLabel}</p>}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-1.5">About the role</p>
                    <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-wrap">{description || 'Complete the Description step to fill this…'}</p>
                  </div>

                  {skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {skills.map((s) => (
                        <span key={s} className="px-2.5 py-1 rounded-lg text-xs font-medium bg-brand-50 text-brand-800 border border-brand-100">{s}</span>
                      ))}
                    </div>
                  )}

                  {respList.length > 0 && (
                    <ul className="space-y-1.5">
                      {respList.map((r, i) => (
                        <li key={i} className="text-sm text-stone-700 flex gap-2">
                          <CheckCircle className="w-3.5 h-3.5 text-brand-500 mt-0.5 flex-shrink-0" />
                          {r.replace(/^[•\-]\s*/, '')}
                        </li>
                      ))}
                    </ul>
                  )}

                  {reqList.length > 0 && (
                    <ul className="space-y-1.5">
                      {reqList.map((r, i) => (
                        <li key={i} className="text-sm text-stone-700 flex gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-2 flex-shrink-0" />
                          {r.replace(/^[•\-]\s*/, '')}
                        </li>
                      ))}
                    </ul>
                  )}

                  {benefitList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {benefitList.map((b, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-lg text-xs font-medium bg-teal-50 text-teal-800 border border-teal-100">{b}</span>
                      ))}
                    </div>
                  )}

                  <div className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-teal-600 text-white text-sm font-semibold shadow-md shadow-brand-500/20">
                    Apply now
                  </div>
                </motion.article>
              ) : (
                <motion.div
                  key="internal"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-2xl border border-stone-100 bg-stone-50 p-5 space-y-3 text-sm"
                >
                  {[
                    ['Hiring manager', hiringManager || '—'],
                    ['Priority', priority],
                    ['Headcount', headcount || '1'],
                    ['Level', level],
                    ['Compensation', salaryLabel || 'Not set'],
                    ['Work mode', `${workMode} · ${location}`],
                    ['Status', status],
                    ['Checklist', `${checklist.ready}/${checklist.total}`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3 border-b border-stone-200/70 pb-2">
                      <span className="text-stone-500">{k}</span>
                      <span className="font-semibold text-stone-900 text-right">{v}</span>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={resetConfirm}
        title="Reset composer?"
        description="This clears the current draft fields. Published roles in the library are not deleted."
        confirmLabel="Reset form"
        cancelLabel="Cancel"
        variant="neutral"
        onConfirm={() => {
          resetForm(true);
          setResetConfirm(false);
        }}
        onClose={() => setResetConfirm(false)}
      />
    </motion.div>
    </PageShell>
  );
}
