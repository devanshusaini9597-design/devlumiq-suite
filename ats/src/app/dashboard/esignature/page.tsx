'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileSignature, FileCheck, Clock, XCircle, CheckCircle, Send, Download, FileText,
  Pen, AlertCircle, Crown, Plus, Search, RefreshCw, X, Shield,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import StatCard from '@/components/ui/StatCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { format } from 'date-fns';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';
import PremiumSelect from '@/components/ui/PremiumSelect';
import Link from 'next/link';

type ESignatureRequest = {
  id: string;
  offerLetterId?: string | null;
  provider: string;
  externalId: string | null;
  status: string;
  signUrl: string | null;
  signedDocumentUrl: string | null;
  signerName?: string;
  signerEmail?: string;
  signedAt: string | null;
  createdAt: string;
  sentAt: string | null;
  completedAt: string | null;
  expiresAt: string | null;
  candidate?: { name: string; email: string };
  offerLetter?: {
    candidate: { name: string; email: string };
    job: { title: string };
  };
};

type OfferOption = {
  id: string;
  candidateId: string;
  salary?: string;
  currency?: string;
  status?: string;
  candidate: { id: string; name: string; email: string };
  job: { id: string; title: string; department?: string | null };
};

const STATUS_FILTERS = [
  { value: 'all', label: 'All envelopes' },
  { value: 'pending', label: 'Awaiting signature' },
  { value: 'completed', label: 'Completed' },
  { value: 'declined', label: 'Declined or voided' },
] as const;

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'Signature operations',
    body: 'Issue legally binding offer envelopes, track signer progress, and resend or void outstanding requests from one console.',
    target: '[data-tour="esign-header"]',
  },
  {
    id: 'kpis',
    title: 'Envelope metrics',
    body: 'Issued, outstanding, completed, and declined counts refresh as DocuSign events or local status updates arrive.',
    target: '[data-tour="esign-stats"]',
  },
  {
    id: 'filters',
    title: 'Live envelope filters',
    body: 'Search by signer, role, or provider. Stage filters update the list immediately.',
    target: '[data-tour="esign-filters"]',
  },
  {
    id: 'workspace',
    title: 'Envelope workspace',
    body: 'Open the signing link, resend a reminder, mark complete, or void. Completed envelopes expose the signed artefact when available.',
    target: '[data-tour="esign-workspace"]',
  },
];

function isPending(status: string) {
  return ['draft', 'sent', 'delivered', 'pending'].includes(status);
}
function isComplete(status: string) {
  return ['completed', 'signed'].includes(status);
}
function isDeclined(status: string) {
  return ['declined', 'voided', 'failed'].includes(status);
}

function signerName(r: ESignatureRequest) {
  return r.offerLetter?.candidate?.name || r.candidate?.name || r.signerName || 'Unknown signer';
}
function signerEmail(r: ESignatureRequest) {
  return r.offerLetter?.candidate?.email || r.candidate?.email || r.signerEmail || '';
}
function jobTitle(r: ESignatureRequest) {
  return r.offerLetter?.job?.title || 'Offer package';
}
function statusLabel(status: string) {
  if (isComplete(status)) return 'Completed';
  if (status === 'delivered') return 'Delivered';
  if (status === 'sent') return 'Issued';
  if (status === 'draft') return 'Draft';
  if (status === 'voided') return 'Voided';
  if (status === 'declined') return 'Declined';
  if (status === 'failed') return 'Failed';
  return status.replace('_', ' ');
}

