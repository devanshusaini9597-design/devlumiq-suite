'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Video,
  Phone,
  FileCheck,
  Building2,
  Users,
  MapPin,
  Link2,
  Loader2,
  ExternalLink,
  Trash2,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import { format } from 'date-fns';
import { InterviewTranscriptPanel } from '@/components/dashboard/InterviewTranscriptPanel';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useToast } from '@/components/ui/Toast';
import { useLocale } from '@/components/providers/LocaleProvider';

export type CalendarEventData = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  type?: string;
  candidate?: string;
  candidateId?: string | null;
  position?: string | null;
  jobId?: string | null;
  location?: string | null;
  videoLink?: string | null;
  status?: string;
  agenda?: string | null;
};

const typeIconConfig: Record<string, { icon: typeof Video; iconBg: string; accent: string; labelKey: string }> = {
  interview: { icon: Video, iconBg: 'bg-brand-500/10', accent: 'text-brand-700', labelKey: 'calendar.event.interview' },
  video: { icon: Video, iconBg: 'bg-brand-500/10', accent: 'text-brand-700', labelKey: 'calendar.type.videoInterview' },
  phone: { icon: Phone, iconBg: 'bg-amber-500/10', accent: 'text-amber-700', labelKey: 'calendar.type.phoneScreen' },
  callback: { icon: Phone, iconBg: 'bg-amber-500/10', accent: 'text-amber-700', labelKey: 'calendar.type.callback' },
  onsite: { icon: Building2, iconBg: 'bg-sky-500/10', accent: 'text-sky-700', labelKey: 'calendar.type.onsite' },
  technical: { icon: Users, iconBg: 'bg-violet-500/10', accent: 'text-violet-700', labelKey: 'calendar.type.technical' },
  panel: { icon: Users, iconBg: 'bg-violet-500/10', accent: 'text-violet-700', labelKey: 'calendar.type.panel' },
  offer: { icon: FileCheck, iconBg: 'bg-emerald-500/10', accent: 'text-emerald-700', labelKey: 'calendar.type.offerReview' },
};

