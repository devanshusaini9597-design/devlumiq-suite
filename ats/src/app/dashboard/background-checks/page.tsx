'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield, CheckCircle, Clock, XCircle, AlertTriangle, FileSearch, User,
  Calendar, ExternalLink, ShieldCheck, Crown, Plus, Trash2, X, Loader2,
  RefreshCw, Search, Send,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import StatCard from '@/components/ui/StatCard';
import { format } from 'date-fns';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';
import PremiumSelect from '@/components/ui/PremiumSelect';
import { CandidateSelector } from '@/components/ui/CandidateSelector';

type BackgroundCheck = {
  id: string;
  provider: string;
  externalId: string | null;
  status: string;
  checkTypes: unknown;
  packageType?: string | null;
  resultSummary: string | null;
  completedAt: string | null;
  reportUrl: string | null;
  notes?: string | null;
  consentObtained: boolean;
  consentDate: string | null;
  adverseActionRequired: boolean;
  createdAt: string;
  candidate: { id: string; name: string; email: string };
  application?: { job: { title: string } } | null;
};

type CandidateOption = { id: string; name: string; email: string; position?: string };
type FilterType = 'all' | 'pending' | 'clear' | 'consider';

const CHECK_TYPES = [
  { id: 'criminal', label: 'Criminal history', description: 'Jurisdiction criminal search' },
  { id: 'employment', label: 'Employment verification', description: 'Prior employer confirmation' },
  { id: 'education', label: 'Education verification', description: 'Credential confirmation' },
  { id: 'identity', label: 'Identity', description: 'Government ID match' },
  { id: 'credit', label: 'Credit', description: 'Where legally permitted' },
  { id: 'motor_vehicle', label: 'Motor vehicle', description: 'Licence and driving record' },
  { id: 'drug', label: 'Drug screening', description: 'Panel screening' },
];

const PACKAGES: { value: string; label: string; description: string; types: string[] }[] = [
  { value: 'standard', label: 'Standard', description: 'Criminal + employment', types: ['criminal', 'employment'] },
  { value: 'comprehensive', label: 'Comprehensive', description: 'Four-element diligence', types: ['criminal', 'employment', 'education', 'identity'] },
  { value: 'driver', label: 'Driver', description: 'Criminal + motor vehicle', types: ['criminal', 'motor_vehicle'] },
  { value: 'financial', label: 'Financial', description: 'Criminal + credit', types: ['criminal', 'credit'] },
  { value: 'custom', label: 'Custom package', description: 'Select components', types: [] },
];

const STATUSES = [
  { value: 'pending', label: 'Awaiting start', description: 'Consent or vendor intake' },
  { value: 'in_progress', label: 'In progress', description: 'Vendor is processing' },
  { value: 'clear', label: 'Clear', description: 'No items to review' },
  { value: 'consider', label: 'Consider', description: 'Review required' },
  { value: 'complete', label: 'Complete', description: 'Closed without adjudication' },
  { value: 'suspended', label: 'Suspended', description: 'Stopped or incomplete' },
  { value: 'failed', label: 'Failed', description: 'Vendor or configuration error' },
];

const RESULTS = [
  { value: '', label: 'Not adjudicated' },
  { value: 'clear', label: 'Clear' },
  { value: 'consider', label: 'Consider' },
  { value: 'suspended', label: 'Suspended' },
];

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'Background check operations',
    body: 'Request compliant diligence, record consent, update adjudication, and retire checks that should not remain on file.',
    target: '[data-tour="bg-header"]',
  },
  {
    id: 'kpis',
    title: 'Live caseload',
    body: 'Issued, in-flight, clear, and consider counts refresh as you create or update a check.',
    target: '[data-tour="bg-stats"]',
  },
  {
    id: 'filters',
    title: 'Search and stage',
    body: 'Filter by candidate, provider, or outcome. Every control updates the list immediately.',
    target: '[data-tour="bg-filters"]',
  },
  {
    id: 'workspace',
    title: 'Case workspace',
    body: 'Open a case to update status, consent, result, and notes. Delete retires the record from this organisation.',
    target: '[data-tour="bg-workspace"]',
  },
];

function asTypes(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string');
  return [];
}

function typeLabel(type: string) {
  return CHECK_TYPES.find((t) => t.id === type)?.label || type.replace(/_/g, ' ');
}

function statusLabel(status: string) {
  return STATUSES.find((s) => s.value === status)?.label || status.replace(/_/g, ' ');
}

