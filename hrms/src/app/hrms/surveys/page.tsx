'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart2, Plus, CheckCircle2, Clock, Users, Loader2, Trash2, Search, ChevronDown, Check } from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Toolbar, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, fetchCurrentEmployee, toastSuccess, toastError } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

interface Survey {
  id: string; title: string; description?: string | null; type: string;
  status: string; isAnonymous: boolean; startDate?: string | null; endDate?: string | null;
  createdAt: string;
  _count?: { questions: number; responses: number };
}
interface SurveyQuestion { id: string; text: string; type: string; options?: string | null; order: number; isRequired: boolean; }

const STATUS_CONFIG: Record<string, { tone: PillTone; label: string }> = {
  DRAFT:     { tone: 'stone',   label: 'Draft' },
  ACTIVE:    { tone: 'emerald', label: 'Active' },
  CLOSED:    { tone: 'amber',   label: 'Closed' },
  ARCHIVED:  { tone: 'stone',   label: 'Archived' },
};

const BLANK = { title: '', description: '', type: 'PULSE', targetRoles: 'ALL', isAnonymous: true, startDate: '', endDate: '' };

function safeJsonParse<T>(str: string | null | undefined, fallback: T): T {
  if (!str) return fallback;
  try { return JSON.parse(str) as T; } catch { return fallback; }
}

