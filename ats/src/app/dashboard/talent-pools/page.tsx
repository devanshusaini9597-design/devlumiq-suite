'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users, Plus, Loader2, Search, Send, UserPlus, Archive, Sparkles,
  MapPin, ShieldCheck, Filter, Crown, RefreshCw, Target, Award,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import StatCard from '@/components/ui/StatCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { PermissionGate } from '@/components/PermissionGate';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';
import PremiumSelect from '@/components/ui/PremiumSelect';
import { CandidateSelector } from '@/components/ui/CandidateSelector';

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

type CandidateOption = { id: string; name: string; email?: string; position?: string };

const POOL_TYPES = [
  { value: 'silver_medalist', label: 'Silver medalist', description: 'Strong finalists from closed searches', tone: 'amber' },
  { value: 'keep_warm', label: 'Keep warm', description: 'Qualified talent for a later cycle', tone: 'brand' },
  { value: 'future_fit', label: 'Future fit', description: 'High potential, not yet ready', tone: 'sky' },
  { value: 'skill', label: 'Skill community', description: 'Organised by capability', tone: 'violet' },
  { value: 'general', label: 'General reserve', description: 'Broader pipeline inventory', tone: 'stone' },
] as const;

const REASONS_BY_TYPE: Record<string, { value: string; label: string; description: string }[]> = {
  silver_medalist: [
    { value: 'Finalist — role filled', label: 'Finalist — role filled', description: 'Offer went to another candidate' },
    { value: 'Strong runner-up', label: 'Strong runner-up', description: 'Advanced to late stages' },
    { value: 'Offer declined', label: 'Offer declined', description: 'Candidate chose another path' },
  ],
  keep_warm: [
    { value: 'Timing not right', label: 'Timing not right', description: 'Mutual interest, later start' },
    { value: 'Keep warm', label: 'Keep warm', description: 'Stay in regular contact' },
    { value: 'Future opening', label: 'Future opening', description: 'Role expected this year' },
  ],
  future_fit: [
    { value: 'Early career', label: 'Early career', description: 'Revisit after more experience' },
    { value: 'Skills developing', label: 'Skills developing', description: 'Capability gap is closeable' },
    { value: 'Revisit later', label: 'Revisit later', description: 'Not a current-cycle match' },
  ],
  skill: [
    { value: 'Core skill match', label: 'Core skill match', description: 'Primary capability alignment' },
    { value: 'Adjacent skill', label: 'Adjacent skill', description: 'Transferable expertise' },
    { value: 'Certification track', label: 'Certification track', description: 'Credential in progress' },
  ],
  general: [
    { value: 'Pipeline reserve', label: 'Pipeline reserve', description: 'Hold for upcoming demand' },
    { value: 'Referral', label: 'Referral', description: 'Introduced by a trusted source' },
    { value: 'Sourced', label: 'Sourced', description: 'Proactive outreach' },
  ],
};

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'Talent community operations',
    body: 'This workspace retains consented talent, organises them by hiring intent, and re-engages the right people when a matching role opens.',
    target: '[data-tour="pools-header"]',
  },
  {
    id: 'kpis',
    title: 'Live community metrics',
    body: 'Pool count, membership, consent coverage, and uncontacted talent update as you add members or run campaigns.',
    target: '[data-tour="pools-stats"]',
  },
  {
    id: 'library',
    title: 'Pool library',
    body: 'Search and filter communities in real time. Selecting a pool loads its membership and campaign tools immediately.',
    target: '[data-tour="pools-library"]',
  },
  {
    id: 'members',
    title: 'Membership and filters',
    body: 'Skills, location, and last-contact windows apply live. Every member row reflects consent status and engagement history.',
    target: '[data-tour="pools-members"]',
  },
  {
    id: 'actions',
    title: 'Enrol, campaign, match',
    body: 'Enrol a candidate with a reason that follows the pool type, launch a re-engagement campaign, or match members to an open requisition.',
    target: '[data-tour="pools-actions"]',
  },
];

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

function campaignDraft(poolType: string, channel: string, poolName: string) {
  if (channel === 'SMS') {
    return {
      subject: '',
      message: `Hi {{candidateName}} — a new role may be a strong fit from our ${poolName} community. Reply if you would like a conversation.`,
    };
  }
  const subjectByType: Record<string, string> = {
    silver_medalist: `A new opportunity following your previous process`,
    keep_warm: `Staying in touch — a role that may interest you`,
    future_fit: `An opportunity as your experience has grown`,
    skill: `A role aligned with your expertise`,
    general: `An opportunity from our talent community`,
  };
  return {
    subject: subjectByType[poolType] || 'An opportunity from our talent community',
    message: `Hi {{candidateName}},\n\nWe are reaching out from the ${poolName} community because a current opening may align with your background. If you would like to explore it, reply to this note and a recruiter will follow up.\n\nKind regards`,
  };
}

