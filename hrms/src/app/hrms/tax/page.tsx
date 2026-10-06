'use client';

/**
 * Tax & Declarations — personal tax hub.
 * Fully wired to /api/hrms/tax + /api/hrms/tax/investments — no mock data.
 *
 * Self users see + edit their own record. HR / Payroll admins can verify
 * proofs and lock declarations. All CRUD operations emit toasts and audit
 * log entries; layout adapts gracefully from 320px upwards.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, ShieldCheck, AlertCircle, CheckCircle2, FileText, Upload, Download,
  Landmark, TrendingDown, Wallet, Receipt, ArrowRight, Clock, Sparkles,
  Pencil, Trash2, Plus, RefreshCcw, Lock, MailOpen, BadgeCheck, Send,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, EmptyState, Skeleton,
  Modal, Field, inputClass, Combobox, ConfirmDialog, cx,
  type PillTone, type ComboboxOption,
} from '@/components/hrms/ui';
import { useDragScroll } from '@/hooks/useDragScroll';
import {
  api, fetchCurrentEmployee, getActiveRole, toastError, toastSuccess, emitAudit,
} from '@/lib/hrms-api';
import { fmtCurrency } from '@/lib/hrms-format';
import { useLocale } from '@/components/providers/LocaleProvider';
import { supportMailbox } from '@/lib/product';

// ────────────────────────────────────────────────────────────────────────────
// Types — mirror src/lib/hrms-tax-store.ts
// ────────────────────────────────────────────────────────────────────────────

type Regime = 'old' | 'new';
type Section = '80C' | '80D' | '80E' | 'HRA' | 'NPS' | '80CCD1B' | '80G';
type Proof = 'Verified' | 'Pending' | 'Rejected' | 'Not uploaded';
type DeadlineCategory = 'Declaration' | 'Proof' | 'Filing' | 'TDS';
type DeadlineStatus = 'Upcoming' | 'Due soon' | 'Overdue' | 'Done';

interface Investment {
  id: string;
  name: string;
  section: Section;
  declared: number;
  verified: number;
  proof: Proof;
  proofUrl?: string | null;
  remarks?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

interface Deadline {
  id: string;
  title: string;
  date: string;
  status: DeadlineStatus;
  category: DeadlineCategory;
  description?: string | null;
}

interface SectionTotal {
  section: Section;
  limit: number;
  declared: number;
  verified: number;
  declaredPct: number;
  verifiedPct: number;
}

interface Summary {
  employeeId: string;
  financialYear: string;
  regime: Regime;
  grossIncome: number;
  otherIncome: number;
  totalIncome: number;
  declared: number;
  verified: number;
  pendingProofs: number;
  rejectedProofs: number;
  totalDeductionsOld: number;
  taxableOld: number;
  taxableNew: number;
  taxOld: number;
  taxNew: number;
  recommendedRegime: Regime;
  savings: number;
  verifiedPct: number;
  sectionTotals: SectionTotal[];
  declarationSubmittedAt: string | null;
  proofsLockedAt: string | null;
  form16Url: string | null;
  form12bbUrl: string | null;
}

interface TaxResponse {
  data: {
    record: { investments: Investment[]; financialYear: string; regime: Regime; grossIncome: number; otherIncome: number; declarationSubmittedAt: string | null; proofsLockedAt: string | null; form16Url: string | null };
    summary: Summary;
    deadlines: Deadline[];
    employee: { id: string; firstName: string; lastName: string; employeeCode: string; email: string };
  };
}

interface EmployeeLite {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  email: string;
  department?: { name: string } | null;
}

interface EmployeesResponse {
  data: EmployeeLite[];
}

const LS_TAX_TARGET_KEY = 'hrms_tax_target_employee_id';

// ────────────────────────────────────────────────────────────────────────────
// Constants
// ────────────────────────────────────────────────────────────────────────────

const SECTION_TONE: Record<Section, string> = {
  '80C':     'from-emerald-500 to-green-600',
  '80D':     'from-sky-500 to-indigo-600',
  '80E':     'from-amber-500 to-orange-600',
  HRA:       'from-violet-500 to-fuchsia-600',
  NPS:       'from-pink-500 to-rose-600',
  '80CCD1B': 'from-teal-500 to-cyan-600',
  '80G':     'from-stone-500 to-stone-700',
};

const PROOF_TONE: Record<Proof, PillTone> = {
  Verified: 'emerald',
  Pending: 'amber',
  Rejected: 'rose',
  'Not uploaded': 'stone',
};

const STATUS_TONE: Record<DeadlineStatus, PillTone> = {
  Upcoming: 'sky',
  'Due soon': 'amber',
  Overdue: 'rose',
  Done: 'emerald',
};

const SECTION_OPTIONS: ComboboxOption[] = [
  { value: '80C',     label: 'Section 80C',     description: 'ELSS, PPF, LIC, NSC — limit ₹1.5 L' },
  { value: '80D',     label: 'Section 80D',     description: 'Health insurance — limit ₹75 K' },
  { value: '80CCD1B', label: 'Section 80CCD(1B)', description: 'NPS additional — limit ₹50 K' },
  { value: 'NPS',     label: 'NPS Tier-1',      description: 'Employer-routed NPS — limit ₹50 K' },
  { value: '80E',     label: 'Section 80E',     description: 'Education loan interest — uncapped' },
  { value: 'HRA',     label: 'HRA Exemption',   description: 'House rent allowance' },
  { value: '80G',     label: 'Section 80G',     description: 'Donations — limit ₹1 L' },
];

const PROOF_OPTIONS: ComboboxOption[] = [
  { value: 'Not uploaded', label: 'Not uploaded' },
  { value: 'Pending',      label: 'Pending HR review' },
  { value: 'Verified',     label: 'Verified', description: 'HR / Payroll only' },
  { value: 'Rejected',     label: 'Rejected', description: 'HR / Payroll only' },
];

/**
 * Separation-of-duties role buckets — must match `@/lib/hrms-tax-store`.
 * SUPER_ADMIN has VIEW_ALL + LOCK but NOT EDIT_ALL / VERIFY, so the system
 * administrator cannot silently mutate financial records (SOX-style guard).
 */
const VIEW_ALL_ROLES  = ['SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN', 'HR_MANAGER'] as const;
const EDIT_ALL_ROLES  = ['HR_ADMIN', 'PAYROLL_ADMIN'] as const;
const VERIFY_ROLES    = ['HR_ADMIN', 'PAYROLL_ADMIN'] as const;
const LOCK_ROLES      = ['SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN'] as const;

