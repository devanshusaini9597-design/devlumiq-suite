'use client';

import { useCallback, useEffect, useState } from 'react';
import { User, Phone, MapPin, AlertTriangle, Landmark, Pencil, Save, X, Loader2 } from 'lucide-react';
import {
  PageHeader, SectionCard, Field, inputClass, Button, Pill, Avatar, Skeleton, cx, type PillTone,
} from '@/components/hrms/ui';
import { api, fetchCurrentEmployee, toastSuccess, toastError, type CurrentEmployee } from '@/lib/hrms-api';
import { useLocale } from '@/components/providers/LocaleProvider';

interface FullProfile extends CurrentEmployee {
  dateOfBirth?: string | null;
  gender?: string | null;
  address?: string | null;
  emergencyContact?: string | null;
  bankDetails?: string | null;
  employmentType: string;
  employmentStatus: string;
  dateOfJoining: string;
}

interface AddressFields  { line1: string; line2: string; city: string; state: string; pincode: string; country: string; }
interface EmergencyFields { name: string; relationship: string; phone: string; }
interface BankFields     { bankName: string; accountNumber: string; ifsc: string; accountType: string; }

const emptyAddress:   AddressFields   = { line1: '', line2: '', city: '', state: '', pincode: '', country: '' };
const emptyEmergency: EmergencyFields = { name: '', relationship: '', phone: '' };
const emptyBank:      BankFields      = { bankName: '', accountNumber: '', ifsc: '', accountType: '' };

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

const STATUS_TONE: Record<string, PillTone> = {
  ACTIVE: 'emerald', ON_LEAVE: 'amber', PROBATION: 'sky',
  NOTICE: 'rose', TERMINATED: 'stone', RESIGNED: 'stone',
};

