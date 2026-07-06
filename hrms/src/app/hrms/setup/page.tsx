'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2, Palette, CheckCircle2, ArrowRight, ArrowLeft,
  Users, Settings, LayoutDashboard, Globe, Phone, Mail,
  Clock, DollarSign, Image, Wand2,
} from 'lucide-react';
import {
  PageHeader, Button, Field, inputClass, SectionCard, cx,
} from '@/components/hrms/ui';
import { api, toastSuccess, toastError } from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

// ─── Step definitions ─────────────────────────────────────────────────────────
const STEPS = [
  { id: 0, label: 'Company Profile',  icon: Building2 },
  { id: 1, label: 'Branding & Hours', icon: Palette    },
  { id: 2, label: 'All Done!',        icon: CheckCircle2 },
] as const;

const CURRENCIES = [
  { value: 'MKD', label: 'MKD — Macedonian Denar' },
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'GBP', label: 'GBP — British Pound' },
  { value: 'INR', label: 'INR — Indian Rupee' },
  { value: 'AED', label: 'AED — UAE Dirham' },
  { value: 'SAR', label: 'SAR — Saudi Riyal' },
  { value: 'SGD', label: 'SGD — Singapore Dollar' },
  { value: 'AUD', label: 'AUD — Australian Dollar' },
  { value: 'CAD', label: 'CAD — Canadian Dollar' },
  { value: 'JPY', label: 'JPY — Japanese Yen' },
];