function statusIcon(status: string) {
  switch (status) {
    case 'clear':
    case 'complete':
      return <CheckCircle className="w-5 h-5 text-emerald-500" />;
    case 'pending':
      return <Clock className="w-5 h-5 text-amber-500" />;
    case 'in_progress':
      return <FileSearch className="w-5 h-5 text-blue-500" />;
    case 'consider':
      return <AlertTriangle className="w-5 h-5 text-orange-500" />;
    case 'suspended':
    case 'failed':
      return <XCircle className="w-5 h-5 text-red-500" />;
    default:
      return <Shield className="w-5 h-5 text-stone-400" />;
  }
}

function statusColor(status: string) {
  switch (status) {
    case 'clear':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    case 'complete':
      return 'bg-green-100 text-green-700 border-green-200';
    case 'pending':
      return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'in_progress':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'consider':
      return 'bg-orange-100 text-orange-700 border-orange-200';
    case 'suspended':
    case 'failed':
      return 'bg-red-100 text-red-700 border-red-200';
    default:
      return 'bg-stone-100 text-stone-600 border-stone-200';
  }
}

export default function BackgroundChecksPage() {
  const toast = useToast();
  const [checks, setChecks] = useState<BackgroundCheck[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState('all');
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [editCheck, setEditCheck] = useState<BackgroundCheck | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<CandidateOption[]>([]);
  const [busy, setBusy] = useState(false);

  const [selectedCandidate, setSelectedCandidate] = useState<CandidateOption | null>(null);
  const [packageType, setPackageType] = useState('standard');
  const [selectedTypes, setSelectedTypes] = useState<string[]>(['criminal', 'employment']);
  const [notes, setNotes] = useState('');

  const [editStatus, setEditStatus] = useState('pending');
  const [editResult, setEditResult] = useState('');
  const [editConsent, setEditConsent] = useState('yes');
  const [editAdverse, setEditAdverse] = useState('no');
  const [editNotes, setEditNotes] = useState('');
  const [editReportUrl, setEditReportUrl] = useState('');

  const fetchChecks = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await fetch('/api/background-checks/request', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setChecks(Array.isArray(data) ? data : data.checks || []);
      }
    } catch {
      toast.error('Unable to load background checks');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    void fetchChecks();
    const id = window.setInterval(() => void fetchChecks(true), 25000);
    return () => window.clearInterval(id);
  }, [fetchChecks]);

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
  }, []);

  const applyPackage = (value: string) => {
    setPackageType(value);
    const pkg = PACKAGES.find((p) => p.value === value);
    if (pkg && pkg.value !== 'custom') setSelectedTypes(pkg.types);
  };

  const toggleType = (id: string) => {
    setPackageType('custom');
    setSelectedTypes((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  };

  const handleCreate = async () => {
    if (!selectedCandidate || selectedTypes.length === 0) return;
    setBusy(true);
    try {
      const res = await fetch('/api/background-checks/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          candidateId: selectedCandidate.id,
          checkTypes: selectedTypes,
          packageType,
          notes: notes.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success('Check requested', data.message || 'The diligence package has been initiated');
        setShowRequestModal(false);
        setSelectedCandidate(null);
        setPackageType('standard');
        setSelectedTypes(['criminal', 'employment']);
        setNotes('');
        await fetchChecks(true);
      } else {
        toast.error('Unable to request check', data.error || 'The request was not accepted');
      }
    } catch {
      toast.error('Unable to request check');
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (check: BackgroundCheck) => {
    setEditCheck(check);
    setEditStatus(check.status);
    setEditResult(check.resultSummary || '');
    setEditConsent(check.consentObtained ? 'yes' : 'no');
    setEditAdverse(check.adverseActionRequired ? 'yes' : 'no');
    setEditNotes(check.notes || '');
    setEditReportUrl(check.reportUrl || '');
  };

  const handleUpdate = async () => {
    if (!editCheck) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/background-checks/request/${editCheck.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          status: editStatus,
          resultSummary: editResult || null,
          consentObtained: editConsent === 'yes',
          adverseActionRequired: editAdverse === 'yes',
          notes: editNotes,
          reportUrl: editReportUrl || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success('Case updated');
        if (data.check) {
          setChecks((prev) => prev.map((c) => (c.id === editCheck.id ? { ...c, ...data.check } : c)));
        } else {
          await fetchChecks(true);
        }
        setEditCheck(null);
      } else {
        toast.error('Unable to update case', data.error);
      }
    } catch {
      toast.error('Unable to update case');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/background-checks/request/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status, resultSummary: status === 'clear' || status === 'consider' ? status : undefined }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        setChecks((prev) => prev.map((c) => (c.id === id ? { ...c, ...(data.check || { status }) } : c)));
        toast.success('Status updated');
      } else {
        toast.error('Unable to update status');
      }
    } catch {
      toast.error('Unable to update status');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/background-checks/request/${deleteId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        toast.success('Check retired');
        setChecks((prev) => prev.filter((c) => c.id !== deleteId));
        setDeleteId(null);
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error('Unable to retire check', data.error);
      }
    } catch {
      toast.error('Unable to retire check');
    } finally {
      setBusy(false);
    }
  };

  const providers = useMemo(
    () => Array.from(new Set(checks.map((c) => c.provider).filter(Boolean))),
    [checks],
  );

  const filteredChecks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return checks.filter((c) => {
      if (filter === 'pending' && !['pending', 'in_progress'].includes(c.status)) return false;
      if (filter === 'clear' && !(c.status === 'clear' || c.resultSummary === 'clear')) return false;
      if (filter === 'consider' && !(c.status === 'consider' || c.resultSummary === 'consider')) return false;
      if (providerFilter !== 'all' && c.provider !== providerFilter) return false;
      if (!q) return true;
      return (
        c.candidate.name.toLowerCase().includes(q)
        || c.candidate.email.toLowerCase().includes(q)
        || (c.application?.job.title || '').toLowerCase().includes(q)
        || c.provider.toLowerCase().includes(q)
      );
    });
  }, [checks, filter, providerFilter, searchQuery]);

  const stats = {
    total: checks.length,
    pending: checks.filter((c) => ['pending', 'in_progress'].includes(c.status)).length,
    clear: checks.filter((c) => c.status === 'clear' || c.resultSummary === 'clear').length,
    consider: checks.filter((c) => c.status === 'consider' || c.resultSummary === 'consider').length,
  };

  return (
    <PageShell>
      <PageTour steps={TOUR_STEPS} storageKey="ats-bg-checks-tour-seen-v1" />

      <div data-tour="bg-header">
        <PageHeader
          icon={Shield}
          title="Background check operations"
          subtitle="Request compliant diligence packages, record consent, adjudicate outcomes, and retain an auditable case file for each candidate."
        >
          <span className="px-2 py-0.5 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-700 rounded-lg text-xs font-bold">
            <Crown className="w-3 h-3 inline mr-1" />Enterprise
          </span>
          <button type="button" onClick={() => void fetchChecks()} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-600">
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowRequestModal(true)}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-brand-600 to-teal-600 text-white rounded-xl font-semibold text-sm shadow-lg shadow-brand-500/25"
          >
            <Plus className="w-4 h-4" />Request check
          </motion.button>
        </PageHeader>
      </div>

      <div data-tour="bg-stats" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Cases issued" value={stats.total} icon={Shield} iconClassName="text-brand-600 bg-brand-50" sub="All time" />
        <StatCard label="In flight" value={stats.pending} icon={Clock} iconClassName="text-amber-600 bg-amber-50" sub="Pending / processing" />
        <StatCard label="Clear" value={stats.clear} icon={CheckCircle} iconClassName="text-emerald-600 bg-emerald-50" sub="Adjudicated" />
        <StatCard label="Consider" value={stats.consider} icon={AlertTriangle} iconClassName="text-orange-600 bg-orange-50" sub="Review required" />
      </div>

      <div data-tour="bg-filters" className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidates, roles, or providers…"
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            />
          </div>
          {providers.length > 0 && (
            <div className="w-full sm:w-52">
              <PremiumSelect
                value={providerFilter}
                onChange={setProviderFilter}
                options={[{ value: 'all', label: 'All providers' }, ...providers.map((p) => ({ value: p, label: p }))]}
              />
            </div>
          )}
        </div>
        <div className="flex items-center gap-1 sm:gap-2 border-b border-stone-200 overflow-x-auto">
          {([
            { key: 'all' as const, label: 'All cases', count: stats.total },
            { key: 'pending' as const, label: 'In flight', count: stats.pending },
            { key: 'clear' as const, label: 'Clear', count: stats.clear },
            { key: 'consider' as const, label: 'Consider', count: stats.consider },
          ]).map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 sm:px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap ${
                filter === f.key ? 'border-brand-500 text-brand-600' : 'border-transparent text-stone-500 hover:text-stone-700'
              }`}
            >
              {f.label}
              <span className="ml-1.5 px-1.5 py-0.5 text-xs bg-stone-100 rounded-full">{f.count}</span>
            </button>
          ))}
        </div>
      </div>

      <motion.div data-tour="bg-workspace" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-stone-200/80 bg-white overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-28 bg-stone-100 rounded-xl animate-pulse" />)}
          </div>
        ) : filteredChecks.length === 0 ? (
          <EmptyState
            message={searchQuery || filter !== 'all' ? 'No cases match the current view' : 'No background checks have been requested'}
            icon={Shield}
            subMessage={searchQuery || filter !== 'all' ? 'Adjust search or stage filters' : 'Request a package to begin a compliant case file'}
          />
        ) : (
          <div className="divide-y divide-stone-100">
            {filteredChecks.map((check) => {
              const types = asTypes(check.checkTypes);
              return (
                <div key={check.id} className="p-4 sm:p-5 hover:bg-stone-50/50 transition-colors">
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl border flex items-center justify-center flex-shrink-0 ${statusColor(check.status)}`}>
                      {statusIcon(check.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-stone-900 truncate">{check.candidate.name}</h3>
                          <p className="text-sm text-stone-500 truncate">{check.candidate.email}</p>
                        </div>
                        <div className="w-44 flex-shrink-0">
                          <PremiumSelect
                            value={check.status}
                            onChange={(status) => void handleQuickStatus(check.id, status)}
                            options={STATUSES}
                          />
                        </div>
                      </div>
                      {check.application?.job.title && (
                        <p className="text-sm font-medium text-stone-700 mt-2">{check.application.job.title}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 mt-3">
                        {types.map((type) => (
                          <span key={type} className="px-2 py-0.5 text-xs bg-stone-100 text-stone-600 rounded">{typeLabel(type)}</span>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-xs text-stone-500">
                        <span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5" />{check.provider}</span>
                        <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />Requested {format(new Date(check.createdAt), 'MMM d, yyyy')}</span>
                        {check.completedAt && (
                          <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" />Closed {format(new Date(check.completedAt), 'MMM d, yyyy')}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-3">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg ${
                          check.consentObtained ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {check.consentObtained ? <CheckCircle className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                          {check.consentObtained ? 'Consent on file' : 'Consent outstanding'}
                        </span>
                        {check.reportUrl && (
                          <a href={check.reportUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-brand-500 text-white rounded-lg">
                            <ExternalLink className="w-3.5 h-3.5" />Open report
                          </a>
                        )}
                        <button type="button" onClick={() => openEdit(check)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-stone-200 rounded-lg text-stone-700 hover:bg-stone-50">
                          <User className="w-3.5 h-3.5" />Update case
                        </button>
                        <button type="button" onClick={() => setDeleteId(check.id)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg">
                          <Trash2 className="w-3.5 h-3.5" />Retire
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-stone-200/80 bg-gradient-to-r from-brand-50/50 to-emerald-50/50 p-4 sm:p-5">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-white border border-brand-200 flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-5 h-5 text-brand-600" />
          </div>
          <div>
            <h3 className="font-semibold text-stone-900">Checkr delivery</h3>
            <p className="text-sm text-stone-600 mt-1">
              Production cases route through Checkr when an organisation API key is configured. Without credentials, demonstration mode can still create a local case file.
            </p>
            <div className="flex flex-wrap gap-4 mt-3 text-xs text-stone-500">
              <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5 text-emerald-500" />FCRA-aware workflow</span>
              <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5 text-emerald-500" />Consent recorded on request</span>
              <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5 text-emerald-500" />Adverse-action flag</span>
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showRequestModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowRequestModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-stone-200 bg-gradient-to-r from-emerald-50 to-teal-50">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-600 text-white"><Send className="w-5 h-5" /></div>
                  <div>
                    <h2 className="text-xl font-bold text-stone-900">Request diligence package</h2>
                    <p className="text-sm text-stone-500">Package selection updates the included components.</p>
                  </div>
                </div>
                <button type="button" onClick={() => setShowRequestModal(false)} className="p-2 hover:bg-white/80 rounded-lg"><X className="w-5 h-5 text-stone-500" /></button>
              </div>
              <div className="p-6 space-y-4 overflow-y-auto">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Candidate</label>
                  <CandidateSelector
                    candidates={candidates}
                    selected={selectedCandidate}
                    onSelect={(c) => setSelectedCandidate(c as CandidateOption)}
                    subtitle="position"
                    placeholder="Search the talent pipeline"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Package</label>
                  <PremiumSelect value={packageType} onChange={applyPackage} options={PACKAGES} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {CHECK_TYPES.map((option) => {
                    const on = selectedTypes.includes(option.id);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => toggleType(option.id)}
                        className={`text-left p-3 rounded-xl border text-sm ${on ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : 'border-stone-200 text-stone-600 hover:bg-stone-50'}`}
                      >
                        <p className="font-semibold">{option.label}</p>
                        <p className="text-[11px] opacity-80 mt-0.5">{option.description}</p>
                      </button>
                    );
                  })}
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Internal notes</label>
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Purpose of the check, role, or compliance context" className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm outline-none resize-none focus:ring-2 focus:ring-brand-500/20" />
                </div>
                <div className="p-4 bg-amber-50 rounded-xl text-xs text-stone-600">
                  Consent is recorded on the case when the request is created. {selectedCandidate ? `${selectedCandidate.name} will be the subject of this package.` : 'Select a candidate to preview the subject.'}
                </div>
              </div>
              <div className="flex justify-between p-6 border-t border-stone-200 bg-stone-50">
                <button type="button" onClick={() => setShowRequestModal(false)} className="px-4 py-2 text-sm font-medium text-stone-600">Dismiss</button>
                <button type="button" disabled={!selectedCandidate || selectedTypes.length === 0 || busy} onClick={() => void handleCreate()} className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create case
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editCheck && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setEditCheck(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-stone-100">
                <h2 className="text-xl font-bold text-stone-900">Update case</h2>
                <p className="text-sm text-stone-500 mt-1">{editCheck.candidate.name} · {editCheck.provider}</p>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Status</label>
                  <PremiumSelect value={editStatus} onChange={setEditStatus} options={STATUSES} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Adjudication</label>
                  <PremiumSelect value={editResult} onChange={setEditResult} options={RESULTS} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1.5">Consent</label>
                    <PremiumSelect
                      value={editConsent}
                      onChange={setEditConsent}
                      options={[
                        { value: 'yes', label: 'On file', description: 'Authorisation recorded' },
                        { value: 'no', label: 'Outstanding', description: 'Do not proceed without consent' },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-1.5">Adverse action</label>
                    <PremiumSelect
                      value={editAdverse}
                      onChange={setEditAdverse}
                      options={[
                        { value: 'no', label: 'Not required' },
                        { value: 'yes', label: 'Required', description: 'Pre-adverse / adverse workflow' },
                      ]}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Report URL</label>
                  <input value={editReportUrl} onChange={(e) => setEditReportUrl(e.target.value)} placeholder="https://" className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-brand-500/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Notes</label>
                  <textarea value={editNotes} onChange={(e) => setEditNotes(e.target.value)} rows={3} className="w-full px-3 py-2.5 border border-stone-200 rounded-xl text-sm outline-none resize-none focus:ring-2 focus:ring-brand-500/20" />
                </div>
              </div>
              <div className="p-6 border-t border-stone-100 flex justify-end gap-3">
                <button type="button" onClick={() => setEditCheck(null)} className="px-4 py-2.5 border border-stone-200 rounded-xl text-sm font-medium">Dismiss</button>
                <button type="button" disabled={busy} onClick={() => void handleUpdate()} className="px-5 py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                  {busy ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deleteId && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setDeleteId(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
              <div className="bg-gradient-to-r from-red-500 to-red-600 p-5">
                <h3 className="text-lg font-bold text-white">Retire background check</h3>
                <p className="text-red-100 text-sm">This removes the case from the organisation record.</p>
              </div>
              <p className="p-6 text-sm text-stone-600">Confirm retirement of this diligence case. This action cannot be undone from the workspace.</p>
              <div className="px-6 pb-6 flex justify-end gap-3">
                <button type="button" onClick={() => setDeleteId(null)} className="px-4 py-2.5 border border-stone-200 rounded-xl text-sm font-medium">Keep case</button>
                <button type="button" disabled={busy} onClick={() => void handleDelete()} className="px-5 py-2.5 bg-red-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                  {busy ? 'Retiring…' : 'Retire case'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageShell>
  );
}
