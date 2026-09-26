'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Gift, DollarSign, CheckCircle, Clock, XCircle, UserPlus,
  Crown, Plus, Search, Award, Share2, Building2, Zap, Target, Percent, X, RefreshCw,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import StatCard from '@/components/ui/StatCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { format } from 'date-fns';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';
import PremiumSelect from '@/components/ui/PremiumSelect';

type Referral = {
  id: string;
  candidateName: string;
  candidateEmail: string;
  relationship: string | null;
  status: string;
  rewardStatus: string;
  rewardAmount: number | null;
  rewardCurrency: string;
  referrer: { name: string; email: string };
  program: { name: string; rewardAmount: number; rewardCurrency: string };
  createdAt: string;
  updatedAt: string;
};

type ReferralProgram = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  rewardType: string;
  rewardAmount: number;
  rewardCurrency: string;
  rewardTiming: string;
  minDaysEmployed: number;
  _count?: { referrals: number };
};

const REWARD_TYPES = [
  { value: 'cash', label: 'Cash bonus', description: 'Paid after eligibility is met' },
  { value: 'gift_card', label: 'Gift card', description: 'Prepaid reward voucher' },
  { value: 'pto', label: 'Additional leave', description: 'Extra paid time off' },
  { value: 'other', label: 'Custom reward', description: 'Non-standard incentive' },
];

const CURRENCIES = [
  { value: 'USD', label: 'USD ($)', description: 'United States dollar' },
  { value: 'EUR', label: 'EUR (€)', description: 'Euro' },
  { value: 'GBP', label: 'GBP (£)', description: 'British pound' },
  { value: 'INR', label: 'INR (₹)', description: 'Indian rupee' },
];

const TIMING_OPTIONS = [
  { value: 'hire', label: 'On hire', description: 'Payable when the candidate starts' },
  { value: 'probation_end', label: 'After probation', description: 'Default 90-day hold' },
  { value: 'custom', label: 'Custom tenure', description: 'Set a minimum employment window' },
];

const AMOUNTS_BY_TYPE: Record<string, { value: string; label: string }[]> = {
  cash: [
    { value: '1000', label: '$1,000' },
    { value: '2000', label: '$2,000' },
    { value: '5000', label: '$5,000' },
    { value: '10000', label: '$10,000' },
  ],
  gift_card: [
    { value: '100', label: '100' },
    { value: '250', label: '250' },
    { value: '500', label: '500' },
  ],
  pto: [
    { value: '1', label: '1 day' },
    { value: '3', label: '3 days' },
    { value: '5', label: '5 days' },
  ],
  other: [
    { value: '0', label: 'Unspecified' },
    { value: '500', label: '500' },
  ],
};

const RELATIONSHIPS = [
  { value: 'Former colleague', label: 'Former colleague', description: 'Worked together previously' },
  { value: 'Manager', label: 'Manager', description: 'Previous reporting relationship' },
  { value: 'University', label: 'University', description: 'Academic connection' },
  { value: 'Personal network', label: 'Personal network', description: 'Trusted personal introduction' },
  { value: 'Industry contact', label: 'Industry contact', description: 'Professional community' },
];

const REFERRAL_STATUSES = [
  { value: 'submitted', label: 'Submitted' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interviewing', label: 'In process' },
  { value: 'hired', label: 'Hired' },
  { value: 'rejected', label: 'Not progressed' },
];

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'Referral operations',
    body: 'Govern employee-sourced hiring: publish incentive programmes, capture introductions, and advance each referral through a controlled status path.',
    target: '[data-tour="ref-header"]',
  },
  {
    id: 'kpis',
    title: 'Programme performance',
    body: 'Volume, hires, conversion, and reward liability update as status changes are recorded.',
    target: '[data-tour="ref-stats"]',
  },
  {
    id: 'filters',
    title: 'Live pipeline controls',
    body: 'Search and stage filters apply immediately. Counts reflect the current book of referrals.',
    target: '[data-tour="ref-filters"]',
  },
  {
    id: 'workspace',
    title: 'Referrals and programmes',
    body: 'Switch between introductions and incentive design. Update a referral stage from the row — the workspace refreshes without a reload.',
    target: '[data-tour="ref-workspace"]',
  },
];