export default function ESignaturePage() {
  const toast = useToast();
  const [requests, setRequests] = useState<ESignatureRequest[]>([]);
  const [offers, setOffers] = useState<OfferOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'declined'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState('all');
  const [sendOpen, setSendOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [offerId, setOfferId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const fetchRequests = useCallback(async () => {
    try {
      const res = await fetch('/api/esignature/send', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setRequests(Array.isArray(data) ? data : data.requests || []);
      }
    } catch { /* keep snapshot */ }
  }, []);

  const fetchOffers = useCallback(async () => {
    try {
      const res = await fetch('/api/offer-letters', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setOffers(data.offers || []);
      }
    } catch { /* optional */ }
  }, []);

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    await Promise.all([fetchRequests(), fetchOffers()]);
    setLoading(false);
    setRefreshing(false);
  }, [fetchOffers, fetchRequests]);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => void refresh(true), 20000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const selectedOffer = offers.find((o) => o.id === offerId) || null;

  const applyOffer = (id: string) => {
    setOfferId(id);
    const offer = offers.find((o) => o.id === id);
    if (!offer) return;
    setSubject(`Please review and sign your offer — ${offer.job.title}`);
    setBody(`Dear ${offer.candidate.name},\n\nPlease review the attached offer for ${offer.job.title} and complete the signature at your earliest convenience.\n\nKind regards`);
  };

  const sendEnvelope = async () => {
    if (!selectedOffer) return;
    setSending(true);
    try {
      const res = await fetch('/api/esignature/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          candidateId: selectedOffer.candidateId || selectedOffer.candidate.id,
          offerLetterId: selectedOffer.id,
          emailSubject: subject,
          emailBody: body,
          documents: [{ url: '', name: `${selectedOffer.job.title} offer` }],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(data._stub ? 'Envelope created in demonstration mode' : 'Envelope issued', data.message);
        setSendOpen(false);
        setOfferId('');
        setSubject('');
        setBody('');
        await fetchRequests();
      } else {
        toast.error(data.error || 'Unable to issue envelope');
      }
    } catch {
      toast.error('Unable to issue envelope');
    } finally {
      setSending(false);
    }
  };

  const resendRequest = async (id: string) => {
    try {
      const res = await fetch('/api/esignature/send', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ event: 'resend', data: { id } }),
      });
      if (res.ok) {
        setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'sent', sentAt: new Date().toISOString() } : r)));
        toast.success('Reminder issued');
      } else {
        toast.error('Unable to resend envelope');
      }
    } catch {
      toast.error('Unable to resend envelope');
    }
  };

  const updateRequestStatus = async (id: string, status: string) => {
    try {
      const res = await fetch('/api/esignature/send', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          event: status === 'completed' ? 'envelope-completed' : 'envelope-declined',
          data: { envelopeId: requests.find((r) => r.id === id)?.externalId || id },
        }),
      });
      if (res.ok) {
        setRequests((prev) => prev.map((r) => (r.id === id ? {
          ...r,
          status,
          ...(status === 'completed' ? { completedAt: new Date().toISOString(), signedAt: new Date().toISOString() } : {}),
        } : r)));
        toast.success(status === 'completed' ? 'Envelope marked complete' : 'Envelope voided');
      }
    } catch {
      toast.error('Unable to update envelope');
    }
  };

  const stats = {
    total: requests.length,
    pending: requests.filter((r) => isPending(r.status)).length,
    completed: requests.filter((r) => isComplete(r.status)).length,
    declined: requests.filter((r) => isDeclined(r.status)).length,
  };

  const providers = useMemo(
    () => Array.from(new Set(requests.map((r) => r.provider).filter(Boolean))),
    [requests],
  );

  const filteredRequests = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return requests.filter((r) => {
      if (filter === 'pending' && !isPending(r.status)) return false;
      if (filter === 'completed' && !isComplete(r.status)) return false;
      if (filter === 'declined' && !isDeclined(r.status)) return false;
      if (providerFilter !== 'all' && r.provider !== providerFilter) return false;
      if (!q) return true;
      return (
        signerName(r).toLowerCase().includes(q)
        || signerEmail(r).toLowerCase().includes(q)
        || jobTitle(r).toLowerCase().includes(q)
        || (r.provider || '').toLowerCase().includes(q)
      );
    });
  }, [requests, filter, searchQuery, providerFilter]);

  const getStatusIcon = (status: string) => {
    if (isComplete(status)) return <CheckCircle className="w-5 h-5 text-emerald-500" />;
    if (isDeclined(status)) return <XCircle className="w-5 h-5 text-red-500" />;
    if (status === 'draft') return <FileText className="w-5 h-5 text-stone-400" />;
    return <Clock className="w-5 h-5 text-amber-500" />;
  };

  const getStatusColor = (status: string) => {
    if (isComplete(status)) return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    if (isDeclined(status)) return 'bg-red-100 text-red-700 border-red-200';
    if (status === 'sent') return 'bg-blue-100 text-blue-700 border-blue-200';
    if (status === 'delivered') return 'bg-brand-100 text-brand-700 border-brand-200';
    if (status === 'draft') return 'bg-stone-100 text-stone-600 border-stone-200';
    return 'bg-amber-100 text-amber-700 border-amber-200';
  };

  return (
    <PageShell>
      <PageTour steps={TOUR_STEPS} storageKey="ats-esignature-tour-seen-v1" />

      <AnimatePresence>
        {sendOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSendOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b border-stone-100 flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">Issue signature envelope</h2>
                  <p className="text-sm text-stone-500 mt-1">Select an offer package. Subject and message update from the role and candidate.</p>
                </div>
                <button type="button" onClick={() => setSendOpen(false)} className="p-2 rounded-lg hover:bg-stone-50">
                  <X className="w-4 h-4 text-stone-400" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Offer package</label>
                  <PremiumSelect
                    value={offerId}
                    onChange={applyOffer}
                    options={offers.map((o) => ({
                      value: o.id,
                      label: `${o.candidate.name} — ${o.job.title}`,
                      description: [o.job.department, o.status, o.salary ? `${o.currency || ''} ${o.salary}` : ''].filter(Boolean).join(' · '),
                    }))}
                    placeholder="Select an offer letter"
                  />
                </div>
                {selectedOffer && (
                  <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs text-stone-600">
                    <p className="font-semibold text-stone-800">Delivery preview</p>
                    <p className="mt-1">Signer: {selectedOffer.candidate.name} ({selectedOffer.candidate.email})</p>
                    <p>Role: {selectedOffer.job.title}</p>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Email subject</label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Message to signer</label>
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    rows={4}
                    className="w-full px-4 py-2.5 border border-stone-200 rounded-xl text-sm outline-none resize-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400"
                  />
                </div>
              </div>
              <div className="p-6 border-t border-stone-100 flex justify-end gap-3">
                <button type="button" onClick={() => setSendOpen(false)} className="px-5 py-2.5 border border-stone-200 rounded-xl text-sm font-medium">Dismiss</button>
                <button type="button" disabled={sending || !offerId} onClick={() => void sendEnvelope()} className="px-5 py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                  {sending ? 'Issuing…' : 'Issue envelope'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div data-tour="esign-header">
        <PageHeader
          icon={FileSignature}
          title="Signature operations"
          subtitle="Issue offer envelopes, monitor signer progress, and retain a complete audit trail for every completed package."
        >
          <span className="px-2 py-0.5 bg-gradient-to-r from-amber-100 to-orange-100 text-amber-700 rounded-lg text-xs font-bold">
            <Crown className="w-3 h-3 inline mr-1" />Enterprise
          </span>
          <button type="button" onClick={() => void refresh()} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-600">
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => { setSendOpen(true); if (offers[0] && !offerId) applyOffer(offers[0].id); }}
            className="btn-primary !px-4 !py-2.5 !text-sm"
          >
            <Plus className="w-4 h-4" />Issue envelope
          </motion.button>
        </PageHeader>
      </div>

      <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-sm">
        <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
        <p className="text-amber-800">
          <span className="font-semibold">DocuSign credentials required for production delivery. </span>
          <span className="text-amber-700">
            Configure Settings → Integrations → DocuSign, or environment keys. Until then, envelopes can be created in demonstration mode and tracked locally.
          </span>
        </p>
      </div>

      <div data-tour="esign-stats" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Envelopes issued" value={stats.total} icon={FileText} iconClassName="text-brand-600 bg-brand-50" sub="All time" />
        <StatCard label="Awaiting signature" value={stats.pending} icon={Clock} iconClassName="text-amber-600 bg-amber-50" sub="Outstanding" />
        <StatCard label="Completed" value={stats.completed} icon={CheckCircle} iconClassName="text-emerald-600 bg-emerald-50" sub="Executed" />
        <StatCard label="Declined or voided" value={stats.declined} icon={XCircle} iconClassName="text-red-600 bg-red-50" sub="Closed without sign" />
      </div>

      <div data-tour="esign-filters" className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search signers, roles, or providers…"
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            />
          </div>
          {providers.length > 0 && (
            <div className="w-full sm:w-56">
              <PremiumSelect
                value={providerFilter}
                onChange={setProviderFilter}
                options={[
                  { value: 'all', label: 'All providers' },
                  ...providers.map((p) => ({ value: p, label: p })),
                ]}
              />
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 border-b border-stone-200 overflow-x-auto">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                filter === f.value ? 'border-brand-500 text-brand-600' : 'border-transparent text-stone-500 hover:text-stone-700'
              }`}
            >
              {f.label}
              <span className="ml-2 px-1.5 py-0.5 text-xs bg-stone-100 rounded-full">
                {f.value === 'all' ? stats.total : stats[f.value]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <motion.div data-tour="esign-workspace" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-stone-200/80 bg-white overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-stone-100 rounded-xl animate-pulse" />)}
          </div>
        ) : filteredRequests.length === 0 ? (
          <EmptyState
            message={searchQuery || filter !== 'all' ? 'No envelopes match the current view' : 'No signature envelopes issued'}
            icon={FileSignature}
            subMessage={searchQuery || filter !== 'all' ? 'Adjust search or stage filters' : 'Issue an envelope from an offer package, or create an offer first'}
          />
        ) : (
          <div className="divide-y divide-stone-100">
            {filteredRequests.map((request) => (
              <div key={request.id} className="p-4 sm:p-5 hover:bg-stone-50/50 transition-colors">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl border flex items-center justify-center flex-shrink-0 ${getStatusColor(request.status)}`}>
                    {getStatusIcon(request.status)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-stone-900">{signerName(request)}</h3>
                        <p className="text-sm text-stone-500">{signerEmail(request)}</p>
                      </div>
                      <span className={`px-2.5 py-1 text-xs font-medium rounded-lg border ${getStatusColor(request.status)}`}>
                        {statusLabel(request.status)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-stone-700 mt-2">{jobTitle(request)}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-xs text-stone-500">
                      <span className="flex items-center gap-1">
                        <FileSignature className="w-3.5 h-3.5" />
                        Provider: {request.provider}
                      </span>
                      <span>Issued: {request.sentAt ? format(new Date(request.sentAt), 'MMM d, yyyy') : 'Not issued'}</span>
                      {request.expiresAt && (
                        <span className="flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          Expires {format(new Date(request.expiresAt), 'MMM d')}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      {isPending(request.status) && request.signUrl && (
                        <a
                          href={request.signUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-brand-500 text-white rounded-lg hover:bg-brand-600"
                        >
                          <Pen className="w-3.5 h-3.5" />Open signing session
                        </a>
                      )}
                      {isPending(request.status) && (
                        <>
                          <button onClick={() => void resendRequest(request.id)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-50 text-blue-700 rounded-lg border border-blue-200">
                            <Send className="w-3.5 h-3.5" />Send reminder
                          </button>
                          <button onClick={() => void updateRequestStatus(request.id, 'completed')} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-200">
                            <CheckCircle className="w-3.5 h-3.5" />Mark complete
                          </button>
                          <button onClick={() => void updateRequestStatus(request.id, 'voided')} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-red-50 text-red-700 rounded-lg border border-red-200">
                            <XCircle className="w-3.5 h-3.5" />Void envelope
                          </button>
                        </>
                      )}
                      {request.signedDocumentUrl && (
                        <a href={request.signedDocumentUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-stone-100 text-stone-700 rounded-lg">
                          <Download className="w-3.5 h-3.5" />Download executed copy
                        </a>
                      )}
                      {request.signedAt && (
                        <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" />
                          Executed {format(new Date(request.signedAt), 'MMM d, yyyy h:mm a')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-stone-200/80 bg-gradient-to-r from-brand-50/50 to-emerald-50/50 p-4 sm:p-5">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-white border border-brand-200 flex items-center justify-center flex-shrink-0 shadow-sm">
            <FileCheck className="w-5 h-5 text-brand-600" />
          </div>
          <div>
            <h3 className="font-semibold text-stone-900">DocuSign delivery</h3>
            <p className="text-sm text-stone-600 mt-1">
              Production envelopes are executed through DocuSign with a complete audit trail, reminders, and downloadable artefacts. Offers can also be authored in the Offers workspace before they appear here.
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-stone-500">
              <span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5 text-emerald-500" />Legally binding</span>
              <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5 text-emerald-500" />Full audit trail</span>
              <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5 text-emerald-500" />Automated reminders</span>
              <Link href="/dashboard/premium/offers" className="font-semibold text-brand-600 hover:text-brand-700">Open offer workspace →</Link>
            </div>
          </div>
        </div>
      </motion.div>
    </PageShell>
  );
}
