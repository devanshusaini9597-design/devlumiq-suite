/**
 * Job Posting Studio — step-by-step role composer with aligned fields,
 * autosaved drafts, live preview, and role library.
 */
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase, Plus, Building2, MapPin, Clock, CheckCircle, Sparkles,
  Eye, Users, FileText, Trash2, Pencil, Loader2, Pause, Play,
  ExternalLink, Wand2, RotateCcw, Copy, Share2, Link2, Search,
  X, Check, Globe, DollarSign, ListChecks, Layers, ArrowUpRight,
  ArrowLeft, ArrowRight, Save,
} from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/ui/Toast';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import PremiumSelect from '@/components/ui/PremiumSelect';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';

const DRAFT_KEY = 'ats-jobposting-draft-v3';

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'Job Posting Studio',
    body: 'Create roles step by step. Your draft autosaves. The live preview updates as you go.',
  },
  {
    id: 'steps',
    title: 'Guided steps',
    body: 'Basics → Pay → Description → Publish. Finish one step, then continue.',
    target: '[data-tour="jp-steps"]',
  },
  {
    id: 'composer',
    title: 'Compose panel',
    body: 'Aligned fields, templates, and AI fill. Draft status shows when autosave runs.',
    target: '[data-tour="jp-composer"]',
  },
  {
    id: 'preview',
    title: 'Live preview',
    body: 'See the careers posting before you publish.',
    target: '[data-tour="jp-preview"]',
  },
  {
    id: 'library',
    title: 'Role library',
    body: 'Search, edit, duplicate, pause, or open any published role.',
    target: '[data-tour="jp-list"]',
  },
];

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

const STEPS = [
  { id: 0 as const, label: 'Basics', hint: 'Title & role info' },
  { id: 1 as const, label: 'Pay', hint: 'Salary & openings' },
  { id: 2 as const, label: 'Description', hint: 'JD & skills' },
  { id: 3 as const, label: 'Publish', hint: 'Review & go live' },
];

