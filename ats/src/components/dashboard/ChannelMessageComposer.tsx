'use client';

import { useEffect, useMemo, useState } from 'react';
import { Mail, MessageSquare, Phone, Loader2, ShieldCheck } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { useLocale } from '@/components/providers/LocaleProvider';
import { applyTemplateVars, resolveChannelBody } from '@/lib/short-templates';

type Channel = 'EMAIL' | 'SMS' | 'WHATSAPP';

interface CandidateOpt {
  id: string;
  name: string;
  email?: string;
  phone?: string;
}

interface Consent {
  smsOptIn: boolean;
  whatsappOptIn: boolean;
  phone: string | null;
}

interface EmailTpl {
  id: string;
  name: string;
  subject: string;
  body: string;
  smsBody?: string | null;
  whatsappBody?: string | null;
}

interface Props {
  candidates?: CandidateOpt[];
  defaultCandidateId?: string;
  onSent?: () => void;
}

export function ChannelMessageComposer({ candidates: externalCandidates, defaultCandidateId, onSent }: Props) {
  const toast = useToast();
  const { t } = useLocale();
  const [candidates, setCandidates] = useState<CandidateOpt[]>(externalCandidates ?? []);
  const [candidateId, setCandidateId] = useState(defaultCandidateId || '');
  const [channel, setChannel] = useState<Channel>('EMAIL');
  const [body, setBody] = useState('');
  const [subject, setSubject] = useState('');
  const [consent, setConsent] = useState<Consent | null>(null);
  const [busy, setBusy] = useState(false);
  const [savingConsent, setSavingConsent] = useState(false);
  const [templates, setTemplates] = useState<EmailTpl[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [phoneVerifiedHint, setPhoneVerifiedHint] = useState<string | null>(null);

  useEffect(() => {
    if (externalCandidates) {
      setCandidates(externalCandidates);
      return;
    }
    fetch('/api/candidates?limit=100', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = data?.candidates ?? [];
        setCandidates(
          (Array.isArray(list) ? list : []).map((c: CandidateOpt) => ({
            id: c.id,
            name: c.name,
            email: c.email,
            phone: c.phone,
          })),
        );
      })
      .catch(() => {});
    fetch('/api/email-templates', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setTemplates(Array.isArray(data?.templates) ? data.templates : []))
      .catch(() => {});
  }, [externalCandidates]);

  useEffect(() => {
    if (!templateId) return;
    const tpl = templates.find((tplItem) => tplItem.id === templateId);
    if (!tpl) return;
    const selected = candidates.find((c) => c.id === candidateId);
    const vars = {
      candidateName: selected?.name || '',
      name: selected?.name || '',
      position: '',
      companyName: '',
    };
    const resolved = applyTemplateVars(resolveChannelBody(tpl, channel), vars);
    setBody(resolved);
    if (channel === 'EMAIL') {
      setSubject(applyTemplateVars(tpl.subject, vars));
    }
  }, [templateId, channel, templates, candidateId, candidates]);

  useEffect(() => {
    if (!candidateId) {
      setConsent(null);
      return;
    }
    fetch(`/api/candidates/${candidateId}/messaging-consent`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.candidate) {
          setConsent({
            smsOptIn: !!data.candidate.smsOptIn,
            whatsappOptIn: !!data.candidate.whatsappOptIn,
            phone: data.candidate.phone ?? null,
          });
        }
      })
      .catch(() => setConsent(null));
  }, [candidateId]);

  const selected = candidates.find((c) => c.id === candidateId);

  const candidateOptions = useMemo(
    () =>
      candidates.map((c) => ({
        value: c.id,
        label: c.name,
        description: [c.email, c.phone].filter(Boolean).join(' · ') || undefined,
      })),
    [candidates],
  );

  const templateOptions = useMemo(
    () => templates.map((tplItem) => ({ value: tplItem.id, label: tplItem.name })),
    [templates],
  );

  const channelName = (ch: Channel) => {
    if (ch === 'SMS') return t('messages.channel.sms');
    if (ch === 'WHATSAPP') return t('messages.channel.whatsapp');
    return t('messages.channel.email');
  };

  const sendVerifyCode = async () => {
    if (!candidateId) return;
    setVerifying(true);
    setPhoneVerifiedHint(null);
    try {
      const res = await fetch(`/api/candidates/${candidateId}/verify-phone`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('messages.composer.toast.failed'));
      setPhoneVerifiedHint(
        data.mode === 'dev'
          ? t('messages.composer.devCodeHint')
          : t('messages.composer.codeSentHint'),
      );
      toast.success(t('messages.composer.toast.codeSent'));
    } catch (e: unknown) {
      toast.error(
        t('messages.composer.toast.verifyPhone'),
        e instanceof Error ? e.message : t('messages.composer.toast.failed'),
      );
    } finally {
      setVerifying(false);
    }
  };

  const confirmVerifyCode = async () => {
    if (!candidateId || !verifyCode.trim()) return;
    setVerifying(true);
    try {
      const res = await fetch(`/api/candidates/${candidateId}/verify-phone`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'confirm',
          code: verifyCode.trim(),
          smsOptIn: channel === 'SMS' ? true : undefined,
          whatsappOptIn: channel === 'WHATSAPP' ? true : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('messages.composer.toast.failed'));
      setPhoneVerifiedHint(t('messages.composer.phoneVerified'));
      setVerifyCode('');
      if (data.candidate) {
        setConsent({
          smsOptIn: !!data.candidate.smsOptIn,
          whatsappOptIn: !!data.candidate.whatsappOptIn,
          phone: data.candidate.phone ?? consent?.phone ?? null,
        });
      }
      toast.success(t('messages.composer.toast.phoneVerified'));
    } catch (e: unknown) {
      toast.error(
        t('messages.composer.toast.verifyPhone'),
        e instanceof Error ? e.message : t('messages.composer.toast.failed'),
      );
    } finally {
      setVerifying(false);
    }
  };

  const setOptIn = async (field: 'smsOptIn' | 'whatsappOptIn', value: boolean) => {
    if (!candidateId) return;
    setSavingConsent(true);
    try {
      const res = await fetch(`/api/candidates/${candidateId}/messaging-consent`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: value, phoneVerified: value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('messages.composer.toast.failed'));
      setConsent({
        smsOptIn: !!data.candidate.smsOptIn,
        whatsappOptIn: !!data.candidate.whatsappOptIn,
        phone: data.candidate.phone ?? null,
      });
      toast.success(
        t('messages.composer.toast.consentUpdated'),
        value ? t('messages.composer.toast.optIn') : t('messages.composer.toast.optOut'),
      );
    } catch (e: unknown) {
      toast.error(
        t('messages.composer.toast.consent'),
        e instanceof Error ? e.message : t('messages.composer.toast.failed'),
      );
    } finally {
      setSavingConsent(false);
    }
  };

  const send = async () => {
    if (!candidateId || !body.trim()) {
      toast.error(
        t('messages.composer.toast.missingFields'),
        t('messages.composer.toast.missingFieldsDesc'),
      );
      return;
    }
    setBusy(true);
    try {
      if (channel === 'EMAIL') {
        const res = await fetch('/api/messages', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            toEmail: selected?.email,
            subject:
              subject.trim() ||
              t('messages.composer.defaultSubject', {
                name: selected?.name || t('messages.composer.candidateFallback'),
              }),
            body: body.trim(),
            candidateId,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || t('messages.composer.toast.couldNotSend'));
      } else if (channel === 'SMS') {
        if (!consent?.smsOptIn) {
          toast.error(
            t('messages.composer.toast.consentRequired'),
            t('messages.composer.toast.smsConsent'),
          );
          return;
        }
        const res = await fetch('/api/messages/sms/send', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ candidateId, message: body.trim() }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || t('messages.composer.toast.couldNotSend'));
      } else {
        if (!consent?.whatsappOptIn) {
          toast.error(
            t('messages.composer.toast.consentRequired'),
            t('messages.composer.toast.waConsent'),
          );
          return;
        }
        const res = await fetch('/api/messages/whatsapp/send', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ candidateId, message: body.trim() }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || t('messages.composer.toast.couldNotSend'));
      }
      toast.success(
        t('messages.composer.toast.sent'),
        t('messages.composer.toast.sentDesc', { channel: channelName(channel) }),
      );
      setBody('');
      onSent?.();
    } catch (e: unknown) {
      toast.error(
        t('messages.composer.toast.sendFailed'),
        e instanceof Error ? e.message : t('messages.composer.toast.couldNotSend'),
      );
    } finally {
      setBusy(false);
    }
  };

  const channels: { id: Channel; label: string; icon: typeof Mail }[] = [
    { id: 'EMAIL', label: t('messages.channel.email'), icon: Mail },
    { id: 'SMS', label: t('messages.channel.sms'), icon: Phone },
    { id: 'WHATSAPP', label: t('messages.channel.whatsapp'), icon: MessageSquare },
  ];

  return (
    <div className="rounded-2xl border border-stone-200 bg-white shadow-[var(--shadow-card)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-stone-100 bg-gradient-to-r from-brand-50/50 to-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-stone-900">{t('messages.composer.title')}</h3>
          <p className="text-[11px] text-stone-500 mt-0.5">{t('messages.composer.subtitle')}</p>
        </div>
        <div className="flex rounded-xl border border-stone-200 p-0.5 bg-stone-50">
          {channels.map((c) => {
            const Icon = c.icon;
            const active = channel === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setChannel(c.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/25'
                    : 'text-stone-500 hover:text-stone-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">
            {t('messages.composer.candidate')}
          </label>
          <PremiumSelect
            value={candidateId}
            onChange={setCandidateId}
            options={candidateOptions}
            allowEmpty
            emptyLabel={t('messages.composer.selectCandidate')}
            placeholder={t('messages.composer.selectCandidate')}
          />
        </div>

        {templates.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">
              {t('messages.composer.template')}
            </label>
            <PremiumSelect
              value={templateId}
              onChange={setTemplateId}
              options={templateOptions}
              allowEmpty
              emptyLabel={t('messages.composer.freeform')}
              placeholder={t('messages.composer.optionalTemplate')}
            />
          </div>
        )}

        {channel === 'EMAIL' && (
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">
              {t('messages.composer.subject')}
            </label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="input-ats w-full"
              placeholder={t('messages.composer.subjectPlaceholder')}
            />
          </div>
        )}

        {(channel === 'SMS' || channel === 'WHATSAPP') && candidateId && (
          <div className="rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50/40 p-3.5 text-xs text-amber-950 space-y-2.5">
            <p className="font-semibold inline-flex items-center gap-1.5 text-sm">
              <ShieldCheck className="w-4 h-4 text-amber-700" />
              {t('messages.composer.consentTitle')}
            </p>
            <p className="text-amber-800/90 leading-relaxed">
              {t('messages.composer.consentBody', {
                phone: consent?.phone || selected?.phone || t('messages.composer.phoneNone'),
              })}
            </p>
            <div className="flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={!!consent?.smsOptIn}
                  disabled={savingConsent || channel !== 'SMS'}
                  onChange={(e) => void setOptIn('smsOptIn', e.target.checked)}
                  className="accent-brand-600"
                />
                {t('messages.composer.smsOptIn')}
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={!!consent?.whatsappOptIn}
                  disabled={savingConsent || channel !== 'WHATSAPP'}
                  onChange={(e) => void setOptIn('whatsappOptIn', e.target.checked)}
                  className="accent-brand-600"
                />
                {t('messages.composer.waOptIn')}
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-200/60">
              <button
                type="button"
                disabled={verifying || !candidateId}
                onClick={() => void sendVerifyCode()}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-white border border-amber-200 text-amber-900 disabled:opacity-50"
              >
                {t('messages.composer.sendVerifyCode')}
              </button>
              <input
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder={t('messages.composer.code')}
                className="w-24 rounded-lg border border-amber-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-amber-400"
              />
              <button
                type="button"
                disabled={verifying || !verifyCode.trim()}
                onClick={() => void confirmVerifyCode()}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-amber-600 text-white disabled:opacity-50"
              >
                {t('messages.composer.confirm')}
              </button>
              {phoneVerifiedHint && (
                <span className="text-[11px] text-amber-800 font-medium">{phoneVerifiedHint}</span>
              )}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">
            {t('messages.composer.message')}
          </label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={channel === 'EMAIL' ? 5 : 3}
            maxLength={channel === 'SMS' ? 1600 : 4096}
            className="input-ats w-full resize-y"
            placeholder={
              channel === 'SMS'
                ? t('messages.composer.placeholderSms')
                : channel === 'WHATSAPP'
                  ? t('messages.composer.placeholderWa')
                  : t('messages.composer.placeholderEmail')
            }
          />
          {channel === 'SMS' && (
            <span className="text-[11px] text-stone-400 mt-1 block">{body.length}/1600</span>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            disabled={busy || !candidateId || !body.trim()}
            onClick={() => void send()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50 shadow-md shadow-brand-500/20"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {t('messages.composer.sendVia', { channel: channelName(channel) })}
          </button>
        </div>
      </div>
    </div>
  );
}
