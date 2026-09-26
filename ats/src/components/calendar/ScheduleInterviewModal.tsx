'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  CalendarPlus,
  Loader2,
  Video,
  Phone,
  Building2,
  Users,
  MapPin,
  Link2,
} from 'lucide-react';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { useToast } from '@/components/ui/Toast';
import { useLocale } from '@/components/providers/LocaleProvider';

export type ScheduleDefaults = {
  start?: Date;
  end?: Date;
};

export type ScheduledEvent = {
  id: string;
  title: string;
  type: string;
  start: string;
  end: string | null;
  candidate: string | null;
  candidateId: string | null;
  position: string | null;
  jobId: string | null;
  location: string | null;
  videoLink: string | null;
  status: string;
};

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function roundToNextHalfHour(from = new Date()) {
  const d = new Date(from);
  d.setSeconds(0, 0);
  const m = d.getMinutes();
  if (m === 0 || m === 30) return d;
  if (m < 30) d.setMinutes(30);
  else {
    d.setHours(d.getHours() + 1);
    d.setMinutes(0);
  }
  return d;
}

export default function ScheduleInterviewModal({
  open,
  onClose,
  onCreated,
  defaults,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (event: ScheduledEvent) => void;
  defaults?: ScheduleDefaults | null;
}) {
  const { t } = useLocale();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [type, setType] = useState('video');
  const [startLocal, setStartLocal] = useState('');
  const [duration, setDuration] = useState('60');
  const [candidateId, setCandidateId] = useState('');
  const [jobId, setJobId] = useState('');
  const [location, setLocation] = useState('');
  const [videoLink, setVideoLink] = useState('');
  const [agenda, setAgenda] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [candidates, setCandidates] = useState<{ id: string; name: string; email?: string }[]>([]);
  const [jobs, setJobs] = useState<{ id: string; title: string }[]>([]);
  const [loadingOpts, setLoadingOpts] = useState(false);

  const typeOptions = useMemo(
    () => [
      { value: 'video', label: t('schedule.type.video'), icon: <Video className="w-3.5 h-3.5" /> },
      { value: 'phone', label: t('schedule.type.phone'), icon: <Phone className="w-3.5 h-3.5" /> },
      { value: 'onsite', label: t('schedule.type.onsite'), icon: <Building2 className="w-3.5 h-3.5" /> },
      { value: 'technical', label: t('schedule.type.technical'), icon: <Users className="w-3.5 h-3.5" /> },
      { value: 'panel', label: t('schedule.type.panel'), icon: <Users className="w-3.5 h-3.5" /> },
    ],
    [t],
  );

  const durationOptions = useMemo(
    () => [
      { value: '30', label: t('schedule.duration.30') },
      { value: '45', label: t('schedule.duration.45') },
      { value: '60', label: t('schedule.duration.60') },
      { value: '90', label: t('schedule.duration.90') },
      { value: '120', label: t('schedule.duration.120') },
    ],
    [t],
  );

  useEffect(() => {
    if (!open) return;
    const start = defaults?.start ? new Date(defaults.start) : roundToNextHalfHour();
    setTitle('');
    setType('video');
    setStartLocal(toLocalInput(start));
    if (defaults?.start && defaults?.end) {
      const mins = Math.round((defaults.end.getTime() - defaults.start.getTime()) / 60000);
      const nearest = [30, 45, 60, 90, 120].reduce((a, b) =>
        Math.abs(b - mins) < Math.abs(a - mins) ? b : a,
      );
      setDuration(String(nearest));
    } else {
      setDuration('60');
    }
    setCandidateId('');
    setJobId('');
    setLocation('');
    setVideoLink('');
    setAgenda('');
    setError('');
  }, [open, defaults]);

  useEffect(() => {
    if (!open) return;
    setLoadingOpts(true);
    Promise.all([
      fetch('/api/candidates?limit=100', { credentials: 'include' }).then((r) => r.json()),
      fetch('/api/jobs', { credentials: 'include' }).then((r) => r.json()),
    ])
      .then(([cData, jData]) => {
        setCandidates(
          Array.isArray(cData.candidates)
            ? cData.candidates.map((c: { id: string; name: string; email?: string }) => ({
                id: c.id,
                name: c.name,
                email: c.email,
              }))
            : [],
        );
        setJobs(
          Array.isArray(jData.jobs)
            ? jData.jobs.map((j: { id: string; title: string }) => ({ id: j.id, title: j.title }))
            : [],
        );
      })
      .catch(() => {
        setCandidates([]);
        setJobs([]);
      })
      .finally(() => setLoadingOpts(false));
  }, [open]);

  const candidateOptions = useMemo(
    () =>
      candidates.map((c) => ({
        value: c.id,
        label: c.name,
        description: c.email,
      })),
    [candidates],
  );

  const jobOptions = useMemo(
    () => jobs.map((j) => ({ value: j.id, label: j.title })),
    [jobs],
  );

  useEffect(() => {
    if (!candidateId || title.trim()) return;
    const c = candidates.find((x) => x.id === candidateId);
    if (c) setTitle(t('schedule.titleAuto', { name: c.name }));
  }, [candidateId, candidates, title, t]);

  const submit = async () => {
    setError('');
    if (!title.trim()) {
      setError(t('schedule.error.titleRequired'));
      return;
    }
    if (!startLocal) {
      setError(t('schedule.error.startRequired'));
      return;
    }
    const start = new Date(startLocal);
    if (Number.isNaN(start.getTime())) {
      setError(t('schedule.error.invalidStart'));
      return;
    }
    const end = new Date(start.getTime() + Number(duration) * 60 * 1000);
    setSaving(true);
    try {
      const res = await fetch('/api/calendar/events', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          type,
          start: start.toISOString(),
          end: end.toISOString(),
          candidateId: candidateId || undefined,
          jobId: jobId || undefined,
          location: location.trim() || undefined,
          videoLink: videoLink.trim() || undefined,
          agenda: agenda.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('schedule.error.failed'));
        return;
      }
      toast.success(t('schedule.success'), data.title || t('schedule.successDesc'));
      onCreated(data as ScheduledEvent);
      onClose();
    } catch {
      setError(t('schedule.error.network'));
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-stone-100 flex flex-col max-h-[92vh] sm:max-h-[min(88vh,720px)]"
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-stone-100 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-brand-50 rounded-xl border border-brand-100 flex-shrink-0">
              <CalendarPlus className="w-4 h-4 text-brand-600" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-stone-900 truncate">{t('schedule.title')}</h2>
              <p className="text-[11px] text-stone-500">{t('schedule.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-stone-100 flex-shrink-0"
            aria-label={t('schedule.close')}
          >
            <X className="w-4 h-4 text-stone-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">{t('schedule.titleLabel')}</label>
            <input
              className="input-ats w-full"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('schedule.titlePlaceholder')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">{t('schedule.type')}</label>
              <PremiumSelect value={type} onChange={setType} options={typeOptions} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">{t('schedule.duration')}</label>
              <PremiumSelect value={duration} onChange={setDuration} options={durationOptions} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">{t('schedule.starts')}</label>
            <input
              type="datetime-local"
              className="input-ats w-full"
              value={startLocal}
              onChange={(e) => setStartLocal(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">{t('schedule.candidate')}</label>
              <PremiumSelect
                value={candidateId}
                onChange={setCandidateId}
                options={candidateOptions}
                allowEmpty
                emptyLabel={loadingOpts ? t('common.loading') : t('schedule.optional')}
                placeholder={t('schedule.selectCandidate')}
                disabled={loadingOpts}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">{t('schedule.job')}</label>
              <PremiumSelect
                value={jobId}
                onChange={setJobId}
                options={jobOptions}
                allowEmpty
                emptyLabel={loadingOpts ? t('common.loading') : t('schedule.optional')}
                placeholder={t('schedule.selectJob')}
                disabled={loadingOpts}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> {t('schedule.location')}
            </label>
            <input
              className="input-ats w-full"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t('schedule.locationPlaceholder')}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" /> {t('schedule.videoLink')}
            </label>
            <input
              className="input-ats w-full"
              value={videoLink}
              onChange={(e) => setVideoLink(e.target.value)}
              placeholder={t('schedule.videoLinkPlaceholder')}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5">{t('schedule.agenda')}</label>
            <textarea
              className="input-ats w-full min-h-[80px] resize-y"
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
              placeholder={t('schedule.agendaPlaceholder')}
            />
          </div>
        </div>

        <div className="flex-shrink-0 border-t border-stone-100 px-5 sm:px-6 py-4 flex gap-2 bg-stone-50/80">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold text-stone-600 hover:bg-white"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarPlus className="w-4 h-4" />}
            {t('schedule.submit')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
