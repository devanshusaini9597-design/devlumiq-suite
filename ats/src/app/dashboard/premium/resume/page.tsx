/**
 * Resume Parser — enterprise composer: upload → edit → live profile preview → save.
 */
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload, FileText, Sparkles, User, Mail, Phone, Briefcase,
  GraduationCap, CheckCircle, X, Download, AlertTriangle, Plus,
  MapPin, Linkedin, Github, Globe, Award, Clock, Building2, Calendar,
  ChevronDown, ChevronUp, Eye, Link2, KeyRound,
} from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/ui/Toast';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import PremiumSelect from '@/components/ui/PremiumSelect';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';
import PageShell from '@/components/ui/PageShell';

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'Resume Parser',
    body: 'Upload a resume, review extracted fields on the left, and watch the live candidate profile update on the right — then save into your pipeline.',
  },
  {
    id: 'upload',
    title: 'Upload',
    body: 'Drop PDF, DOCX, DOC, or TXT (max 5 MB). Parsing runs on the server with AI when enabled.',
    target: '[data-tour="resume-upload"]',
  },
  {
    id: 'review',
    title: 'Review & edit',
    body: 'Fix any field, add skills, attach an open job. Changes refresh the live preview instantly.',
    target: '[data-tour="resume-review"]',
  },
  {
    id: 'preview',
    title: 'Live profile preview',
    body: 'This is how the candidate card looks before you commit. Confidence score shows extraction quality.',
    target: '[data-tour="resume-preview"]',
  },
  {
    id: 'save',
    title: 'Save to pipeline',
    body: 'Creates a real candidate record (optional job attach). Export JSON or open the profile after save.',
    target: '[data-tour="resume-save"]',
  },
];

interface WorkItem {
  title: string;
  company: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}
interface EduItem {
  degree: string;
  institution: string;
  year: string;
  gpa: string;
}
interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  currentTitle: string;
  skills: string[];
  experienceYears: number | null;
  workExperience: WorkItem[];
  education: EduItem[];
  certifications: string[];
  languages: string[];
  summary: string;
  _confidence: number;
  _meta?: {
    parseMethod: string;
    textLength: number;
    fileName: string;
    fileSize: number;
    warning?: string;
    aiUsed?: boolean;
    aiReady?: boolean;
    extractMethod?: string;
  };
}

type JobOption = { id: string; title: string; department: string; status: string };
type RecentSave = { id: string; name: string; title: string; at: string };

const RECENT_KEY = 'ats-resume-recent-saves';
const DRAFT_KEY = 'ats-resume-parser-draft-v1';

function confidenceMeta(n: number) {
  if (n >= 70) return { label: `High confidence · ${n}%`, cls: 'bg-emerald-50 text-emerald-800 border-emerald-200', Icon: CheckCircle };
  if (n >= 40) return { label: `Review recommended · ${n}%`, cls: 'bg-amber-50 text-amber-800 border-amber-200', Icon: AlertTriangle };
  return { label: `Low quality · ${n}%`, cls: 'bg-red-50 text-red-800 border-red-200', Icon: AlertTriangle };
}

function fmtBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function normalizeParsed(raw: Record<string, unknown>): ParsedResume {
  const years =
    typeof raw.experienceYears === 'number'
      ? raw.experienceYears
      : typeof raw.experience === 'number'
        ? raw.experience
        : null;
  return {
    name: String(raw.name || ''),
    email: String(raw.email || ''),
    phone: String(raw.phone || ''),
    location: String(raw.location || ''),
    linkedin: String(raw.linkedin || raw.linkedInUrl || ''),
    github: String(raw.github || raw.githubUrl || ''),
    portfolio: String(raw.portfolio || raw.portfolioUrl || ''),
    currentTitle: String(raw.currentTitle || ''),
    skills: Array.isArray(raw.skills) ? raw.skills.map(String) : [],
    experienceYears: years,
    workExperience: Array.isArray(raw.workExperience) ? (raw.workExperience as WorkItem[]) : [],
    education: Array.isArray(raw.education) ? (raw.education as EduItem[]) : [],
    certifications: Array.isArray(raw.certifications) ? raw.certifications.map(String) : [],
    languages: Array.isArray(raw.languages) ? raw.languages.map(String) : [],
    summary: String(raw.summary || ''),
    _confidence: typeof raw._confidence === 'number' ? raw._confidence : 0,
    _meta: raw._meta as ParsedResume['_meta'],
  };
}

function Field({ label, icon: Icon, children }: { label: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-1.5">
        <Icon className="w-3.5 h-3.5 text-brand-500" />
        {label}
      </label>
      {children}
    </div>
  );
}

