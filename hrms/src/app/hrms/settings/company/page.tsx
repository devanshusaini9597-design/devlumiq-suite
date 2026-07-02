'use client';

/**
 * Company settings — wired to /api/hrms/settings/company.
 * HR_ADMIN / SUPER_ADMIN can edit; other roles see read-only.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2, Mail, Phone, CheckCircle2, Shield, Save, RotateCcw,
  Sparkles, Clock, Globe, Briefcase, Lock, Coins, Calendar, Hourglass,
} from 'lucide-react';
import {
  PageHeader, SectionCard, StatCard, Pill, Button, Skeleton, EmptyState, Field, inputClass, Combobox, cx,
} from '@/components/hrms/ui';
import { api, getActiveRole, toastError, toastSuccess } from '@/lib/hrms-api';
import { getProfile } from '@/lib/payroll-compliance';
import { useLocale } from '@/components/providers/LocaleProvider';

interface CompanySettings {
  id: string;
  companyName: string;
  legalName: string;
  registrationNumber: string | null;
  taxId: string | null;
  address: { street?: string; city?: string; state?: string; country?: string; zipCode?: string } | null;
  phone: string;
  email: string;
  website: string | null;
  logoUrl: string | null;
  faviconUrl: string | null;
  primaryColor: string;
  workStartTime: string;
  workEndTime: string;
  workingDays: number[];
  weekStartDay: number;
  probationPeriod: number;
  noticePeriod: number;
  payrollDay: number;
  payrollCycle: string;
  currency: string;
  leaveYearStart: string;
  // Legacy India-specific fields (kept for DB backward-compat)
  pfRegistration: string | null;
  esiRegistration: string | null;
  ptRegistration: string | null;
  lwfRegistration: string | null;
  // Generic key-value store for all other country compliance fields
  statutoryRegistrations: Record<string, string> | null;
  updatedAt: string;
  updatedBy: string;
}

type FormState = {
  companyName: string;
  legalName: string;
  registrationNumber: string;
  taxId: string;
  street: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  phone: string;
  email: string;
  website: string;
  workStartTime: string;
  workEndTime: string;
  weekStartDay: number;
  payrollDay: number;
  payrollCycle: string;
  currency: string;
  probationPeriod: number;
  noticePeriod: number;
  leaveYearStart: string;
  // Dynamic map: holds compliance registration values for any country's fields.
  // Keys match ComplianceRegistrationField.key from payroll-compliance.ts.
  // Replaces the old India-only pfRegistration/esiRegistration/ptRegistration/lwfRegistration.
  statutoryRegistrations: Record<string, string>;
  primaryColor: string;
};

const COUNTRY_OPTIONS = [
  // Countries with full payroll compliance profiles
  'Australia', 'Canada', 'Germany', 'India', 'Nigeria', 'North Macedonia',
  'Philippines', 'Singapore', 'South Africa', 'United Arab Emirates',
  'United Kingdom', 'United States',
  // Additional countries (general settings only)
  'Argentina', 'Bahrain', 'Belgium', 'Brazil', 'Denmark', 'Finland', 'France',
  'Hong Kong', 'Indonesia', 'Ireland', 'Israel', 'Italy', 'Japan', 'Kuwait',
  'Malaysia', 'Mexico', 'Netherlands', 'New Zealand', 'Norway', 'Oman', 'Qatar',
  'Saudi Arabia', 'South Korea', 'Spain', 'Sweden', 'Switzerland', 'Thailand',
  'Vietnam',
].sort().map((c) => ({ value: c, label: c }));

function settingsToForm(s: CompanySettings | null): FormState {
  // Merge legacy India-specific fields + generic statutoryRegistrations into one map.
  // This ensures backward-compatibility for existing India customers while supporting
  // all new countries through the generic store.
  const legacyIndia: Record<string, string> = {
    pfRegistration:  s?.pfRegistration  ?? '',
    esiRegistration: s?.esiRegistration ?? '',
    ptRegistration:  s?.ptRegistration  ?? '',
    lwfRegistration: s?.lwfRegistration ?? '',
  };
  const genericRegs: Record<string, string> = {};
  const raw = s?.statutoryRegistrations ?? {};
  for (const [k, v] of Object.entries(raw)) {
    genericRegs[k] = v ?? '';
  }

  return {
    companyName: s?.companyName ?? '',
    legalName: s?.legalName ?? '',
    registrationNumber: s?.registrationNumber ?? '',
    taxId: s?.taxId ?? '',
    street: s?.address?.street ?? '',
    city: s?.address?.city ?? '',
    state: s?.address?.state ?? '',
    country: s?.address?.country ?? '',
    zipCode: s?.address?.zipCode ?? '',
    phone: s?.phone ?? '',
    email: s?.email ?? '',
    website: s?.website ?? '',
    workStartTime: s?.workStartTime ?? '09:00',
    workEndTime: s?.workEndTime ?? '18:00',
    weekStartDay: s?.weekStartDay ?? 1,
    payrollDay: s?.payrollDay ?? 1,
    payrollCycle: s?.payrollCycle ?? 'MONTHLY',
    currency: s?.currency ?? 'INR',
    probationPeriod: s?.probationPeriod ?? 3,
    noticePeriod: s?.noticePeriod ?? 60,
    leaveYearStart: s?.leaveYearStart ?? '01-01',
    // Generic map: generic store wins over legacy if both have a key
    statutoryRegistrations: { ...legacyIndia, ...genericRegs },
    primaryColor: s?.primaryColor ?? '#0d9488',
  };
}

export default function CompanySettingsPage() {
  const { t } = useLocale();
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [form, setForm] = useState<FormState>(settingsToForm(null));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedTick, setSavedTick] = useState(false);
  const [role, setRole] = useState<string | null>(null);

  const canEdit = useMemo(
    () => role === 'SUPER_ADMIN' || role === 'HR_ADMIN',
    [role],
  );

  useEffect(() => {
    setRole(getActiveRole());
  }, []);

  const fetchSettings = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.get<{ data: CompanySettings | null }>('/api/hrms/settings/company');
      const loaded = res.data ?? null;
      setSettings(loaded);
      setForm(settingsToForm(loaded));
    } catch (e) {
      const msg = (e as Error).message || 'Failed to load company settings';
      setError(msg);
      toastError('Company settings', msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  // Setter for individual statutory registration fields (dynamic per country)
  const setReg = (key: string, value: string) =>
    setForm((prev) => ({
      ...prev,
      statutoryRegistrations: { ...prev.statutoryRegistrations, [key]: value },
    }));

  const reset = () => {
    setForm(settingsToForm(settings));
  };

  const save = async () => {
    if (!canEdit) {
      toastError('Permission denied', 'Only HR Admin / Super Admin can update company settings.');
      return;
    }
    setSaving(true);
    try {
      // Build the generic statutory registrations map, omitting empty strings
      const regs: Record<string, string | null> = {};
      for (const [k, v] of Object.entries(form.statutoryRegistrations)) {
        regs[k] = v || null;
      }

      const payload = {
        companyName: form.companyName,
        legalName: form.legalName,
        registrationNumber: form.registrationNumber || null,
        taxId: form.taxId || null,
        address: {
          street: form.street,
          city: form.city,
          state: form.state,
          country: form.country,
          zipCode: form.zipCode,
        },
        phone: form.phone,
        email: form.email,
        website: form.website || null,
        workStartTime: form.workStartTime,
        workEndTime: form.workEndTime,
        weekStartDay: Number(form.weekStartDay),
        payrollDay: Number(form.payrollDay),
        payrollCycle: form.payrollCycle,
        currency: form.currency,
        probationPeriod: Number(form.probationPeriod),
        noticePeriod: Number(form.noticePeriod),
        leaveYearStart: form.leaveYearStart,
        // Send both: legacy fields for India DB columns + generic map for all countries
        pfRegistration:  regs['pfRegistration']  ?? null,
        esiRegistration: regs['esiRegistration'] ?? null,
        ptRegistration:  regs['ptRegistration']  ?? null,
        lwfRegistration: regs['lwfRegistration'] ?? null,
        statutoryRegistrations: regs,
        primaryColor: form.primaryColor,
      };
      const res = await api.patch<{ data: CompanySettings }>('/api/hrms/settings/company', payload);
      setSettings(res.data);
      setForm(settingsToForm(res.data));
      setSavedTick(true);
      setTimeout(() => setSavedTick(false), 2500);
      toastSuccess('Saved', 'Company settings updated.');
    } catch (e) {
      toastError('Save failed', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5">
        <Skeleton className="h-32 rounded-3xl" />
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('settingsCompany.eyebrow')}
        title={t('settingsCompany.title')}
        description={t('settingsCompany.description')}
        icon={Building2}
        accent="brand"
        breadcrumbs={[
          { label: 'HRMS', href: '/hrms/dashboard' },
          { label: 'Settings', href: '/hrms/settings' },
          { label: 'Company' },
        ]}
        actions={
          canEdit ? (
            <>
              <Button variant="secondary" icon={RotateCcw} onClick={reset} disabled={saving}>Reset</Button>
              <Button
                variant="primary"
                icon={savedTick ? CheckCircle2 : Save}
                onClick={save}
                disabled={saving}
              >
                {saving ? 'Saving…' : savedTick ? 'Saved!' : 'Save changes'}
              </Button>
            </>
          ) : (
            <Pill tone="stone" icon={Lock}>Read-only</Pill>
          )
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Currency"      value={settings?.currency || '—'}                                  icon={Coins}     accent="brand"   hint="Default org currency" />
        <StatCard label="Payroll cycle" value={settings?.payrollCycle || '—'}                              icon={Calendar}  accent="violet"  hint={`Day ${settings?.payrollDay ?? '—'} of cycle`} />
        <StatCard label="Notice period" value={settings ? `${settings.noticePeriod}d` : '—'}               icon={Clock}     accent="amber" />
        <StatCard label="Probation"     value={settings ? `${settings.probationPeriod} mo` : '—'}          icon={Hourglass} accent="sky" />
      </div>

      {error && (
        <SectionCard padding="sm">
          <EmptyState
            icon={Shield}
            title="Couldn’t load settings"
            description={error}
            action={<Button variant="primary" onClick={fetchSettings}>Retry</Button>}
          />
        </SectionCard>
      )}

      <SectionCard
        title="Company identity"
        description="Basic organization profile"
        actions={settings ? <Pill tone="emerald" icon={Shield}>Verified</Pill> : null}
      >
        <div className="flex items-center gap-4 mb-6 p-4 rounded-xl bg-gradient-to-br from-brand-50 to-teal-50 border border-brand-100">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg"
            style={{ background: `linear-gradient(135deg, ${form.primaryColor}, #0d9488)` }}
          >
            <Building2 className="w-8 h-8 text-white" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-stone-900 truncate">{form.companyName || '—'}</h3>
            <p className="text-sm text-stone-500 truncate">
              {[form.city, form.country].filter(Boolean).join(', ') || 'Address not set'}
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Company name" required>
            <input className={inputClass} value={form.companyName} disabled={!canEdit}
              onChange={(e) => set('companyName', e.target.value)} />
          </Field>
          <Field label="Legal name" required>
            <input className={inputClass} value={form.legalName} disabled={!canEdit}
              onChange={(e) => set('legalName', e.target.value)} />
          </Field>
          <Field label="Registration number">
            <input className={cx(inputClass, 'font-mono')} value={form.registrationNumber} disabled={!canEdit}
              onChange={(e) => set('registrationNumber', e.target.value)} />
          </Field>
          <Field label="Tax ID">
            <input className={cx(inputClass, 'font-mono')} value={form.taxId} disabled={!canEdit}
              onChange={(e) => set('taxId', e.target.value)} />
          </Field>
          <Field label="Primary brand colour">
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.primaryColor}
                disabled={!canEdit}
                onChange={(e) => set('primaryColor', e.target.value)}
                className="w-12 h-10 rounded-lg border border-stone-200 cursor-pointer disabled:cursor-not-allowed"
              />
              <input className={cx(inputClass, 'font-mono')} value={form.primaryColor} disabled={!canEdit}
                onChange={(e) => set('primaryColor', e.target.value)} />
            </div>
          </Field>
          <Field label="Currency">
            <Combobox
              value={form.currency}
              onChange={(v) => set('currency', v)}
              options={[
                // Currencies with full payroll compliance profiles
                { value: 'AED', label: 'AED — UAE Dirham' },
                { value: 'AUD', label: 'AUD — Australian Dollar' },
                { value: 'CAD', label: 'CAD — Canadian Dollar' },
                { value: 'EUR', label: 'EUR — Euro' },
                { value: 'GBP', label: 'GBP — British Pound' },
                { value: 'INR', label: 'INR — Indian Rupee' },
                { value: 'MKD', label: 'MKD — Macedonian Denar' },
                { value: 'NGN', label: 'NGN — Nigerian Naira' },
                { value: 'PHP', label: 'PHP — Philippine Peso' },
                { value: 'SGD', label: 'SGD — Singapore Dollar' },
                { value: 'USD', label: 'USD — US Dollar' },
                { value: 'ZAR', label: 'ZAR — South African Rand' },
                // Additional common currencies
                { value: 'BRL', label: 'BRL — Brazilian Real' },
                { value: 'CHF', label: 'CHF — Swiss Franc' },
                { value: 'CNY', label: 'CNY — Chinese Yuan' },
                { value: 'DKK', label: 'DKK — Danish Krone' },
                { value: 'HKD', label: 'HKD — Hong Kong Dollar' },
                { value: 'IDR', label: 'IDR — Indonesian Rupiah' },
                { value: 'ILS', label: 'ILS — Israeli Shekel' },
                { value: 'JPY', label: 'JPY — Japanese Yen' },
                { value: 'KRW', label: 'KRW — South Korean Won' },
                { value: 'KWD', label: 'KWD — Kuwaiti Dinar' },
                { value: 'MXN', label: 'MXN — Mexican Peso' },
                { value: 'MYR', label: 'MYR — Malaysian Ringgit' },
                { value: 'NOK', label: 'NOK — Norwegian Krone' },
                { value: 'NZD', label: 'NZD — New Zealand Dollar' },
                { value: 'QAR', label: 'QAR — Qatari Riyal' },
                { value: 'SAR', label: 'SAR — Saudi Riyal' },
                { value: 'SEK', label: 'SEK — Swedish Krona' },
                { value: 'THB', label: 'THB — Thai Baht' },
                { value: 'VND', label: 'VND — Vietnamese Dong' },
              ]}
              disabled={!canEdit}
              placeholder="Select currency…"
            />
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Contact information" description="Primary communication channels">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="HR email" required>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input type="email" className={cx(inputClass, 'pl-9')} value={form.email} disabled={!canEdit}
                onChange={(e) => set('email', e.target.value)} />
            </div>
          </Field>
          <Field label="Phone number" required>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input className={cx(inputClass, 'pl-9')} value={form.phone} disabled={!canEdit}
                onChange={(e) => set('phone', e.target.value)} />
            </div>
          </Field>
          <Field label="Website">
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input className={cx(inputClass, 'pl-9')} value={form.website} disabled={!canEdit}
                onChange={(e) => set('website', e.target.value)} />
            </div>
          </Field>
          <Field label="Country">
            <Combobox
              value={form.country}
              onChange={(v) => set('country', v)}
              disabled={!canEdit}
              options={COUNTRY_OPTIONS}
              placeholder="Search country…"
              clearable
            />
          </Field>
          <Field label="Street address">
            <input className={inputClass} value={form.street} disabled={!canEdit}
              onChange={(e) => set('street', e.target.value)} />
          </Field>
          <Field label="City">
            <input className={inputClass} value={form.city} disabled={!canEdit}
              onChange={(e) => set('city', e.target.value)} />
          </Field>
          <Field label="State / Region">
            <input className={inputClass} value={form.state} disabled={!canEdit}
              onChange={(e) => set('state', e.target.value)} />
          </Field>
          <Field label="Postal code">
            <input className={inputClass} value={form.zipCode} disabled={!canEdit}
              onChange={(e) => set('zipCode', e.target.value)} />
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        title="Work schedule"
        description="Default office hours and working week"
        actions={<Pill tone="sky" icon={Clock}>{form.workStartTime}–{form.workEndTime}</Pill>}
      >
        <div className="grid md:grid-cols-3 gap-4">
          <Field label="Work start time">
            <input type="time" className={inputClass} value={form.workStartTime} disabled={!canEdit}
              onChange={(e) => set('workStartTime', e.target.value)} />
          </Field>
          <Field label="Work end time">
            <input type="time" className={inputClass} value={form.workEndTime} disabled={!canEdit}
              onChange={(e) => set('workEndTime', e.target.value)} />
          </Field>
          <Field label="Week start day">
            <Combobox
              value={String(form.weekStartDay)}
              onChange={(v) => set('weekStartDay', Number(v))}
              options={[
                { value: '0', label: 'Sunday' },
                { value: '1', label: 'Monday' },
                { value: '6', label: 'Saturday' },
              ]}
              disabled={!canEdit}
              placeholder="Select day…"
            />
          </Field>
        </div>
        <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-100 flex items-start gap-3">
          <Sparkles className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800">
            <span className="font-semibold">Tip:</span> Changes apply to all attendance and payroll calculations from the next cycle.
          </p>
        </div>
      </SectionCard>

      <SectionCard title="Policies & payroll" description="Probation, notice period and payroll cycle">
        <div className="grid md:grid-cols-3 gap-4">
          <Field label="Probation period (months)">
            <input type="number" min={0} className={inputClass} value={form.probationPeriod} disabled={!canEdit}
              onChange={(e) => set('probationPeriod', Number(e.target.value))} />
          </Field>
          <Field label="Notice period (days)">
            <input type="number" min={0} className={inputClass} value={form.noticePeriod} disabled={!canEdit}
              onChange={(e) => set('noticePeriod', Number(e.target.value))} />
          </Field>
          <Field label="Payroll cycle">
            <Combobox
              value={form.payrollCycle}
              onChange={(v) => set('payrollCycle', v)}
              options={[
                { value: 'MONTHLY', label: 'Monthly' },
                { value: 'BIWEEKLY', label: 'Biweekly' },
              ]}
              disabled={!canEdit}
              placeholder="Select cycle…"
            />
          </Field>
          <Field label="Payroll day of month">
            <input type="number" min={1} max={31} className={inputClass} value={form.payrollDay} disabled={!canEdit}
              onChange={(e) => set('payrollDay', Number(e.target.value))} />
          </Field>
          <Field label="Leave year start (MM-DD)">
            <input className={inputClass} value={form.leaveYearStart} disabled={!canEdit}
              onChange={(e) => set('leaveYearStart', e.target.value)} placeholder="01-01" />
          </Field>
        </div>
      </SectionCard>

      {/* Dynamic statutory registration fields — driven by selected country */}
      {(() => {
        const complianceProfile = getProfile(form.country || null);
        const fields = complianceProfile.complianceRegistrationFields;
        if (!fields.length) return null;
        return (
          <SectionCard
            title={`Statutory registrations · ${complianceProfile.countryName}`}
            description={`Compliance numbers required for ${complianceProfile.countryName} payroll filings`}
            actions={<Pill tone="violet" icon={Briefcase}>{complianceProfile.defaultCurrency}</Pill>}
          >
            <div className="grid md:grid-cols-2 gap-4">
              {fields.map((f) => (
                <Field key={f.key} label={f.label} hint={f.hint}>
                  <input
                    className={cx(inputClass, 'font-mono')}
                    value={form.statutoryRegistrations[f.key] ?? ''}
                    disabled={!canEdit}
                    placeholder={f.placeholder}
                    onChange={(e) => setReg(f.key, e.target.value)}
                  />
                </Field>
              ))}
            </div>
            {/* Statutory deductions overview for this country */}
            {complianceProfile.statutoryDeductions.length > 0 && (
              <div className="mt-5 pt-4 border-t border-stone-100">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
                  Statutory deductions applied automatically in payroll
                </p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {complianceProfile.statutoryDeductions.map((d) => (
                    <div key={d.code} className="flex items-start gap-2 rounded-lg border border-stone-100 bg-stone-50/60 p-2.5">
                      <span className="mt-0.5 w-2 h-2 rounded-full bg-gradient-to-br from-brand-500 to-teal-600 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-stone-900">{d.label}</p>
                        <p className="text-[11px] text-stone-500 leading-relaxed">{d.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </SectionCard>
        );
      })()}

      {canEdit && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2"
        >
          <Button variant="secondary" icon={RotateCcw} onClick={reset} disabled={saving}>Reset</Button>
          <Button
            variant="primary"
            icon={savedTick ? CheckCircle2 : Save}
            onClick={save}
            disabled={saving}
          >
            {saving ? 'Saving…' : savedTick ? 'Changes saved!' : 'Save changes'}
          </Button>
        </motion.div>
      )}
    </div>
  );
}
