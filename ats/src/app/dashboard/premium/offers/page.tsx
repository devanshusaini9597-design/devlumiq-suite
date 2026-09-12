/**
 * Offer Letter Generator — live preview, dynamic fields, share/copy, currencies.
 */
'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  FileCheck, DollarSign, Calendar, Gift, Download, Save, CheckCircle2,
  Briefcase, Loader2, Eye, Building2, Copy, Mail, Share2, Check,
} from 'lucide-react';
import { CandidateSelector } from '@/components/ui/CandidateSelector';
import PremiumSelect from '@/components/ui/PremiumSelect';
import { useToast } from '@/components/ui/Toast';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';

type Candidate = { id: string; name: string; email: string; position?: string };
type JobOption = { id: string; title: string; department: string; status: string };
type SavedOffer = {
  id: string;
  status: string;
  salary: string;
  currency: string;
  createdAt: string;
  candidate?: { name: string; email: string };
  job?: { title: string };
};

const TOUR_STEPS: PageTourStep[] = [
  {
    id: 'welcome',
    title: 'Offer Letter Generator',
    body: 'Fill details on the left — the letter preview updates in real time on the right. Then copy, email, save, or download.',
  },
  {
    id: 'form',
    title: 'Offer details',
    body: 'Select the candidate, link a job, set salary (any currency), start date, and benefits. Every field refreshes the preview instantly.',
    target: '[data-tour="offer-form"]',
  },
  {
    id: 'preview',
    title: 'Live preview',
    body: 'Watch the letter update as you type. Use Copy, Email, Share, Save to ATS, or Download when you are ready.',
    target: '[data-tour="offer-preview"]',
  },
  {
    id: 'share',
    title: 'Share & export',
    body: 'Enterprise actions: copy to clipboard, open a mail draft, native share when available, or download a .txt file.',
    target: '[data-tour="offer-actions"]',
  },
  {
    id: 'history',
    title: 'Saved offers',
    body: 'Drafts you save appear here for quick tracking.',
    target: '[data-tour="offer-history"]',
  },
];

const BENEFIT_PRESETS = [
  'Health Insurance, Flexible PTO, Remote work options',
  'Health Insurance, 401(k) matching, Learning stipend',
  'Medical cover, Annual bonus eligibility, Hybrid work',
];