export default function TalentPoolsPage() {
  const toast = useToast();
  const [pools, setPools] = useState<Pool[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [poolQuery, setPoolQuery] = useState('');
  const [poolTypeFilter, setPoolTypeFilter] = useState('all');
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
  const [addCandidate, setAddCandidate] = useState<CandidateOption | null>(null);
  const [addReason, setAddReason] = useState(REASONS_BY_TYPE.silver_medalist[0].value);
  const [candidates, setCandidates] = useState<CandidateOption[]>([]);
  const [jobs, setJobs] = useState<Array<{ id: string; title: string }>>([]);
  const [suggestJobId, setSuggestJobId] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{
    candidateId: string; name: string; matchPercent: number; poolName: string; email: string;
  }>>([]);
  const [busy, setBusy] = useState(false);

  const selected = pools.find((p) => p.id === selectedId) ?? null;

  const loadPools = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await fetch('/api/talent-pools', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to load communities');
      const next: Pool[] = data.pools ?? [];
      setPools(next);
      setSelectedId((current) => current && next.some((p) => p.id === current) ? current : next[0]?.id ?? null);
    } catch {
      toast.error('Unable to load talent communities');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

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
    if (!selectedId) {
      setMembers([]);
      return;
    }
    const timer = window.setTimeout(() => void loadMembers(selectedId), 250);
    return () => window.clearTimeout(timer);
  }, [selectedId, loadMembers]);

  useEffect(() => {
    const id = window.setInterval(() => void loadPools(true), 25000);
    return () => window.clearInterval(id);
  }, [loadPools]);

  useEffect(() => {
    fetch('/api/candidates?limit=200', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setCandidates((d?.candidates ?? []).map((c: CandidateOption) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        position: c.position,
      }))))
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

  const applyPoolType = (poolType: string) => {
    const meta = POOL_TYPES.find((t) => t.value === poolType);
    setNewPool((p) => ({
      ...p,
      poolType,
      description: p.description.trim() ? p.description : (meta?.description || ''),
    }));
  };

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
      if (!res.ok) throw new Error(data.error || 'Unable to create community');
      toast.success('Community published', data.pool.name);
      setCreateOpen(false);
      setNewPool({ name: '', description: '', poolType: 'silver_medalist' });
      await loadPools();
      setSelectedId(data.pool.id);
    } catch (e: unknown) {
      toast.error('Unable to publish community', e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  };

  const addMember = async () => {
    if (!selectedId || !addCandidate?.id) return;
    setBusy(true);
    try {
      const grant = await fetch('/api/talent-pools/consent', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId: addCandidate.id, consent: true }),
      });
      if (!grant.ok) {
        const g = await grant.json().catch(() => ({}));
        throw new Error(g.error || 'Unable to record retention consent');
      }

      const res = await fetch(`/api/talent-pools/${selectedId}/members`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId: addCandidate.id, addedReason: addReason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || (data.added ?? 0) === 0) {
        throw new Error(data.error || data.skipped?.[0]?.reason || 'Unable to enrol member');
      }

      toast.success('Member enrolled', 'Retention consent recorded and the profile was added');
      setAddOpen(false);
      setAddCandidate(null);
      await loadMembers(selectedId);
      await loadPools(true);
    } catch (e: unknown) {
      toast.error('Enrolment unsuccessful', e instanceof Error ? e.message : 'Request failed');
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
      if (!res.ok) throw new Error(data.error || 'Unable to launch campaign');
      toast.success('Campaign launched', `${data.sent} delivered · ${data.skipped} skipped · ${data.failed} failed`);
      setCampaignOpen(false);
      setCampaign({ channel: 'EMAIL', subject: '', message: '', sequenceId: '' });
      await loadMembers(selectedId);
    } catch (e: unknown) {
      toast.error('Campaign unsuccessful', e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  };

  const loadSuggestions = useCallback(async (jobId: string) => {
    if (!jobId) {
      setSuggestions([]);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/talent-pools/suggest?jobId=${jobId}`, { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to match talent');
      setSuggestions(data.suggestions ?? []);
    } catch (e: unknown) {
      toast.error('Matching unsuccessful', e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }, [toast]);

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
      if (!res.ok) throw new Error(data.error || 'Unable to load sample communities');
      await loadPools();
      toast.success('Sample communities ready', `${data.pools ?? 0} pools · ${data.members ?? 0} members`);
    } catch (e) {
      toast.error('Unable to seed communities', e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  };

  const openAdd = () => {
    const reasons = REASONS_BY_TYPE[selected?.poolType || 'general'] || REASONS_BY_TYPE.general;
    setAddReason(reasons[0].value);
    setAddCandidate(null);
    setAddOpen(true);
  };

  const openCampaign = () => {
    const draft = campaignDraft(selected?.poolType || 'general', 'EMAIL', selected?.name || 'talent community');
    setCampaign({ channel: 'EMAIL', subject: draft.subject, message: draft.message, sequenceId: '' });
    setCampaignOpen(true);
  };

  const visiblePools = useMemo(() => {
    const q = poolQuery.toLowerCase().trim();
    return pools.filter((p) => {
      const matchesType = poolTypeFilter === 'all' || p.poolType === poolTypeFilter;
      const matchesQuery = !q || p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [pools, poolQuery, poolTypeFilter]);

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { all: pools.length };
    for (const p of pools) counts[p.poolType] = (counts[p.poolType] || 0) + 1;
    return counts;
  }, [pools]);

  const memberStats = useMemo(() => {
    const consented = members.filter((m) => m.candidate.talentPoolConsent).length;
    const uncontacted = members.filter((m) => !m.lastContactedAt).length;
    return { consented, uncontacted };
  }, [members]);

  const totalMembers = pools.reduce((sum, p) => sum + (p._count?.members ?? 0), 0);
  const reasonOptions = REASONS_BY_TYPE[selected?.poolType || newPool.poolType] || REASONS_BY_TYPE.general;
  const jobOptions = jobs.map((j) => ({ value: j.id, label: j.title, description: 'Open requisition' }));
  const sequenceOptions = [
    { value: '', label: 'Single message only', description: 'No automated follow-up' },
    ...sequences.map((s) => ({ value: s.id, label: s.name, description: 'Email sequence' })),
  ];
  const createTypeMeta = POOL_TYPES.find((t) => t.value === newPool.poolType);

  return (
    <PageShell>
      <PageTour steps={TOUR_STEPS} storageKey="ats-talent-pools-tour-seen-v1" />

      <div data-tour="pools-header">
        <PageHeader
          icon={Users}
          title="Talent community operations"
          subtitle="Organise consented talent by hiring intent, keep communities warm, and re-engage the strongest matches when a requisition opens."
        >
          <span className="px-2 py-0.5 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-700 rounded-lg text-xs font-bold shrink-0">
            <Crown className="w-3 h-3 inline mr-1" />Enterprise
          </span>
          <button
            type="button"
            onClick={() => void loadPools()}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-600 hover:bg-stone-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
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
                  Load sample communities
                </motion.button>
              )}
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setNewPool({ name: '', description: POOL_TYPES[0].description, poolType: 'silver_medalist' });
                  setCreateOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold shadow-md shadow-brand-500/20 hover:bg-brand-700"
              >
                <Plus className="w-4 h-4" /> Create community
              </motion.button>
            </div>
          </PermissionGate>
        </PageHeader>
      </div>

      <div data-tour="pools-stats" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Active communities" value={pools.length} icon={Users} iconClassName="text-brand-600 bg-brand-50" sub="Published" />
        <StatCard label="Enrolled members" value={totalMembers} icon={UserPlus} iconClassName="text-sky-600 bg-sky-50" sub="Across pools" />
        <StatCard label="Consent on file" value={selected ? memberStats.consented : '—'} icon={ShieldCheck} iconClassName="text-emerald-600 bg-emerald-50" sub={selected ? 'Selected pool' : 'Select a pool'} />
        <StatCard label="Awaiting outreach" value={selected ? memberStats.uncontacted : '—'} icon={Award} iconClassName="text-amber-600 bg-amber-50" sub="Never contacted" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <aside data-tour="pools-library" className="lg:col-span-4 rounded-2xl border border-stone-200 bg-white p-3 shadow-[var(--shadow-card)] max-h-[70vh] overflow-y-auto">
          <div className="space-y-2.5 mb-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                value={poolQuery}
                onChange={(e) => setPoolQuery(e.target.value)}
                placeholder="Search communities…"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
              />
            </div>
            <PremiumSelect
              value={poolTypeFilter}
              onChange={setPoolTypeFilter}
              options={[
                { value: 'all', label: 'All community types', description: `${typeCounts.all || 0} published` },
                ...POOL_TYPES.filter((t) => (typeCounts[t.value] || 0) > 0 || t.value === poolTypeFilter).map((t) => ({
                  value: t.value,
                  label: t.label,
                  description: `${typeCounts[t.value] || 0} · ${t.description}`,
                })),
              ]}
            />
          </div>
          <p className="px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Communities · {visiblePools.length}
          </p>
          {loading ? (
            <div className="py-14 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
            </div>
          ) : visiblePools.length === 0 ? (
            <EmptyState
              icon={Archive}
              message={pools.length === 0 ? 'No communities published' : 'No communities match the current view'}
              subMessage={pools.length === 0 ? 'Create a community or load sample data to begin retention work.' : 'Adjust search or community type to broaden results.'}
              className="py-8"
            />
          ) : (
            <div className="space-y-1.5">
              {visiblePools.map((p) => {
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
              <div data-tour="pools-actions" className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-[var(--shadow-card)] flex flex-wrap items-start gap-3 justify-between">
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
                    {selected.description || 'No operating brief on file. Add context when you publish the next community.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={openAdd}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:border-brand-300 hover:text-brand-700 bg-white"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Enrol member
                  </button>
                  <button
                    type="button"
                    onClick={openCampaign}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold shadow-sm shadow-brand-500/20 hover:bg-brand-700"
                  >
                    <Send className="w-3.5 h-3.5" /> Launch campaign
                  </button>
                </div>
              </div>

              <div data-tour="pools-members" className="space-y-3">
                <div className="rounded-2xl border border-stone-200 bg-white p-3 sm:p-4 shadow-[var(--shadow-card)]">
                  <div className="flex items-center gap-2 mb-2.5 px-0.5">
                    <Filter className="w-3.5 h-3.5 text-stone-400" />
                    <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Live member filters</p>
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
                      Contacted after
                      <input
                        type="date"
                        value={filterContactedAfter}
                        onChange={(e) => setFilterContactedAfter(e.target.value)}
                        className="px-2 py-2 rounded-xl border border-stone-200 text-xs text-stone-800 font-normal"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5 text-[10px] font-semibold text-stone-500">
                      Contacted before
                      <input
                        type="date"
                        value={filterContactedBefore}
                        onChange={(e) => setFilterContactedBefore(e.target.value)}
                        className="px-2 py-2 rounded-xl border border-stone-200 text-xs text-stone-800 font-normal"
                      />
                    </label>
                  </div>
                </div>

                <div className="rounded-2xl border border-stone-200 bg-white shadow-[var(--shadow-card)] max-h-[42vh] overflow-y-auto divide-y divide-stone-100">
                  {members.length === 0 ? (
                    <EmptyState
                      icon={Users}
                      message="No members match the current view"
                      subMessage="Clear filters or enrol a consented candidate in this community."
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
                                  <ShieldCheck className="w-3 h-3" /> Consent on file
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-stone-500 mt-0.5">
                              {m.candidate.currentTitle || 'No title on record'}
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
                              ? `Last outreach ${new Date(m.lastContactedAt).toLocaleDateString()}`
                              : 'No outreach recorded'}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-gradient-to-br from-white to-brand-50/40 p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-3">
                <p className="text-sm font-bold text-stone-900 inline-flex items-center gap-1.5">
                  <span className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm shadow-brand-500/25">
                    <Target className="w-4 h-4" />
                  </span>
                  Match to an open requisition
                </p>
                <div className="flex flex-wrap gap-2 items-end">
                  <div className="flex-1 min-w-[200px]">
                    <PremiumSelect
                      value={suggestJobId}
                      onChange={(v) => {
                        setSuggestJobId(v);
                        void loadSuggestions(v);
                      }}
                      options={jobOptions}
                      allowEmpty
                      emptyLabel="Select a requisition"
                      placeholder="Select a requisition"
                    />
                  </div>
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
                {suggestJobId && !busy && suggestions.length === 0 && (
                  <p className="text-xs text-stone-500">No consented matches for this requisition yet.</p>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-stone-200 bg-white/60 p-12">
              <EmptyState
                icon={Archive}
                message="Select or publish a community"
                subMessage="Retain strong runners with consent, then re-engage them when a matching requisition opens."
              />
            </div>
          )}
        </div>
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Publish talent community" size="md">
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Community name</label>
            <input
              value={newPool.name}
              onChange={(e) => setNewPool((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Senior engineering silver medalists"
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Community type</label>
            <PremiumSelect
              value={newPool.poolType}
              onChange={applyPoolType}
              options={POOL_TYPES.map((t) => ({ value: t.value, label: t.label, description: t.description }))}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Operating brief</label>
            <textarea
              value={newPool.description}
              onChange={(e) => setNewPool((p) => ({ ...p, description: e.target.value }))}
              placeholder={createTypeMeta?.description || 'Describe who belongs here and when to re-engage them.'}
              rows={3}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            />
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs text-stone-600">
            <p className="font-semibold text-stone-800">Live brief</p>
            <p className="mt-1">{newPool.name.trim() || 'Untitled community'} · {createTypeMeta?.label}</p>
            <p className="mt-0.5">{newPool.description.trim() || createTypeMeta?.description}</p>
          </div>
          <button type="button" disabled={busy || !newPool.name.trim()} onClick={() => void createPool()} className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50">
            {busy ? 'Publishing…' : 'Publish community'}
          </button>
        </div>
      </Modal>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Enrol member" description="Enrolment records GDPR talent-community retention consent." size="md">
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Candidate</label>
            <CandidateSelector
              candidates={candidates}
              selected={addCandidate}
              onSelect={(c) => setAddCandidate(c as CandidateOption)}
              subtitle="position"
              placeholder="Search the talent pipeline"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Enrolment reason</label>
            <PremiumSelect
              value={addReason}
              onChange={setAddReason}
              options={reasonOptions}
            />
          </div>
          <p className="text-xs text-stone-500">
            Reasons follow the selected community type ({POOL_TYPES.find((t) => t.value === selected?.poolType)?.label || 'General reserve'}).
          </p>
          <button type="button" disabled={busy || !addCandidate?.id} onClick={() => void addMember()} className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50">
            {busy ? 'Enrolling…' : 'Enrol with consent'}
          </button>
        </div>
      </Modal>

      <Modal open={campaignOpen} onClose={() => setCampaignOpen(false)} title="Launch re-engagement campaign" size="md">
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Channel</label>
            <PremiumSelect
              value={campaign.channel}
              onChange={(channel) => {
                const draft = campaignDraft(selected?.poolType || 'general', channel, selected?.name || 'talent community');
                setCampaign((c) => ({
                  ...c,
                  channel,
                  subject: channel === 'EMAIL' ? (c.subject.trim() ? c.subject : draft.subject) : '',
                  message: c.message.trim() && c.message !== campaignDraft(selected?.poolType || 'general', c.channel, selected?.name || 'talent community').message
                    ? c.message
                    : draft.message,
                }));
              }}
              options={[
                { value: 'EMAIL', label: 'Email', description: 'Delivered to consented addresses' },
                { value: 'SMS', label: 'SMS', description: 'Requires smsOptIn and Twilio' },
              ]}
            />
          </div>
          {campaign.channel === 'EMAIL' && (
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Subject</label>
              <input
                value={campaign.subject}
                onChange={(e) => setCampaign((c) => ({ ...c, subject: e.target.value }))}
                placeholder="Subject line"
                className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Follow-up sequence</label>
            <PremiumSelect
              value={campaign.sequenceId}
              onChange={(sequenceId) => setCampaign((c) => ({ ...c, sequenceId }))}
              options={sequenceOptions}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Message</label>
            <textarea
              value={campaign.message}
              onChange={(e) => setCampaign((c) => ({ ...c, message: e.target.value }))}
              placeholder="Hi {{candidateName}}, we have a new role that may fit…"
              rows={4}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            />
          </div>
          <div className="rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-xs text-stone-600">
            Delivery preview · {campaign.channel === 'SMS' ? 'SMS' : 'Email'} to consented members of {selected?.name || 'this community'}
            {campaign.channel === 'EMAIL' && campaign.subject ? ` · “${campaign.subject}”` : ''}
          </div>
          <button type="button" disabled={busy || !campaign.message.trim()} onClick={() => void runCampaign()} className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold disabled:opacity-50">
            {busy ? 'Launching…' : 'Launch to community'}
          </button>
        </div>
      </Modal>
    </PageShell>
  );
}
