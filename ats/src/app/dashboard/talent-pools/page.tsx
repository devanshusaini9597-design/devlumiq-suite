'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users, Plus, Loader2, Search, Send, UserPlus, Archive, Sparkles,
  MapPin, ShieldCheck, Filter,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { PermissionGate } from '@/components/PermissionGate';

interface Pool {
  id: string;
  name: string;
  description?: string | null;
  poolType: string;
  _count?: { members: number };
}

interface MemberRow {
  id: string;
  addedReason?: string | null;
  lastContactedAt?: string | null;
  tags?: unknown;
  candidate: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    location?: string | null;
    skills?: unknown;
    currentTitle?: string | null;
    talentPoolConsent: boolean;
  };
}

const POOL_TYPES = [
  { value: 'silver_medalist', label: 'Silver medalist', tone: 'amber' },
  { value: 'keep_warm', label: 'Keep warm', tone: 'brand' },
  { value: 'future_fit', label: 'Future fit', tone: 'sky' },
  { value: 'skill', label: 'Skill-based', tone: 'violet' },
  { value: 'general', label: 'General', tone: 'stone' },
] as const;

function poolTone(type: string) {
  const t = POOL_TYPES.find((p) => p.value === type)?.tone ?? 'stone';
  const map: Record<string, string> = {
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    brand: 'bg-brand-50 text-brand-800 border-brand-200',
    sky: 'bg-sky-50 text-sky-800 border-sky-200',
    violet: 'bg-violet-50 text-violet-800 border-violet-200',
    stone: 'bg-stone-100 text-stone-600 border-stone-200',
  };
  return map[t] ?? map.stone;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || '?';
}

function skillList(skills: unknown): string[] {
  if (!Array.isArray(skills)) return [];
  return skills
    .map((s) => (typeof s === 'string' ? s : (s as { name?: string })?.name))
    .filter((s): s is string => !!s)
    .slice(0, 4);
}

