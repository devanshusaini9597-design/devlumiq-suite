'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Tags, Plus, Search, Loader2, RefreshCw, CheckCircle2, Sparkles, Upload, Download,
  Crown, Pencil, Trash2, Check, X, SlidersHorizontal,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import StatCard from '@/components/ui/StatCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { PermissionGate } from '@/components/PermissionGate';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';
import PremiumSelect from '@/components/ui/PremiumSelect';
import { CandidateFieldWorkspace, FIELD_TABS } from '@/components/dashboard/CandidateFieldWorkspace';
import { type FieldOptionKind, loadFieldOptions, saveFieldOptions } from '@/lib/candidate-field-options';

interface SkillRow {
  id: string;
  name: string;
  slug: string;
  category: string;
  isSystem: boolean;
  organizationId: string | null;
  _count?: { candidateSkills: number; jobSkills: number };
}

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'Skills & fields',
    body: 'One place to maintain the skills taxonomy and the Add Candidate lists (sources, stages, titles, experience bands, quick-add skills).',
    target: '[data-tour="skills-header"]',
  },
  {
    id: 'sections',
    title: 'Two libraries',
    body: 'Taxonomy is stored for matching and jobs. Form lists update the Add Candidate form immediately.',
    target: '[data-tour="skills-sections"]',
  },
  {
    id: 'filters',
    title: 'Search and category',
    body: 'Filter the taxonomy live. Category and search update the grouped list without a reload.',
    target: '[data-tour="skills-filters"]',
  },
  {
    id: 'author',
    title: 'Author and import',
    body: 'Add a custom skill, import the catalog, or manage form lists. New list values appear on Add Candidate at once.',
    target: '[data-tour="skills-author"]',
  },
];