function currencySymbol(code: string) {
  return ({ USD: '$', EUR: '€', GBP: '£', INR: '₹' } as Record<string, string>)[code] || `${code} `;
}

function timingLabel(value: string) {
  return TIMING_OPTIONS.find((t) => t.value === value)?.label || value.replace('_', ' ');
}

function rewardTypeLabel(value: string) {
  return REWARD_TYPES.find((t) => t.value === value)?.label || value;
}

export default function ReferralsPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'referrals' | 'programs'>('referrals');
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [programs, setPrograms] = useState<ReferralProgram[]>([]);
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string }>>([]);
  const [sessionUserId, setSessionUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [programFilter, setProgramFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReferralModal, setShowReferralModal] = useState(false);

  const [newProgram, setNewProgram] = useState({
    name: '',
    description: '',
    rewardType: 'cash',
    rewardAmount: 1000,
    rewardCurrency: 'USD',
    rewardTiming: 'hire',
    minDaysEmployed: 0,
  });
  const [creatingProgram, setCreatingProgram] = useState(false);

  const [newReferral, setNewReferral] = useState({
    programId: '',
    referrerId: '',
    candidateName: '',
    candidateEmail: '',
    relationship: 'Former colleague',
    notes: '',
  });
  const [creatingReferral, setCreatingReferral] = useState(false);

  const fetchReferrals = useCallback(async () => {
    try {
      const res = await fetch('/api/referrals', { credentials: 'include' });
      if (res.ok) setReferrals(await res.json() || []);
    } catch { /* keep snapshot */ }
  }, []);

  const fetchPrograms = useCallback(async () => {
    try {
      const res = await fetch('/api/referrals/programs', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setPrograms(data.programs || []);
      }
    } catch { /* keep snapshot */ }
  }, []);

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    await Promise.all([fetchReferrals(), fetchPrograms()]);
    setLoading(false);
    setRefreshing(false);
  }, [fetchPrograms, fetchReferrals]);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => void refresh(true), 25000);
    return () => window.clearInterval(id);
  }, [refresh]);

  useEffect(() => {
    fetch('/api/auth/session', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const id = d?.user?.id || d?.id || '';
        if (id) {
          setSessionUserId(id);
          setNewReferral((p) => ({ ...p, referrerId: p.referrerId || id }));
        }
      })
      .catch(() => {});
    fetch('/api/users', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUsers(d?.users || []))
      .catch(() => {});
  }, []);

  const applyRewardType = (rewardType: string) => {
    const first = AMOUNTS_BY_TYPE[rewardType]?.[0];
    setNewProgram((p) => ({
      ...p,
      rewardType,
      rewardAmount: first ? Number(first.value) : p.rewardAmount,
      description: p.description.trim()
        ? p.description
        : `${REWARD_TYPES.find((t) => t.value === rewardType)?.label || 'Incentive'} programme for employee-sourced hires.`,
    }));
  };

  const applyTiming = (rewardTiming: string) => {
    setNewProgram((p) => ({
      ...p,
      rewardTiming,
      minDaysEmployed: rewardTiming === 'hire' ? 0 : rewardTiming === 'probation_end' ? 90 : Math.max(p.minDaysEmployed, 30),
    }));
  };

  const createProgram = async () => {
    if (!newProgram.name.trim()) {
      toast.warning('Enter a programme name');
      return;
    }
    setCreatingProgram(true);
    try {
      const res = await fetch('/api/referrals/programs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(newProgram),
      });
      if (res.ok) {
        const data = await res.json();
        setPrograms((prev) => [data.program, ...prev]);
        setShowCreateModal(false);
        setNewProgram({ name: '', description: '', rewardType: 'cash', rewardAmount: 1000, rewardCurrency: 'USD', rewardTiming: 'hire', minDaysEmployed: 0 });
        toast.success('Programme published', `${newProgram.name} is now available for introductions`);
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Unable to publish programme');
      }
    } catch {
      toast.error('Unable to publish programme');
    } finally {
      setCreatingProgram(false);
    }
  };

  const createReferral = async () => {
    if (!newReferral.programId || !newReferral.candidateName.trim() || !newReferral.candidateEmail.trim()) {
      toast.warning('Programme, candidate name, and email are required');
      return;
    }
    setCreatingReferral(true);
    try {
      const res = await fetch('/api/referrals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...newReferral,
          referrerId: newReferral.referrerId || sessionUserId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success('Introduction recorded');
        setShowReferralModal(false);
        setNewReferral({
          programId: programs[0]?.id || '',
          referrerId: sessionUserId,
          candidateName: '',
          candidateEmail: '',
          relationship: 'Former colleague',
          notes: '',
        });
        await fetchReferrals();
      } else {
        toast.error(data.error || 'Unable to record introduction');
      }
    } catch {
      toast.error('Unable to record introduction');
    } finally {
      setCreatingReferral(false);
    }
  };

  const updateReferralStatus = async (id: string, status: string) => {
    try {
      const res = await fetch('/api/referrals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setReferrals((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
        toast.success('Stage updated');
      } else {
        toast.error('Unable to update stage');
      }
    } catch {
      toast.error('Unable to update stage');
    }
  };

  const hiredCount = referrals.filter((r) => r.status === 'hired').length;
  const conversionRate = referrals.length > 0 ? Math.round((hiredCount / referrals.length) * 100) : 0;
  const totalRewards = referrals.reduce((sum, r) => sum + Number(r.rewardAmount || 0), 0);

  const filteredReferrals = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return referrals.filter((r) => {
      const matchesSearch = !q
        || r.candidateName.toLowerCase().includes(q)
        || r.candidateEmail.toLowerCase().includes(q)
        || r.referrer.name.toLowerCase().includes(q)
        || r.program.name.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      const matchesProgram = programFilter === 'all' || r.program.name === programFilter;
      return matchesSearch && matchesStatus && matchesProgram;
    });
  }, [referrals, searchQuery, statusFilter, programFilter]);

  const statusOptions = useMemo(() => ([
    { id: 'all', name: 'All stages', count: referrals.length },
    ...REFERRAL_STATUSES
      .filter((s) => referrals.some((r) => r.status === s.value) || s.value === statusFilter)
      .map((s) => ({ id: s.value, name: s.label, count: referrals.filter((r) => r.status === s.value).length })),
  ]), [referrals, statusFilter]);

  const programNames = useMemo(
    () => Array.from(new Set(referrals.map((r) => r.program.name))).sort(),
    [referrals],
  );

  const filteredPrograms = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return programs;
    return programs.filter((p) => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
  }, [programs, searchQuery]);

  const amountOptions = (AMOUNTS_BY_TYPE[newProgram.rewardType] || AMOUNTS_BY_TYPE.cash).map((opt) => ({
    ...opt,
    label: newProgram.rewardType === 'pto' ? opt.label : `${currencySymbol(newProgram.rewardCurrency)}${Number(opt.value).toLocaleString()}`,
  }));

  const selectedProgram = programs.find((p) => p.id === newReferral.programId);

  return (
    <PageShell>
      <PageTour steps={TOUR_STEPS} storageKey="ats-referrals-tour-seen-v1" />

      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowCreateModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b border-stone-100 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">Publish incentive programme</h2>
                  <p className="text-sm text-stone-500 mt-1">Define reward type, value, and eligibility. Fields update as you change the structure.</p>
                </div>
                <button type="button" onClick={() => setShowCreateModal(false)} className="p-2 rounded-lg hover:bg-stone-50">
                  <X className="w-4 h-4 text-stone-400" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Programme name</label>
                  <input
                    type="text"
                    value={newProgram.name}
                    onChange={(e) => setNewProgram({ ...newProgram, name: e.target.value })}
                    placeholder="e.g. Engineering introduction programme"
                    className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Reward type</label>
                  <PremiumSelect value={newProgram.rewardType} onChange={applyRewardType} options={REWARD_TYPES} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Operating brief</label>
                  <textarea
                    value={newProgram.description}
                    onChange={(e) => setNewProgram({ ...newProgram, description: e.target.value })}
                    placeholder="Who is eligible and when the reward is released."
                    rows={3}
                    className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400 outline-none resize-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {newProgram.rewardType !== 'pto' && (
                    <div>
                      <label className="block text-sm font-medium text-stone-700 mb-1.5">Currency</label>
                      <PremiumSelect
                        value={newProgram.rewardCurrency}
                        onChange={(rewardCurrency) => setNewProgram((p) => ({ ...p, rewardCurrency }))}
                        options={CURRENCIES}
                      />
                    </div>
                  )}
                  <div className={newProgram.rewardType === 'pto' ? 'sm:col-span-2' : ''}>
                    <label className="block text-sm font-medium text-stone-700 mb-1.5">
                      {newProgram.rewardType === 'pto' ? 'Leave days' : 'Reward value'}
                    </label>
                    <PremiumSelect
                      value={String(newProgram.rewardAmount)}
                      onChange={(v) => setNewProgram((p) => ({ ...p, rewardAmount: Number(v) }))}
                      options={amountOptions}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1.5">Release timing</label>
                    <PremiumSelect value={newProgram.rewardTiming} onChange={applyTiming} options={TIMING_OPTIONS} />
                  </div>
                  {newProgram.rewardTiming !== 'hire' && (
                    <div>
                      <label className="block text-sm font-medium text-stone-700 mb-1.5">Minimum tenure (days)</label>
                      <PremiumSelect
                        value={String(newProgram.minDaysEmployed)}
                        onChange={(v) => setNewProgram((p) => ({ ...p, minDaysEmployed: Number(v) }))}
                        options={[
                          { value: '30', label: '30 days' },
                          { value: '60', label: '60 days' },
                          { value: '90', label: '90 days' },
                          { value: '180', label: '180 days' },
                        ]}
                      />
                    </div>
                  )}
                </div>
                <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs text-stone-600">
                  <p className="font-semibold text-stone-800">Live programme brief</p>
                  <p className="mt-1">{newProgram.name.trim() || 'Untitled programme'}</p>
                  <p className="mt-0.5">
                    {rewardTypeLabel(newProgram.rewardType)} · {newProgram.rewardType === 'pto' ? `${newProgram.rewardAmount} days` : `${currencySymbol(newProgram.rewardCurrency)}${Number(newProgram.rewardAmount).toLocaleString()}`} · {timingLabel(newProgram.rewardTiming)}
                    {newProgram.minDaysEmployed > 0 ? ` · ${newProgram.minDaysEmployed}-day tenure` : ''}
                  </p>
                </div>
              </div>
              <div className="p-6 border-t border-stone-100 flex items-center justify-end gap-3">
                <button onClick={() => setShowCreateModal(false)} className="px-5 py-2.5 border border-stone-200 text-stone-700 rounded-xl text-sm font-medium hover:bg-stone-50">
                  Dismiss
                </button>
                <button onClick={createProgram} disabled={creatingProgram} className="px-5 py-2.5 bg-gradient-to-r from-brand-600 to-teal-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                  {creatingProgram ? 'Publishing…' : 'Publish programme'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showReferralModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowReferralModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b border-stone-100">
                <h2 className="text-xl font-bold text-stone-900">Record introduction</h2>
                <p className="text-sm text-stone-500 mt-1">Capture a referred candidate against an active programme.</p>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Programme</label>
                  <PremiumSelect
                    value={newReferral.programId}
                    onChange={(programId) => setNewReferral((p) => ({ ...p, programId }))}
                    options={programs.filter((p) => p.isActive).map((p) => ({
                      value: p.id,
                      label: p.name,
                      description: `${rewardTypeLabel(p.rewardType)} · ${p.rewardCurrency} ${p.rewardAmount}`,
                    }))}
                    placeholder="Select a programme"
                  />
                </div>
                {users.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1.5">Referring employee</label>
                    <PremiumSelect
                      value={newReferral.referrerId}
                      onChange={(referrerId) => setNewReferral((p) => ({ ...p, referrerId }))}
                      options={users.map((u) => ({ value: u.id, label: u.name, description: u.email }))}
                      placeholder="Select the referrer"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Candidate name</label>
                  <input
                    value={newReferral.candidateName}
                    onChange={(e) => setNewReferral((p) => ({ ...p, candidateName: e.target.value }))}
                    placeholder="Full name"
                    className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Candidate email</label>
                  <input
                    type="email"
                    value={newReferral.candidateEmail}
                    onChange={(e) => setNewReferral((p) => ({ ...p, candidateEmail: e.target.value }))}
                    placeholder="name@company.com"
                    className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Relationship</label>
                  <PremiumSelect
                    value={newReferral.relationship}
                    onChange={(relationship) => setNewReferral((p) => ({ ...p, relationship }))}
                    options={RELATIONSHIPS}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Internal notes</label>
                  <textarea
                    value={newReferral.notes}
                    onChange={(e) => setNewReferral((p) => ({ ...p, notes: e.target.value }))}
                    rows={2}
                    placeholder="Context for the recruiting team"
                    className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm outline-none resize-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400"
                  />
                </div>
                {selectedProgram && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs text-stone-600">
                    Reward preview · {rewardTypeLabel(selectedProgram.rewardType)} · {selectedProgram.rewardCurrency} {selectedProgram.rewardAmount} · {timingLabel(selectedProgram.rewardTiming)}
                  </div>
                )}
              </div>
              <div className="p-6 border-t border-stone-100 flex justify-end gap-3">
                <button type="button" onClick={() => setShowReferralModal(false)} className="px-5 py-2.5 border border-stone-200 rounded-xl text-sm font-medium">Dismiss</button>
                <button type="button" disabled={creatingReferral} onClick={() => void createReferral()} className="px-5 py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                  {creatingReferral ? 'Recording…' : 'Record introduction'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div data-tour="ref-header">
        <PageHeader
          icon={Users}
          title="Referral operations"
          subtitle="Publish incentive programmes, record employee introductions, and advance each referral through a governed hiring path."
        >
          <span className="px-2 py-0.5 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-700 rounded-lg text-xs font-bold">
            <Crown className="w-3 h-3 inline mr-1" />Enterprise
          </span>
          <button type="button" onClick={() => void refresh()} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-600">
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => {
            setNewReferral((p) => ({ ...p, programId: programs.find((pr) => pr.isActive)?.id || programs[0]?.id || '', referrerId: p.referrerId || sessionUserId }));
            setShowReferralModal(true);
          }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold">
            <UserPlus className="w-4 h-4" />Record introduction
          </motion.button>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setShowCreateModal(true)} className="btn-primary !px-5 !py-2.5 !text-sm">
            <Plus className="w-4 h-4" />Publish programme
          </motion.button>
        </PageHeader>
      </div>

      <div data-tour="ref-stats" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Introductions" value={referrals.length} icon={UserPlus} iconClassName="text-brand-600 bg-brand-50" sub="Recorded" />
        <StatCard label="Hires from referrals" value={hiredCount} icon={CheckCircle} iconClassName="text-emerald-600 bg-emerald-50" sub="Closed" />
        <StatCard label="Conversion rate" value={`${conversionRate}%`} icon={Percent} iconClassName="text-amber-600 bg-amber-50" sub="Hired / submitted" />
        <StatCard label="Reward liability" value={`$${totalRewards.toLocaleString()}`} icon={DollarSign} iconClassName="text-green-600 bg-green-50" sub="Allocated" />
      </div>

      <motion.div data-tour="ref-filters" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
            <input
              type="text"
              placeholder={activeTab === 'referrals' ? 'Search candidates, referrers, or programmes…' : 'Search programmes…'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            />
          </div>
          {activeTab === 'referrals' && programNames.length > 0 && (
            <div className="w-full sm:w-64">
              <PremiumSelect
                value={programFilter}
                onChange={setProgramFilter}
                options={[
                  { value: 'all', label: 'All programmes' },
                  ...programNames.map((name) => ({ value: name, label: name })),
                ]}
              />
            </div>
          )}
        </div>
        {activeTab === 'referrals' && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {statusOptions.map((status) => (
              <button
                key={status.id}
                onClick={() => setStatusFilter(status.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                  statusFilter === status.id
                    ? 'bg-brand-600 text-white shadow-lg shadow-brand-500/25'
                    : 'bg-white text-stone-600 hover:bg-stone-50 border border-stone-200'
                }`}
              >
                {status.name}
                <span className={`ml-1 px-1.5 py-0.5 text-xs rounded-full ${
                  statusFilter === status.id ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
                }`}>
                  {status.count}
                </span>
              </button>
            ))}
          </div>
        )}
      </motion.div>

      <div className="flex items-center gap-2 border-b border-stone-200">
        <button
          onClick={() => { setActiveTab('referrals'); setSearchQuery(''); }}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'referrals' ? 'border-brand-500 text-brand-600' : 'border-transparent text-stone-500 hover:text-stone-700'
          }`}
        >
          <Users className="w-4 h-4" />Introductions
          <span className="ml-1.5 px-2 py-0.5 text-xs bg-stone-100 text-stone-600 rounded-full">{referrals.length}</span>
        </button>
        <button
          onClick={() => { setActiveTab('programs'); setSearchQuery(''); }}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'programs' ? 'border-brand-500 text-brand-600' : 'border-transparent text-stone-500 hover:text-stone-700'
          }`}
        >
          <Award className="w-4 h-4" />Programmes
          {programs.length > 0 && (
            <span className="ml-1.5 px-2 py-0.5 text-xs bg-brand-100 text-brand-700 rounded-full font-semibold">{programs.length}</span>
          )}
        </button>
      </div>

      <motion.div data-tour="ref-workspace" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-stone-200/80 bg-white overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-stone-100 rounded-xl animate-pulse" />)}
          </div>
        ) : activeTab === 'referrals' ? (
          <div className="divide-y divide-stone-100">
            {filteredReferrals.length === 0 ? (
              <EmptyState
                message={searchQuery || statusFilter !== 'all' ? 'No introductions match the current view' : 'No introductions recorded'}
                icon={Users}
                subMessage={searchQuery || statusFilter !== 'all' ? 'Adjust search or stage filters' : 'Record an introduction or publish a programme to begin'}
              />
            ) : (
              filteredReferrals.map((referral, index) => (
                <motion.div
                  key={referral.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="p-4 sm:p-5 hover:bg-stone-50/50 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      referral.status === 'hired' ? 'bg-emerald-50 border border-emerald-200'
                        : referral.status === 'rejected' ? 'bg-red-50 border border-red-200'
                        : 'bg-brand-50 border border-brand-100'
                    }`}>
                      <Gift className={`w-5 h-5 ${
                        referral.status === 'hired' ? 'text-emerald-600' : referral.status === 'rejected' ? 'text-red-600' : 'text-brand-600'
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-stone-900">{referral.candidateName}</h3>
                          <p className="text-sm text-stone-500">{referral.candidateEmail}</p>
                        </div>
                        <div className="w-44 flex-shrink-0">
                          <PremiumSelect
                            value={referral.status}
                            onChange={(status) => void updateReferralStatus(referral.id, status)}
                            options={REFERRAL_STATUSES}
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-stone-500">
                        <span className="flex items-center gap-1.5 px-2 py-1 bg-stone-100 rounded-md">
                          <Users className="w-3.5 h-3.5" />
                          Referred by <span className="font-medium text-stone-700">{referral.referrer.name}</span>
                        </span>
                        <span className="flex items-center gap-1.5 px-2 py-1 bg-stone-100 rounded-md">
                          <Award className="w-3.5 h-3.5" />{referral.program.name}
                        </span>
                        {referral.relationship && (
                          <span className="flex items-center gap-1.5 px-2 py-1 bg-stone-100 rounded-md">
                            <Share2 className="w-3.5 h-3.5" />{referral.relationship}
                          </span>
                        )}
                        <span>{format(new Date(referral.createdAt), 'MMM d, yyyy')}</span>
                      </div>
                      {referral.rewardAmount !== null && (
                        <div className="mt-3">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                            referral.rewardStatus === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            {referral.rewardStatus === 'paid'
                              ? <><CheckCircle className="w-3.5 h-3.5" />Reward released: {referral.rewardCurrency} {referral.rewardAmount}</>
                              : <><Clock className="w-3.5 h-3.5" />Reward pending: {referral.rewardCurrency} {referral.rewardAmount}</>}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {filteredPrograms.length === 0 ? (
              <EmptyState
                message="No programmes match this view"
                icon={Award}
                subMessage="Publish an incentive programme to enable employee introductions"
              />
            ) : (
              filteredPrograms.map((program, index) => (
                <motion.div
                  key={program.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="p-4 sm:p-5 hover:bg-stone-50/50 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      program.isActive ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200' : 'bg-stone-50 border border-stone-200'
                    }`}>
                      <Award className={`w-5 h-5 ${program.isActive ? 'text-emerald-600' : 'text-stone-400'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-stone-900">{program.name}</h3>
                        {program.isActive && (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
                            <Zap className="w-3 h-3 inline mr-1" />Active
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-stone-500">{program.description || 'No operating brief on file'}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-stone-500">
                        <span className="flex items-center gap-1.5 px-2 py-1 bg-stone-100 rounded-md">
                          <DollarSign className="w-3.5 h-3.5" />
                          <span className="font-medium text-stone-700">{program.rewardCurrency} {program.rewardAmount}</span>
                        </span>
                        <span className="flex items-center gap-1.5 px-2 py-1 bg-stone-100 rounded-md">{rewardTypeLabel(program.rewardType)}</span>
                        <span className="flex items-center gap-1.5 px-2 py-1 bg-stone-100 rounded-md">
                          <Clock className="w-3.5 h-3.5" />{timingLabel(program.rewardTiming)}
                        </span>
                        <span className="flex items-center gap-1.5 px-2 py-1 bg-stone-100 rounded-md">
                          <Building2 className="w-3.5 h-3.5" />{program.minDaysEmployed} day tenure
                        </span>
                        {program._count && (
                          <span className="flex items-center gap-1.5 px-2 py-1 bg-stone-100 rounded-md">
                            {program._count.referrals} introductions
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { icon: Target, color: 'from-emerald-50 to-teal-50 border-emerald-100', iconColor: 'text-emerald-600', title: 'Higher-quality pipeline', desc: 'Employee introductions typically convert at a higher rate than open-market sourcing.' },
          { icon: Clock, color: 'from-blue-50 to-indigo-50 border-blue-100', iconColor: 'text-blue-600', title: 'Shorter time-to-hire', desc: 'Referred candidates move through process stages with less screening overhead.' },
          { icon: Users, color: 'from-purple-50 to-pink-50 border-purple-100', iconColor: 'text-purple-600', title: 'Stronger retention', desc: 'Hires from trusted introductions tend to remain with the organisation longer.' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className={`p-5 rounded-xl bg-gradient-to-br border ${item.color}`}>
              <div className="w-10 h-10 rounded-lg bg-white shadow-sm flex items-center justify-center mb-3">
                <Icon className={`w-5 h-5 ${item.iconColor}`} />
              </div>
              <h4 className="font-semibold text-stone-900 mb-1">{item.title}</h4>
              <p className="text-sm text-stone-500">{item.desc}</p>
            </div>
          );
        })}
      </motion.div>
    </PageShell>
  );
}