export default function TalentPoolsPage() {
  const toast = useToast();
  const [pools, setPools] = useState<Pool[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSkills, setFilterSkills] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterContactedBefore, setFilterContactedBefore] = useState('');
  const [filterContactedAfter, setFilterContactedAfter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [campaignOpen, setCampaignOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [newPool, setNewPool] = useState({ name: '', description: '', poolType: 'silver_medalist' });
  const [campaign, setCampaign] = useState({ channel: 'EMAIL', subject: '', message: '', sequenceId: '' });
  const [sequences, setSequences] = useState<Array<{ id: string; name: string }>>([]);
  const [addCandidateId, setAddCandidateId] = useState('');
  const [addReason, setAddReason] = useState('keep warm');
  const [candidates, setCandidates] = useState<Array<{ id: string; name: string }>>([]);
  const [jobs, setJobs] = useState<Array<{ id: string; title: string }>>([]);
  const [suggestJobId, setSuggestJobId] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{
    candidateId: string; name: string; matchPercent: number; poolName: string; email: string;
  }>>([]);
  const [busy, setBusy] = useState(false);

  const loadPools = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/talent-pools', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed');
      setPools(data.pools ?? []);
      if (!selectedId && data.pools?.[0]) setSelectedId(data.pools[0].id);
    } catch {
      toast.error('Error', 'Failed to load talent pools');
    } finally {
      setLoading(false);
    }
  }, [selectedId, toast]);

  const loadMembers = useCallback(async (poolId: string) => {
    const params = new URLSearchParams();
    if (filterSkills.trim()) params.set('skills', filterSkills.trim());
    if (filterLocation.trim()) params.set('location', filterLocation.trim());
    if (filterContactedBefore) params.set('contactedBefore', filterContactedBefore);
    if (filterContactedAfter) params.set('contactedAfter', filterContactedAfter);
    const res = await fetch(`/api/talent-pools/${poolId}?${params}`, { credentials: 'include' });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setMembers(data.members ?? []);
  }, [filterSkills, filterLocation, filterContactedBefore, filterContactedAfter]);

  useEffect(() => { void loadPools(); }, [loadPools]);
  useEffect(() => {
    if (selectedId) void loadMembers(selectedId);
  }, [selectedId, loadMembers]);

  useEffect(() => {
    fetch('/api/candidates?limit=100', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setCandidates((d?.candidates ?? []).map((c: { id: string; name: string }) => ({ id: c.id, name: c.name }))))
      .catch(() => {});
    fetch('/api/jobs', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setJobs((d?.jobs ?? []).map((j: { id: string; title: string }) => ({ id: j.id, title: j.title }))))
      .catch(() => {});
    fetch('/api/email/sequences', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const list = Array.isArray(d) ? d : (d?.sequences ?? []);
        setSequences(list.map((s: { id: string; name: string }) => ({ id: s.id, name: s.name })));
      })
      .catch(() => {});
  }, []);

  const createPool = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/talent-pools', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPool),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed');
      toast.success('Pool created', data.pool.name);
      setCreateOpen(false);
      setNewPool({ name: '', description: '', poolType: 'silver_medalist' });
      await loadPools();
      setSelectedId(data.pool.id);
    } catch (e: unknown) {
      toast.error('Error', e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const addMember = async () => {
    if (!selectedId || !addCandidateId) return;
    setBusy(true);
    try {
      const grant = await fetch('/api/talent-pools/consent', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId: addCandidateId, consent: true }),
      });
      if (!grant.ok) {
        const g = await grant.json().catch(() => ({}));
        throw new Error(g.error || 'Could not record pool consent');
      }

      const res = await fetch(`/api/talent-pools/${selectedId}/members`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId: addCandidateId, addedReason: addReason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || (data.added ?? 0) === 0) {
        throw new Error(data.error || data.skipped?.[0]?.reason || 'Failed to add member');
      }

      toast.success('Added', 'Candidate added to pool (consent recorded)');
      setAddOpen(false);
      await loadMembers(selectedId);
      await loadPools();
    } catch (e: unknown) {
      toast.error('Add failed', e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const runCampaign = async () => {
    if (!selectedId || !campaign.message.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/talent-pools/${selectedId}/campaign`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: campaign.channel,
          subject: campaign.subject,
          message: campaign.message,
          ...(campaign.sequenceId ? { sequenceId: campaign.sequenceId } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed');
      toast.success('Campaign sent', `${data.sent} sent · ${data.skipped} skipped · ${data.failed} failed`);
      setCampaignOpen(false);
      setCampaign({ channel: 'EMAIL', subject: '', message: '', sequenceId: '' });
      await loadMembers(selectedId);
    } catch (e: unknown) {
      toast.error('Campaign', e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const loadSuggestions = async () => {
    if (!suggestJobId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/talent-pools/suggest?jobId=${suggestJobId}`, { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed');
      setSuggestions(data.suggestions ?? []);
    } catch (e: unknown) {
      toast.error('Suggest', e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const seedDemoPools = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/talent-pools/seed-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ force: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to load sample data');

      const listRes = await fetch('/api/talent-pools', { credentials: 'include' });
      const listData = await listRes.json().catch(() => ({}));
      if (!listRes.ok) throw new Error(listData.error || 'Failed to reload pools');
      const nextPools = listData.pools ?? [];
      setPools(nextPools);
      setSelectedId(nextPools[0]?.id ?? null);
      toast.success('Sample data ready', `${data.pools ?? nextPools.length} pools · ${data.members ?? 0} members`);
    } catch (e) {
      toast.error('Error', e instanceof Error ? e.message : 'Could not seed pools');
    } finally {
      setBusy(false);
      setLoading(false);
    }
  };

  const selected = pools.find((p) => p.id === selectedId);

  return (
    <PageShell>
      <PageHeader
        icon={Users}
        title="Talent pools"
        subtitle="Silver medalists & keep-warm CRM — consent required to retain"
      >
        <PermissionGate permission="CREATE_CANDIDATE">
          <div className="flex flex-wrap items-center gap-2">
            {pools.length === 0 && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={busy}
                onClick={() => void seedDemoPools()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-brand-200 bg-brand-50 text-brand-700 text-sm font-semibold disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Load sample data
              </motion.button>
            )}
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold shadow-md shadow-brand-500/20 hover:bg-brand-700"
            >
              <Plus className="w-4 h-4" /> New pool
            </motion.button>
          </div>
        </PermissionGate>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <aside className="lg:col-span-4 rounded-2xl border border-stone-200 bg-white p-3 shadow-[var(--shadow-card)] max-h-[70vh] overflow-y-auto">
          <p className="px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Pools · {pools.length}
          </p>
          {loading ? (
            <div className="py-14 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
            </div>
          ) : pools.length === 0 ? (
            <EmptyState
              icon={Archive}
              message="No pools yet"
              subMessage="Create a keep-warm or silver-medalist pool, or load sample data."
              className="py-8"
            />
          ) : (
            <div className="space-y-1.5">
              {pools.map((p) => {
                const active = selectedId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`w-full text-left px-3 py-3 rounded-xl border transition-all ${
                      active
                        ? 'border-brand-300 bg-gradient-to-br from-brand-50 to-white shadow-sm'
                        : 'border-transparent hover:bg-stone-50 hover:border-stone-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-stone-900 leading-snug">{p.name}</p>
                      <span className="text-[11px] font-bold tabular-nums text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded-md">
                        {p._count?.members ?? 0}
                      </span>
                    </div>
                    <span
                      className={`inline-flex mt-2 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md border ${poolTone(p.poolType)}`}
                    >
                      {POOL_TYPES.find((t) => t.value === p.poolType)?.label || p.poolType}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        <div className="lg:col-span-8 space-y-3">
          {selected ? (
            <>
              <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-[var(--shadow-card)] flex flex-wrap items-start gap-3 justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-stone-900 tracking-tight">{selected.name}</h2>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md border ${poolTone(selected.poolType)}`}
                    >
                      {POOL_TYPES.find((t) => t.value === selected.poolType)?.label || selected.poolType}
                    </span>
                  </div>
                  <p className="text-sm text-stone-500 mt-1">
                    {selected.description || 'No description — add context when you create the next pool.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAddOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:border-brand-300 hover:text-brand-700 bg-white"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Add member
                  </button>
                  <button
                    type="button"
                    onClick={() => setCampaignOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold shadow-sm shadow-brand-500/20 hover:bg-brand-700"
                  >
                    <Send className="w-3.5 h-3.5" /> Campaign
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-3 sm:p-4 shadow-[var(--shadow-card)]">
                <div className="flex items-center gap-2 mb-2.5 px-0.5">
                  <Filter className="w-3.5 h-3.5 text-stone-400" />
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Filter members</p>
                </div>
                <div className="flex flex-wrap gap-2 items-end">
                  <div className="relative flex-1 min-w-[140px]">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />
                    <input
                      value={filterSkills}
                      onChange={(e) => setFilterSkills(e.target.value)}
                      placeholder="Skills…"
                      className="w-full pl-8 pr-2 py-2 rounded-xl border border-stone-200 text-xs outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                    />
                  </div>
                  <div className="relative flex-1 min-w-[120px]">
                    <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />
                    <input
                      value={filterLocation}
                      onChange={(e) => setFilterLocation(e.target.value)}
                      placeholder="Location…"
                      className="w-full pl-8 pr-2 py-2 rounded-xl border border-stone-200 text-xs outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                    />
                  </div>
                  <label className="flex flex-col gap-0.5 text-[10px] font-semibold text-stone-500">
                    After
                    <input
                      type="date"
                      value={filterContactedAfter}
                      onChange={(e) => setFilterContactedAfter(e.target.value)}
                      className="px-2 py-2 rounded-xl border border-stone-200 text-xs text-stone-800 font-normal"
                    />
                  </label>
                  <label className="flex flex-col gap-0.5 text-[10px] font-semibold text-stone-500">
                    Before
                    <input
                      type="date"
                      value={filterContactedBefore}
                      onChange={(e) => setFilterContactedBefore(e.target.value)}
                      className="px-2 py-2 rounded-xl border border-stone-200 text-xs text-stone-800 font-normal"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => selectedId && void loadMembers(selectedId)}
                    className="px-3.5 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
                  >
                    Apply
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white shadow-[var(--shadow-card)] max-h-[42vh] overflow-y-auto divide-y divide-stone-100">
                {members.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    message="No members match"
                    subMessage="Try clearing filters or add a consented candidate to this pool."
                    className="py-10"
                  />
                ) : (
                  members.map((m) => {
                    const skills = skillList(m.candidate.skills);
                    return (
                      <div
                        key={m.id}
                        className="px-4 py-3.5 flex flex-wrap items-start gap-3 hover:bg-stone-50/70 transition-colors"
                      >
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-teal-700 text-white text-xs font-bold flex items-center justify-center flex-shrink-0 shadow-sm shadow-brand-500/20">
                          {initials(m.candidate.name)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-stone-900">{m.candidate.name}</p>
                            {m.candidate.talentPoolConsent && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-md">
                                <ShieldCheck className="w-3 h-3" /> Consent
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-stone-500 mt-0.5">
                            {m.candidate.currentTitle || 'No title'}
                            {m.candidate.location ? ` · ${m.candidate.location}` : ''}
                            {m.addedReason ? ` · ${m.addedReason}` : ''}
                          </p>
                          {skills.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {skills.map((s) => (
                                <span
                                  key={s}
                                  className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 border border-stone-200/80"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-400 font-medium whitespace-nowrap">
                          {m.lastContactedAt
                            ? `Contacted ${new Date(m.lastContactedAt).toLocaleDateString()}`
                            : 'Never contacted'}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="rounded-2xl border border-stone-200 bg-gradient-to-br from-white to-brand-50/40 p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-3">
                <p className="text-sm font-bold text-stone-900 inline-flex items-center gap-1.5">
                  <span className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm shadow-brand-500/25">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  Suggest for open job
                </p>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={suggestJobId}
                    onChange={(e) => setSuggestJobId(e.target.value)}
                    className="flex-1 min-w-[160px] rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                  >
                    <option value="">Select job…</option>
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!suggestJobId || busy}
                    onClick={() => void loadSuggestions()}
                    className="px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50 hover:bg-brand-700 shadow-sm shadow-brand-500/20"
                  >
                    Find matches
                  </button>
                </div>
                {suggestions.length > 0 && (
                  <ul className="space-y-1.5 text-sm max-h-40 overflow-y-auto">
                    {suggestions.map((s) => (
                      <li
                        key={s.candidateId}
                        className="flex justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-stone-100"
                      >
                        <span>
                          {s.name}{' '}
                          <span className="text-stone-400 text-xs">({s.poolName})</span>
                        </span>
                        <span className="font-bold text-brand-700 tabular-nums">{s.matchPercent}%</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-stone-200 bg-white/60 p-12">
              <EmptyState
                icon={Archive}
                message="Select or create a pool"
                subMessage="Keep strong runners warm and re-engage them when a matching role opens."
              />
            </div>
          )}
        </div>
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create talent pool" size="md">
        <div className="space-y-3">
          <input value={newPool.name} onChange={(e) => setNewPool((p) => ({ ...p, name: e.target.value }))} placeholder="Pool name" className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" />
          <select value={newPool.poolType} onChange={(e) => setNewPool((p) => ({ ...p, poolType: e.target.value }))} className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm">
            {POOL_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <textarea value={newPool.description} onChange={(e) => setNewPool((p) => ({ ...p, description: e.target.value }))} placeholder="Description" rows={2} className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" />
          <button type="button" disabled={busy || !newPool.name.trim()} onClick={() => void createPool()} className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50">
            Create
          </button>
        </div>
      </Modal>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add to pool" description="Records GDPR talent-pool retention consent when adding." size="md">
        <div className="space-y-3">
          <select value={addCandidateId} onChange={(e) => setAddCandidateId(e.target.value)} className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm">
            <option value="">Select candidate…</option>
            {candidates.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input value={addReason} onChange={(e) => setAddReason(e.target.value)} placeholder="Reason (e.g. rejected — keep warm)" className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" />
          <button type="button" disabled={busy || !addCandidateId} onClick={() => void addMember()} className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50">
            Add with consent
          </button>
        </div>
      </Modal>

      <Modal open={campaignOpen} onClose={() => setCampaignOpen(false)} title="Re-engagement campaign" size="md">
        <div className="space-y-3">
          <select value={campaign.channel} onChange={(e) => setCampaign((c) => ({ ...c, channel: e.target.value }))} className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm">
            <option value="EMAIL">Email</option>
            <option value="SMS">SMS (requires smsOptIn + Twilio)</option>
          </select>
          {campaign.channel === 'EMAIL' && (
            <input value={campaign.subject} onChange={(e) => setCampaign((c) => ({ ...c, subject: e.target.value }))} placeholder="Subject" className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm" />
          )}
          <select
            value={campaign.sequenceId}
            onChange={(e) => setCampaign((c) => ({ ...c, sequenceId: e.target.value }))}
            className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm"
          >
            <option value="">No email sequence</option>
            {sequences.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <textarea
            value={campaign.message}
            onChange={(e) => setCampaign((c) => ({ ...c, message: e.target.value }))}
            placeholder="Hi {{candidateName}}, we have a new role that may fit…"
            rows={4}
            className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm"
          />
          <button type="button" disabled={busy || !campaign.message.trim()} onClick={() => void runCampaign()} className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50">
            Send to pool
          </button>
        </div>
      </Modal>
    </PageShell>
  );
}
