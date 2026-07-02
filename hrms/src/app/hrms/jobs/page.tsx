'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Briefcase, Plus, CheckCircle2, Clock, Users, MapPin, Loader2, Trash2, Search, ChevronDown, Check } from 'lucide-react';
import {
  PageHeader, StatCard, SectionCard, Pill, Button, Toolbar, Modal, Field, inputClass,
  ConfirmDialog, EmptyState, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, getActiveRole, fetchCurrentEmployee, toastSuccess, toastError } from '@/lib/hrms-api';
import { hasHrmsPermission } from '@/lib/hrms-permissions';
import type { HrmsRole } from '@/lib/hrms-db';
import { useLocale } from '@/components/providers/LocaleProvider';

interface JobPosting {
  id: string; title: string; departmentId?: string | null; location?: string | null;
  employmentType: string; status: string; description?: string | null;
  requirements?: string | null; salaryRange?: string | null;
  closingDate?: string | null; createdAt: string; _count?: { applications: number };
}
function parseSalary(sr: string | null | undefined): { min?: number; max?: number } | null {
  if (!sr) return null;
  try { return JSON.parse(sr); } catch { return null; }
}

const STATUS_CONFIG: Record<string, { tone: PillTone; label: string }> = {
  DRAFT:  { tone: 'stone',   label: 'Draft' },
  ACTIVE: { tone: 'emerald', label: 'Open' },
  CLOSED: { tone: 'rose',    label: 'Closed' },
  FILLED: { tone: 'brand',   label: 'Filled' },
};

const TYPE_CONFIG: Record<string, { tone: PillTone; label: string }> = {
  FULL_TIME:  { tone: 'brand',  label: 'Full Time' },
  PART_TIME:  { tone: 'sky',    label: 'Part Time' },
  CONTRACT:   { tone: 'amber',  label: 'Contract' },
  INTERNSHIP: { tone: 'violet', label: 'Internship' },
};

const BLANK = { title: '', location: '', employmentType: 'FULL_TIME', description: '', requirements: '', salaryMin: '', salaryMax: '', closingDate: '' };