// ─── Main component ───────────────────────────────────────────────────────────
export default function SetupWizardPage() {
  const { t } = useLocale();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  // Step 0 fields
  const [companyName,  setCompanyName]  = useState('');
  const [legalName,    setLegalName]    = useState('');
  const [phone,        setPhone]        = useState('');
  const [email,        setEmail]        = useState('');
  const [website,      setWebsite]      = useState('');

  // Step 1 fields
  const [logoUrl,      setLogoUrl]      = useState('');
  const [primaryColor, setPrimaryColor] = useState('#0d9488');
  const [currency,     setCurrency]     = useState('MKD');
  const [workStart,    setWorkStart]    = useState('09:00');
  const [workEnd,      setWorkEnd]      = useState('18:00');

  // ── Step 0 → save profile & advance ─────────────────────────────────────
  async function handleProfileNext() {
    if (!companyName.trim()) { toastError('Company name is required.'); return; }
    setSaving(true);
    try {
      await api.patch('/api/hrms/settings/company', {
        companyName: companyName.trim(),
        legalName: (legalName.trim() || companyName.trim()),
        phone: phone.trim(),
        email: email.trim(),
        website: website.trim(),
        updatedBy: 'setup-wizard',
      });
      setStep(1);
    } catch {
      toastError('Failed to save company profile. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  // ── Step 1 → save branding + mark setup complete ─────────────────────────
  async function handleBrandingNext() {
    setSaving(true);
    try {
      await api.patch('/api/hrms/settings/company', {
        logoUrl:      logoUrl.trim() || undefined,
        primaryColor: primaryColor || '#0d9488',
        currency,
        workStartTime: workStart,
        workEndTime:   workEnd,
        setupCompleted: true,
        updatedBy: 'setup-wizard',
      });
      toastSuccess('Setup complete! Your company is ready.');
      setStep(2);
    } catch {
      toastError('Failed to save branding. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Page header */}
      <PageHeader
        eyebrow={t('setupWizard.eyebrow')}
        title={t('setupWizard.title')}
        description={t('setupWizard.description')}
        icon={Wand2}
        accent="brand"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Setup Wizard' },
        ]}
      />

      {/* Step progress stepper */}
      <div className="flex items-start justify-center">
        <div className="flex items-center">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const isActive    = step === i;
            const isCompleted = step > i;
            return (
              <div key={s.id} className="flex items-center">
                <div className="flex flex-col items-center gap-2">
                  <div className={cx(
                    'w-11 h-11 rounded-full flex items-center justify-center border-2 transition-all duration-300 shadow-sm',
                    isCompleted
                      ? 'bg-gradient-to-br from-emerald-400 to-teal-500 border-emerald-400 text-white shadow-emerald-100'
                      : isActive
                        ? 'bg-gradient-to-br from-brand-500 to-teal-600 border-brand-500 text-white ring-4 ring-brand-500/20 shadow-brand-200 shadow-md'
                        : 'bg-white border-stone-200 text-stone-400',
                  )}>
                    {isCompleted
                      ? <CheckCircle2 className="w-5 h-5" />
                      : <Icon className="w-5 h-5" />
                    }
                  </div>
                  <span className={cx(
                    'text-xs font-semibold whitespace-nowrap hidden sm:block',
                    isActive ? 'text-brand-700' : isCompleted ? 'text-emerald-600' : 'text-stone-400',
                  )}>
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={cx(
                    'w-24 sm:w-36 h-0.5 mx-2 mb-5 transition-all duration-500',
                    step > i
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-400'
                      : 'bg-stone-200',
                  )} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Wizard card */}
      <div className="max-w-2xl mx-auto w-full">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div key="step0"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}>
              <SectionCard
                title="Company Profile"
                description="Basic information about your organisation."
                padding="lg"
              >
                <div className="space-y-4 mt-4">
                  {/* Live preview strip */}
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-br from-brand-50 to-teal-50 border border-brand-100">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-500 to-teal-600 flex items-center justify-center shadow-lg flex-shrink-0">
                      <Building2 className="w-6 h-6 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-stone-900 truncate">{companyName || 'Your Company Name'}</p>
                      <p className="text-xs text-stone-500">Preview — updates as you type</p>
                    </div>
                  </div>

                  <Field label="Company Name" required>
                    <input
                      className={inputClass}
                      placeholder="Acme Corp"
                      value={companyName}
                      onChange={e => setCompanyName(e.target.value)}
                    />
                  </Field>
                  <Field label="Legal / Registered Name" hint="Leave blank to use company name">
                    <input
                      className={inputClass}
                      placeholder="Acme Corporation Ltd."
                      value={legalName}
                      onChange={e => setLegalName(e.target.value)}
                    />
                  </Field>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Phone">
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                        <input
                          className={cx(inputClass, 'pl-9')}
                          placeholder="+1 555 000 0000"
                          value={phone}
                          onChange={e => setPhone(e.target.value)}
                        />
                      </div>
                    </Field>
                    <Field label="Contact Email">
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                        <input
                          type="email"
                          className={cx(inputClass, 'pl-9')}
                          placeholder="hr@acmecorp.com"
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                        />
                      </div>
                    </Field>
                  </div>
                  <Field label="Website">
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                      <input
                        className={cx(inputClass, 'pl-9')}
                        placeholder="https://acmecorp.com"
                        value={website}
                        onChange={e => setWebsite(e.target.value)}
                      />
                    </div>
                  </Field>
                </div>

                <div className="flex justify-between items-center mt-6 pt-5 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => router.push('/hrms/dashboard')}
                    className="text-sm text-stone-400 hover:text-stone-600 transition-colors"
                  >
                    Skip for now
                  </button>
                  <Button variant="primary" iconRight={ArrowRight}
                    onClick={handleProfileNext} disabled={saving}>
                    {saving ? 'Saving…' : 'Next — Branding'}
                  </Button>
                </div>
              </SectionCard>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div key="step1"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}>
              <SectionCard
                title="Branding & Work Hours"
                description="Personalise your HRMS experience."
                padding="lg"
              >
                <div className="space-y-4 mt-4">
                  {/* Brand preview strip */}
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-br from-stone-50 to-stone-100/60 border border-stone-200">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0"
                      style={{ background: `linear-gradient(135deg, ${primaryColor}, #0d9488)` }}
                    >
                      <Palette className="w-6 h-6 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-stone-900">Brand colour preview</p>
                      <p className="text-xs text-stone-500">Your sidebar accent will use this colour</p>
                    </div>
                    <div
                      className="w-10 h-10 rounded-xl border-2 border-white shadow-md flex-shrink-0"
                      style={{ backgroundColor: primaryColor }}
                    />
                  </div>

                  <Field label="Logo URL" hint="A publicly accessible image URL for your company logo">
                    <div className="relative">
                      <Image className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                      <input
                        className={cx(inputClass, 'pl-9')}
                        placeholder="https://acmecorp.com/logo.png"
                        value={logoUrl}
                        onChange={e => setLogoUrl(e.target.value)}
                      />
                    </div>
                  </Field>

                  <Field label="Brand Colour">
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={primaryColor}
                        onChange={e => setPrimaryColor(e.target.value)}
                        className="w-10 h-10 rounded-lg border border-stone-200 cursor-pointer p-0.5 bg-white"
                      />
                      <input
                        className={cx(inputClass, 'flex-1 font-mono uppercase')}
                        value={primaryColor}
                        onChange={e => setPrimaryColor(e.target.value)}
                        placeholder="#0d9488"
                        maxLength={7}
                      />
                    </div>
                  </Field>

                  <Field label="Currency">
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                      <select
                        className={cx(inputClass, 'pl-9 appearance-none')}
                        value={currency}
                        onChange={e => setCurrency(e.target.value)}
                      >
                        {CURRENCIES.map(c => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                  </Field>

                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Work Start Time">
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                        <input
                          type="time"
                          className={cx(inputClass, 'pl-9')}
                          value={workStart}
                          onChange={e => setWorkStart(e.target.value)}
                        />
                      </div>
                    </Field>
                    <Field label="Work End Time">
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                        <input
                          type="time"
                          className={cx(inputClass, 'pl-9')}
                          value={workEnd}
                          onChange={e => setWorkEnd(e.target.value)}
                        />
                      </div>
                    </Field>
                  </div>
                </div>

                <div className="flex justify-between items-center mt-6 pt-5 border-t border-stone-100">
                  <Button variant="ghost" icon={ArrowLeft} onClick={() => setStep(0)} disabled={saving}>
                    Back
                  </Button>
                  <Button variant="primary" icon={CheckCircle2}
                    onClick={handleBrandingNext} disabled={saving}>
                    {saving ? 'Finishing…' : 'Finish Setup'}
                  </Button>
                </div>
              </SectionCard>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="step2"
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}>
              <SectionCard padding="lg">
                <div className="flex flex-col items-center text-center py-6">
                  <motion.div
                    initial={{ scale: 0 }} animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.1 }}
                    className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg mb-5 ring-8 ring-emerald-100"
                  >
                    <CheckCircle2 className="w-10 h-10 text-white" />
                  </motion.div>
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                    <h2 className="text-2xl font-extrabold text-stone-900 mb-2">You're all set!</h2>
                    <p className="text-stone-500 text-sm max-w-sm">
                      Your company profile is configured. Here's what to do next to get the most out of your HRMS.
                    </p>
                  </motion.div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
                  {[
                    {
                      href: '/hrms/employees/new',
                      icon: Users,
                      title: 'Add First Employee',
                      desc: 'Invite your team members',
                      color: 'from-teal-500 to-emerald-600',
                      tint: 'bg-teal-50 border-teal-200 hover:bg-teal-100',
                    },
                    {
                      href: '/hrms/settings/company',
                      icon: Settings,
                      title: 'Company Settings',
                      desc: 'Configure policies & payroll',
                      color: 'from-stone-600 to-stone-800',
                      tint: 'bg-stone-50 border-stone-200 hover:bg-stone-100',
                    },
                    {
                      href: '/hrms/dashboard',
                      icon: LayoutDashboard,
                      title: 'Go to Dashboard',
                      desc: 'Explore your HRMS',
                      color: 'from-brand-500 to-brand-700',
                      tint: 'bg-brand-50 border-brand-200 hover:bg-brand-100',
                    },
                  ].map(item => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.href}
                        href={item.href}
                        className={cx(
                          'flex flex-col items-center text-center p-5 rounded-2xl border transition-all cursor-pointer hover:shadow-md',
                          item.tint,
                        )}
                      >
                        <div className={cx(
                          'w-11 h-11 rounded-xl bg-gradient-to-br text-white flex items-center justify-center mb-3 shadow-sm',
                          item.color,
                        )}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <p className="text-sm font-bold text-stone-900">{item.title}</p>
                        <p className="text-xs text-stone-500 mt-0.5">{item.desc}</p>
                      </a>
                    );
                  })}
                </div>
              </SectionCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