/** Major world currencies with flag icons for PremiumSelect */
const CURRENCIES: { code: string; name: string; flag: string }[] = [
  { code: 'USD', name: 'US Dollar', flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro', flag: '🇪🇺' },
  { code: 'GBP', name: 'British Pound', flag: '🇬🇧' },
  { code: 'INR', name: 'Indian Rupee', flag: '🇮🇳' },
  { code: 'AED', name: 'UAE Dirham', flag: '🇦🇪' },
  { code: 'SAR', name: 'Saudi Riyal', flag: '🇸🇦' },
  { code: 'QAR', name: 'Qatari Riyal', flag: '🇶🇦' },
  { code: 'KWD', name: 'Kuwaiti Dinar', flag: '🇰🇼' },
  { code: 'BHD', name: 'Bahraini Dinar', flag: '🇧🇭' },
  { code: 'OMR', name: 'Omani Rial', flag: '🇴🇲' },
  { code: 'CAD', name: 'Canadian Dollar', flag: '🇨🇦' },
  { code: 'AUD', name: 'Australian Dollar', flag: '🇦🇺' },
  { code: 'NZD', name: 'New Zealand Dollar', flag: '🇳🇿' },
  { code: 'CHF', name: 'Swiss Franc', flag: '🇨🇭' },
  { code: 'JPY', name: 'Japanese Yen', flag: '🇯🇵' },
  { code: 'CNY', name: 'Chinese Yuan', flag: '🇨🇳' },
  { code: 'HKD', name: 'Hong Kong Dollar', flag: '🇭🇰' },
  { code: 'SGD', name: 'Singapore Dollar', flag: '🇸🇬' },
  { code: 'KRW', name: 'South Korean Won', flag: '🇰🇷' },
  { code: 'SEK', name: 'Swedish Krona', flag: '🇸🇪' },
  { code: 'NOK', name: 'Norwegian Krone', flag: '🇳🇴' },
  { code: 'DKK', name: 'Danish Krone', flag: '🇩🇰' },
  { code: 'PLN', name: 'Polish Zloty', flag: '🇵🇱' },
  { code: 'CZK', name: 'Czech Koruna', flag: '🇨🇿' },
  { code: 'HUF', name: 'Hungarian Forint', flag: '🇭🇺' },
  { code: 'RON', name: 'Romanian Leu', flag: '🇷🇴' },
  { code: 'BGN', name: 'Bulgarian Lev', flag: '🇧🇬' },
  { code: 'TRY', name: 'Turkish Lira', flag: '🇹🇷' },
  { code: 'RUB', name: 'Russian Ruble', flag: '🇷🇺' },
  { code: 'UAH', name: 'Ukrainian Hryvnia', flag: '🇺🇦' },
  { code: 'MKD', name: 'Macedonian Denar', flag: '🇲🇰' },
  { code: 'RSD', name: 'Serbian Dinar', flag: '🇷🇸' },
  { code: 'ALL', name: 'Albanian Lek', flag: '🇦🇱' },
  { code: 'BAM', name: 'Bosnia-Herzegovina Mark', flag: '🇧🇦' },
  { code: 'HRK', name: 'Croatian Kuna', flag: '🇭🇷' },
  { code: 'BRL', name: 'Brazilian Real', flag: '🇧🇷' },
  { code: 'MXN', name: 'Mexican Peso', flag: '🇲🇽' },
  { code: 'ARS', name: 'Argentine Peso', flag: '🇦🇷' },
  { code: 'CLP', name: 'Chilean Peso', flag: '🇨🇱' },
  { code: 'COP', name: 'Colombian Peso', flag: '🇨🇴' },
  { code: 'PEN', name: 'Peruvian Sol', flag: '🇵🇪' },
  { code: 'ZAR', name: 'South African Rand', flag: '🇿🇦' },
  { code: 'NGN', name: 'Nigerian Naira', flag: '🇳🇬' },
  { code: 'EGP', name: 'Egyptian Pound', flag: '🇪🇬' },
  { code: 'KES', name: 'Kenyan Shilling', flag: '🇰🇪' },
  { code: 'GHS', name: 'Ghanaian Cedi', flag: '🇬🇭' },
  { code: 'MAD', name: 'Moroccan Dirham', flag: '🇲🇦' },
  { code: 'TND', name: 'Tunisian Dinar', flag: '🇹🇳' },
  { code: 'PKR', name: 'Pakistani Rupee', flag: '🇵🇰' },
  { code: 'BDT', name: 'Bangladeshi Taka', flag: '🇧🇩' },
  { code: 'LKR', name: 'Sri Lankan Rupee', flag: '🇱🇰' },
  { code: 'NPR', name: 'Nepalese Rupee', flag: '🇳🇵' },
  { code: 'THB', name: 'Thai Baht', flag: '🇹🇭' },
  { code: 'VND', name: 'Vietnamese Dong', flag: '🇻🇳' },
  { code: 'IDR', name: 'Indonesian Rupiah', flag: '🇮🇩' },
  { code: 'MYR', name: 'Malaysian Ringgit', flag: '🇲🇾' },
  { code: 'PHP', name: 'Philippine Peso', flag: '🇵🇭' },
  { code: 'TWD', name: 'Taiwan Dollar', flag: '🇹🇼' },
  { code: 'ILS', name: 'Israeli Shekel', flag: '🇮🇱' },
  { code: 'JOD', name: 'Jordanian Dinar', flag: '🇯🇴' },
  { code: 'LBP', name: 'Lebanese Pound', flag: '🇱🇧' },
];

function FlagIcon({ flag }: { flag: string }): ReactNode {
  return <span className="text-base leading-none" aria-hidden>{flag}</span>;
}

function buildLetter(opts: {
  companyName: string;
  candidateName: string;
  candidateEmail: string;
  position: string;
  department: string;
  employmentType: string;
  salary: string;
  currency: string;
  startDate: string;
  benefits: string;
  managerName: string;
}) {
  const dateStr = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const acceptBy = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  });
  const salaryNum = opts.salary ? Number(opts.salary) : NaN;
  const salaryLine = !isNaN(salaryNum) && opts.salary
    ? `${salaryNum.toLocaleString()} ${opts.currency} per year`
    : opts.salary
      ? `${opts.salary} ${opts.currency} per year`
      : '[Salary to be confirmed]';
  const benefitLines = opts.benefits
    .split(',')
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => `• ${b}`)
    .join('\n') || '• Benefits to be confirmed';
  const name = opts.candidateName || '[Candidate name]';
  const email = opts.candidateEmail || '[email]';
  const first = name.split(' ')[0] || name;

  return `OFFER OF EMPLOYMENT

Date: ${dateStr}

${name}
${email}

Dear ${first},

We are delighted to offer you the position of ${opts.position || '[Position]'} at ${opts.companyName}.

POSITION DETAILS
----------------
Position: ${opts.position || '[Position]'}
Department: ${opts.department || '[Department]'}
Employment Type: ${opts.employmentType}
Reporting To: ${opts.managerName || 'Hiring Manager'}

COMPENSATION & BENEFITS
-----------------------
Base Salary: ${salaryLine}
Pay Schedule: Monthly

Benefits Package:
${benefitLines}

START DATE
----------
Expected Start Date: ${opts.startDate
    ? new Date(opts.startDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : '[To be confirmed]'}

NEXT STEPS
----------
To accept this offer:
1. Review this letter carefully
2. Confirm acceptance by ${acceptBy}
3. Complete onboarding documents we will send next

If you have any questions, please reach out to our HR team.

We look forward to welcoming you to ${opts.companyName}.

Sincerely,

${opts.managerName || 'HR Team'}
${opts.companyName}

---
Employee Signature: _________________________ Date: _____________`.trim();
}