export default function JobsPage() {
  const { t } = useLocale();
  const [role, setRole] = useState<HrmsRole | null>(null);
  const [currentEmployee, setCurrentEmployee] = useState<{ id: string } | null>(null);
  const [items, setItems] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('ACTIVE');
  const [modal, setModal] = useState(false);
  const [selected, setSelected] = useState<JobPosting | null>(null);
  const [applyModal, setApplyModal] = useState<JobPosting | null>(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [deleting, setDeleting] = useState<JobPosting | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const r = getActiveRole() as HrmsRole | null;
    setRole(r);
    fetchCurrentEmployee().then(e => { if (e) setCurrentEmployee(e as { id: string }); });
  }, []);

  const canManage = role ? hasHrmsPermission(role, 'MANAGE_INTERNAL_JOBS') : false;
  const canApply = role ? hasHrmsPermission(role, 'APPLY_INTERNAL_JOB') : false;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { ...(filterStatus && { status: filterStatus }) };
      const res = await api.get<{ data: JobPosting[] }>('/api/hrms/jobs', params);
      setItems(res.data ?? []);
    } catch { toastError('Failed to load job postings'); }
    finally { setLoading(false); }
  }, [filterStatus]);

  useEffect(() => { if (role) load(); }, [load, role]);

  async function save() {
    if (!form.title.trim() || !form.description.trim()) return toastError('Job title and description are required');
    if (!currentEmployee) return toastError('Could not resolve your employee profile');
    setSaving(true);
    try {
      const salaryRange = (form.salaryMin && form.salaryMax)
        ? { min: parseFloat(form.salaryMin), max: parseFloat(form.salaryMax), currency: 'INR' }
        : undefined;
      await api.post('/api/hrms/jobs', {
        title: form.title,
        location: form.location || undefined,
        employmentType: form.employmentType,
        description: form.description,
        requirements: form.requirements || undefined,
        salaryRange,
        closingDate: form.closingDate || undefined,
        createdById: currentEmployee.id,
      });
      toastSuccess('Job posting created');
      setModal(false); load();
    } catch { toastError('Failed to create job posting'); }
    finally { setSaving(false); }
  }

  async function apply() {
    if (!applyModal || !currentEmployee) return toastError('Employee not found');
    try {
      await api.post('/api/hrms/jobs', { action: 'apply', postingId: applyModal.id, employeeId: currentEmployee.id, coverNote: coverLetter });
      toastSuccess('Application submitted!');
      setApplyModal(null); setCoverLetter(''); load();
    } catch { toastError('Failed to submit application'); }
  }

  async function updateStatus(id: string, status: string) {
    try { await api.patch(`/api/hrms/jobs/${id}`, { status }); toastSuccess('Status updated'); load(); }
    catch { toastError('Failed to update'); }
  }

  async function doDelete() {
    if (!deleting) return;
    try { await api.delete(`/api/hrms/jobs/${deleting.id}`); toastSuccess('Deleted'); setDeleting(null); load(); }
    catch { toastError('Failed to delete'); }
  }

  const open = items.filter(i => i.status === 'ACTIVE').length;
  const filteredItems = useMemo(() => {
    if (!query.trim()) return items;
    const q = query.toLowerCase();
    return items.filter(j => j.title.toLowerCase().includes(q) || (j.location ?? '').toLowerCase().includes(q));
  }, [items, query]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('jobs.eyebrow')}
        title={t('jobs.title')}
        description={t('jobs.description')}
        icon={Briefcase}
        accent="brand"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'Jobs' }]}
        actions={canManage ? <Button variant="primary" icon={Plus} onClick={() => { setForm(BLANK); setModal(true); }}>Post Job</Button> : undefined}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Open Positions" value={open} icon={Briefcase} accent="brand" />
        <StatCard label="Total Postings" value={items.length} icon={CheckCircle2} accent="emerald" />
        <StatCard label="Applications" value={items.reduce((s, i) => s + (i._count?.applications ?? 0), 0)} icon={Users} accent="violet" />
        <StatCard label="Upcoming Deadline" value={items.filter(i => i.closingDate && new Date(i.closingDate) > new Date()).length} icon={Clock} accent="amber" />
      </div>

      <div className="flex gap-2 flex-wrap">
        {(['', 'DRAFT', 'ACTIVE', 'CLOSED', 'FILLED'] as const).map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={cx('px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all', filterStatus === s ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-stone-600 border-stone-200 hover:border-brand-300 hover:text-brand-600')}>
            {s ? STATUS_CONFIG[s]?.label : 'All'}
          </button>
        ))}
      </div>

      <SectionCard padding="sm">
        <Toolbar query={query} onQueryChange={setQuery} placeholder="Search roles, departments…" />
        <div className="mt-4">
        {loading ? (
          <div className="space-y-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
        ) : filteredItems.length === 0 ? (
          <EmptyState icon={Briefcase} title="No job postings" description={canManage ? 'Post the first internal opening' : 'No open positions at this time'} />
        ) : (
          <div className="space-y-3">
            {filteredItems.map(job => (
              <div key={job.id} className="rounded-2xl border border-stone-200/60 bg-white/80 backdrop-blur-sm p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer" onClick={() => setSelected(job)}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <p className="font-semibold text-stone-900">{job.title}</p>
                      <Pill tone={STATUS_CONFIG[job.status]?.tone ?? 'stone'}>{STATUS_CONFIG[job.status]?.label}</Pill>
                      <Pill tone={TYPE_CONFIG[job.employmentType]?.tone ?? 'stone'}>{TYPE_CONFIG[job.employmentType]?.label ?? job.employmentType}</Pill>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-stone-500 flex-wrap">
                      {job.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{job.location}</span>}
                      {job.closingDate && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Deadline: {new Date(job.closingDate).toLocaleDateString()}</span>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {(() => { const sr = parseSalary(job.salaryRange); return sr?.min && sr?.max ? <p className="text-sm font-semibold text-stone-700">₹{sr.min.toLocaleString()} – ₹{sr.max.toLocaleString()}</p> : null; })()}
                    <p className="text-xs text-stone-400 mt-0.5">{job._count?.applications ?? 0} applicant{(job._count?.applications ?? 0) !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                {job.description && <p className="text-sm text-stone-600 mt-2 line-clamp-2 leading-relaxed">{job.description}</p>}
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-stone-100" onClick={e => e.stopPropagation()}>
                  {job.status === 'ACTIVE' && canApply && (
                    <Button size="sm" variant="primary" onClick={() => { setApplyModal(job); setCoverLetter(''); }}>Apply Now</Button>
                  )}
                  {canManage && job.status === 'DRAFT' && <Button size="sm" variant="secondary" onClick={() => updateStatus(job.id, 'ACTIVE')}>Publish</Button>}
                  {canManage && job.status === 'ACTIVE' && <Button size="sm" variant="secondary" onClick={() => updateStatus(job.id, 'CLOSED')}>Close</Button>}
                  {canManage && (
                    <button onClick={() => setDeleting(job)} className="p-1.5 rounded-lg text-stone-400 hover:text-rose-500 hover:bg-rose-50 transition-all ml-auto"><Trash2 className="w-3.5 h-3.5" /></button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </SectionCard>

      {/* Job Detail Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.title ?? ''} size="md">
        {selected && (
          <div className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              <Pill tone={STATUS_CONFIG[selected.status]?.tone ?? 'stone'}>{STATUS_CONFIG[selected.status]?.label}</Pill>
              <Pill tone={TYPE_CONFIG[selected.employmentType]?.tone ?? 'stone'}>{TYPE_CONFIG[selected.employmentType]?.label}</Pill>
            </div>
            {(() => { const sr = parseSalary(selected.salaryRange); return sr?.min && sr?.max ? <p className="text-lg font-bold text-stone-900">₹{sr.min.toLocaleString()} – ₹{sr.max.toLocaleString()} /yr</p> : null; })()}
            {selected.location && <p className="text-sm text-stone-500 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{selected.location}</p>}
            {selected.description && <div><p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-1">Description</p><p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">{selected.description}</p></div>}
            {selected.requirements && <div><p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-1">Requirements</p><p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">{selected.requirements}</p></div>}
            {selected.closingDate && <p className="text-sm text-stone-500">Application deadline: <strong className="text-stone-700">{new Date(selected.closingDate).toLocaleDateString()}</strong></p>}
            {selected.status === 'ACTIVE' && !canManage && (
              <Button variant="primary" className="w-full" onClick={() => { setApplyModal(selected); setSelected(null); setCoverLetter(''); }}>Apply for This Role</Button>
            )}
          </div>
        )}
      </Modal>

      {/* Apply Modal */}
      <Modal open={!!applyModal} onClose={() => setApplyModal(null)} title={`Apply — ${applyModal?.title}`} size="sm">
        <div className="space-y-4">
          <p className="text-sm text-stone-600">Submit your internal application for this role. Your HR team will review it.</p>
          <Field label="Cover Letter (optional)">
            <textarea className={cx(inputClass, 'min-h-[100px] resize-y')} value={coverLetter} onChange={e => setCoverLetter(e.target.value)} placeholder="Why are you interested in this role?" />
          </Field>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setApplyModal(null)}>Cancel</Button>
            <Button variant="primary" onClick={apply}>Submit Application</Button>
          </div>
        </div>
      </Modal>

      {/* Create Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="Post Internal Job" size="md">
        <div className="space-y-4">
          <Field label="Job Title" required><input className={inputClass} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Senior Product Manager" /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Location"><input className={inputClass} value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Mumbai / Remote" /></Field>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Field label="Employment Type">
              <SearchableSelect
                value={form.employmentType}
                onChange={v => setForm(f => ({ ...f, employmentType: v }))}
                options={Object.entries(TYPE_CONFIG).map(([k, v]) => ({ key: k, label: v.label }))}
                getKey={o => o.key} getLabel={o => o.label} getSearchText={o => o.label}
                placeholder="Select type…"
              />
            </Field>
            <Field label="Min Salary (₹)"><input type="number" className={inputClass} value={form.salaryMin} onChange={e => setForm(f => ({ ...f, salaryMin: e.target.value }))} placeholder="0" /></Field>
            <Field label="Max Salary (₹)"><input type="number" className={inputClass} value={form.salaryMax} onChange={e => setForm(f => ({ ...f, salaryMax: e.target.value }))} placeholder="0" /></Field>
          </div>
          <Field label="Closing Date"><input type="date" className={inputClass} value={form.closingDate} onChange={e => setForm(f => ({ ...f, closingDate: e.target.value }))} /></Field>
          <Field label="Description"><textarea className={cx(inputClass, 'min-h-[80px]')} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Role overview and responsibilities..." /></Field>
          <Field label="Requirements"><textarea className={cx(inputClass, 'min-h-[80px]')} value={form.requirements} onChange={e => setForm(f => ({ ...f, requirements: e.target.value }))} placeholder="Skills and qualifications required..." /></Field>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={save} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}Post Job</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={doDelete} title="Delete Posting" description={`Delete "${deleting?.title}"? This cannot be undone.`} confirmLabel="Delete" destructive />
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