export default function ProfilePage() {
  const { t } = useLocale();
  const [profile, setProfile] = useState<FullProfile | null>(null);
  const [loading, setLoading]  = useState(true);
  const [saving,  setSaving]   = useState(false);

  const [editSection, setEditSection] = useState<'contact' | 'emergency' | 'bank' | null>(null);

  const [phone,     setPhone]     = useState('');
  const [address,   setAddress]   = useState<AddressFields>(emptyAddress);
  const [emergency, setEmergency] = useState<EmergencyFields>(emptyEmergency);
  const [bank,      setBank]      = useState<BankFields>(emptyBank);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ data: FullProfile }>('/api/hrms/me');
      const p   = res.data;
      setProfile(p);
      setPhone(p.phone ?? '');
      setAddress(parseJson<AddressFields>(p.address, emptyAddress));
      setEmergency(parseJson<EmergencyFields>(p.emergencyContact, emptyEmergency));
      setBank(parseJson<BankFields>(p.bankDetails, emptyBank));
    } catch { toastError('Failed to load profile'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCurrentEmployee().then(() => load()); }, [load]);

  async function save(section: 'contact' | 'emergency' | 'bank') {
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {};
      if (section === 'contact')   { payload.phone = phone; payload.address = address; }
      if (section === 'emergency') { payload.emergencyContact = emergency; }
      if (section === 'bank')      { payload.bankDetails = bank; }
      await api.patch('/api/hrms/me', payload);
      toastSuccess('Profile updated');
      setEditSection(null);
      await load();
    } catch (err) {
      toastError('Failed to save', (err as Error).message);
    } finally { setSaving(false); }
  }

  if (loading) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <Skeleton className="h-24 rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-stone-500">
        <AlertTriangle className="w-8 h-8 text-amber-400" />
        <p className="text-sm font-medium">No employee record linked to your account.</p>
      </div>
    );
  }

  const fullName  = `${profile.firstName} ${profile.lastName}`;
  const addr      = parseJson<AddressFields>(profile.address, emptyAddress);
  const emerg     = parseJson<EmergencyFields>(profile.emergencyContact, emptyEmergency);
  const bankData  = parseJson<BankFields>(profile.bankDetails, emptyBank);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow={t('profile.eyebrow')}
        title={t('profile.title')}
        description={t('profile.description')}
        icon={User}
        accent="brand"
        breadcrumbs={[{ label: 'HRMS', href: '/hrms/dashboard' }, { label: 'My Profile' }]}
      />

      {/* Identity card */}
      <SectionCard padding="lg">
        <div className="flex items-center gap-5">
          <Avatar name={fullName} size={48} />
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-stone-900">{fullName}</h2>
            <p className="text-sm text-stone-500">{profile.designation?.title ?? '—'} · {profile.department?.name ?? '—'}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              <Pill tone={(STATUS_TONE[profile.employmentStatus] ?? 'stone')}>{profile.employmentStatus}</Pill>
              <Pill tone="stone">{profile.employmentType}</Pill>
              <Pill tone="sky">{profile.employeeCode}</Pill>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-stone-100">
          <div><p className="text-[11px] text-stone-400 uppercase tracking-wide font-semibold">Email</p><p className="text-sm text-stone-800 mt-0.5 truncate">{profile.email}</p></div>
          <div><p className="text-[11px] text-stone-400 uppercase tracking-wide font-semibold">Phone</p><p className="text-sm text-stone-800 mt-0.5">{profile.phone ?? '—'}</p></div>
          <div><p className="text-[11px] text-stone-400 uppercase tracking-wide font-semibold">Joining Date</p><p className="text-sm text-stone-800 mt-0.5">{new Date(profile.dateOfJoining).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p></div>
          <div><p className="text-[11px] text-stone-400 uppercase tracking-wide font-semibold">Work Location</p><p className="text-sm text-stone-800 mt-0.5">{profile.workLocation ?? '—'}</p></div>
        </div>
      </SectionCard>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Contact info */}
        <SectionCard
          title="Contact & Address"
          description="Your phone number and home address."
          padding="lg"
          actions={
            editSection !== 'contact'
              ? <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEditSection('contact')}>Edit</Button>
              : <Button variant="ghost" size="sm" icon={X} onClick={() => { setEditSection(null); setPhone(profile.phone ?? ''); setAddress(addr); }}>Cancel</Button>
          }
        >
          {editSection === 'contact' ? (
            <div className="space-y-3 mt-3">
              <Field label="Phone">
                <div className="relative"><Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                  <input className={cx(inputClass, 'pl-9')} value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 9000000000" />
                </div>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Address Line 1"><input className={inputClass} value={address.line1} onChange={e => setAddress(a => ({ ...a, line1: e.target.value }))} /></Field>
                <Field label="Address Line 2"><input className={inputClass} value={address.line2} onChange={e => setAddress(a => ({ ...a, line2: e.target.value }))} /></Field>
                <Field label="City"><input className={inputClass} value={address.city} onChange={e => setAddress(a => ({ ...a, city: e.target.value }))} /></Field>
                <Field label="State"><input className={inputClass} value={address.state} onChange={e => setAddress(a => ({ ...a, state: e.target.value }))} /></Field>
                <Field label="Pincode"><input className={inputClass} value={address.pincode} onChange={e => setAddress(a => ({ ...a, pincode: e.target.value }))} /></Field>
                <Field label="Country"><input className={inputClass} value={address.country} onChange={e => setAddress(a => ({ ...a, country: e.target.value }))} /></Field>
              </div>
              <div className="flex justify-end">
                <Button variant="primary" icon={saving ? undefined : Save} disabled={saving} onClick={() => save('contact')}>
                  {saving ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" />Saving…</> : 'Save'}
                </Button>
              </div>
            </div>
          ) : (
            <dl className="space-y-2 mt-3">
              <div className="flex gap-2 items-start"><Phone className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" /><span className="text-sm text-stone-700">{profile.phone || '—'}</span></div>
              <div className="flex gap-2 items-start"><MapPin className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" /><span className="text-sm text-stone-700">{addr.line1 ? `${addr.line1}${addr.city ? ', ' + addr.city : ''}${addr.state ? ', ' + addr.state : ''}` : '—'}</span></div>
            </dl>
          )}
        </SectionCard>

        {/* Emergency Contact */}
        <SectionCard
          title="Emergency Contact"
          description="Person to contact in case of emergency."
          padding="lg"
          actions={
            editSection !== 'emergency'
              ? <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEditSection('emergency')}>Edit</Button>
              : <Button variant="ghost" size="sm" icon={X} onClick={() => { setEditSection(null); setEmergency(emerg); }}>Cancel</Button>
          }
        >
          {editSection === 'emergency' ? (
            <div className="space-y-3 mt-3">
              <Field label="Full Name"><input className={inputClass} value={emergency.name} onChange={e => setEmergency(em => ({ ...em, name: e.target.value }))} /></Field>
              <Field label="Relationship"><input className={inputClass} value={emergency.relationship} onChange={e => setEmergency(em => ({ ...em, relationship: e.target.value }))} placeholder="e.g. Spouse, Parent" /></Field>
              <Field label="Phone"><input className={inputClass} value={emergency.phone} onChange={e => setEmergency(em => ({ ...em, phone: e.target.value }))} /></Field>
              <div className="flex justify-end">
                <Button variant="primary" icon={saving ? undefined : Save} disabled={saving} onClick={() => save('emergency')}>
                  {saving ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" />Saving…</> : 'Save'}
                </Button>
              </div>
            </div>
          ) : (
            <dl className="space-y-2 mt-3">
              <div><p className="text-[11px] text-stone-400 uppercase tracking-wide">Name</p><p className="text-sm text-stone-800">{emerg.name || '—'}</p></div>
              <div><p className="text-[11px] text-stone-400 uppercase tracking-wide">Relationship</p><p className="text-sm text-stone-800">{emerg.relationship || '—'}</p></div>
              <div><p className="text-[11px] text-stone-400 uppercase tracking-wide">Phone</p><p className="text-sm text-stone-800">{emerg.phone || '—'}</p></div>
            </dl>
          )}
        </SectionCard>

        {/* Bank Details */}
        <SectionCard
          title="Bank Details"
          description="Your salary account information."
          padding="lg"
          actions={
            editSection !== 'bank'
              ? <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEditSection('bank')}>Edit</Button>
              : <Button variant="ghost" size="sm" icon={X} onClick={() => { setEditSection(null); setBank(bankData); }}>Cancel</Button>
          }
        >
          {editSection === 'bank' ? (
            <div className="space-y-3 mt-3">
              <Field label="Bank Name"><input className={inputClass} value={bank.bankName} onChange={e => setBank(b => ({ ...b, bankName: e.target.value }))} /></Field>
              <Field label="Account Number"><input className={inputClass} value={bank.accountNumber} onChange={e => setBank(b => ({ ...b, accountNumber: e.target.value }))} /></Field>
              <Field label="IFSC Code"><input className={inputClass} value={bank.ifsc} onChange={e => setBank(b => ({ ...b, ifsc: e.target.value }))} /></Field>
              <Field label="Account Type">
                <select className={inputClass} value={bank.accountType} onChange={e => setBank(b => ({ ...b, accountType: e.target.value }))}>
                  <option value="">Select type</option>
                  <option value="SAVINGS">Savings</option>
                  <option value="CURRENT">Current</option>
                </select>
              </Field>
              <div className="flex justify-end">
                <Button variant="primary" icon={saving ? undefined : Save} disabled={saving} onClick={() => save('bank')}>
                  {saving ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" />Saving…</> : 'Save'}
                </Button>
              </div>
            </div>
          ) : (
            <dl className="space-y-2 mt-3">
              <div className="flex gap-2 items-start"><Landmark className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" /><div><p className="text-sm text-stone-800">{bankData.bankName || '—'}</p>{bankData.accountNumber && <p className="text-xs text-stone-500">****{bankData.accountNumber.slice(-4)} · {bankData.accountType || 'Savings'}</p>}</div></div>
              {bankData.ifsc && <div><p className="text-[11px] text-stone-400 uppercase tracking-wide">IFSC</p><p className="text-sm font-mono text-stone-800">{bankData.ifsc}</p></div>}
            </dl>
          )}
        </SectionCard>

        {/* Manager info */}
        <SectionCard title="Reporting To" description="Your direct manager." padding="lg">
          {profile.manager ? (
            <div className="flex items-center gap-3 mt-3">
              <Avatar name={`${profile.manager.firstName} ${profile.manager.lastName}`} size={40} />
              <div>
                <p className="text-sm font-semibold text-stone-900">{profile.manager.firstName} {profile.manager.lastName}</p>
                <p className="text-xs text-stone-500">{profile.manager.employeeCode}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-stone-400 mt-3 italic">No manager assigned.</p>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