const inr = (n: number) => fmtCurrency(Math.round(n));

function fmtDate(iso: string | null | undefined) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function deadlineStatus(date: string, raw: DeadlineStatus): DeadlineStatus {
  // Re-derive status against today, but keep "Done" as is.
  if (raw === 'Done') return raw;
  const t = new Date(date).getTime();
  const now = Date.now();
  const diffDays = Math.ceil((t - now) / 86_400_000);
  if (diffDays < 0) return 'Overdue';
  if (diffDays <= 30) return 'Due soon';
  return 'Upcoming';
}

// ────────────────────────────────────────────────────────────────────────────
// Page
// ────────────────────────────────────────────────────────────────────────────

interface InvestmentDraft {
  id: string | null;
  name: string;
  section: Section;
  declared: string;            // string for input control
  proofUrl: string;
  remarks: string;
  proof: Proof;
}

const EMPTY_DRAFT: InvestmentDraft = {
  id: null,
  name: '',
  section: '80C',
  declared: '',
  proofUrl: '',
  remarks: '',
  proof: 'Not uploaded',
};

export default function TaxPage() {
  const { t } = useLocale();
  // The currently logged-in user's own Employee row (for self-service / audit).
  const [selfEmployeeId, setSelfEmployeeId] = useState<string | null>(null);
  // The employee whose tax record we are currently viewing (admin can switch).
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [role, setRole] = useState<string>('EMPLOYEE');
  const [employees, setEmployees] = useState<EmployeeLite[]>([]);
  const [data, setData] = useState<TaxResponse['data'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [draft, setDraft] = useState<InvestmentDraft>(EMPTY_DRAFT);
  const [draftOpen, setDraftOpen] = useState(false);
  const [proofTarget, setProofTarget] = useState<Investment | null>(null);
  const [proofUrlDraft, setProofUrlDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<Investment | null>(null);
  const [confirmLock, setConfirmLock] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmVerifyAll, setConfirmVerifyAll] = useState(false);
  const [grossDraft, setGrossDraft] = useState('');
  const [otherDraft, setOtherDraft] = useState('');
  const [grossOpen, setGrossOpen] = useState(false);

  const dragRef = useDragScroll<HTMLDivElement>();

  // SoD-aware capability flags. `isViewer` controls roster picker visibility;
  // mutations require `canEdit`, verification needs `canVerify`, FY locking
  // requires `canLock`. Self always edits own record (subject to FY lock).
  const isViewer = useMemo(() => (VIEW_ALL_ROLES as readonly string[]).includes(role), [role]);
  const isEditorAll = useMemo(() => (EDIT_ALL_ROLES as readonly string[]).includes(role), [role]);
  const canVerify = useMemo(() => (VERIFY_ROLES as readonly string[]).includes(role), [role]);
  const canLock = useMemo(() => (LOCK_ROLES as readonly string[]).includes(role), [role]);
  const isSelfRecord = !!selfEmployeeId && selfEmployeeId === employeeId;
  const canEdit = isEditorAll || isSelfRecord;
  // Locked FY: only true editors (HR / Payroll) can still mutate; self loses
  // edit rights once HR locks the FY.
  const canMutate = isEditorAll || (isSelfRecord && !data?.record.proofsLockedAt);
  // Read-only banner: shown when the user can view but not mutate this record.
  const showReadOnlyBanner = isViewer && !canEdit && !isSelfRecord;
  // Backward-compat alias kept for sections written earlier in the file.
  const isAdmin = isViewer;

  // ── Fetch ────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    if (!employeeId) return;
    try {
      setLoading(true);
      setError(null);
      // currentUserId is used by the API for self-service auth; admins viewing
      // someone else's record must pass employeeId explicitly.
      const res = await api.get<TaxResponse>('/api/hrms/tax', {
        employeeId,
      });
      setData(res.data ?? null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load tax data';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [employeeId, selfEmployeeId]);

  // Bootstrap: resolve role + self employee + (admin) employee roster.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const r = getActiveRole() ?? 'EMPLOYEE';
      if (cancelled) return;
      setRole(r);
      const isAdminRole = (VIEW_ALL_ROLES as readonly string[]).includes(r);

      const me = await fetchCurrentEmployee();
      if (cancelled) return;
      const myId = me?.id ?? null;
      setSelfEmployeeId(myId);

      if (isAdminRole) {
        // Admin flow — pull a roster, default to last selection, then self,
        // then the alphabetically first active employee.
        try {
          const list = await api.get<EmployeesResponse>('/api/hrms/employees', {
            limit: 200, status: 'ACTIVE',
          });
          if (cancelled) return;
          const sorted = [...list.data].sort((a, b) =>
            `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`),
          );
          setEmployees(sorted);
          const stored = typeof window !== 'undefined'
            ? localStorage.getItem(LS_TAX_TARGET_KEY)
            : null;
          const initial =
            (stored && sorted.find((e) => e.id === stored)?.id) ||
            (myId && sorted.find((e) => e.id === myId)?.id) ||
            sorted[0]?.id ||
            null;
          if (initial) {
            setEmployeeId(initial);
          } else {
            setError('No active employees found.');
            setLoading(false);
          }
        } catch (e) {
          // Fallback to self if roster fetch fails.
          if (myId) setEmployeeId(myId);
          else {
            setError(e instanceof Error ? e.message : 'Failed to load employees');
            setLoading(false);
          }
        }
      } else {
        // Self-service flow — must have an Employee record linked.
        if (myId) setEmployeeId(myId);
        else {
          setError('No employee record linked to this account. Ask HR to link your account to an employee profile.');
          setLoading(false);
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Persist admin's last selection so the picker remembers across navigations.
  useEffect(() => {
    if (!employeeId || typeof window === 'undefined') return;
    if ((VIEW_ALL_ROLES as readonly string[]).includes(role)) {
      localStorage.setItem(LS_TAX_TARGET_KEY, employeeId);
    }
  }, [employeeId, role]);

  useEffect(() => {
    if (employeeId) void load();
  }, [employeeId, load]);

  // ── Derived ──────────────────────────────────────────────────────────────
  const summary = data?.summary ?? null;
  const investments = data?.record.investments ?? [];
  const deadlines = useMemo(
    () => (data?.deadlines ?? []).map((d) => ({ ...d, status: deadlineStatus(d.date, d.status) })),
    [data?.deadlines],
  );
  const locked = !!data?.record.proofsLockedAt;

  // ── Mutations ────────────────────────────────────────────────────────────
  async function selectRegime(next: Regime) {
    if (!canMutate) return;
    if (!employeeId || !summary || summary.regime === next || busy) return;
    setBusy(true);
    // Optimistic update
    const prev = summary.regime;
    setData((d) => d && ({ ...d, summary: { ...d.summary, regime: next }, record: { ...d.record, regime: next } }));
    try {
      await api.patch('/api/hrms/tax', {
        employeeId, financialYear: summary.financialYear, regime: next,
      });
      toastSuccess('Regime updated', `Now using the ${next} regime`);
      void emitAudit({
        action: 'UPDATE', module: 'Payroll', entityType: 'TaxRecord',
        entityId: `${employeeId}::${summary.financialYear}`,
        description: `Switched tax regime to ${next}`,
      });
    } catch (e) {
      setData((d) => d && ({ ...d, summary: { ...d.summary, regime: prev }, record: { ...d.record, regime: prev } }));
      toastError('Could not update regime', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  function openCreate() {
    setDraft(EMPTY_DRAFT);
    setDraftOpen(true);
  }

  function openEdit(inv: Investment) {
    setDraft({
      id: inv.id,
      name: inv.name,
      section: inv.section,
      declared: String(inv.declared),
      proofUrl: inv.proofUrl ?? '',
      remarks: inv.remarks ?? '',
      proof: inv.proof,
    });
    setDraftOpen(true);
  }

  async function saveDraft() {
    if (!employeeId || !summary) return;
    const declared = Number(draft.declared);
    if (!draft.name.trim()) return toastError('Name is required');
    if (!Number.isFinite(declared) || declared < 0) return toastError('Declared amount must be a positive number');

    setBusy(true);
    try {
      if (draft.id) {
        await api.patch(`/api/hrms/tax/investments/${encodeURIComponent(draft.id)}`, {
          employeeId,
          financialYear: summary.financialYear,
          name: draft.name.trim(),
          section: draft.section,
          declared,
          proofUrl: draft.proofUrl.trim() || null,
          remarks: draft.remarks.trim() || null,
          // Only verifier roles may change the proof status from the modal.
          proof: canVerify ? draft.proof : undefined,
        });
        toastSuccess('Investment updated');
        void emitAudit({
          action: 'UPDATE', module: 'Payroll', entityType: 'TaxInvestment',
          entityId: draft.id, description: `Updated investment "${draft.name.trim()}"`,
        });
      } else {
        await api.post(`/api/hrms/tax/investments`, {
          employeeId,
          financialYear: summary.financialYear,
          name: draft.name.trim(),
          section: draft.section,
          declared,
          proofUrl: draft.proofUrl.trim() || null,
          remarks: draft.remarks.trim() || null,
        });
        toastSuccess('Investment added');
        void emitAudit({
          action: 'CREATE', module: 'Payroll', entityType: 'TaxInvestment',
          description: `Added investment "${draft.name.trim()}" under ${draft.section}`,
        });
      }
      setDraftOpen(false);
      await load();
    } catch (e) {
      toastError('Save failed', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  async function uploadProof() {
    if (!employeeId || !summary || !proofTarget) return;
    if (!proofUrlDraft.trim()) return toastError('Paste a link to the proof document');
    setBusy(true);
    try {
      await api.patch(`/api/hrms/tax/investments/${encodeURIComponent(proofTarget.id)}`, {
        employeeId,
        financialYear: summary.financialYear,
        proofUrl: proofUrlDraft.trim(),
      });
      toastSuccess('Proof uploaded', 'HR will verify shortly');
      void emitAudit({
        action: 'UPDATE', module: 'Payroll', entityType: 'TaxInvestment',
        entityId: proofTarget.id, description: `Uploaded proof for "${proofTarget.name}"`,
      });
      setProofTarget(null);
      setProofUrlDraft('');
      await load();
    } catch (e) {
      toastError('Upload failed', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  async function verify(inv: Investment, nextProof: 'Verified' | 'Rejected') {
    if (!employeeId || !summary) return;
    setBusy(true);
    try {
      await api.patch(`/api/hrms/tax/investments/${encodeURIComponent(inv.id)}`, {
        employeeId,
        financialYear: summary.financialYear,
        proof: nextProof,
        verified: nextProof === 'Verified' ? inv.declared : 0,
      });
      toastSuccess(nextProof === 'Verified' ? 'Marked as verified' : 'Marked as rejected');
      void emitAudit({
        action: nextProof === 'Verified' ? 'APPROVE' : 'REJECT',
        module: 'Payroll', entityType: 'TaxInvestment', entityId: inv.id,
        description: `${nextProof === 'Verified' ? 'Verified' : 'Rejected'} proof for "${inv.name}"`,
      });
      await load();
    } catch (e) {
      toastError('Update failed', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  async function deleteInv() {
    if (!employeeId || !summary || !confirmDelete) return;
    setBusy(true);
    try {
      await api.delete(`/api/hrms/tax/investments/${encodeURIComponent(confirmDelete.id)}?employeeId=${employeeId}&financialYear=${encodeURIComponent(summary.financialYear)}`);
      toastSuccess('Investment removed');
      void emitAudit({
        action: 'DELETE', module: 'Payroll', entityType: 'TaxInvestment',
        entityId: confirmDelete.id, description: `Removed investment "${confirmDelete.name}"`,
      });
      setConfirmDelete(null);
      await load();
    } catch (e) {
      toastError('Delete failed', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  async function submitDeclaration() {
    if (!employeeId || !summary) return;
    setBusy(true);
    try {
      await api.patch('/api/hrms/tax', {
        employeeId, financialYear: summary.financialYear, submitDeclaration: true,
      });
      toastSuccess('Declaration submitted', 'HR has been notified for proof verification');
      void emitAudit({
        action: 'CREATE', module: 'Payroll', entityType: 'TaxRecord',
        entityId: `${employeeId}::${summary.financialYear}`,
        description: `Submitted tax declaration for FY ${summary.financialYear}`,
      });
      setConfirmSubmit(false);
      await load();
    } catch (e) {
      toastError('Submit failed', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  async function verifyAllPending() {
    if (!employeeId || !summary) return;
    setBusy(true);
    try {
      const res = await api.patch<{ message: string }>(
        `/api/hrms/tax/investments`,
        {
          employeeId,
          financialYear: summary.financialYear,
          action: 'verifyAllPending',
        },
      );
      toastSuccess('Bulk verification done', res.message);
      void emitAudit({
        action: 'APPROVE', module: 'Payroll', entityType: 'TaxRecord',
        entityId: `${employeeId}::${summary.financialYear}`,
        description: 'Verified all pending proofs in bulk',
      });
      setConfirmVerifyAll(false);
      await load();
    } catch (e) {
      toastError('Bulk verify failed', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  async function lockProofs() {
    if (!employeeId || !summary) return;
    setBusy(true);
    try {
      await api.patch('/api/hrms/tax', {
        employeeId, financialYear: summary.financialYear, lockProofs: true,
      });
      toastSuccess('Declarations locked', 'Employees can no longer edit this FY');
      void emitAudit({
        action: 'APPROVE', module: 'Payroll', entityType: 'TaxRecord',
        entityId: `${employeeId}::${summary.financialYear}`,
        description: 'Locked tax declarations for current FY',
      });
      setConfirmLock(false);
      await load();
    } catch (e) {
      toastError('Lock failed', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  async function saveGross() {
    if (!employeeId || !summary) return;
    const v = Number(grossDraft);
    const o = Number(otherDraft || '0');
    if (!Number.isFinite(v) || v < 0) return toastError('Gross must be a positive number');
    if (!Number.isFinite(o) || o < 0) return toastError('Other income must be a positive number');
    setBusy(true);
    try {
      await api.patch('/api/hrms/tax', {
        employeeId, financialYear: summary.financialYear,
        grossIncome: v, otherIncome: o,
      });
      toastSuccess('Income updated');
      setGrossOpen(false);
      await load();
    } catch (e) {
      toastError('Update failed', e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  function downloadForm16() {
    if (!summary) return;
    if (summary.form16Url) {
      window.open(summary.form16Url, '_blank', 'noopener,noreferrer');
      return;
    }
    // Generate a placeholder CSV the user can download (real Form 16 = HR action).
    const rows = [
      ['Field', 'Value'],
      ['Financial Year', summary.financialYear],
      ['Gross Income', String(summary.grossIncome)],
      ['Total Deductions (Old)', String(summary.totalDeductionsOld)],
      ['Taxable Income (Old)', String(summary.taxableOld)],
      ['Taxable Income (New)', String(summary.taxableNew)],
      ['Tax (Old Regime)', String(summary.taxOld)],
      ['Tax (New Regime)', String(summary.taxNew)],
      ['Selected Regime', summary.regime],
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Form16-${summary.financialYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    void emitAudit({
      action: 'DOWNLOAD', module: 'Payroll', entityType: 'TaxRecord',
      entityId: `${employeeId}::${summary.financialYear}`,
      description: `Downloaded Form 16 summary for FY ${summary.financialYear}`,
    });
  }

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('tax.eyebrow')}
        title={t('tax.title')}
        description={
          summary
            ? `Manage your FY ${summary.financialYear} investment declarations, proofs and TDS — all in one place.`
            : 'Manage your investment declarations, proofs and TDS — all in one place.'
        }
        icon={Shield}
        accent="violet"
        noHalo
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Payroll', href: '/hrms/payroll' },
          { label: 'Tax' },
        ]}
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={downloadForm16} disabled={!summary}>
              Form 16
            </Button>
            {canMutate && (
              <Button
                variant="primary"
                icon={Plus}
                onClick={openCreate}
              >
                Add investment
              </Button>
            )}
          </>
        }
      />

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-rose-800">Couldn't load tax data</p>
            <p className="text-xs text-rose-700 mt-0.5">{error}</p>
          </div>
          <Button variant="secondary" size="sm" icon={RefreshCcw} onClick={() => void load()}>
            Retry
          </Button>
        </div>
      )}

      {/* Read-only banner — SUPER_ADMIN / HR_MANAGER viewing other employees.
          Mirrors the server-side SoD policy in @/lib/hrms-tax-store. */}
      {showReadOnlyBanner && summary && (
        <div className="rounded-2xl border border-violet-200 bg-violet-50/60 p-3 sm:p-4 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-violet-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0 text-sm">
            <p className="font-bold text-violet-900">Read-only view</p>
            <p className="text-xs text-violet-800/80 mt-0.5 leading-relaxed">
              {role === 'SUPER_ADMIN'
                ? 'You are viewing this record as System Administrator. Tax declarations can only be modified by HR or Payroll admins (separation of duties).'
                : 'You can view but not modify other employees\' tax records. Ask an HR or Payroll admin for changes.'}
              {canLock && !locked && ' You can still lock this FY when proofs are finalised.'}
            </p>
          </div>
        </div>
      )}

      {/* Admin-only employee picker */}
      {isAdmin && employees.length > 0 && (
        <SectionCard padding="sm">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white flex items-center justify-center flex-shrink-0">
                <Shield className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Managing tax record for</p>
                <p className="text-sm font-bold text-stone-900 truncate">
                  {data?.employee
                    ? `${data.employee.firstName} ${data.employee.lastName} · ${data.employee.employeeCode}`
                    : 'Select an employee'}
                </p>
              </div>
            </div>
            <div className="sm:ml-auto w-full sm:w-80 flex-shrink-0">
              <Combobox
                value={employeeId ?? ''}
                onChange={(v) => setEmployeeId(v || null)}
                options={employees.map((e) => ({
                  value: e.id,
                  label: `${e.firstName} ${e.lastName}`,
                  description: `${e.employeeCode}${e.department?.name ? ' · ' + e.department.name : ''} · ${e.email}`,
                }))}
                placeholder="Select employee…"
                ariaLabel="Select employee for tax management"
              />
            </div>
          </div>
        </SectionCard>
      )}

      {loading && !summary ? (
        <LoadingSkeleton />
      ) : summary ? (
        <>
          {/* KPI tiles */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard label="Taxable income" value={inr(summary.regime === 'old' ? summary.taxableOld : summary.taxableNew)} icon={Wallet}      accent="brand"   hint={`${summary.regime === 'old' ? 'Old' : 'New'} regime`} />
            <StatCard label="Deductions"     value={inr(summary.totalDeductionsOld)}                                              icon={TrendingDown} accent="emerald" hint="Chapter VI-A + std" />
            <StatCard label="Tax payable"    value={inr(summary.regime === 'old' ? summary.taxOld : summary.taxNew)}              icon={Landmark}     accent="violet"  hint={`${summary.regime === 'old' ? 'Old' : 'New'} regime`} />
            <StatCard label="Pending proofs" value={summary.pendingProofs}                                                        icon={AlertCircle} accent="amber"   hint={summary.rejectedProofs ? `${summary.rejectedProofs} rejected` : 'Upload to verify'} />
          </div>

          {/* Admin / income controls — stacks on small screens, inline >= sm */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <Pill tone="violet" icon={Sparkles}>
                FY {summary.financialYear}
              </Pill>
              {summary.declarationSubmittedAt && (
                <Pill tone="emerald" icon={CheckCircle2}>
                  <span className="hidden md:inline">Declaration submitted · </span>
                  <span className="md:hidden">Submitted · </span>
                  {fmtDate(summary.declarationSubmittedAt)}
                </Pill>
              )}
              {locked && (
                <Pill tone="rose" icon={Lock}>
                  <span className="hidden md:inline">Locked by HR · </span>
                  <span className="md:hidden">Locked · </span>
                  {fmtDate(summary.proofsLockedAt)}
                </Pill>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto w-full sm:w-auto">
              {canMutate && !summary.declarationSubmittedAt && (
                <Button variant="primary" size="sm" icon={Send} onClick={() => setConfirmSubmit(true)} className="flex-shrink-0">
                  <span className="hidden xs:inline">Submit declaration</span>
                  <span className="xs:hidden">Submit</span>
                </Button>
              )}
              {canVerify && summary.pendingProofs > 0 && !locked && (
                <Button variant="secondary" size="sm" icon={BadgeCheck} onClick={() => setConfirmVerifyAll(true)} className="flex-shrink-0">
                  <span className="hidden xs:inline">Verify all pending</span>
                  <span className="xs:hidden">Verify all</span>
                </Button>
              )}
              {canMutate && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Pencil}
                  onClick={() => {
                    setGrossDraft(String(summary.grossIncome));
                    setOtherDraft(String(summary.otherIncome || 0));
                    setGrossOpen(true);
                  }}
                  className="flex-shrink-0"
                >
                  <span className="hidden xs:inline">Edit income</span>
                  <span className="xs:hidden">Edit</span>
                </Button>
              )}
              {canLock && !locked && (
                <Button variant="secondary" size="sm" icon={Lock} onClick={() => setConfirmLock(true)} className="flex-shrink-0">
                  <span className="hidden md:inline">Lock declarations</span>
                  <span className="md:hidden">Lock</span>
                </Button>
              )}
            </div>
          </div>

          {/* Regime comparison */}
          <SectionCard
            title={`Regime comparison · FY ${summary.financialYear}`}
            description="Based on your current declarations"
            actions={
              <Pill tone={summary.recommendedRegime === 'old' ? 'emerald' : 'sky'} icon={Sparkles}>
                Recommended: {summary.recommendedRegime === 'old' ? 'Old' : 'New'} regime
              </Pill>
            }
          >
            <div className="grid md:grid-cols-2 gap-3 sm:gap-4">
              <RegimeCard
                label="Old regime"
                selected={summary.regime === 'old'}
                onSelect={() => void selectRegime('old')}
                taxable={summary.taxableOld}
                tax={summary.taxOld}
                winner={summary.recommendedRegime === 'old'}
                notes="Chapter VI-A deductions & HRA"
              />
              <RegimeCard
                label="New regime"
                selected={summary.regime === 'new'}
                onSelect={() => void selectRegime('new')}
                taxable={summary.taxableNew}
                tax={summary.taxNew}
                winner={summary.recommendedRegime === 'new'}
                notes="Lower slabs · ₹50K std deduction"
              />
            </div>
            <div className="mt-4 rounded-xl border border-stone-100 bg-stone-50/60 p-3 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-violet-600 flex-shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                You save{' '}
                <span className="font-bold text-emerald-700">{inr(summary.savings)}</span>{' '}
                by choosing the <span className="font-bold text-stone-900">{summary.recommendedRegime}</span> regime this year.
                {summary.recommendedRegime === 'old' && ' Make sure to upload all proofs before 31 Jan.'}
              </div>
            </div>
          </SectionCard>

          {/* Main grid */}
          <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
            <div className="lg:col-span-2 space-y-4 sm:space-y-6">
              {/* Section utilization */}
              <SectionCard
                title="Chapter VI-A utilisation"
                description="How much of each section's limit you have used"
              >
                <div className="space-y-3">
                  {summary.sectionTotals.map((s) => (
                    <div key={s.section}>
                      <div className="flex items-start justify-between mb-1.5 text-xs gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className={cx(
                            // Auto-grow badge — codes like "CCD1B" need more than 28px.
                            'h-7 min-w-[28px] px-1.5 rounded-lg bg-gradient-to-br text-white text-[10px] font-extrabold flex items-center justify-center flex-shrink-0',
                            SECTION_TONE[s.section]
                          )}>
                            {s.section.replace('80', '')}
                          </span>
                          <div className="min-w-0 flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                            <span className="font-bold text-stone-900 truncate text-xs sm:text-sm">Section {s.section}</span>
                            <span className="text-stone-500 font-mono text-[10px] sm:text-xs whitespace-nowrap">{inr(s.declared)} / {inr(s.limit)}</span>
                          </div>
                        </div>
                        <span className="font-mono text-stone-600 flex-shrink-0 text-xs sm:text-sm">{s.declaredPct}%</span>
                      </div>
                      <div className="relative h-2 rounded-full bg-stone-100 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${s.declaredPct}%` }}
                          transition={{ duration: 0.6 }}
                          className={cx('absolute inset-y-0 left-0 rounded-full bg-gradient-to-r opacity-40', SECTION_TONE[s.section])}
                        />
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${s.verifiedPct}%` }}
                          transition={{ duration: 0.8 }}
                          className={cx('absolute inset-y-0 left-0 rounded-full bg-gradient-to-r', SECTION_TONE[s.section])}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-4 text-[11px] text-stone-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-1.5 rounded-full bg-stone-300" /> Declared
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-green-600" /> Verified with proofs
                  </span>
                </div>
              </SectionCard>

              {/* Investments table */}
              <SectionCard
                title="Investments & proofs"
                description={`${investments.length} line item${investments.length === 1 ? '' : 's'} · ${investments.filter((i) => i.proof === 'Verified').length} verified`}
                padding="none"
                actions={
                  canMutate ? (
                    <Button variant="ghost" size="sm" icon={Plus} onClick={openCreate}>
                      Add
                    </Button>
                  ) : null
                }
              >
                {investments.length === 0 ? (
                  <EmptyState
                    icon={Receipt}
                    title="No declarations yet"
                    description="Add your first investment to start saving on tax."
                    action={
                      canMutate ? (
                        <Button variant="primary" icon={Plus} onClick={openCreate}>
                          Add investment
                        </Button>
                      ) : undefined
                    }
                  />
                ) : (
                  <>
                    {/* Desktop / tablet table with drag scroll. The `drag-scroll`
                        class is what hooks the global cursor: grabbing + user-select
                        rules in globals.css — don't replace with `cursor-grab`. */}
                    <div
                      ref={dragRef}
                      className="hidden md:block overflow-x-auto scrollbar-thin drag-scroll"
                    >
                      <table className="w-full min-w-[1080px] text-sm">
                        <thead>
                          <tr className="text-left bg-stone-50/60 border-b border-stone-200 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                            <th className="px-5 py-3">Investment</th>
                            <th className="px-3 py-3">Section</th>
                            <th className="px-3 py-3 text-right">Declared</th>
                            <th className="px-3 py-3 text-right">Verified</th>
                            <th className="px-3 py-3">Proof</th>
                            <th className="px-3 py-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {investments.map((inv, i) => (
                            <motion.tr
                              key={inv.id}
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: i * 0.02 }}
                              className="border-b last:border-0 border-stone-100 odd:bg-white even:bg-stone-50/30 hover:bg-brand-50/30 transition-colors"
                            >
                              <td className="px-5 py-3">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className={cx('w-2.5 h-2.5 rounded-full flex-shrink-0 bg-gradient-to-br', SECTION_TONE[inv.section])} />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-stone-900 truncate">{inv.name}</p>
                                    {inv.remarks && (
                                      <p className="text-[11px] text-stone-500 truncate">{inv.remarks}</p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3">
                                <span className={cx(
                                  'inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider text-white bg-gradient-to-br',
                                  SECTION_TONE[inv.section]
                                )}>
                                  {inv.section}
                                </span>
                              </td>
                              <td className="px-3 py-3 text-right font-mono font-bold text-stone-900">{inr(inv.declared)}</td>
                              <td className={cx('px-3 py-3 text-right font-mono font-bold', inv.verified > 0 ? 'text-emerald-700' : 'text-stone-400')}>
                                {inr(inv.verified)}
                              </td>
                              <td className="px-3 py-3">
                                <Pill
                                  tone={PROOF_TONE[inv.proof]}
                                  icon={inv.proof === 'Verified' ? CheckCircle2 : inv.proof === 'Rejected' ? AlertCircle : Clock}
                                >
                                  {inv.proof}
                                </Pill>
                              </td>
                              <td className="px-3 py-3">
                                <div className="flex items-center justify-end gap-1 flex-wrap">
                                  {canMutate && inv.proof !== 'Verified' && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      icon={Upload}
                                      onClick={() => { setProofTarget(inv); setProofUrlDraft(inv.proofUrl ?? ''); }}
                                      className="flex-shrink-0"
                                    >
                                      <span className="hidden lg:inline">Upload</span>
                                    </Button>
                                  )}
                                  {inv.proofUrl && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      icon={FileText}
                                      onClick={() => window.open(inv.proofUrl!, '_blank', 'noopener,noreferrer')}
                                      className="flex-shrink-0"
                                    >
                                      <span className="hidden lg:inline">View</span>
                                    </Button>
                                  )}
                                  {canVerify && inv.proof === 'Pending' && (
                                    <>
                                      <Button variant="ghost" size="sm" icon={CheckCircle2} onClick={() => void verify(inv, 'Verified')} className="flex-shrink-0">
                                        <span className="hidden lg:inline">Verify</span>
                                      </Button>
                                      <Button variant="ghost" size="sm" icon={AlertCircle} onClick={() => void verify(inv, 'Rejected')} className="flex-shrink-0">
                                        <span className="hidden lg:inline">Reject</span>
                                      </Button>
                                    </>
                                  )}
                                  {canMutate && (
                                    <>
                                      <Button variant="ghost" size="sm" icon={Pencil} onClick={() => openEdit(inv)} aria-label="Edit" className="flex-shrink-0">
                                        <span className="sr-only">Edit</span>
                                      </Button>
                                      <Button variant="ghost" size="sm" icon={Trash2} onClick={() => setConfirmDelete(inv)} aria-label="Delete" className="flex-shrink-0">
                                        <span className="sr-only">Delete</span>
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </motion.tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="border-t border-stone-200 bg-stone-50/60">
                            <td className="px-5 py-3 text-sm font-bold text-stone-900" colSpan={2}>Total declared</td>
                            <td className="px-3 py-3 text-right text-base font-extrabold text-stone-900 font-mono">{inr(summary.declared)}</td>
                            <td className="px-3 py-3 text-right text-base font-extrabold text-emerald-700 font-mono">{inr(summary.verified)}</td>
                            <td className="px-3 py-3" colSpan={2} />
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    {/* Mobile cards */}
                    <ul className="md:hidden divide-y divide-stone-100">
                      {investments.map((inv) => (
                        <li key={inv.id} className="p-4 space-y-2">
                          <div className="flex items-start gap-2">
                            <span className={cx('w-8 h-8 rounded-lg bg-gradient-to-br text-white text-[10px] font-extrabold flex items-center justify-center flex-shrink-0', SECTION_TONE[inv.section])}>
                              {inv.section.replace('80', '')}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-stone-900 text-sm truncate">{inv.name}</p>
                              <p className="text-[11px] text-stone-500">{inv.section}</p>
                            </div>
                            <Pill tone={PROOF_TONE[inv.proof]}>{inv.proof}</Pill>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="rounded-lg bg-stone-50 px-2 py-1.5">
                              <p className="text-[10px] font-semibold uppercase text-stone-500">Declared</p>
                              <p className="font-mono font-bold text-stone-900">{inr(inv.declared)}</p>
                            </div>
                            <div className="rounded-lg bg-stone-50 px-2 py-1.5">
                              <p className="text-[10px] font-semibold uppercase text-stone-500">Verified</p>
                              <p className={cx('font-mono font-bold', inv.verified > 0 ? 'text-emerald-700' : 'text-stone-400')}>
                                {inr(inv.verified)}
                              </p>
                            </div>
                          </div>
                          <div className="-mx-1 px-1 flex items-center gap-2 flex-wrap">
                            {canMutate && inv.proof !== 'Verified' && (
                              <Button
                                variant="secondary" size="sm" icon={Upload}
                                onClick={() => { setProofTarget(inv); setProofUrlDraft(inv.proofUrl ?? ''); }}
                                className="flex-shrink-0"
                              >
                                Upload
                              </Button>
                            )}
                            {inv.proofUrl && (
                              <Button variant="ghost" size="sm" icon={FileText}
                                aria-label="View proof"
                                onClick={() => window.open(inv.proofUrl!, '_blank', 'noopener,noreferrer')}
                                className="flex-shrink-0">
                                View
                              </Button>
                            )}
                            {canVerify && inv.proof === 'Pending' && (
                              <>
                                <Button variant="ghost" size="sm" icon={CheckCircle2} aria-label="Verify" onClick={() => void verify(inv, 'Verified')} className="flex-shrink-0">
                                  Verify
                                </Button>
                                <Button variant="ghost" size="sm" icon={AlertCircle} aria-label="Reject" onClick={() => void verify(inv, 'Rejected')} className="flex-shrink-0">
                                  Reject
                                </Button>
                              </>
                            )}
                            {canMutate && (
                              <>
                                <Button variant="ghost" size="sm" icon={Pencil} aria-label="Edit" onClick={() => openEdit(inv)} className="flex-shrink-0">
                                  Edit
                                </Button>
                                <Button variant="ghost" size="sm" icon={Trash2} aria-label="Delete" onClick={() => setConfirmDelete(inv)} className="flex-shrink-0">
                                  Delete
                                </Button>
                              </>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </SectionCard>
            </div>

            {/* Right column: status + calendar */}
            <div className="space-y-4 sm:space-y-6">
              <SectionCard title="Declaration status">
                <div className="space-y-3">
                  <StatusRow
                    icon={CheckCircle2}
                    tone={summary.declarationSubmittedAt ? 'emerald' : 'amber'}
                    title="Investment declaration"
                    sub={summary.declarationSubmittedAt ? `Submitted on ${fmtDate(summary.declarationSubmittedAt)}` : 'Not yet submitted'}
                  />
                  <StatusRow
                    icon={AlertCircle}
                    tone={summary.pendingProofs > 0 ? 'amber' : 'emerald'}
                    title="Proof submission"
                    sub={summary.pendingProofs > 0 ? `${summary.pendingProofs} pending · Due 31 Jan` : 'All proofs verified'}
                  />
                  <StatusRow
                    icon={ShieldCheck}
                    tone={locked ? 'emerald' : 'sky'}
                    title="Form 12BB"
                    sub={locked ? 'Locked & ready for finalisation' : 'Will auto-generate after lock'}
                  />
                </div>
              </SectionCard>

              <SectionCard
                title="Tax calendar"
                description="Key dates for this fiscal year"
                padding="none"
              >
                {deadlines.length === 0 ? (
                  <EmptyState icon={Clock} title="No upcoming deadlines" />
                ) : (
                  <ul className="divide-y divide-stone-100">
                    {deadlines.map((d, i) => (
                      <motion.li
                        key={d.id}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04 }}
                        className="p-3 sm:p-4 flex items-start gap-2 sm:gap-3"
                      >
                        <div className={cx(
                          'w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex flex-col items-center justify-center flex-shrink-0 text-white shadow-sm bg-gradient-to-br',
                          d.status === 'Done'     && 'from-emerald-500 to-green-600',
                          d.status === 'Due soon' && 'from-amber-500 to-orange-600',
                          d.status === 'Overdue'  && 'from-rose-500 to-pink-600',
                          d.status === 'Upcoming' && 'from-sky-500 to-indigo-600',
                        )}>
                          <span className="text-[8px] sm:text-[9px] font-bold uppercase leading-none">
                            {new Date(d.date).toLocaleString('en-US', { month: 'short' })}
                          </span>
                          <span className="text-xs sm:text-sm font-mono leading-none mt-0.5">
                            {new Date(d.date).getDate()}
                          </span>
                        </div>
                        {/* Title row spans full width; pill drops to second
                            row when there isn't enough space, so deadline
                            titles never get truncated to 'Q3 investmen…'. */}
                        <div className="flex-1 min-w-0 flex flex-col gap-1">
                          <div className="flex items-start justify-between gap-2 flex-wrap">
                            <p className="font-bold text-stone-900 text-xs sm:text-sm leading-snug line-clamp-2 min-w-0 flex-1">
                              {d.title}
                            </p>
                            <Pill tone={STATUS_TONE[d.status]} className="flex-shrink-0 !text-[10px]">
                              {d.status}
                            </Pill>
                          </div>
                          <p className="text-[10px] sm:text-[11px] text-stone-500 flex items-center gap-1.5 flex-wrap">
                            <span>{fmtDate(d.date)}</span>
                            <span className="text-stone-300">·</span>
                            <span>{d.category}</span>
                          </p>
                        </div>
                      </motion.li>
                    ))}
                  </ul>
                )}
              </SectionCard>

              <SectionCard>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white flex items-center justify-center shadow-sm flex-shrink-0">
                    <Landmark className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-stone-900 text-sm">Need help filing?</p>
                    <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">
                      Our partnered CA can file your ITR at a flat fee.
                    </p>
                    <a
                      href={`mailto:${supportMailbox()}?subject=Tax%20filing%20assistance`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-700 mt-2 hover:underline flex-wrap"
                    >
                      <MailOpen className="w-3 h-3" /> <span>Talk to a CA</span> <ArrowRight className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </SectionCard>
            </div>
          </div>
        </>
      ) : null}

      {/* Create / Edit modal */}
      <Modal
        open={draftOpen}
        onClose={() => !busy && setDraftOpen(false)}
        title={draft.id ? 'Edit investment' : 'Add investment'}
        description="Update declared amount and proof details."
        icon={draft.id ? Pencil : Plus}
        accent="violet"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDraftOpen(false)} disabled={busy}>Cancel</Button>
            <Button variant="primary" onClick={() => void saveDraft()} disabled={busy}>
              {draft.id ? 'Save changes' : 'Add investment'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Name" required>
            <input
              className={inputClass}
              value={draft.name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              placeholder="ELSS / LIC / PPF / Health insurance…"
            />
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Section" required>
              <Combobox
                value={draft.section}
                onChange={(v) => setDraft((d) => ({ ...d, section: v as Section }))}
                options={SECTION_OPTIONS}
                placeholder="Select section"
              />
            </Field>
            <Field label="Declared amount (₹)" required>
              <input
                className={inputClass}
                type="number"
                min={0}
                value={draft.declared}
                onChange={(e) => setDraft((d) => ({ ...d, declared: e.target.value }))}
                placeholder="50000"
              />
            </Field>
          </div>
          <Field label="Proof URL" hint="Paste a Drive / S3 / Dropbox link to the receipt or statement.">
            <input
              className={inputClass}
              value={draft.proofUrl}
              onChange={(e) => setDraft((d) => ({ ...d, proofUrl: e.target.value }))}
              placeholder="https://…"
            />
          </Field>
          <Field label="Remarks">
            <textarea
              className={inputClass + ' resize-none min-h-[80px]'}
              value={draft.remarks}
              onChange={(e) => setDraft((d) => ({ ...d, remarks: e.target.value }))}
              placeholder="Optional context for HR"
            />
          </Field>
          {canVerify && (
            <Field label="Proof status (HR only)">
              <Combobox
                value={draft.proof}
                onChange={(v) => setDraft((d) => ({ ...d, proof: v as Proof }))}
                options={PROOF_OPTIONS}
              />
            </Field>
          )}
        </div>
      </Modal>

      {/* Upload proof modal */}
      <Modal
        open={!!proofTarget}
        onClose={() => !busy && setProofTarget(null)}
        title="Upload proof"
        description={proofTarget?.name}
        icon={Upload}
        accent="violet"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setProofTarget(null)} disabled={busy}>Cancel</Button>
            <Button variant="primary" icon={Upload} onClick={() => void uploadProof()} disabled={busy}>Upload</Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Proof URL" required hint="Paste a shared link (Google Drive / S3 / Dropbox).">
            <input
              className={inputClass}
              value={proofUrlDraft}
              onChange={(e) => setProofUrlDraft(e.target.value)}
              placeholder="https://…"
            />
          </Field>
          <p className="text-xs text-stone-500">
            HR will review your proof and either verify or reject it. You'll see the status update here.
          </p>
        </div>
      </Modal>

      {/* Edit income modal */}
      <Modal
        open={grossOpen}
        onClose={() => !busy && setGrossOpen(false)}
        title="Edit annual income"
        description="Used to compute taxable income and recommended regime."
        icon={Wallet}
        accent="brand"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setGrossOpen(false)} disabled={busy}>Cancel</Button>
            <Button variant="primary" onClick={() => void saveGross()} disabled={busy}>Save</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Gross salary (₹)" required hint="Employer-paid annual gross before deductions.">
            <input
              className={inputClass}
              type="number"
              min={0}
              value={grossDraft}
              onChange={(e) => setGrossDraft(e.target.value)}
              placeholder="1800000"
            />
          </Field>
          <Field label="Other income (₹)" hint="Interest, freelance, capital gains etc.">
            <input
              className={inputClass}
              type="number"
              min={0}
              value={otherDraft}
              onChange={(e) => setOtherDraft(e.target.value)}
              placeholder="0"
            />
          </Field>
        </div>
      </Modal>

      {/* Confirms */}
      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => void deleteInv()}
        title="Delete investment?"
        description={confirmDelete ? `"${confirmDelete.name}" will be permanently removed.` : undefined}
        confirmLabel="Delete"
        destructive
      />

      <ConfirmDialog
        open={confirmLock}
        onClose={() => setConfirmLock(false)}
        onConfirm={() => void lockProofs()}
        title="Lock declarations?"
        description="Employees will no longer be able to add or edit investments for this FY. Only HR / Payroll admins can make further changes."
        confirmLabel="Lock"
      />

      <ConfirmDialog
        open={confirmSubmit}
        onClose={() => setConfirmSubmit(false)}
        onConfirm={() => void submitDeclaration()}
        title="Submit tax declaration?"
        description="HR will be notified to begin proof verification. You can still edit individual line items until declarations are locked."
        confirmLabel="Submit"
      />

      <ConfirmDialog
        open={confirmVerifyAll}
        onClose={() => setConfirmVerifyAll(false)}
        onConfirm={() => void verifyAllPending()}
        title="Verify all pending proofs?"
        description={
          summary
            ? `${summary.pendingProofs} pending proof${summary.pendingProofs === 1 ? '' : 's'} will be marked as Verified at full declared amount. You can still reject individual items afterwards.`
            : undefined
        }
        confirmLabel="Verify all"
      />
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Subcomponents
// ────────────────────────────────────────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-48" />
      <Skeleton className="h-64" />
    </div>
  );
}

function RegimeCard({
  label, selected, onSelect, taxable, tax, winner, notes,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
  taxable: number;
  tax: number;
  winner: boolean;
  notes: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cx(
        'group relative text-left rounded-2xl border-2 p-4 sm:p-5 transition-all overflow-hidden',
        selected
          ? 'border-violet-400 bg-violet-50/40 shadow-sm'
          : 'border-stone-200 bg-white hover:border-stone-300 hover:shadow-md',
      )}
    >
      {winner && (
        <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold uppercase tracking-wider">
          <Sparkles className="w-3 h-3" /> Best for you
        </span>
      )}
      <div className="flex items-start gap-3">
        <div className={cx(
          'w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm flex-shrink-0 bg-gradient-to-br',
          selected ? 'from-violet-500 to-fuchsia-600' : 'from-stone-400 to-stone-600'
        )}>
          <Landmark className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="font-extrabold text-stone-900">{label}</p>
          <p className="text-[11px] text-stone-500 mt-0.5">{notes}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-stone-100 bg-white/70 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Taxable</p>
          <p className="text-sm font-extrabold text-stone-900 font-mono mt-0.5">{inr(taxable)}</p>
        </div>
        <div className="rounded-xl border border-stone-100 bg-white/70 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Tax</p>
          <p className="text-sm font-extrabold text-rose-700 font-mono mt-0.5">{inr(tax)}</p>
        </div>
      </div>
    </button>
  );
}

function StatusRow({
  icon: Icon, tone, title, sub,
}: { icon: typeof CheckCircle2; tone: PillTone; title: string; sub: string }) {
  const bg: Record<PillTone, string> = {
    brand:   'bg-brand-50 text-brand-600 border-brand-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber:   'bg-amber-50 text-amber-600 border-amber-100',
    rose:    'bg-rose-50 text-rose-600 border-rose-100',
    sky:     'bg-sky-50 text-sky-600 border-sky-100',
    violet:  'bg-violet-50 text-violet-600 border-violet-100',
    stone:   'bg-stone-50 text-stone-600 border-stone-200',
  };
  return (
    <div className="flex items-start gap-3 rounded-xl border border-stone-100 p-3">
      <span className={cx('w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0', bg[tone])}>
        <Icon className="w-4 h-4" />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-stone-900 truncate">{title}</p>
        <p className="text-[11px] text-stone-500 mt-0.5 truncate">{sub}</p>
      </div>
    </div>
  );
}