export default function CalendarEventModal({
  event,
  onClose,
  onUpdated,
  onDeleted,
  canSchedule = true,
}: {
  event: CalendarEventData | null;
  onClose: () => void;
  onUpdated?: (event: CalendarEventData) => void;
  onDeleted?: (id: string) => void;
  canSchedule?: boolean;
}) {
  const { t } = useLocale();
  const toast = useToast();
  const typeMeta = event
    ? typeIconConfig[event.type ?? 'interview'] ?? typeIconConfig.interview
    : null;
  const Icon = typeMeta?.icon ?? Video;
  const typeLabel = typeMeta ? t(typeMeta.labelKey) : t('calendar.event.interview');
  const showTranscript = Boolean(
    event && ['interview', 'video', 'technical', 'panel'].includes((event.type ?? 'interview').toLowerCase()),
  );

  const [status, setStatus] = useState(event?.status || 'scheduled');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const statusOptions = useMemo(
    () => [
      { value: 'scheduled', label: t('calendar.status.scheduled') },
      { value: 'confirmed', label: t('calendar.status.confirmed') },
      { value: 'completed', label: t('calendar.status.completed') },
      { value: 'cancelled', label: t('calendar.status.cancelled') },
      { value: 'no_show', label: t('calendar.status.noShow') },
    ],
    [t],
  );

  const statusLabel = (value: string) => {
    const map: Record<string, string> = {
      scheduled: t('calendar.status.scheduled'),
      confirmed: t('calendar.status.confirmed'),
      completed: t('calendar.status.completed'),
      cancelled: t('calendar.status.cancelled'),
      no_show: t('calendar.status.noShow'),
    };
    return map[value] ?? value.replace(/_/g, ' ');
  };

  useEffect(() => {
    setStatus(event?.status || 'scheduled');
    setConfirmDelete(false);
  }, [event]);

  useEffect(() => {
    if (event) document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [event]);

  useEffect(() => {
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [onClose]);

  const patchStatus = async (next: string) => {
    if (!event || !canSchedule) return;
    setSaving(true);
    try {
      const res = await fetch('/api/calendar/events', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: event.id, status: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('calendar.modal.updateFailed'));
      setStatus(next);
      toast.success(t('calendar.modal.statusUpdated'), t('calendar.modal.markedAs', { status: statusLabel(next) }));
      onUpdated?.({ ...event, status: next });
    } catch (e) {
      toast.error(
        t('calendar.modal.updateFailed'),
        e instanceof Error ? e.message : t('calendar.modal.updateFailedDesc'),
      );
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!event) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/calendar/events?id=${encodeURIComponent(event.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('calendar.modal.deleteFailed'));
      toast.success(t('calendar.modal.eventRemoved'));
      onDeleted?.(event.id);
      onClose();
    } catch (e) {
      toast.error(
        t('calendar.modal.deleteFailed'),
        e instanceof Error ? e.message : t('calendar.modal.deleteFailedDesc'),
      );
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {event && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-md"
            />
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                transition={{ duration: 0.2 }}
                className="w-full max-w-[520px] max-h-[90vh] pointer-events-auto"
              >
                <div className="bg-white rounded-2xl shadow-[var(--shadow-elevated)] border border-stone-200/80 overflow-hidden max-h-[90vh] flex flex-col">
                  <div className="flex items-start justify-between gap-4 px-5 py-5 border-b border-stone-200/80 bg-white">
                    <div className="flex items-start gap-4 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl ${typeMeta?.iconBg ?? 'bg-brand-500/10'} border border-stone-200/80 flex items-center justify-center flex-shrink-0`}
                      >
                        <Icon className={`w-5 h-5 ${typeMeta?.accent}`} />
                      </div>
                      <div className="min-w-0">
                        <p className={`text-xs font-medium tracking-wide ${typeMeta?.accent}`}>
                          {typeLabel}
                        </p>
                        <h2 className="text-[17px] font-semibold text-stone-900 mt-0.5 truncate tracking-tight leading-tight">
                          {event.title}
                        </h2>
                        {event.position && (
                          <p className="text-xs text-stone-500 mt-0.5 truncate">{event.position}</p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={onClose}
                      className="p-2 -m-2 rounded-lg hover:bg-stone-200/50 text-stone-500 hover:text-stone-700 transition-colors"
                      aria-label={t('calendar.modal.close')}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto px-5 py-5 bg-stone-50/50 space-y-4">
                    <dl className="space-y-3">
                      {event.candidate && (
                        <div className="px-4 py-3.5 rounded-xl bg-white/80 border border-stone-200/60 shadow-[var(--shadow-soft)]">
                          <dt className="text-xs font-medium text-stone-500 tracking-wide mb-1">
                            {t('calendar.modal.candidate')}
                          </dt>
                          <dd className="text-[15px] font-semibold text-stone-900 tracking-tight flex items-center gap-2">
                            <span className="truncate">{event.candidate}</span>
                            {event.candidateId && (
                              <Link
                                href={`/dashboard/candidates/${event.candidateId}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline flex-shrink-0"
                              >
                                {t('calendar.modal.profile')} <ExternalLink className="w-3 h-3" />
                              </Link>
                            )}
                          </dd>
                        </div>
                      )}
                      <div className="px-4 py-3.5 rounded-xl bg-white/80 border border-stone-200/60 shadow-[var(--shadow-soft)]">
                        <dt className="text-xs font-medium text-stone-500 tracking-wide mb-1">{t('calendar.modal.date')}</dt>
                        <dd className="text-[15px] font-semibold text-stone-900 tracking-tight">
                          {format(event.start, 'EEEE, MMM d, yyyy')}
                        </dd>
                      </div>
                      <div className="px-4 py-3.5 rounded-xl bg-white/80 border border-stone-200/60 shadow-[var(--shadow-soft)]">
                        <dt className="text-xs font-medium text-stone-500 tracking-wide mb-1">{t('calendar.modal.time')}</dt>
                        <dd className="text-[15px] font-semibold text-stone-900 tracking-tight">
                          {format(event.start, 'h:mm a')} – {format(event.end, 'h:mm a')}
                        </dd>
                      </div>
                      {(event.location || event.videoLink) && (
                        <div className="px-4 py-3.5 rounded-xl bg-white/80 border border-stone-200/60 shadow-[var(--shadow-soft)] space-y-2">
                          {event.location && (
                            <div className="flex items-start gap-2 text-sm text-stone-700">
                              <MapPin className="w-4 h-4 text-stone-400 mt-0.5 flex-shrink-0" />
                              <span>{event.location}</span>
                            </div>
                          )}
                          {event.videoLink && (
                            <a
                              href={event.videoLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline"
                            >
                              <Link2 className="w-4 h-4 flex-shrink-0" />
                              {t('calendar.modal.joinVideo')}
                            </a>
                          )}
                        </div>
                      )}
                      {event.agenda && (
                        <div className="px-4 py-3.5 rounded-xl bg-white/80 border border-stone-200/60 shadow-[var(--shadow-soft)]">
                          <dt className="text-xs font-medium text-stone-500 tracking-wide mb-1">{t('calendar.modal.agenda')}</dt>
                          <dd className="text-sm text-stone-700 whitespace-pre-wrap">{event.agenda}</dd>
                        </div>
                      )}
                    </dl>

                    {canSchedule && (
                      <div>
                        <label className="block text-xs font-semibold text-stone-600 mb-1.5">{t('calendar.modal.status')}</label>
                        <PremiumSelect
                          value={status}
                          onChange={(v) => void patchStatus(v)}
                          options={statusOptions}
                          disabled={saving}
                        />
                      </div>
                    )}

                    {showTranscript && <InterviewTranscriptPanel interviewId={event.id} />}

                    <div className="flex flex-wrap gap-2 pt-1">
                      {canSchedule && status !== 'completed' && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void patchStatus('completed')}
                          className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 disabled:opacity-50"
                        >
                          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                          {t('calendar.modal.markComplete')}
                        </button>
                      )}
                      {canSchedule && status !== 'cancelled' && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void patchStatus('cancelled')}
                          className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-semibold bg-amber-50 text-amber-800 border border-amber-100 hover:bg-amber-100 disabled:opacity-50"
                        >
                          <Ban className="w-4 h-4" />
                          {t('calendar.modal.cancel')}
                        </button>
                      )}
                      {canSchedule && (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-semibold bg-red-50 text-red-600 border border-red-100 hover:bg-red-100"
                        >
                          <Trash2 className="w-4 h-4" />
                          {t('calendar.modal.delete')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onClose}
                        className="ml-auto py-2.5 px-4 rounded-xl text-sm font-semibold border border-stone-200 text-stone-600 hover:bg-white"
                      >
                        {t('calendar.modal.close')}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => {
          if (!deleting) setConfirmDelete(false);
        }}
        onConfirm={() => void remove()}
        title={t('calendar.modal.deleteTitle')}
        description={t('calendar.modal.deleteDesc')}
        confirmLabel={t('calendar.modal.deleteConfirm')}
        variant="danger"
        loading={deleting}
        zClassName="z-[100]"
      />
    </>
  );
}
