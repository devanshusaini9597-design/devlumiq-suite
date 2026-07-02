'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Phone, ShieldAlert, Landmark, CheckCircle2,
  ArrowRight, ArrowLeft, LayoutDashboard, Sparkles,
} from 'lucide-react';
import {
  Button, Field, inputClass, SectionCard, cx,
} from '@/components/hrms/ui';
import { api, toastSuccess, toastError, fetchCurrentEmployee } from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─── Steps ───────────────────────────────────────────────────────────────────
const STEPS = [
  { id: 0, label: 'Emergency Contact', icon: ShieldAlert },
  { id: 1, label: 'Bank Details',       icon: Landmark    },
  { id: 2, label: 'All Done!',          icon: CheckCircle2 },
] as const;

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function ProfileSetupPage() {
  const { t } = useLocale();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // Emergency contact
  const [ecName,         setEcName]         = useState('');
  const [ecRelationship, setEcRelationship] = useState('');
  const [ecPhone,        setEcPhone]        = useState('');
  const [ecEmail,        setEcEmail]        = useState('');

  // Bank details
  const [bankName,    setBankName]    = useState('');
  const [accountNum,  setAccountNum]  = useState('');
  const [ifscCode,    setIfscCode]    = useState('');
  const [branch,      setBranch]      = useState('');

  // Pre-fill from existing data
  useEffect(() => {
    fetchCurrentEmployee().then((emp) => {
      if (!emp) { setLoading(false); return; }
      // We need the full employee data for emergency contact and bank details
      api.get<{ data: any }>(`/api/hrms/employees/${emp.id}`)
        .then((res) => {
          const e = res.data;
          try {
            const ec = typeof e.emergencyContact === 'string'
              ? JSON.parse(e.emergencyContact) : (e.emergencyContact || {});
            if (ec.name) setEcName(ec.name);
            if (ec.relationship) setEcRelationship(ec.relationship);
            if (ec.phone) setEcPhone(ec.phone);
            if (ec.email) setEcEmail(ec.email);
          } catch { /* leave blank */ }
          try {
            const bd = typeof e.bankDetails === 'string'
              ? JSON.parse(e.bankDetails) : (e.bankDetails || {});
            if (bd.bankName) setBankName(bd.bankName);
            if (bd.accountNumber) setAccountNum(bd.accountNumber);
            if (bd.ifscCode) setIfscCode(bd.ifscCode);
            if (bd.branch) setBranch(bd.branch);
          } catch { /* leave blank */ }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveEmergencyContact() {
    if (!ecName.trim()) { toastError('Contact name is required.'); return; }
    if (!ecPhone.trim()) { toastError('Contact phone is required.'); return; }
    setSaving(true);
    try {
      await api.patch('/api/hrms/me', {
        emergencyContact: {
          name: ecName.trim(),
          relationship: ecRelationship.trim(),
          phone: ecPhone.trim(),
          email: ecEmail.trim(),
        },
      });
      setStep(1);
    } catch {
      toastError('Failed to save emergency contact.');
    } finally {
      setSaving(false);
    }
  }

  async function saveBankDetails() {
    if (!bankName.trim()) { toastError('Bank name is required.'); return; }
    if (!accountNum.trim()) { toastError('Account number is required.'); return; }
    setSaving(true);
    try {
      await api.patch('/api/hrms/me', {
        bankDetails: {
          bankName: bankName.trim(),
          accountNumber: accountNum.trim(),
          ifscCode: ifscCode.trim(),
          branch: branch.trim(),
        },
      });
      toastSuccess('Profile completed! You\'re all set.');
      setStep(2);
    } catch {
      toastError('Failed to save bank details.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-80px)]">
        <div className="w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] flex flex-col items-center justify-center px-4 py-10">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-full mb-4">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          <span className="text-xs font-semibold text-emerald-700">Profile Setup</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">Complete your profile</h1>
        <p className="text-stone-500 mt-2 text-sm sm:text-base max-w-md mx-auto">
          Add your emergency contact and bank details so HR can always reach you and process your salary.
        </p>
      </div>

      {/* Step indicators */}
      <div className="flex items-center gap-3 mb-8">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const isActive    = step === i;
          const isCompleted = step > i;
          return (
            <div key={s.id} className="flex items-center gap-3">
              <div className={cx(
                'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all',
                isCompleted ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : isActive ? 'bg-brand-600 border-brand-600 text-white shadow-sm'
                    : 'bg-stone-50 border-stone-200 text-stone-400',
              )}>
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{s.label}</span>
                <span className="sm:hidden">{i + 1}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={cx('w-6 h-px', step > i ? 'bg-emerald-400' : 'bg-stone-200')} />
              )}
            </div>
          );
        })}
      </div>

      <div className="w-full max-w-xl">
        <AnimatePresence mode="wait">

          {/* Step 0 — Emergency Contact */}
          {step === 0 && (
            <motion.div key="step0"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}>
              <SectionCard
                title="Emergency Contact"
                description="Who should we contact in case of an emergency?"
                padding="lg"
              >
                <div className="space-y-4 mt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Full Name" required>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                        <input
                          className={cx(inputClass, 'pl-9')}
                          placeholder="Jane Doe"
                          value={ecName}
                          onChange={e => setEcName(e.target.value)}
                        />
                      </div>
                    </Field>
                    <Field label="Relationship">
                      <input
                        className={inputClass}
                        placeholder="Spouse, Parent, Sibling…"
                        value={ecRelationship}
                        onChange={e => setEcRelationship(e.target.value)}
                      />
                    </Field>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Phone Number" required>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                        <input
                          className={cx(inputClass, 'pl-9')}
                          placeholder="+1 555 000 0000"
                          value={ecPhone}
                          onChange={e => setEcPhone(e.target.value)}
                        />
                      </div>
                    </Field>
                    <Field label="Email" hint="Optional">
                      <input
                        type="email"
                        className={inputClass}
                        placeholder="jane@example.com"
                        value={ecEmail}
                        onChange={e => setEcEmail(e.target.value)}
                      />
                    </Field>
                  </div>
                </div>

                <div className="flex justify-between mt-6 pt-5 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => router.push('/hrms/dashboard')}
                    className="text-sm text-stone-500 hover:text-stone-700 transition-colors"
                  >
                    Skip for now
                  </button>
                  <Button variant="primary" iconRight={ArrowRight}
                    onClick={saveEmergencyContact} disabled={saving}>
                    {saving ? 'Saving…' : 'Next — Bank Details'}
                  </Button>
                </div>
              </SectionCard>
            </motion.div>
          )}

          {/* Step 1 — Bank Details */}
          {step === 1 && (
            <motion.div key="step1"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}>
              <SectionCard
                title="Bank Details"
                description="Required for payroll processing and salary disbursement."
                padding="lg"
              >
                <div className="space-y-4 mt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Bank Name" required>
                      <div className="relative">
                        <Landmark className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                        <input
                          className={cx(inputClass, 'pl-9')}
                          placeholder="Chase Bank"
                          value={bankName}
                          onChange={e => setBankName(e.target.value)}
                        />
                      </div>
                    </Field>
                    <Field label="Account Number" required>
                      <input
                        className={inputClass}
                        placeholder="000123456789"
                        value={accountNum}
                        onChange={e => setAccountNum(e.target.value)}
                      />
                    </Field>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="IFSC / Routing Code" hint="Optional">
                      <input
                        className={inputClass}
                        placeholder="SBIN0001234"
                        value={ifscCode}
                        onChange={e => setIfscCode(e.target.value)}
                      />
                    </Field>
                    <Field label="Branch" hint="Optional">
                      <input
                        className={inputClass}
                        placeholder="Main Branch, New York"
                        value={branch}
                        onChange={e => setBranch(e.target.value)}
                      />
                    </Field>
                  </div>
                </div>

                <div className="flex justify-between mt-6 pt-5 border-t border-stone-100">
                  <Button variant="ghost" icon={ArrowLeft} onClick={() => setStep(0)} disabled={saving}>
                    Back
                  </Button>
                  <Button variant="primary" icon={CheckCircle2}
                    onClick={saveBankDetails} disabled={saving}>
                    {saving ? 'Saving…' : 'Complete Profile'}
                  </Button>
                </div>
              </SectionCard>
            </motion.div>
          )}

          {/* Step 2 — Done */}
          {step === 2 && (
            <motion.div key="step2"
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}>
              <SectionCard padding="lg">
                <div className="flex flex-col items-center text-center py-6">
                  <motion.div
                    initial={{ scale: 0 }} animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.1 }}
                    className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg mb-5"
                  >
                    <CheckCircle2 className="w-10 h-10 text-white" />
                  </motion.div>
                  <h2 className="text-2xl font-bold text-stone-900 mb-2">Profile complete!</h2>
                  <p className="text-stone-500 text-sm max-w-sm mb-6">
                    Your emergency contact and bank details have been saved. You can update them anytime from your profile settings.
                  </p>
                  <a
                    href="/hrms/dashboard"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 transition-colors shadow-sm"
                  >
                    <LayoutDashboard className="w-4 h-4" /> Go to Dashboard
                  </a>
                </div>
              </SectionCard>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