const TEMPLATES = [
  {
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
const PERIODS = [
  { value: 'yearly', label: 'Per year' },
  { value: 'monthly', label: 'Per month' },
  { value: 'hourly', label: 'Per hour' },
];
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

function formatSalary(min?: string, max?: string, currency = 'USD', period = 'yearly') {
  const a = min?.replace(/[^\d]/g, '');
  const b = max?.replace(/[^\d]/g, '');
  if (!a && !b) return '';
  const fmt = (n: string) => Number(n).toLocaleString();
  const range = a && b ? `${fmt(a)} – ${fmt(b)}` : fmt(a || b || '');
  const per = period === 'hourly' ? '/hr' : period === 'monthly' ? '/mo' : '/yr';
  return `${currency} ${range} ${per}`;
}

export default function JobPostingPage() {
  const toast = useToast();
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [companyName, setCompanyName] = useState('Your Company');
  const [companyLogo, setCompanyLogo] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; jobId: string; jobTitle: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [listQuery, setListQuery] = useState('');
  const [listStatus, setListStatus] = useState('');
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
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, [toast]);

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
    const t = setTimeout(() => {
      try {
        const payload = { ...draftPayload, savedAt: new Date().toISOString() };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
        setDraftSavedAt(payload.savedAt);
      } catch { /* ignore */ }
      setDraftSaving(false);
    }, 500);
    return () => clearTimeout(t);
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

  const applyTemplate = (t: (typeof TEMPLATES)[0]) => {
    setTitle(t.title);
    setDepartment(t.department);
    setLevel(t.level);
    setDescription(t.description);
    setResponsibilities(t.responsibilities);
    setRequirements(t.requirements);
    setBenefits(t.benefits);
    setSkills(t.skills);
    setStep(2);
    toast.success('Template loaded', 'Review Description, then Publish.');
  };

  const addSkill = () => {
    const s = skillInput.trim();
    if (!s || skills.includes(s)) return;
    setSkills((prev) => [...prev, s].slice(0, 30));
    setSkillInput('');
  };

  const generateAI = async () => {
    if (!title.trim()) {
      toast.error('Enter a job title on Basics first');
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
          notes: [aiNotes, skills.length ? `Must-have skills: ${skills.join(', ')}` : '', workMode]
            .filter(Boolean)
            .join('. ') || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Generation failed');
      if (data.description) setDescription(String(data.description));
      if (Array.isArray(data.responsibilities)) setResponsibilities(data.responsibilities.join('\n'));
      if (Array.isArray(data.requirements)) setRequirements(data.requirements.join('\n'));
      if (Array.isArray(data.niceToHave) && data.niceToHave.length) {
        setRequirements((prev) => {
          const nice = data.niceToHave.map((n: string) => `Nice to have: ${n}`).join('\n');
          return prev ? `${prev}\n${nice}` : nice;
        });
      }
      if (Array.isArray(data.skills) && data.skills.length) {
        setSkills((prev) => Array.from(new Set([...prev, ...data.skills.map(String)])).slice(0, 30));
      }
      toast.success(data.method === 'ai' ? 'AI draft ready' : 'Template JD ready');
    } catch (err: unknown) {
      toast.error('Could not generate JD', err instanceof Error ? err.message : undefined);
    } finally {
      setGenerating(false);
    }
  };

  const composedDescription = useMemo(() => {
    const parts: string[] = [];
    if (description.trim()) parts.push(description.trim());
    if (level) parts.push(`\n\nLevel: ${level}`);
    if (skills.length) parts.push(`\n\nKey skills: ${skills.join(', ')}`);
    if (benefits.trim()) {
      parts.push(
        '\n\nWhat we offer:\n' +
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
  }, [description, skills, benefits, level, priority, headcount, hiringManager]);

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
      { id: 'title', label: 'Title', ok: title.trim().length >= 3 },
      { id: 'dept', label: 'Department', ok: !!department },
      { id: 'overview', label: 'Overview', ok: description.trim().length >= 40 },
      { id: 'resp', label: 'Responsibilities', ok: linesToList(responsibilities).length >= 2 },
      { id: 'req', label: 'Requirements', ok: linesToList(requirements).length >= 2 },
      { id: 'skills', label: 'Skills', ok: skills.length >= 2 },
      { id: 'comp', label: 'Pay band', ok: !!(salaryMin || salaryMax) },
    ];
    const ready = items.filter((i) => i.ok).length;
    return { items, ready, total: items.length, pct: Math.round((ready / items.length) * 100) };
  }, [title, department, description, responsibilities, requirements, skills, salaryMin, salaryMax]);

  const canNext = () => {
    if (step === 0) return title.trim().length >= 3;
    return true;
  };

  const goNext = () => {
    if (!canNext()) {
      toast.error('Add a job title to continue');
      return;
    }
    setStep((s) => Math.min(3, s + 1) as ComposeStep);
  };

  const goBack = () => setStep((s) => Math.max(0, s - 1) as ComposeStep);

  const publish = async (forceStatus?: string) => {
    if (!title.trim() || !department.trim()) {
      toast.error('Title and department are required');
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
      if (!res.ok) throw new Error(data.error || 'Save failed');

      toast.success(
        editingId ? 'Job updated' : nextStatus === 'Draft' ? 'Draft saved to ATS' : 'Job published',
        `${title} is now ${nextStatus}.`,
      );
      resetForm(true);
      await fetchJobs();
    } catch (err: unknown) {
      toast.error('Publish failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const loadForEdit = async (job: JobRow) => {
    setEditingId(job.id);
    setStep(0);
    setTitle(job.title);
    setDepartment(job.department || 'Engineering');
    const locRaw = job.location || 'Remote';
    const modeMatch = locRaw.match(/^(Remote|Hybrid|On-site)/i);
    if (modeMatch) setWorkMode(modeMatch[1]);
    setLocation(locRaw.replace(/^(Remote|Hybrid|On-site)\s*[·\-–—]?\s*/i, '') || locRaw);
    setType(job.type || 'Full-time');
    setStatus(job.status || 'Active');
    if (job.salaryMin != null) setSalaryMin(String(job.salaryMin));
    if (job.salaryMax != null) setSalaryMax(String(job.salaryMax));
    if (job.currency) setCurrency(job.currency);
    try {
      const res = await fetch(`/api/jobs/${job.id}`, { credentials: 'include' });
      if (res.ok) {
        const full = await res.json();
        let desc = String(full.description || '');
        const metaMatch = desc.match(/<<<ATS_INTERNAL>>>\s*([\s\S]*?)\s*<<<END_ATS_INTERNAL>>>/);
        if (metaMatch) {
          try {
            const meta = JSON.parse(metaMatch[1]) as Record<string, unknown>;
            if (meta.level) setLevel(String(meta.level));
            if (meta.priority) setPriority(String(meta.priority));
            if (meta.headcount) setHeadcount(String(meta.headcount));
            if (meta.hiringManager) setHiringManager(String(meta.hiringManager));
            if (Array.isArray(meta.skills)) setSkills(meta.skills.map(String));
            if (typeof meta.benefits === 'string' && meta.benefits) setBenefits(meta.benefits);
          } catch { /* ignore */ }
          desc = desc.replace(/\n*<<<ATS_INTERNAL>>>[\s\S]*?<<<END_ATS_INTERNAL>>>/, '').trim();
        }
        const skillMatch = desc.match(/Key skills:\s*([^\n]+)/i);
        if (skillMatch) {
          setSkills(skillMatch[1].split(',').map((s: string) => s.trim()).filter(Boolean));
        }
        const levelMatch = desc.match(/\nLevel:\s*([^\n]+)/i);
        if (levelMatch) setLevel(levelMatch[1].trim());
        const benefitsMatch = desc.match(/What we offer:\s*([\s\S]*?)(?=\n\n<<<|$)/i);
        if (benefitsMatch) {
          setBenefits(
            benefitsMatch[1]
              .split('\n')
              .map((l) => l.replace(/^[•\-]\s*/, '').trim())
              .filter(Boolean)
              .join(' · '),
          );
        }
        // Strip composed extras from overview editor
        const overview = desc
          .replace(/\n*Level:\s*[^\n]+/gi, '')
          .replace(/\n*Key skills:\s*[^\n]+/gi, '')
          .replace(/\n*What we offer:[\s\S]*$/i, '')
          .trim();
        setDescription(overview);
        setRequirements(String(full.requirements || ''));
        setResponsibilities(String(full.responsibilities || ''));
        if (full.salaryMin != null) setSalaryMin(String(full.salaryMin));
        if (full.salaryMax != null) setSalaryMax(String(full.salaryMax));
        if (full.currency) setCurrency(full.currency);
        if (full.salaryPeriod) setSalaryPeriod(full.salaryPeriod);
      }
    } catch { /* keep list fields */ }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast.info('Loaded into composer', 'Walk the steps and update.');
  };

  const duplicateJob = async (job: JobRow) => {
    await loadForEdit(job);
    setEditingId(null);
    setTitle((t) => (t.endsWith('(Copy)') ? t : `${t} (Copy)`));
    setStatus('Draft');
    setStep(0);
    toast.success('Duplicated as draft');
  };

  const toggleStatus = async (job: JobRow) => {
    const newStatus = job.status === 'Active' ? 'Paused' : 'Active';
    try {
      const res = await fetch(`/api/jobs/${job.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error('Failed');
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: newStatus } : j)));
      toast.success(newStatus === 'Active' ? 'Job activated' : 'Job paused');
    } catch {
      toast.error('Failed to update status');
    }
  };

  const deleteJob = async (jobId: string) => {
    try {
      const res = await fetch(`/api/jobs/${jobId}`, { method: 'DELETE', credentials: 'include' });
      if (!res.ok) throw new Error('Failed');
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      if (editingId === jobId) resetForm();
      toast.success('Job deleted');
    } catch {
      toast.error('Failed to delete job');
    }
  };

  const careersUrl = (id: string) =>
    typeof window !== 'undefined' ? `${window.location.origin}/careers/${id}` : `/careers/${id}`;

  const copyLink = async (id?: string) => {
    const url = id ? careersUrl(id) : editingId ? careersUrl(editingId) : '';
    if (!url) {
      toast.info('Publish first', 'A public careers link appears after the role is saved.');
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success('Careers link copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy');
    }
  };

  const shareJob = async () => {
    if (!editingId) {
      toast.info('Publish first to share');
      return;
    }
    const url = careersUrl(editingId);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: `${title} at ${companyName}`, text: description.slice(0, 160), url });
        return;
      } catch { /* cancelled */ }
    }
    await copyLink(editingId);
  };

  const salaryLabel = formatSalary(salaryMin, salaryMax, currency, salaryPeriod);
  const respList = linesToList(responsibilities);
  const reqList = linesToList(requirements);
  const benefitList = benefits.split(/[·\n,]/).map((l) => l.trim()).filter(Boolean);

  const filteredJobs = useMemo(() => {
    const q = listQuery.trim().toLowerCase();
    return jobs.filter((j) => {
      if (listStatus && j.status !== listStatus) return false;
      if (!q) return true;
      return [j.title, j.department, j.location, j.type].join(' ').toLowerCase().includes(q);
    });
  }, [jobs, listQuery, listStatus]);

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
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 w-full min-w-0">
      <PageTour steps={TOUR_STEPS} storageKey="ats-jobposting-tour-seen-v3" />

      <div className="flex flex-col lg:flex-row lg:items-center gap-3 min-w-0">
        <div className="p-3 rounded-2xl bg-gradient-to-br from-brand-500 to-teal-600 shadow-lg shadow-brand-500/20 flex-shrink-0">
          <Briefcase className="w-6 h-6 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">Job Posting Studio</h1>
          <p className="text-sm text-stone-500">Enterprise role composer · guided steps · autosave · live careers preview</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 px-2.5 py-1.5 rounded-lg bg-stone-50 border border-stone-200">
            <Building2 className="w-3.5 h-3.5 text-brand-600" />
            {companyName}
          </div>
          {editingId ? (
            <button
              type="button"
              onClick={() => resetForm(false)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 px-3 py-2 rounded-xl border border-brand-100 bg-brand-50 hover:bg-brand-100"
            >
              <Plus className="w-3.5 h-3.5" /> New role
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Active roles', value: activeCount, icon: Briefcase },
          { label: 'Drafts', value: draftCount, icon: FileText },
          { label: 'Applications', value: totalApps, icon: Users },
          { label: 'Total views', value: totalViews, icon: Eye },
        ].map((k) => (
          <div key={k.label} className="p-3.5 rounded-2xl bg-white border border-stone-200/80 shadow-sm">
            <k.icon className="w-4 h-4 text-brand-600 mb-2" />
            <p className="text-xl font-bold text-stone-900">{k.value}</p>
            <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">{k.label}</p>
          </div>
        ))}
      </div>

      {/* Interactive step bar */}
      <div data-tour="jp-steps" className="rounded-2xl bg-white border border-stone-200/80 shadow-sm p-3 sm:p-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id || (stepComplete[s.id] && step >= s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id > 0 && !title.trim()) {
                    toast.error('Add a job title first');
                    setStep(0);
                    return;
                  }
                  setStep(s.id);
                }}
                className={`text-left rounded-xl border px-3 py-3 transition-colors min-w-0 ${
                  active
                    ? 'border-brand-300 bg-brand-50/80 ring-1 ring-brand-200'
                    : done
                      ? 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50'
                      : 'border-stone-200 bg-stone-50/50 hover:bg-stone-50'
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start min-w-0">
        {/* Composer wizard */}
        <div data-tour="jp-composer" className="xl:col-span-5 min-w-0 xl:sticky xl:top-4">
          <div className="rounded-2xl bg-white border border-stone-200/80 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-bold text-stone-900 text-sm">
                  {editingId ? 'Edit role' : 'Compose role'} · Step {step + 1} of 4
                </h2>
                <p className="text-[11px] text-stone-500 mt-0.5 flex items-center gap-1.5">
                  {editingId ? (
                    'Editing existing ATS role'
                  ) : draftSaving ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" /> Saving draft…
                    </>
                  ) : draftSavedAt ? (
                    <>
                      <Save className="w-3 h-3 text-emerald-600" />
                      Draft autosaved {new Date(draftSavedAt).toLocaleTimeString()}
                    </>
                  ) : (
                    'Draft autosaves as you type'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => resetForm(true)}
                className="text-xs text-stone-500 hover:text-stone-800 inline-flex items-center gap-1 flex-shrink-0"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            <div className="p-5 space-y-4 min-w-0">
              <AnimatePresence mode="wait">
                {step === 0 && (
                  <motion.div key="s0" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-4">
                    <div>
                      <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-2">Quick start</p>
                      <div className="flex flex-wrap gap-2">
                        {TEMPLATES.map((t) => (
                          <button
                            key={t.title}
                            type="button"
                            onClick={() => applyTemplate(t)}
                            className="px-3 py-2 rounded-xl text-xs font-semibold border border-brand-100 bg-brand-50 text-brand-800 hover:bg-brand-100"
                          >
                            {t.title}
                          </button>
                        ))}
                      </div>
                    </div>

                    <Field label="Job title *">
                      <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} placeholder="e.g. Senior Backend Engineer" />
                    </Field>

                    <Grid2>
                      <Field label="Department">
                        <PremiumSelect value={department} onChange={setDepartment} options={DEPARTMENTS.map((d) => ({ value: d, label: d }))} />
                      </Field>
                      <Field label="Level">
                        <PremiumSelect value={level} onChange={setLevel} options={LEVELS.map((l) => ({ value: l, label: l }))} />
                      </Field>
                      <Field label="Employment type">
                        <PremiumSelect value={type} onChange={setType} options={TYPES.map((t) => ({ value: t, label: t }))} />
                      </Field>
                      <Field label="Work mode">
                        <PremiumSelect value={workMode} onChange={setWorkMode} options={WORK_MODES.map((w) => ({ value: w, label: w }))} />
                      </Field>
                      <Field label="Location">
                        <PremiumSelect value={location} onChange={setLocation} options={LOCATIONS.map((l) => ({ value: l, label: l }))} />
                      </Field>
                      <Field label="Status">
                        <PremiumSelect value={status} onChange={setStatus} options={STATUSES.map((s) => ({ value: s, label: s }))} />
                      </Field>
                    </Grid2>
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div key="s1" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-4">
                    <Grid2>
                      <Field label="Priority">
                        <PremiumSelect value={priority} onChange={setPriority} options={PRIORITIES.map((p) => ({ value: p, label: p }))} />
                      </Field>
                      <Field label="Openings">
                        <input
                          value={headcount}
                          onChange={(e) => setHeadcount(e.target.value.replace(/[^\d]/g, '').slice(0, 3))}
                          className={inputCls}
                          placeholder="1"
                        />
                      </Field>
                    </Grid2>

                    <Field label="Hiring manager">
                      <input value={hiringManager} onChange={(e) => setHiringManager(e.target.value)} className={inputCls} placeholder="Name or email" />
                    </Field>

                    <div className="rounded-xl border border-stone-200 bg-stone-50/40 p-4 space-y-3">
                      <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-brand-600" /> Compensation
                      </p>
                      <Grid2>
                        <Field label="Min">
                          <input
                            value={salaryMin}
                            onChange={(e) => setSalaryMin(e.target.value.replace(/[^\d]/g, ''))}
                            className={inputCls}
                            placeholder="80000"
                          />
                        </Field>
                        <Field label="Max">
                          <input
                            value={salaryMax}
                            onChange={(e) => setSalaryMax(e.target.value.replace(/[^\d]/g, ''))}
                            className={inputCls}
                            placeholder="120000"
                          />
                        </Field>
                        <Field label="Currency">
                          <PremiumSelect value={currency} onChange={setCurrency} options={CURRENCIES.map((c) => ({ value: c, label: c }))} />
                        </Field>
                        <Field label="Period">
                          <PremiumSelect value={salaryPeriod} onChange={setSalaryPeriod} options={PERIODS} />
                        </Field>
                      </Grid2>
                      {salaryLabel ? (
                        <p className="text-sm font-semibold text-brand-800 pt-1">{salaryLabel}</p>
                      ) : (
                        <p className="text-xs text-stone-400">Optional — leave blank to hide pay on the posting</p>
                      )}
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div key="s2" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-4">
                    <div className="rounded-xl border border-brand-100 bg-brand-50/50 p-3 space-y-2">
                      <p className="text-xs font-semibold text-brand-800 flex items-center gap-1.5">
                        <Wand2 className="w-3.5 h-3.5" /> Generate with AI
                      </p>
                      <input
                        value={aiNotes}
                        onChange={(e) => setAiNotes(e.target.value)}
                        className={inputCls}
                        placeholder="Optional notes (stack, team size)…"
                      />
                      <button
                        type="button"
                        onClick={() => void generateAI()}
                        disabled={generating}
                        className="w-full h-[46px] rounded-xl border border-brand-200 bg-white text-brand-800 text-sm font-semibold hover:bg-brand-50 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                      >
                        {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        {generating ? 'Generating…' : 'Generate full job description'}
                      </button>
                    </div>

                    <Field label="Overview">
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={4}
                        className={areaCls}
                        placeholder="Short role overview candidates will read first…"
                      />
                    </Field>

                    <Field label="Responsibilities" hint="one per line">
                      <textarea
                        value={responsibilities}
                        onChange={(e) => setResponsibilities(e.target.value)}
                        rows={4}
                        className={areaCls}
                        placeholder={'Own feature delivery\nMentor engineers…'}
                      />
                    </Field>

                    <Field label="Requirements" hint="one per line">
                      <textarea
                        value={requirements}
                        onChange={(e) => setRequirements(e.target.value)}
                        rows={4}
                        className={areaCls}
                        placeholder={'5+ years experience\nStrong TypeScript…'}
                      />
                    </Field>

                    <Field label="Skills">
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
                          placeholder="Add skill and press Enter…"
                        />
                        <button
                          type="button"
                          onClick={addSkill}
                          className="h-[46px] w-[46px] flex items-center justify-center bg-brand-600 text-white rounded-xl hover:bg-brand-700 flex-shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </Field>

                    <Field label="Benefits">
                      <textarea
                        value={benefits}
                        onChange={(e) => setBenefits(e.target.value)}
                        rows={2}
                        className={areaCls}
                        placeholder="Health, PTO, equity, remote…"
                      />
                    </Field>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div key="s3" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-4">
                    <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 space-y-2 text-sm">
                      <p className="font-bold text-stone-900">{title || 'Untitled role'}</p>
                      <p className="text-xs text-stone-500">
                        {department} · {workMode} · {location} · {type} · {level}
                      </p>
                      {salaryLabel && <p className="text-xs font-semibold text-brand-800">{salaryLabel}</p>}
                      <p className="text-xs text-stone-600 line-clamp-3">{description || 'No overview yet'}</p>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-2">
                        Readiness {checklist.ready}/{checklist.total}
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
                      <Field label="Publish status">
                        <PremiumSelect value={status} onChange={setStatus} options={STATUSES.map((s) => ({ value: s, label: s }))} />
                      </Field>
                      <Field label="Priority">
                        <PremiumSelect value={priority} onChange={setPriority} options={PRIORITIES.map((p) => ({ value: p, label: p }))} />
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
                        {saving ? 'Saving…' : editingId ? 'Update job' : status === 'Draft' ? 'Save draft to ATS' : 'Publish job'}
                      </motion.button>
                      {!editingId && status !== 'Draft' && (
                        <button
                          type="button"
                          onClick={() => void publish('Draft')}
                          disabled={saving}
                          className="w-full h-[46px] rounded-xl border border-stone-200 text-stone-700 text-sm font-semibold hover:bg-stone-50"
                        >
                          Save as draft instead
                        </button>
                      )}
                      <Link
                        href="/dashboard/premium/jobboards"
                        className="w-full h-[46px] rounded-xl border border-stone-200 text-stone-700 text-sm font-semibold hover:bg-stone-50 inline-flex items-center justify-center gap-2"
                      >
                        <ExternalLink className="w-4 h-4" /> Post to job boards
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
        <div className="xl:col-span-7 min-w-0 space-y-4">
          <div data-tour="jp-preview" className="xl:sticky xl:top-4 p-5 sm:p-6 rounded-2xl bg-white border border-stone-200/80 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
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

      {/* Library */}
      <div data-tour="jp-list" className="rounded-2xl bg-white border border-stone-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-stone-100 flex flex-col lg:flex-row lg:items-center gap-3">
          <h3 className="font-bold text-stone-900 flex items-center gap-2 flex-1">
            <ListChecks className="w-4 h-4 text-brand-600" />
            Role library ({filteredJobs.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={listQuery}
                onChange={(e) => setListQuery(e.target.value)}
                placeholder="Search roles…"
                className="pl-8 pr-3 h-[42px] rounded-xl border border-stone-200 text-sm w-44 caret-brand-600 focus:ring-2 focus:ring-brand-500/20 outline-none"
              />
            </div>
            <div className="w-36">
              <PremiumSelect
                value={listStatus}
                onChange={setListStatus}
                allowEmpty
                emptyLabel="All statuses"
                options={STATUSES.map((s) => ({ value: s, label: s }))}
                placeholder="Status"
              />
            </div>
            <Link href="/dashboard/jobs" className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1">
              Jobs CRM <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="p-12 text-center">
            <Briefcase className="w-10 h-10 text-stone-300 mx-auto mb-3" />
            <p className="text-stone-700 font-medium">{jobs.length ? 'No roles match filters' : 'No jobs yet'}</p>
            <p className="text-sm text-stone-500 mt-1">Complete the 4 steps above and publish</p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {filteredJobs.map((job) => (
              <div key={job.id} className="p-4 hover:bg-stone-50/80 transition-colors flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 flex-wrap">
                    <h4 className="font-semibold text-stone-900">{job.title}</h4>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        job.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : job.status === 'Draft'
                            ? 'bg-stone-100 text-stone-600'
                            : job.status === 'Paused'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {job.status}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 mt-1 flex flex-wrap gap-x-2">
                    <span>{job.department}</span>
                    <span>·</span>
                    <span>{job.location}</span>
                    <span>·</span>
                    <span>{job.applications} applicants</span>
                    <span>·</span>
                    <span>{job.views} views</span>
                    <span>·</span>
                    <span>{new Date(job.postedAt).toLocaleDateString()}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => void loadForEdit(job)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-200 hover:bg-white inline-flex items-center gap-1">
                    <Pencil className="w-3 h-3" /> Edit
                  </button>
                  <button type="button" onClick={() => void duplicateJob(job)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-200 hover:bg-white inline-flex items-center gap-1">
                    <Copy className="w-3 h-3" /> Duplicate
                  </button>
                  <button type="button" onClick={() => void toggleStatus(job)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-200 hover:bg-white inline-flex items-center gap-1">
                    {job.status === 'Active' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {job.status === 'Active' ? 'Pause' : 'Activate'}
                  </button>
                  <button type="button" onClick={() => void copyLink(job.id)} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-200 hover:bg-white inline-flex items-center gap-1">
                    <Link2 className="w-3 h-3" /> Link
                  </button>
                  <Link href={`/careers/${job.id}`} target="_blank" className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-200 hover:bg-white inline-flex items-center gap-1">
                    <Globe className="w-3 h-3" /> Public
                  </Link>
                  <Link href={`/dashboard/jobs/${job.id}`} className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-stone-200 hover:bg-white inline-flex items-center gap-1">
                    <Eye className="w-3 h-3" /> ATS
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm({ open: true, jobId: job.id, jobTitle: job.title })}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-red-100 text-red-600 hover:bg-red-50 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!deleteConfirm?.open}
        title="Delete job?"
        description={`Permanently remove “${deleteConfirm?.jobTitle || ''}”? This cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={() => {
          if (deleteConfirm?.jobId) void deleteJob(deleteConfirm.jobId);
          setDeleteConfirm(null);
        }}
        onClose={() => setDeleteConfirm(null)}
      />
    </motion.div>
  );
}