function WorkSection({
  items,
  onChange,
}: {
  items: WorkItem[];
  onChange?: (next: WorkItem[]) => void;
}) {
  const [open, setOpen] = useState(true);
  if (!items.length && !onChange) return null;
  const editable = !!onChange;
  return (
    <div className="rounded-xl border border-stone-200 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 bg-stone-50 hover:bg-stone-100 transition-colors"
      >
        <span className="flex items-center gap-2 font-semibold text-stone-800 text-sm">
          <Building2 className="w-4 h-4 text-brand-500" /> Work Experience ({items.length})
        </span>
        <div className="flex items-center gap-2">
          {editable && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange?.([
                  ...items,
                  { title: '', company: '', startDate: '', endDate: '', current: false, description: '' },
                ]);
                setOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.stopPropagation();
                  onChange?.([
                    ...items,
                    { title: '', company: '', startDate: '', endDate: '', current: false, description: '' },
                  ]);
                }
              }}
              className="text-[11px] font-semibold text-brand-700 hover:text-brand-800 px-2 py-1 rounded-lg hover:bg-brand-50"
            >
              + Add
            </span>
          )}
          {open ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="divide-y divide-stone-100">
              {items.map((w, i) => (
                <div key={i} className="px-4 py-3 space-y-2">
                  {editable ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          value={w.title}
                          onChange={(e) => {
                            const next = [...items];
                            next[i] = { ...w, title: e.target.value };
                            onChange?.(next);
                          }}
                          className="w-full px-3 py-2 border border-stone-200 rounded-lg text-sm"
                          placeholder="Title"
                        />
                        <input
                          value={w.company}
                          onChange={(e) => {
                            const next = [...items];
                            next[i] = { ...w, company: e.target.value };
                            onChange?.(next);
                          }}
                          className="w-full px-3 py-2 border border-stone-200 rounded-lg text-sm"
                          placeholder="Company"
                        />
                        <input
                          value={w.startDate}
                          onChange={(e) => {
                            const next = [...items];
                            next[i] = { ...w, startDate: e.target.value };
                            onChange?.(next);
                          }}
                          className="w-full px-3 py-2 border border-stone-200 rounded-lg text-sm"
                          placeholder="Start"
                        />
                        <input
                          value={w.endDate}
                          onChange={(e) => {
                            const next = [...items];
                            next[i] = { ...w, endDate: e.target.value };
                            onChange?.(next);
                          }}
                          className="w-full px-3 py-2 border border-stone-200 rounded-lg text-sm"
                          placeholder="End / Present"
                        />
                      </div>
                      <textarea
                        value={w.description}
                        onChange={(e) => {
                          const next = [...items];
                          next[i] = { ...w, description: e.target.value };
                          onChange?.(next);
                        }}
                        rows={2}
                        className="w-full px-3 py-2 border border-stone-200 rounded-lg text-xs resize-none"
                        placeholder="Highlights…"
                      />
                      <button
                        type="button"
                        onClick={() => onChange?.(items.filter((_, j) => j !== i))}
                        className="text-[11px] font-semibold text-red-600 hover:text-red-700"
                      >
                        Remove role
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-stone-900 text-sm">{w.title || '—'}</p>
                          <p className="text-xs text-stone-500">{w.company || '—'}</p>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-stone-400 whitespace-nowrap">
                          <Calendar className="w-3 h-3" />
                          {w.startDate} – {w.endDate}
                          {w.current && (
                            <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-medium">Current</span>
                          )}
                        </div>
                      </div>
                      {w.description && <p className="mt-1 text-xs text-stone-500 line-clamp-2">{w.description}</p>}
                    </>
                  )}
                </div>
              ))}
              {!items.length && (
                <p className="px-4 py-3 text-xs text-stone-400 italic">No roles extracted — add manually</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EduSection({
  items,
  onChange,
}: {
  items: EduItem[];
  onChange?: (next: EduItem[]) => void;
}) {
  if (!items.length && !onChange) return null;
  return (
    <div className="rounded-xl border border-stone-200 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-stone-50">
        <div className="flex items-center gap-2 font-semibold text-stone-800 text-sm">
          <GraduationCap className="w-4 h-4 text-brand-500" /> Education
        </div>
        {onChange && (
          <button
            type="button"
            onClick={() =>
              onChange([
                ...items,
                { degree: '', institution: '', year: '', gpa: '' },
              ])
            }
            className="text-[11px] font-semibold text-brand-700 hover:text-brand-800"
          >
            + Add
          </button>
        )}
      </div>
      <div className="divide-y divide-stone-100">
        {items.map((e, i) => (
          <div key={i} className="px-4 py-3 space-y-2">
            {onChange ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    value={e.degree}
                    onChange={(ev) => {
                      const next = [...items];
                      next[i] = { ...e, degree: ev.target.value };
                      onChange(next);
                    }}
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg text-sm"
                    placeholder="Degree"
                  />
                  <input
                    value={e.institution}
                    onChange={(ev) => {
                      const next = [...items];
                      next[i] = { ...e, institution: ev.target.value };
                      onChange(next);
                    }}
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg text-sm"
                    placeholder="Institution"
                  />
                  <input
                    value={e.year}
                    onChange={(ev) => {
                      const next = [...items];
                      next[i] = { ...e, year: ev.target.value };
                      onChange(next);
                    }}
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg text-sm"
                    placeholder="Year"
                  />
                  <input
                    value={e.gpa}
                    onChange={(ev) => {
                      const next = [...items];
                      next[i] = { ...e, gpa: ev.target.value };
                      onChange(next);
                    }}
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg text-sm"
                    placeholder="GPA"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((_, j) => j !== i))}
                  className="text-[11px] font-semibold text-red-600"
                >
                  Remove
                </button>
              </>
            ) : (
              <>
                <p className="font-semibold text-stone-900 text-sm">{e.degree || '—'}</p>
                <p className="text-xs text-stone-500">{e.institution}</p>
                {(e.year || e.gpa) && (
                  <p className="text-xs text-stone-400 mt-0.5">
                    {e.year}
                    {e.year && e.gpa ? ' · ' : ''}
                    {e.gpa ? `GPA ${e.gpa}` : ''}
                  </p>
                )}
              </>
            )}
          </div>
        ))}
        {!items.length && (
          <p className="px-4 py-3 text-xs text-stone-400 italic">No education extracted — add manually</p>
        )}
      </div>
    </div>
  );
}