export default function SurveysPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentEmployee, setCurrentEmployee] = useState<{ id: string } | null>(null);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [modal, setModal] = useState(false);
  const [responding, setResponding] = useState<Survey | null>(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [surveyDetail, setSurveyDetail] = useState<{ questions: SurveyQuestion[] } | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState<Survey | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const r = getActiveRole() as HrmsRole | null;
    setRole(r);
    fetchCurrentEmployee().then(e => { if (e) setCurrentEmployee(e as { id: string }); });
  }, []);

  const canManage = role ? hasHrmsPermission(role, 'MANAGE_SURVEYS') : false;
  const canRespond = role ? hasHrmsPermission(role, 'PARTICIPATE_SURVEY') : false;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { ...(filterStatus && { status: filterStatus }) };
      const res = await api.get<{ data: Survey[] }>('/api/hrms/surveys', params);
      setSurveys(res.data ?? []);
    } catch { toastError('Failed to load surveys'); }
    finally { setLoading(false); }
  }, [filterStatus]);

  useEffect(() => { if (role) load(); }, [load, role]);

  async function save() {
    if (!form.title.trim() || !currentEmployee) return toastError('Title is required');
    setSaving(true);
    try {
      await api.post('/api/hrms/surveys', { ...form, createdById: currentEmployee.id });
      toastSuccess('Survey created');
      setModal(false); load();
    } catch { toastError('Failed to create survey'); }
    finally { setSaving(false); }
  }

  async function openRespond(survey: Survey) {
    setResponding(survey);
    setAnswers({});
    try {
      const res = await api.get<{ data: { questions: SurveyQuestion[] } }>('/api/hrms/surveys', { surveyId: survey.id });
      setSurveyDetail(res.data ?? null);
    } catch { toastError('Failed to load survey questions'); }
  }

  async function submitResponse() {
    if (!responding || !currentEmployee) return;
    const answerList = Object.entries(answers).map(([questionId, value]) => ({ questionId, value }));
    if (!answerList.length) return toastError('Please answer at least one question');
    try {
      await api.post('/api/hrms/surveys', { action: 'respond', surveyId: responding.id, employeeId: responding.isAnonymous ? null : currentEmployee.id, answers: answerList });
      toastSuccess('Response submitted. Thank you!');
      setResponding(null); setSurveyDetail(null);
    } catch { toastError('Failed to submit response'); }
  }

  async function updateStatus(id: string, status: string) {
    try { await api.patch(`/api/hrms/surveys/${id}`, { status }); toastSuccess('Survey updated'); load(); }
    catch { toastError('Failed to update survey'); }
  }

  async function doDelete() {
    if (!deleting) return;
    try { await api.delete(`/api/hrms/surveys/${deleting.id}`); toastSuccess('Deleted'); setDeleting(null); load(); }
    catch { toastError('Failed to delete'); }
  }

  const filteredSurveys = useMemo(() => {
    if (!query.trim()) return surveys;
    const q = query.toLowerCase();
    return surveys.filter(s => s.title.toLowerCase().includes(q) || (s.description ?? '').toLowerCase().includes(q));
  }, [surveys, query]);

  const active = surveys.filter(s => s.status === 'ACTIVE').length;
  const total = surveys.length;

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('surveys.eyebrow')}
        title={t('surveys.title')}
        description={t('surveys.description')}
        icon={BarChart2}
        accent="violet"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Surveys' }]}
        actions={canManage ? <Button variant="primary" icon={Plus} onClick={() => { setForm(BLANK); setModal(true); }}>New Survey</Button> : undefined}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total Surveys" value={total} icon={BarChart2} accent="violet" />
        <StatCard label="Active" value={active} icon={CheckCircle2} accent="emerald" />
        <StatCard label="Responses" value={surveys.reduce((s, sv) => s + (sv._count?.responses ?? 0), 0)} icon={Users} accent="brand" />
        <StatCard label="Avg Questions" value={total ? Math.round(surveys.reduce((s, sv) => s + (sv._count?.questions ?? 0), 0) / total) : 0} icon={Clock} accent="amber" />
      </div>

      <div className="flex gap-2 flex-wrap">
        {['', 'DRAFT', 'ACTIVE', 'CLOSED'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={cx('px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all', filterStatus === s ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300 hover:text-brand-600')}>
            {s ? STATUS_CONFIG[s]?.label : 'All'}
          </button>
        ))}
      </div>

      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder="Search surveys…" />
        <div className="mt-4">
        {loading ? (
          <div className="grid sm:grid-cols-2 gap-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}</div>
        ) : filteredSurveys.length === 0 ? (
          <EmptyState icon={BarChart2} title="No surveys" description={canManage ? 'Create your first pulse survey' : 'No active surveys right now'} />
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {filteredSurveys.map(survey => (
              <div key={survey.id} className="rounded-2xl border border-stone-200/60 bg-white/80 backdrop-blur-sm p-5 space-y-3 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-stone-900 leading-snug">{survey.title}</p>
                    {survey.description && <p className="text-xs text-stone-500 mt-0.5 line-clamp-2">{survey.description}</p>}
                  </div>
                  <Pill tone={STATUS_CONFIG[survey.status]?.tone ?? 'stone'}>{STATUS_CONFIG[survey.status]?.label}</Pill>
                </div>
                <div className="flex items-center gap-3 text-xs text-stone-500">
                  <span>{survey._count?.questions ?? 0} questions</span>
                  <span>·</span>
                  <span>{survey._count?.responses ?? 0} responses</span>
                  {survey.isAnonymous && <><span>·</span><span className="text-emerald-600">Anonymous</span></>}
                </div>
                <div className="flex items-center gap-2 pt-1 border-t border-stone-100">
                  {survey.status === 'ACTIVE' && canRespond && (
                    <Button size="sm" variant="primary" onClick={() => openRespond(survey)}>Take Survey</Button>
                  )}
                  {canManage && survey.status === 'DRAFT' && (
                    <Button size="sm" variant="secondary" onClick={() => updateStatus(survey.id, 'ACTIVE')}>Publish</Button>
                  )}
                  {canManage && survey.status === 'ACTIVE' && (
                    <Button size="sm" variant="secondary" onClick={() => updateStatus(survey.id, 'CLOSED')}>Close</Button>
                  )}
                  {canManage && (
                    <button onClick={() => setDeleting(survey)} className="p-1.5 rounded-lg text-stone-400 hover:text-rose-500 hover:bg-rose-50 transition-all ml-auto"><Trash2 className="w-3.5 h-3.5" /></button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </SectionCard>

      <Modal open={modal} onClose={() => setModal(false)} title="New Survey" size="md">
        <div className="space-y-4">
          <Field label="Title" required><input className={inputClass} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Q2 Employee Pulse Survey" /></Field>
          <Field label="Description"><textarea className={cx(inputClass, 'min-h-[72px]')} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What is this survey about?" /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Type">
              <SearchableSelect
                value={form.type}
                onChange={v => setForm(f => ({ ...f, type: v }))}
                options={[{k:'PULSE',l:'Pulse'},{k:'ENPS',l:'eNPS'},{k:'ENGAGEMENT',l:'Engagement'},{k:'EXIT',l:'Exit'},{k:'CUSTOM',l:'Custom'}]}
                getKey={o => o.k} getLabel={o => o.l} getSearchText={o => o.l}
                placeholder="Select type…"
              />
            </Field>
            <Field label="Audience">
              <SearchableSelect
                value={form.targetRoles}
                onChange={v => setForm(f => ({ ...f, targetRoles: v }))}
                options={[{k:'ALL',l:'Everyone'},{k:'SUPER_ADMIN',l:'Super Admins'},{k:'HR_ADMIN',l:'HR Admins'},{k:'HR_MANAGER',l:'HR Managers'},{k:'PAYROLL_ADMIN',l:'Payroll Admins'},{k:'RECRUITER',l:'Recruiters'},{k:'MANAGER',l:'Managers'},{k:'EMPLOYEE',l:'Employees'}]}
                getKey={o => o.k} getLabel={o => o.l} getSearchText={o => o.l}
                placeholder="Select audience…"
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Start Date"><input type="date" className={inputClass} value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} /></Field>
            <Field label="End Date"><input type="date" className={inputClass} value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} /></Field>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isAnonymous} onChange={e => setForm(f => ({ ...f, isAnonymous: e.target.checked }))} className="rounded" />
            <span className="text-sm text-stone-700">Anonymous responses</span>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={save} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}Create Survey</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={doDelete} title="Delete Survey" description={`Delete "${deleting?.title}"? All responses will be lost.`} confirmLabel="Delete" destructive />

      <Modal open={!!responding} onClose={() => { setResponding(null); setSurveyDetail(null); }} title={responding?.title ?? 'Survey'} size="md">
        {surveyDetail ? (
          <div className="space-y-5">
            {responding?.isAnonymous && <p className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">Your response is anonymous.</p>}
            {surveyDetail.questions.map((q, idx) => (
              <div key={q.id} className="space-y-2">
                <p className="text-sm font-medium text-stone-800">{idx + 1}. {q.text}{q.isRequired && <span className="text-rose-500 ml-0.5">*</span>}</p>
                {q.type === 'RATING' ? (
                  <div className="flex gap-2">
                    {[1,2,3,4,5,6,7,8,9,10].map(n => (
                      <button key={n} onClick={() => setAnswers(a => ({ ...a, [q.id]: String(n) }))}
                        className={cx('w-8 h-8 rounded-lg text-xs font-bold border transition-all', answers[q.id] === String(n) ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-stone-700 border-stone-200 hover:border-brand-300')}>
                        {n}
                      </button>
                    ))}
                  </div>
                ) : q.type === 'TEXT' ? (
                  <textarea className={cx(inputClass, 'min-h-[72px]')} value={answers[q.id] ?? ''} onChange={e => setAnswers(a => ({ ...a, [q.id]: e.target.value }))} placeholder="Your answer..." />
                ) : (
                  <select className={inputClass} value={answers[q.id] ?? ''} onChange={e => setAnswers(a => ({ ...a, [q.id]: e.target.value }))}>
                    <option value="">Select...</option>
                    {safeJsonParse<string[]>(q.options, []).map((o: string) => <option key={o} value={o}>{o}</option>)}
                  </select>
                )}
              </div>
            ))}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => { setResponding(null); setSurveyDetail(null); }}>Cancel</Button>
              <Button variant="primary" onClick={submitResponse}>Submit Response</Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-stone-400" /></div>
        )}
      </Modal>
    </div>
  );
}

function SearchableSelect<T>({ value, onChange, options, getKey, getLabel, getSearchText, placeholder = 'Select…', disabled = false }: {
  value: string; onChange: (v: string) => void; options: T[];
  getKey: (o: T) => string; getLabel: (o: T) => string; getSearchText: (o: T) => string;
  placeholder?: string; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function h(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const filtered = useMemo(() => !q.trim() ? options : options.filter(o => getSearchText(o).toLowerCase().includes(q.toLowerCase())), [options, q, getSearchText]);
  const selected = options.find(o => getKey(o) === value);
  return (
    <div ref={ref} className="relative">
      <button type="button" disabled={disabled} onClick={() => { setOpen(v => !v); setQ(''); }}
        className={cx(inputClass, 'flex items-center justify-between gap-2 text-left w-full', disabled && 'opacity-50 cursor-not-allowed')}>
        <span className={selected ? 'text-stone-900' : 'text-stone-400'}>{selected ? getLabel(selected) : placeholder}</span>
        <ChevronDown className={cx('w-4 h-4 text-stone-400 shrink-0 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute left-0 right-0 mt-1 z-50 bg-white border border-stone-200 rounded-xl shadow-lg max-h-64 overflow-hidden flex flex-col">
          <div className="relative p-2 border-b border-stone-100">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />
            <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Type to search…" className="w-full pl-7 pr-3 py-1.5 text-sm bg-stone-50 border border-stone-200 rounded-lg outline-none focus:border-brand-400" />
          </div>
          <div className="overflow-y-auto max-h-48">
            {filtered.length === 0 ? <p className="text-center text-xs text-stone-400 py-4">No matches</p> : filtered.map(o => {
              const isSel = getKey(o) === value;
              return (
                <button key={getKey(o)} type="button" onClick={() => { onChange(getKey(o)); setOpen(false); setQ(''); }}
                  className={cx('flex items-center gap-2 w-full px-3 py-2 text-sm text-left transition-colors', isSel ? 'bg-brand-50 text-brand-700 font-medium' : 'text-stone-700 hover:bg-stone-50')}>
                  <Check className={cx('w-3.5 h-3.5 shrink-0', isSel ? 'text-brand-600' : 'opacity-0')} />
                  {getLabel(o)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