function SkillsAndFieldsInner() {
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const section = searchParams.get('section') === 'lists' ? 'lists' : 'taxonomy';
  const tabParam = searchParams.get('tab') || 'sources';
  const listTab = FIELD_TABS.some((t) => t.id === tabParam) ? (tabParam as FieldOptionKind) : 'sources';

  const setSection = (next: 'taxonomy' | 'lists') => {
    const p = new URLSearchParams(searchParams.toString());
    if (next === 'lists') p.set('section', 'lists');
    else p.delete('section');
    const qs = p.toString();
    router.replace(qs ? `/dashboard/skills?${qs}` : '/dashboard/skills', { scroll: false });
  };
  const fileRef = useRef<HTMLInputElement>(null);
  const [skills, setSkills] = useState<SkillRow[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Custom');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [lastImport, setLastImport] = useState<{ created: number; skipped: number; total: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '200' });
      if (q.trim()) params.set('q', q.trim());
      if (category) params.set('category', category);
      const res = await fetch(`/api/skills?${params}`, { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to load taxonomy');
      setSkills(data.skills ?? []);
      setCategories(data.categories ?? []);
      setTotal(typeof data.total === 'number' ? data.total : (data.skills?.length ?? 0));
    } catch {
      toast.error('Unable to load skills');
    } finally {
      setLoading(false);
    }
  }, [q, category, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), q ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, q]);

  const grouped = useMemo(() => {
    const map = new Map<string, SkillRow[]>();
    for (const s of skills) {
      const list = map.get(s.category) ?? [];
      list.push(s);
      map.set(s.category, list);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [skills]);

  const seedSystem = async () => {
    setSeeding(true);
    try {
      const res = await fetch('/api/skills', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to seed');
      toast.success('Taxonomy ready', `Added ${data.created} skills (${data.totalSystem} system total)`);
      setLastImport({ created: data.created ?? 0, skipped: data.skipped ?? 0, total: data.totalSystem ?? 0 });
      await load();
    } catch (e: unknown) {
      toast.error('Seed unsuccessful', e instanceof Error ? e.message : 'Could not seed skills');
    } finally {
      setSeeding(false);
    }
  };

  const importBundled = async () => {
    setImporting(true);
    try {
      const res = await fetch('/api/skills/import', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'bundled' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to import');
      setLastImport({ created: data.created ?? 0, skipped: data.skipped ?? 0, total: data.total ?? 0 });
      toast.success('Catalog imported', `Created ${data.created}, skipped ${data.skipped}`);
      await load();
    } catch (e: unknown) {
      toast.error('Import unsuccessful', e instanceof Error ? e.message : 'Could not import catalog');
    } finally {
      setImporting(false);
    }
  };

  const importJsonFile = async (file: File) => {
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const skillsArr = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { skills?: unknown }).skills)
          ? (parsed as { skills: unknown[] }).skills
          : null;
      if (!skillsArr) throw new Error('JSON must be an array of { name, category }');
      const res = await fetch('/api/skills/import', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'json', skills: skillsArr }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to import');
      setLastImport({ created: data.created ?? 0, skipped: data.skipped ?? 0, total: data.total ?? 0 });
      toast.success('JSON imported', `Created ${data.created}, skipped ${data.skipped}`);
      await load();
    } catch (e: unknown) {
      toast.error('Upload unsuccessful', e instanceof Error ? e.message : 'Invalid JSON file');
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const createCustom = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch('/api/skills', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim(), category: newCategory.trim() || 'Custom' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to create');
      toast.success(data.existed ? 'Already in the taxonomy' : 'Skill published', data.skill?.name ?? newName);
      const published = (data.skill?.name as string | undefined) || newName.trim();
      const opts = loadFieldOptions();
      if (!opts.skills.some((s) => s.toLowerCase() === published.toLowerCase())) {
        saveFieldOptions({ ...opts, skills: [...opts.skills, published] });
      }
      setNewName('');
      await load();
    } catch (e: unknown) {
      toast.error('Create unsuccessful', e instanceof Error ? e.message : 'Could not create skill');
    } finally {
      setCreating(false);
    }
  };

  const saveEdit = async (id: string) => {
    if (!editName.trim()) return;
    try {
      const res = await fetch(`/api/skills/${id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName.trim(), category: editCategory.trim() || 'Custom' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to update');
      toast.success('Skill updated');
      setEditingId(null);
      await load();
    } catch (e: unknown) {
      toast.error('Update unsuccessful', e instanceof Error ? e.message : 'Could not update skill');
    }
  };

  const removeSkill = async (id: string, name: string) => {
    try {
      const res = await fetch(`/api/skills/${id}`, { method: 'DELETE', credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to remove');
      toast.success(`“${name}” retired from the taxonomy`);
      setSkills((prev) => prev.filter((s) => s.id !== id));
    } catch (e: unknown) {
      toast.error('Remove unsuccessful', e instanceof Error ? e.message : 'System skills cannot be removed');
    }
  };

  const busy = seeding || importing;
  const customCount = skills.filter((s) => !s.isSystem).length;

  return (
    <PageShell>
      <PageTour steps={TOUR_STEPS} storageKey="ats-skills-tour-seen-v2" />

      <div data-tour="skills-header">
        <PageHeader
          icon={Tags}
          title="Skills & fields"
          subtitle="Maintain the skills taxonomy and the lists used when adding a candidate. New form-list values appear on Add Candidate immediately."
        >
          <span className="px-2 py-0.5 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-700 rounded-lg text-xs font-bold">
            <Crown className="w-3 h-3 inline mr-1" />Enterprise
          </span>
          <PermissionGate permission="MANAGE_SETTINGS">
            <div className="flex flex-wrap items-center gap-2">
              <motion.button type="button" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} disabled={busy} onClick={() => void importBundled()} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50">
                {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Import catalog
              </motion.button>
              <motion.button type="button" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} disabled={busy} onClick={() => void seedSystem()} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700 disabled:opacity-50">
                {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-brand-600" />}
                Seed system skills
              </motion.button>
            </div>
          </PermissionGate>
        </PageHeader>
      </div>

      <div data-tour="skills-sections" className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSection('taxonomy')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border-2 ${
            section === 'taxonomy' ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-stone-200 bg-white text-stone-600'
          }`}
        >
          <Tags className="w-4 h-4" />
          Skills taxonomy
        </button>
        <button
          type="button"
          onClick={() => setSection('lists')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border-2 ${
            section === 'lists' ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-stone-200 bg-white text-stone-600'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Candidate form lists
        </button>
      </div>

      {section === 'lists' ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6 shadow-[var(--shadow-card)]">
          <p className="text-sm text-stone-500 mb-4">
            These values populate Add Candidate (and filters) as soon as you save — sources, stage labels, experience bands, suggested titles, and quick-add skills.
          </p>
          <CandidateFieldWorkspace initialTab={listTab} />
        </div>
      ) : (
      <>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Matching skills" value={skills.length} icon={Tags} iconClassName="text-brand-600 bg-brand-50" sub="This view" />
        <StatCard label="Taxonomy total" value={total} icon={CheckCircle2} iconClassName="text-sky-600 bg-sky-50" sub="System + custom" />
        <StatCard label="Categories" value={categories.length || grouped.length} icon={Sparkles} iconClassName="text-amber-600 bg-amber-50" sub="Disciplines" />
        <StatCard label="Organisation skills" value={customCount} icon={Plus} iconClassName="text-emerald-600 bg-emerald-50" sub="Editable" />
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4">
        <div data-tour="skills-filters" className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search the taxonomy…"
              className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-stone-200 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            />
          </div>
          <div className="w-full sm:w-56">
            <PremiumSelect
              value={category}
              onChange={setCategory}
              options={categories.map((c) => ({ value: c, label: c }))}
              allowEmpty
              emptyLabel="All categories"
              placeholder="All categories"
            />
          </div>
          <button type="button" onClick={() => void load()} className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-stone-200 text-sm font-medium text-stone-600 hover:bg-stone-50">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <PermissionGate permission="MANAGE_SETTINGS">
          <div data-tour="skills-author" className="flex flex-col gap-3 p-3 rounded-xl bg-stone-50 border border-stone-100">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Organisation skill name"
                className="flex-1 rounded-xl border border-stone-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
              <input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Category"
                className="sm:w-40 rounded-xl border border-stone-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
              <button type="button" disabled={creating || !newName.trim()} onClick={() => void createCustom()} className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50">
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Publish skill
              </button>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 border-t border-stone-200/80 pt-3">
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void importJsonFile(file);
                }}
              />
              <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm font-medium text-stone-700 disabled:opacity-50">
                <Upload className="w-4 h-4" />
                Upload JSON catalog
              </button>
              <p className="text-xs text-stone-500">Upload {'{ name, category }'} rows, up to 5,000 — or import the bundled catalog.</p>
            </div>
            {lastImport && (
              <p className="text-sm text-stone-600">
                Last import: <span className="font-semibold">{lastImport.created}</span> created,{' '}
                <span className="font-semibold">{lastImport.skipped}</span> skipped ·{' '}
                <span className="font-semibold">{lastImport.total}</span> system skills
              </p>
            )}
          </div>
        </PermissionGate>

        {loading && skills.length === 0 ? (
          <div className="py-16 text-center text-stone-500 text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading taxonomy…
          </div>
        ) : skills.length === 0 ? (
          <EmptyState
            icon={Tags}
            message="No skills match this view"
            subMessage="Import the catalog or publish an organisation skill to begin."
            className="py-10"
          />
        ) : (
          <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-1">
            {grouped.map(([cat, list]) => (
              <div key={cat}>
                <div className="flex items-center justify-between gap-2 mb-2.5 sticky top-0 bg-white/95 backdrop-blur-sm py-1 z-[1]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">{cat}</h3>
                  <span className="text-[10px] font-bold tabular-nums text-stone-400 bg-stone-100 px-1.5 py-0.5 rounded-md">{list.length}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {list.map((s) => (
                    <span
                      key={s.id}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm border ${
                        s.isSystem
                          ? 'bg-white border-stone-200 text-stone-700'
                          : 'bg-brand-50 border-brand-100 text-brand-800'
                      }`}
                    >
                      {editingId === s.id ? (
                        <>
                          <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-28 px-1.5 py-0.5 rounded border border-brand-300 text-sm outline-none" />
                          <input value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="w-20 px-1.5 py-0.5 rounded border border-brand-300 text-sm outline-none" />
                          <button type="button" onClick={() => void saveEdit(s.id)} className="text-emerald-600"><Check className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => setEditingId(null)} className="text-stone-400"><X className="w-3.5 h-3.5" /></button>
                        </>
                      ) : (
                        <>
                          {s.isSystem && <CheckCircle2 className="w-3.5 h-3.5 text-brand-500/70" />}
                          {s.name}
                          {!s.isSystem && (
                            <PermissionGate permission="MANAGE_SETTINGS">
                              <button type="button" onClick={() => { setEditingId(s.id); setEditName(s.name); setEditCategory(s.category); }} className="text-stone-400 hover:text-brand-600">
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button type="button" onClick={() => void removeSkill(s.id, s.name)} className="text-stone-400 hover:text-red-600">
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </PermissionGate>
                          )}
                        </>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      </>
      )}
    </PageShell>
  );
}

export default function SkillsAndFieldsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-stone-500">Loading skills & fields…</div>}>
      <SkillsAndFieldsInner />
    </Suspense>
  );
}