export default function ResumeParserPage() {
  const toast = useToast();
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [result, setResult] = useState<ParsedResume | null>(null);
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [draftBanner, setDraftBanner] = useState(false);
  const [confirm, setConfirm] = useState<
    null | 'save' | 'draft' | 'replace' | 'reset' | 'update'
  >(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [existingId, setExistingId] = useState<string | null>(null);
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [jobId, setJobId] = useState('');
  const [recent, setRecent] = useState<RecentSave[]>([]);
  const [aiStatus, setAiStatus] = useState<{
    enabled: boolean;
    model: string | null;
    sourceLabel: string | null;
    message: string;
  } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (raw) setRecent(JSON.parse(raw) as RecentSave[]);
    } catch { /* ignore */ }
    try {
      if (localStorage.getItem(DRAFT_KEY)) setDraftBanner(true);
    } catch { /* ignore */ }
    void (async () => {
      try {
        const res = await fetch('/api/ai/status', { credentials: 'include' });
        if (res.ok) {
          const s = await res.json();
          setAiStatus({
            enabled: !!s.enabled,
            model: s.model || null,
            sourceLabel: s.sourceLabel || null,
            message: String(s.message || ''),
          });
        }
      } catch { /* ignore */ }
    })();
    void (async () => {
      try {
        const res = await fetch('/api/jobs', { credentials: 'include' });
        const data = await res.json();
        const open = ((data.jobs || []) as JobOption[]).filter(
          (j) => !j.status || j.status === 'Active' || j.status === 'OPEN',
        );
        setJobs(open.length ? open : data.jobs || []);
      } catch { /* ignore */ }
    })();
  }, []);

  const parseFile = useCallback(
    async (selected: File) => {
      setFile(selected);
      setResult(null);
      setSavedId(null);
      setParsing(true);
      try {
        const fd = new FormData();
        fd.append('file', selected);
        const res = await fetch('/api/resume-parse', { method: 'POST', body: fd, credentials: 'include' });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `Parse failed (${res.status})`);
        }
        const raw = await res.json();
        const data = normalizeParsed(raw);
        setResult(data);
        const warn = typeof raw?._meta?.warning === 'string' ? raw._meta.warning : '';
        if (data._confidence >= 70) toast.success('Resume parsed', 'Review the live preview, then save.');
        else if (data._confidence >= 40) toast.info('Partial extraction', warn || 'Edit fields before saving.');
        else toast.warning('Low-quality extraction', warn || 'Prefer a text PDF or DOCX — scanned images cannot be read accurately.');
      } catch (err: unknown) {
        toast.error('Parse failed', err instanceof Error ? err.message : 'Try a different file.');
      } finally {
        setParsing(false);
      }
    },
    [toast],
  );

  const requestParse = (f: File) => {
    if (result) {
      setPendingFile(f);
      setConfirm('replace');
      return;
    }
    void parseFile(f);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) requestParse(f);
    e.target.value = '';
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const f = e.dataTransfer.files?.[0];
      if (f) requestParse(f);
    },
    [parseFile, result],
  );

  const restoreDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { result: ParsedResume; jobId?: string };
      if (parsed?.result) {
        setResult(normalizeParsed(parsed.result as unknown as Record<string, unknown>));
        if (parsed.jobId) setJobId(parsed.jobId);
        toast.success('Draft restored', 'Review fields, then save to the pipeline or keep editing.');
      }
    } catch {
      toast.error('Could not restore draft');
    }
    setDraftBanner(false);
  };

  const discardDraft = () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    setDraftBanner(false);
  };

  const set = <K extends keyof ParsedResume>(key: K, value: ParsedResume[K]) => {
    if (result) setResult({ ...result, [key]: value });
  };

  const addSkill = () => {
    const s = newSkill.trim();
    if (!s || !result || result.skills.includes(s)) return;
    set('skills', [...result.skills, s]);
    setNewSkill('');
  };

  const pushRecent = (entry: RecentSave) => {
    setRecent((prev) => {
      const next = [entry, ...prev.filter((r) => r.id !== entry.id)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch { /* ignore */ }
      return next;
    });
  };

  const candidatePayload = (r: ParsedResume) => ({
    name: r.name.trim(),
    email: r.email.trim().toLowerCase(),
    phone: r.phone || undefined,
    location: r.location || undefined,
    currentTitle: r.currentTitle || undefined,
    currentCompany: r.workExperience.find((w) => w.company)?.company || undefined,
    linkedInUrl: r.linkedin || undefined,
    githubUrl: r.github || undefined,
    portfolioUrl: r.portfolio || undefined,
    skills: r.skills,
    experience:
      r.experienceYears == null || !Number.isFinite(Number(r.experienceYears))
        ? undefined
        : Math.round(Number(r.experienceYears)),
    summary: r.summary || undefined,
    resumeText: [
      r.summary,
      r.workExperience
        .map((w) => `${w.title} @ ${w.company} (${w.startDate}–${w.endDate})\n${w.description}`)
        .join('\n\n'),
      r.education.map((e) => `${e.degree} — ${e.institution} ${e.year}`).join('\n'),
    ]
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 20000),
    resumeParsed: {
      name: r.name,
      email: r.email,
      phone: r.phone,
      location: r.location,
      linkedin: r.linkedin,
      github: r.github,
      portfolio: r.portfolio,
      currentTitle: r.currentTitle,
      summary: r.summary,
      skills: r.skills,
      experienceYears: r.experienceYears,
      workExperience: r.workExperience,
      education: r.education,
      certifications: r.certifications,
      languages: r.languages,
      _confidence: r._confidence,
      _meta: r._meta,
    },
    source: 'Resume Parser',
    tags: [
      ...r.certifications.slice(0, 5),
      ...(r._meta?.parseMethod ? [`parsed:${r._meta.parseMethod}`] : []),
    ].slice(0, 8),
    jobId: jobId || undefined,
  });

  const persistDraft = () => {
    if (!result) return;
    setSavingDraft(true);
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ result, jobId, savedAt: new Date().toISOString() }),
      );
      toast.success('Draft saved', 'This resume stays on this device until you save to the pipeline.');
    } catch {
      toast.error('Could not save draft', 'Browser storage is blocked or full.');
    } finally {
      setSavingDraft(false);
      setConfirm(null);
    }
  };

  const save = async (updateId?: string) => {
    if (!result) return;
    if (!result.name.trim() || !result.email.trim()) {
      toast.error('Name and email are required');
      return;
    }
    setSaving(true);
    try {
      const payload = candidatePayload(result);
      const res = await fetch(updateId ? `/api/candidates/${updateId}` : '/api/candidates', {
        method: updateId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const errBody = await res.json().catch(() => ({}));
      if (res.status === 409 && errBody?.existingId && !updateId) {
        setExistingId(errBody.existingId);
        setConfirm('update');
        return;
      }
      if (!res.ok) {
        throw new Error(errBody.error || 'Save failed');
      }
      const created = errBody;
      const id = created?.id || created?.candidate?.id || updateId;
      if (id) {
        setSavedId(id);
        pushRecent({
          id,
          name: result.name.trim(),
          title: result.currentTitle || 'Candidate',
          at: new Date().toISOString(),
        });
      }
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
      setDraftBanner(false);
      toast.success(
        updateId ? 'Candidate updated' : 'Candidate saved',
        `${result.name} ${updateId ? 'was updated in' : 'added to'} your pipeline.`,
      );
    } catch (err: unknown) {
      toast.error('Save failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  };

  const exportJSON = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(result.name || 'resume').replace(/\s+/g, '_')}_parsed.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('JSON exported');
  };

  const inputCls =
    'w-full px-3.5 py-2.5 border border-stone-200 rounded-xl text-sm text-stone-900 caret-brand-600 focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none transition-all bg-white';
  const conf = result ? confidenceMeta(result._confidence) : null;

  const jobOptions = useMemo(
    () =>
      jobs.map((j) => ({
        value: j.id,
        label: j.title,
        description: j.department || j.status,
      })),
    [jobs],
  );

  const initials = (result?.name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?';

  return (
    <PageShell>
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 w-full min-w-0">
      <PageTour steps={TOUR_STEPS} storageKey="ats-resume-tour-seen-v4" />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
        <div className="p-3 rounded-2xl bg-gradient-to-br from-brand-500 to-teal-600 shadow-lg shadow-brand-500/20 flex-shrink-0">
          <Upload className="w-6 h-6 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">Resume Parser</h1>
          <p className="text-sm text-stone-500">
            Enterprise extraction · hybrid AI + rules · live profile preview · pipeline save
          </p>
        </div>
        {savedId && (
          <Link
            href={`/dashboard/candidates/${savedId}`}
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex-shrink-0"
          >
            Open saved candidate →
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'Confidence',
            value: result ? `${result._confidence}%` : '—',
            icon: Sparkles,
          },
          {
            label: 'Skills found',
            value: result ? String(result.skills.length) : '0',
            icon: Briefcase,
          },
          {
            label: 'Roles / edu',
            value: result
              ? `${result.workExperience.length} / ${result.education.length}`
              : '0 / 0',
            icon: Building2,
          },
          {
            label: 'Parse mode',
            value: result?._meta?.aiUsed
              ? 'AI + rules'
              : result?._meta?.parseMethod && result._meta.parseMethod !== 'none'
                ? 'Rules'
                : aiStatus?.enabled
                  ? 'AI ready'
                  : 'Rules',
            icon: FileText,
          },
        ].map((k) => (
          <div key={k.label} className="p-3.5 rounded-2xl bg-white border border-stone-200/80 shadow-sm min-w-0">
            <k.icon className="w-4 h-4 text-brand-600 mb-2" />
            <p className="text-xl font-bold text-stone-900 truncate">{k.value}</p>
            <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide">{k.label}</p>
          </div>
        ))}
      </div>

      {draftBanner && !result && (
        <div className="rounded-2xl border border-brand-200 bg-brand-50/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-stone-900">Unsaved resume draft found</p>
            <p className="text-xs text-stone-600 mt-0.5">Restore the last parsed resume, or discard it and start over.</p>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <button type="button" onClick={restoreDraft} className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-brand-600 text-white">
              Restore draft
            </button>
            <button type="button" onClick={discardDraft} className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-stone-200 bg-white text-stone-700">
              Discard
            </button>
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-white border border-stone-200/80 shadow-sm p-3 sm:p-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {[
            { id: 0, label: 'Upload', hint: 'PDF / DOCX / TXT', done: !!file || !!result },
            { id: 1, label: 'Extract', hint: 'AI + rules hybrid', done: !!result },
            { id: 2, label: 'Review', hint: 'Edit & attach job', done: !!(result?.name && result?.email) },
            { id: 3, label: 'Save', hint: 'Pipeline record', done: !!savedId },
          ].map((s) => (
            <div
              key={s.id}
              className={`rounded-xl border px-3 py-3 min-w-0 ${
                s.done
                  ? 'border-emerald-200 bg-emerald-50/50'
                  : result && s.id === 2
                    ? 'border-brand-300 bg-brand-50/80 ring-1 ring-brand-200'
                    : !result && s.id === 0
                      ? 'border-brand-300 bg-brand-50/80 ring-1 ring-brand-200'
                      : 'border-stone-200 bg-stone-50/50'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center flex-shrink-0 ${
                    s.done ? 'bg-emerald-600 text-white' : 'bg-white text-stone-500 border border-stone-200'
                  }`}
                >
                  {s.done ? <CheckCircle className="w-3.5 h-3.5" /> : s.id + 1}
                </span>
                <span className="text-sm font-bold text-stone-900 truncate">{s.label}</span>
              </div>
              <p className="text-[11px] text-stone-500 pl-8 truncate">{s.hint}</p>
            </div>
          ))}
        </div>
      </div>

      <div
        className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 ${
          aiStatus?.enabled
            ? 'border-emerald-200 bg-emerald-50/70'
            : 'border-amber-200 bg-amber-50/80'
        }`}
      >
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
          aiStatus?.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
        }`}>
          {aiStatus?.enabled ? <Sparkles className="w-5 h-5" /> : <KeyRound className="w-5 h-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-stone-900">
            {aiStatus?.enabled
              ? `AI parser on · ${aiStatus.model || 'OpenAI'}`
              : 'Rules-only parser'}
          </p>
          <p className="text-xs text-stone-600 mt-0.5">
            {aiStatus?.enabled
              ? `Using ${aiStatus.sourceLabel || 'BYOK'}. Designed PDFs are sent to the model when local text is thin.`
              : 'Add an OpenAI key under Settings → API Keys (BYOK) for higher accuracy on designed and scanned resumes.'}
          </p>
        </div>
        <Link
          href="/dashboard/settings/api-keys"
          className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl text-xs font-semibold border border-stone-200 bg-white text-stone-700 hover:border-brand-300 flex-shrink-0"
        >
          {aiStatus?.enabled ? 'Manage key' : 'Add OpenAI key'}
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch min-w-0 lg:h-[min(80vh,840px)]">
        {/* Left: upload + editor */}
        <div className="min-w-0 flex flex-col h-full min-h-[520px] lg:min-h-0">
          {!result && (
            <div
              data-tour="resume-upload"
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              className="p-8 rounded-2xl border-2 border-dashed border-stone-300 bg-white text-center hover:border-brand-400 hover:bg-brand-50/30 transition-colors shadow-sm flex-1 flex flex-col items-center justify-center min-h-0"
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center mx-auto mb-4">
                {parsing ? (
                  <div className="w-7 h-7 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <FileText className="w-7 h-7 text-brand-600" />
                )}
              </div>
              <h3 className="text-lg font-semibold text-stone-900 mb-2">
                {parsing ? 'Analysing resume…' : 'Upload resume'}
              </h3>
              <p className="text-stone-500 text-sm mb-6 max-w-sm mx-auto">
                {parsing
                  ? 'Extracting contact, skills, experience, education, and more'
                  : 'PDF, DOCX, DOC, or TXT — up to 5 MB. Drag & drop or browse.'}
              </p>
              {!parsing && (
                <label className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-brand-600 to-teal-600 text-white rounded-xl font-semibold cursor-pointer hover:from-brand-700 hover:to-teal-700 transition-colors shadow-lg shadow-brand-500/20">
                  <Upload className="w-5 h-5" />
                  Choose file
                  <input type="file" accept=".pdf,.docx,.doc,.txt" className="hidden" onChange={handleFileInput} />
                </label>
              )}
              {file && !parsing && (
                <p className="mt-3 text-xs text-stone-400">
                  {file.name} · {fmtBytes(file.size)}
                </p>
              )}
            </div>
          )}

          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                data-tour="resume-review"
                className="rounded-2xl bg-white border border-stone-200/80 shadow-sm h-full flex flex-col min-h-0 overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 min-h-[60px] px-5 py-3 border-b border-stone-100 flex-shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-100 to-teal-100 flex items-center justify-center flex-shrink-0">
                      <Sparkles className="w-5 h-5 text-brand-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-stone-900 text-sm">Extracted data</p>
                      <p className="text-xs text-stone-400 truncate">
                        {file?.name} · {result._meta?.parseMethod || 'parser'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      setFile(null);
                      setSavedId(null);
                    }}
                    className="p-2 hover:bg-stone-100 rounded-lg text-stone-400 hover:text-red-500 transition-colors"
                    aria-label="Clear"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-4 min-h-0">
                {conf && (
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${conf.cls}`}>
                    <conf.Icon className="w-3.5 h-3.5" />
                    {conf.label}
                  </div>
                )}

                {(result._meta as { warning?: string } | undefined)?.warning && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{(result._meta as { warning?: string }).warning}</span>
                  </div>
                )}

                {!result.name.trim() && (
                  <div className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-600">
                    Name was not found in the file — enter it manually before saving. Prefer a text PDF or DOCX for best accuracy.
                  </div>
                )}

                <Field label="Attach to open job (optional)" icon={Link2}>
                  <PremiumSelect
                    value={jobId}
                    onChange={setJobId}
                    options={jobOptions}
                    allowEmpty
                    emptyLabel="No job — pool only"
                    placeholder="Select job…"
                  />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Full name" icon={User}>
                    <input value={result.name} onChange={(e) => set('name', e.target.value)} className={inputCls} placeholder="Candidate name" />
                  </Field>
                  <Field label="Current title" icon={Briefcase}>
                    <input value={result.currentTitle} onChange={(e) => set('currentTitle', e.target.value)} className={inputCls} placeholder="e.g. Senior Engineer" />
                  </Field>
                  <Field label="Email" icon={Mail}>
                    <input type="email" value={result.email} onChange={(e) => set('email', e.target.value)} className={inputCls} placeholder="email@example.com" />
                  </Field>
                  <Field label="Phone" icon={Phone}>
                    <input type="tel" value={result.phone} onChange={(e) => set('phone', e.target.value)} className={inputCls} placeholder="+1 …" />
                  </Field>
                  <Field label="Location" icon={MapPin}>
                    <input value={result.location} onChange={(e) => set('location', e.target.value)} className={inputCls} placeholder="City, Country" />
                  </Field>
                  <Field label="Experience (years)" icon={Clock}>
                    <input
                      type="number"
                      value={result.experienceYears ?? ''}
                      onChange={(e) => set('experienceYears', e.target.value ? Number(e.target.value) : null)}
                      className={inputCls}
                      placeholder="e.g. 5"
                      min={0}
                      max={50}
                    />
                  </Field>
                  <Field label="LinkedIn" icon={Linkedin}>
                    <input value={result.linkedin} onChange={(e) => set('linkedin', e.target.value)} className={inputCls} placeholder="https://linkedin.com/in/…" />
                  </Field>
                  <Field label="GitHub" icon={Github}>
                    <input value={result.github} onChange={(e) => set('github', e.target.value)} className={inputCls} placeholder="https://github.com/…" />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Portfolio" icon={Globe}>
                      <input value={result.portfolio} onChange={(e) => set('portfolio', e.target.value)} className={inputCls} placeholder="https://…" />
                    </Field>
                  </div>
                </div>

                <Field label="Skills" icon={Briefcase}>
                  <div className="flex flex-wrap gap-1.5 mb-2 min-h-[28px]">
                    {result.skills.map((s, i) => (
                      <span
                        key={`${s}-${i}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-brand-50 text-brand-700 rounded-lg text-xs font-medium border border-brand-200"
                      >
                        {s}
                        <button
                          type="button"
                          onClick={() => set('skills', result.skills.filter((_, j) => j !== i))}
                          className="hover:text-red-500"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    {!result.skills.length && (
                      <span className="text-xs text-stone-400 italic">No skills detected — add manually</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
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
                      className="px-3 py-2.5 bg-brand-600 text-white rounded-xl hover:bg-brand-700"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </Field>

                <WorkSection
                  items={result.workExperience}
                  onChange={(next) => set('workExperience', next)}
                />
                <EduSection
                  items={result.education}
                  onChange={(next) => set('education', next)}
                />

                {(result.certifications.length > 0 || result.languages.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {result.certifications.length > 0 && (
                      <div className="p-3 rounded-xl border border-stone-200 bg-stone-50">
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-500 uppercase mb-2">
                          <Award className="w-3.5 h-3.5 text-brand-500" /> Certifications
                        </p>
                        <ul className="space-y-1">
                          {result.certifications.map((c, i) => (
                            <li key={i} className="text-xs text-stone-700 flex items-start gap-1">
                              <CheckCircle className="w-3 h-3 text-emerald-500 mt-0.5 shrink-0" />
                              {c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {result.languages.length > 0 && (
                      <div className="p-3 rounded-xl border border-stone-200 bg-stone-50">
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-500 uppercase mb-2">
                          <Globe className="w-3.5 h-3.5 text-brand-500" /> Languages
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {result.languages.map((l, i) => (
                            <span
                              key={i}
                              className="px-2 py-1 bg-brand-50 text-brand-700 rounded-lg text-xs font-medium border border-brand-100"
                            >
                              {l}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <Field label="Professional summary" icon={FileText}>
                  <textarea
                    value={result.summary}
                    onChange={(e) => set('summary', e.target.value)}
                    rows={4}
                    className={`${inputCls} resize-none`}
                    placeholder="Professional summary…"
                  />
                </Field>

                <div data-tour="resume-save" className="flex flex-wrap gap-2 pt-1">
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setConfirm('save')}
                    disabled={saving}
                    className="flex-1 min-w-[140px] py-3 bg-gradient-to-r from-brand-600 to-teal-600 text-white rounded-xl font-semibold hover:from-brand-700 hover:to-teal-700 flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-brand-500/20"
                  >
                    <CheckCircle className="w-4 h-4" />
                    {saving ? 'Saving…' : 'Save to pipeline'}
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setConfirm('draft')}
                    disabled={savingDraft}
                    className="px-4 py-3 border border-stone-200 text-stone-700 rounded-xl font-semibold hover:bg-stone-50 flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    {savingDraft ? 'Saving…' : 'Save draft'}
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={exportJSON}
                    className="px-4 py-3 border border-stone-200 text-stone-700 rounded-xl font-semibold hover:bg-stone-50 flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" /> JSON
                  </motion.button>
                  <button
                    type="button"
                    onClick={() => setConfirm('reset')}
                    className="px-4 py-3 border border-stone-200 text-stone-700 rounded-xl font-semibold hover:bg-stone-50 flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" /> New
                  </button>
                  {savedId && (
                    <Link
                      href={`/dashboard/candidates/${savedId}`}
                      className="px-4 py-3 rounded-xl bg-brand-50 border border-brand-100 text-brand-700 text-sm font-semibold hover:bg-brand-100 inline-flex items-center"
                    >
                      Open profile →
                    </Link>
                  )}
                </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: live preview */}
        <div className="min-w-0 h-full min-h-[520px] lg:min-h-0">
          <div
            data-tour="resume-preview"
            className="rounded-2xl bg-white border border-stone-200/80 shadow-sm h-full flex flex-col min-h-0 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 min-h-[60px] px-5 py-3 border-b border-stone-100 flex-shrink-0">
              <h3 className="font-bold text-stone-900 flex items-center gap-2 text-sm">
                <Eye className="w-4 h-4 text-brand-600" />
                Live candidate preview
              </h3>
              <span className="text-[11px] font-medium text-stone-400">Updates as you edit</span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 min-h-0">
            {!result ? (
              <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 p-10 text-center">
                <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center mx-auto mb-3">
                  <User className="w-6 h-6 text-brand-500" />
                </div>
                <p className="text-sm font-semibold text-stone-700">Upload a resume to preview</p>
                <p className="text-xs text-stone-500 mt-1 max-w-xs mx-auto">
                  Contact, skills, experience, and summary appear here in real time before you save.
                </p>
                <ol className="mt-6 text-left max-w-sm mx-auto space-y-2 text-xs text-stone-600">
                  {[
                    'Upload PDF / DOCX / TXT',
                    'Review & correct fields',
                    'Optionally attach an open job',
                    'Save to Candidates pipeline',
                  ].map((step, i) => (
                    <li key={step} className="flex gap-2">
                      <span className="w-5 h-5 rounded-md bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-[10px] flex-shrink-0">
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-500 to-teal-600 text-white flex items-center justify-center text-lg font-bold shadow-md shadow-brand-500/25 flex-shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-bold text-stone-900 tracking-tight truncate">
                      {result.name || 'Unnamed candidate'}
                    </h2>
                    <p className="text-sm text-stone-600 truncate">{result.currentTitle || 'Title not set'}</p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs text-stone-500">
                      {result.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {result.location}
                        </span>
                      )}
                      {result.experienceYears != null && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {result.experienceYears}+ yrs
                        </span>
                      )}
                      {jobId && (
                        <span className="inline-flex items-center gap-1 text-brand-700 font-medium">
                          <Briefcase className="w-3 h-3" />
                          {jobs.find((j) => j.id === jobId)?.title || 'Attached job'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  {result.email && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-50 border border-stone-200 text-stone-700">
                      <Mail className="w-3 h-3 text-brand-500" />
                      {result.email}
                    </span>
                  )}
                  {result.phone && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-50 border border-stone-200 text-stone-700">
                      <Phone className="w-3 h-3 text-brand-500" />
                      {result.phone}
                    </span>
                  )}
                  {result.linkedin && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-50 border border-stone-200 text-stone-700 truncate max-w-[220px]">
                      <Linkedin className="w-3 h-3 text-brand-500" />
                      LinkedIn
                    </span>
                  )}
                </div>

                {result.summary && (
                  <div>
                    <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-1.5">Summary</p>
                    <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-wrap">{result.summary}</p>
                  </div>
                )}

                {result.skills.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-2">Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.skills.map((s, i) => (
                        <span
                          key={`${s}-${i}`}
                          className="px-2.5 py-1 rounded-lg text-xs font-medium bg-brand-50 text-brand-800 border border-brand-100"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {result.workExperience.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-2">Experience</p>
                    <div className="space-y-3">
                      {result.workExperience.slice(0, 4).map((w, i) => (
                        <div key={i} className="border-l-2 border-brand-200 pl-3">
                          <p className="text-sm font-semibold text-stone-900">{w.title || 'Role'}</p>
                          <p className="text-xs text-stone-500">
                            {w.company}
                            {(w.startDate || w.endDate) && ` · ${w.startDate} – ${w.endDate}`}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {result.education.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-2">Education</p>
                    <div className="space-y-2">
                      {result.education.map((e, i) => (
                        <div key={i}>
                          <p className="text-sm font-semibold text-stone-900">{e.degree || 'Degree'}</p>
                          <p className="text-xs text-stone-500">
                            {e.institution}
                            {e.year ? ` · ${e.year}` : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
            </div>
          </div>
        </div>
      </div>

      {recent.length > 0 && (
        <div className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-sm">
          <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wide mb-3">Recently saved</p>
          <ul className="space-y-2">
            {recent.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/dashboard/candidates/${r.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 hover:bg-brand-50/60 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 truncate">{r.name}</p>
                    <p className="text-xs text-stone-500 truncate">{r.title}</p>
                  </div>
                  <span className="text-[10px] text-stone-400 flex-shrink-0">
                    {new Date(r.at).toLocaleDateString()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <input
        ref={replaceInputRef}
        type="file"
        accept=".pdf,.docx,.doc,.txt"
        className="hidden"
        onChange={handleFileInput}
      />

      <ConfirmModal
        open={confirm === 'save'}
        title="Save to pipeline?"
        description="This creates a candidate in ATS from the extracted fields. You can still edit the profile after save."
        confirmLabel="Save candidate"
        cancelLabel="Cancel"
        variant="primary"
        loading={saving}
        onConfirm={() => void save()}
        onClose={() => setConfirm(null)}
      />
      <ConfirmModal
        open={confirm === 'draft'}
        title="Save draft on this device?"
        description="The parsed resume stays in this browser only. It is not added to the pipeline until you save."
        confirmLabel="Save draft"
        cancelLabel="Cancel"
        variant="neutral"
        loading={savingDraft}
        onConfirm={persistDraft}
        onClose={() => setConfirm(null)}
      />
      <ConfirmModal
        open={confirm === 'replace'}
        title="Replace this resume?"
        description="Uploading a new file clears the current extracted fields, edits, and preview. This cannot be undone."
        confirmLabel="Replace resume"
        cancelLabel="Keep current"
        variant="danger"
        onConfirm={() => {
          const next = pendingFile;
          setPendingFile(null);
          setConfirm(null);
          setSavedId(null);
          if (next) void parseFile(next);
        }}
        onClose={() => {
          setPendingFile(null);
          setConfirm(null);
        }}
      />
      <ConfirmModal
        open={confirm === 'reset'}
        title="Start a new resume?"
        description="Current extracted data will be cleared. Save a draft first if you want to keep this parse."
        confirmLabel="Clear & upload"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={() => {
          setResult(null);
          setFile(null);
          setSavedId(null);
          setConfirm(null);
          replaceInputRef.current?.click();
        }}
        onClose={() => setConfirm(null)}
      />
      <ConfirmModal
        open={confirm === 'update'}
        title="Candidate already exists"
        description="This email is already in your pipeline. Update that profile with the parsed resume, or cancel to keep the existing record."
        confirmLabel="Update existing"
        cancelLabel="Cancel"
        variant="primary"
        loading={saving}
        onConfirm={() => {
          if (existingId) void save(existingId);
        }}
        onClose={() => {
          setConfirm(null);
          setExistingId(null);
        }}
      />
    </motion.div>
    </PageShell>
  );
}