export default function OfferLettersPage() {
  const toast = useToast();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [savedOffers, setSavedOffers] = useState<SavedOffer[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [jobId, setJobId] = useState('');
  const [companyName, setCompanyName] = useState('Your Company');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const [salary, setSalary] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [startDate, setStartDate] = useState('');
  const [benefits, setBenefits] = useState(BENEFIT_PRESETS[0]);
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [managerName, setManagerName] = useState('HR Team');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, jRes, oRes, coRes] = await Promise.all([
        fetch('/api/candidates?limit=200', { credentials: 'include' }),
        fetch('/api/jobs', { credentials: 'include' }),
        fetch('/api/offer-letters', { credentials: 'include' }),
        fetch('/api/company', { credentials: 'include' }),
      ]);
      const cData = await cRes.json();
      const list: Candidate[] = cData.candidates || [];
      setCandidates(list);
      if (list[0]) {
        setSelectedCandidate((prev) => prev ?? list[0]);
        setPosition((p) => p || list[0].position || '');
      }

      const jData = await jRes.json();
      const jobList: JobOption[] = jData.jobs || [];
      setJobs(jobList);
      if (jobList[0]) {
        setJobId((id) => id || jobList[0].id);
        setPosition((p) => p || jobList[0].title);
        setDepartment((d) => (d === 'Engineering' && jobList[0].department ? jobList[0].department : d));
      }

      if (oRes.ok) {
        const oData = await oRes.json();
        setSavedOffers(oData.offers || []);
      }

      if (coRes.ok) {
        const co = await coRes.json();
        if (co?.name) setCompanyName(co.name);
      }
    } catch {
      toast.error('Failed to load offer workspace');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const liveLetter = useMemo(
    () =>
      buildLetter({
        companyName,
        candidateName: selectedCandidate?.name || '',
        candidateEmail: selectedCandidate?.email || '',
        position,
        department,
        employmentType,
        salary,
        currency,
        startDate,
        benefits,
        managerName,
      }),
    [companyName, selectedCandidate, position, department, employmentType, salary, currency, startDate, benefits, managerName],
  );

  const currencyOptions = useMemo(
    () =>
      CURRENCIES.map((c) => ({
        value: c.code,
        label: `${c.code} — ${c.name}`,
        icon: <FlagIcon flag={c.flag} />,
        description: c.name,
      })),
    [],
  );

  const jobOptions = useMemo(
    () =>
      jobs.map((j) => ({
        value: j.id,
        label: j.title,
        description: j.department || j.status,
      })),
    [jobs],
  );

  const selectCandidate = (c: Candidate) => {
    setSelectedCandidate(c);
    if (c.position) setPosition(c.position);
  };

  const onJobChange = (id: string) => {
    setJobId(id);
    const j = jobs.find((x) => x.id === id);
    if (j) {
      setPosition(j.title);
      if (j.department) setDepartment(j.department);
    }
  };

  const saveOffer = async () => {
    if (!selectedCandidate) {
      toast.error('Select a candidate first');
      return;
    }
    if (!position.trim()) {
      toast.error('Enter a position title');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/offer-letters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          candidateId: selectedCandidate.id,
          jobId: jobId || undefined,
          salary: salary || '0',
          currency,
          startDate: startDate || undefined,
          benefits,
          content: liveLetter,
          status: 'draft',
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save');
      }
      toast.success('Offer letter saved');
      const oRes = await fetch('/api/offer-letters', { credentials: 'include' });
      if (oRes.ok) {
        const oData = await oRes.json();
        setSavedOffers(oData.offers || []);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const downloadLetter = () => {
    const blob = new Blob([liveLetter], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Offer_Letter_${(selectedCandidate?.name || 'Candidate').replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Downloaded');
  };

  const copyLetter = async () => {
    try {
      await navigator.clipboard.writeText(liveLetter);
      setCopied(true);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy');
    }
  };

  const emailLetter = () => {
    const to = selectedCandidate?.email || '';
    const subject = encodeURIComponent(`Offer of Employment — ${position || 'Role'} at ${companyName}`);
    const body = encodeURIComponent(liveLetter);
    window.open(`mailto:${to}?subject=${subject}&body=${body}`, '_blank');
  };

  const shareLetter = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Offer — ${position || 'Role'}`,
          text: liveLetter,
        });
        return;
      } catch {
        /* user cancelled or unsupported */
      }
    }
    await copyLetter();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 w-full min-w-0">
      <PageTour steps={TOUR_STEPS} storageKey="ats-offers-tour-seen-v2" />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
        <div className="p-3 rounded-2xl bg-gradient-to-br from-brand-500 to-teal-600 shadow-lg shadow-brand-500/20 flex-shrink-0">
          <FileCheck className="w-6 h-6 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight break-words">Offer Letter Generator</h1>
          <p className="text-sm text-stone-500 break-words">
            Live preview as you type · copy, email, or save
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 px-2.5 py-1.5 rounded-lg bg-stone-50 border border-stone-200">
          <Building2 className="w-3.5 h-3.5 text-brand-600" />
          <span className="break-words">{companyName}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 min-w-0 items-start">
        <div data-tour="offer-form" className="xl:col-span-5 space-y-3 min-w-0">
          <div className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-sm space-y-3">
            <h3 className="font-bold text-stone-900 text-sm">Candidate</h3>
            <CandidateSelector
              candidates={candidates}
              selected={selectedCandidate}
              onSelect={(c) => selectCandidate(c as Candidate)}
              subtitle="email"
            />
            {jobOptions.length > 0 && (
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1.5 uppercase tracking-wide">Linked role</label>
                <PremiumSelect
                  value={jobId}
                  onChange={onJobChange}
                  options={jobOptions}
                  allowEmpty
                  emptyLabel="No job linked"
                  placeholder="Select job"
                />
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-sm space-y-3">
            <h3 className="font-bold text-stone-900 text-sm flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-brand-600" /> Role & compensation
            </h3>
            <div>
              <label className="block text-[11px] font-semibold text-stone-500 mb-1 uppercase">Position title</label>
              <input
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm text-stone-900 caret-brand-600 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none"
                placeholder="e.g. Senior Engineer"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1 uppercase">Department</label>
                <PremiumSelect
                  value={department}
                  onChange={setDepartment}
                  options={['Engineering', 'Product', 'Design', 'Marketing', 'Sales', 'HR', 'Operations', 'Finance', 'Customer Success', 'Legal'].map((d) => ({ value: d, label: d }))}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1 uppercase">Type</label>
                <PremiumSelect
                  value={employmentType}
                  onChange={setEmploymentType}
                  options={['Full-time', 'Part-time', 'Contract', 'Internship', 'Temporary'].map((d) => ({ value: d, label: d }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1 uppercase flex items-center gap-1">
                  <DollarSign className="w-3 h-3" /> Annual salary
                </label>
                <input
                  type="number"
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                  placeholder="80000"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm text-stone-900 caret-brand-600 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1 uppercase">Currency</label>
                <PremiumSelect value={currency} onChange={setCurrency} options={currencyOptions} placeholder="Currency" />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-500 mb-1 uppercase flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Start date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm text-stone-900 caret-brand-600 focus:border-brand-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-500 mb-1 uppercase flex items-center gap-1">
                <Gift className="w-3 h-3" /> Benefits
              </label>
              <textarea
                value={benefits}
                onChange={(e) => setBenefits(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm text-stone-900 caret-brand-600 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 outline-none resize-none"
              />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {BENEFIT_PRESETS.map((p, i) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setBenefits(p)}
                    className="text-[10px] px-2 py-1 rounded-lg bg-stone-50 border border-stone-200 text-stone-600 hover:border-brand-300"
                  >
                    Preset {i + 1}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-500 mb-1 uppercase">Signer / manager</label>
              <input
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm text-stone-900 caret-brand-600 focus:border-brand-500 outline-none"
              />
            </div>
          </div>

          <div data-tour="offer-actions" className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-sm space-y-2">
            <h3 className="font-bold text-stone-900 text-sm mb-1">Share & export</h3>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={copyLetter} className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-stone-50">
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button type="button" onClick={emailLetter} className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-stone-50">
                <Mail className="w-4 h-4" /> Email
              </button>
              <button type="button" onClick={shareLetter} className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-stone-50">
                <Share2 className="w-4 h-4" /> Share
              </button>
              <button type="button" onClick={downloadLetter} className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-700 hover:bg-stone-50">
                <Download className="w-4 h-4" /> Download
              </button>
            </div>
            <button
              type="button"
              onClick={saveOffer}
              disabled={saving || !selectedCandidate}
              className="w-full mt-1 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-teal-600 text-white text-sm font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-1.5 shadow-md shadow-brand-500/20"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save to ATS
            </button>
          </div>

          <div data-tour="offer-history" className="p-4 rounded-2xl bg-white border border-stone-200/80 shadow-sm min-w-0">
            <h3 className="font-bold text-stone-900 text-sm mb-2">Recent offers</h3>
            {savedOffers.length === 0 ? (
              <p className="text-xs text-stone-500">No saved offers yet.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {savedOffers.slice(0, 8).map((o) => (
                  <div key={o.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-100 min-w-0">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-stone-800 break-words">{o.candidate?.name || 'Candidate'}</p>
                      <p className="text-[10px] text-stone-500 break-words">
                        {o.job?.title || 'Role'} · {o.salary} {o.currency} · {o.status}
                      </p>
                    </div>
                    <span className="text-[10px] text-stone-400 flex-shrink-0">
                      {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div data-tour="offer-preview" className="xl:col-span-7 min-w-0 xl:sticky xl:top-4">
          <div className="rounded-2xl bg-white border border-stone-200/80 shadow-sm min-w-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between gap-2 bg-stone-50/80">
              <h3 className="font-bold text-stone-900 text-sm flex items-center gap-2">
                <Eye className="w-4 h-4 text-brand-600" /> Live preview
              </h3>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-brand-700 bg-brand-50 border border-brand-100 px-2 py-0.5 rounded-md">
                <CheckCircle2 className="w-3 h-3" /> Updates as you type
              </span>
            </div>
            <pre className="p-4 sm:p-6 text-xs sm:text-sm text-stone-700 whitespace-pre-wrap font-mono leading-relaxed break-words max-h-[min(75vh,720px)] overflow-y-auto bg-[linear-gradient(to_bottom,#f0fdfa_0%,#ffffff_100px)]">
              {liveLetter}
            </pre>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
