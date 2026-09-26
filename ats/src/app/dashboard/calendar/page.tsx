'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { format, isSameDay, isWithinInterval, startOfDay, startOfWeek, endOfWeek, isAfter } from 'date-fns';
import {
  Video,
  Phone,
  FileCheck,
  Building2,
  Users,
  Calendar as CalendarIcon,
  Plus,
  RefreshCw,
  Shield,
  Clock,
  CalendarDays,
  Loader2,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import PageShell from '@/components/ui/PageShell';
import { PremiumSelect } from '@/components/ui/PremiumSelect';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/hooks/useAuth';
import { useLocale } from '@/components/providers/LocaleProvider';
import FullCalendarView from '@/components/calendar/FullCalendarView';
import CalendarEventModal, { type CalendarEventData } from '@/components/calendar/CalendarEventModal';
import ScheduleInterviewModal, {
  type ScheduleDefaults,
  type ScheduledEvent,
} from '@/components/calendar/ScheduleInterviewModal';
import { PageTour, type PageTourStep } from '@/components/dashboard/PageTour';

type ApiEvent = {
  id: string;
  title: string;
  start: string;
  end: string | null;
  type: string;
  candidate: string | null;
  candidateId?: string | null;
  position?: string | null;
  jobId?: string | null;
  location?: string | null;
  videoLink?: string | null;
  status?: string;
  agenda?: string | null;
};

const typeStyles: Record<
  string,
  { icon: typeof Video; bg: string; border: string; text: string; badge: string }
> = {
  interview: {
    icon: Video,
    bg: 'bg-brand-50',
    border: 'border-brand-200/60',
    text: 'text-brand-700',
    badge: 'bg-brand-500/15 text-brand-700',
  },
  video: {
    icon: Video,
    bg: 'bg-brand-50',
    border: 'border-brand-200/60',
    text: 'text-brand-700',
    badge: 'bg-brand-500/15 text-brand-700',
  },
  phone: {
    icon: Phone,
    bg: 'bg-amber-50',
    border: 'border-amber-200/60',
    text: 'text-amber-700',
    badge: 'bg-amber-500/15 text-amber-700',
  },
  callback: {
    icon: Phone,
    bg: 'bg-amber-50',
    border: 'border-amber-200/60',
    text: 'text-amber-700',
    badge: 'bg-amber-500/15 text-amber-700',
  },
  onsite: {
    icon: Building2,
    bg: 'bg-sky-50',
    border: 'border-sky-200/60',
    text: 'text-sky-700',
    badge: 'bg-sky-500/15 text-sky-700',
  },
  technical: {
    icon: Users,
    bg: 'bg-violet-50',
    border: 'border-violet-200/60',
    text: 'text-violet-700',
    badge: 'bg-violet-500/15 text-violet-700',
  },
  panel: {
    icon: Users,
    bg: 'bg-violet-50',
    border: 'border-violet-200/60',
    text: 'text-violet-700',
    badge: 'bg-violet-500/15 text-violet-700',
  },
  offer: {
    icon: FileCheck,
    bg: 'bg-emerald-50',
    border: 'border-emerald-200/60',
    text: 'text-emerald-700',
    badge: 'bg-emerald-500/15 text-emerald-700',
  },
};

function getTypeStyle(type: string) {
  return typeStyles[(type ?? '').toLowerCase()] ?? typeStyles.video;
}

export default function CalendarPage() {
  const { t } = useLocale();
  const { hasPermission, loading: authLoading } = useAuth();
  const canView = hasPermission('VIEW_INTERVIEWS');
  const canSchedule = hasPermission('SCHEDULE_INTERVIEW');
  const toast = useToast();

  const [events, setEvents] = useState<ApiEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedEvent, setSelectedEvent] = useState<CalendarEventData | null>(null);
  const [showSchedule, setShowSchedule] = useState(false);
  const [scheduleDefaults, setScheduleDefaults] = useState<ScheduleDefaults | null>(null);

  const tourSteps: PageTourStep[] = useMemo(
    () => [
      {
        id: 'header',
        title: t('calendar.tour.headerTitle'),
        body: t('calendar.tour.headerBody'),
        target: '[data-tour="cal-header"]',
      },
      {
        id: 'stats',
        title: t('calendar.tour.statsTitle'),
        body: t('calendar.tour.statsBody'),
        target: '[data-tour="cal-stats"]',
      },
      {
        id: 'upcoming',
        title: t('calendar.tour.upcomingTitle'),
        body: t('calendar.tour.upcomingBody'),
        target: '[data-tour="cal-upcoming"]',
      },
      {
        id: 'board',
        title: t('calendar.tour.boardTitle'),
        body: t('calendar.tour.boardBody'),
        target: '[data-tour="cal-board"]',
      },
    ],
    [t],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const start = new Date();
      start.setMonth(start.getMonth() - 1);
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setFullYear(end.getFullYear() + 1);
      const params = new URLSearchParams({
        start: start.toISOString(),
        end: end.toISOString(),
      });
      const res = await fetch(`/api/calendar/events?${params}`, {
        credentials: 'include',
        cache: 'no-store',
      });
      const data = await res.json().catch(() => []);
      if (!res.ok) throw new Error(data.error || t('calendar.loadFailed'));
      setEvents(Array.isArray(data) ? data : []);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : t('calendar.loadError'));
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (canView) void load();
    else setLoading(false);
  }, [load, canView]);

  const filtered = useMemo(() => {
    return events.filter((e) => {
      const typeOk = typeFilter === 'ALL' || (e.type || '').toLowerCase() === typeFilter;
      const statusOk = statusFilter === 'ALL' || (e.status || 'scheduled') === statusFilter;
      return typeOk && statusOk;
    });
  }, [events, typeFilter, statusFilter]);

  const eventsForCalendar = useMemo(
    () =>
      filtered.map((e) => ({
        id: e.id,
        title: e.title,
        start: new Date(e.start),
        end: e.end ? new Date(e.end) : new Date(e.start),
        type: e.type,
        candidate: e.candidate ?? undefined,
        candidateId: e.candidateId,
        position: e.position,
        jobId: e.jobId,
        location: e.location,
        videoLink: e.videoLink,
        status: e.status,
        agenda: e.agenda,
      })),
    [filtered],
  );

  const stats = useMemo(() => {
    const now = new Date();
    const todayCount = events.filter((e) => isSameDay(new Date(e.start), now)).length;
    const weekStart = startOfWeek(now, { weekStartsOn: 0 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 0 });
    const thisWeek = events.filter((e) => {
      const s = new Date(e.start);
      return isWithinInterval(s, { start: weekStart, end: weekEnd });
    }).length;
    const upcomingCount = events.filter(
      (e) => isAfter(new Date(e.start), now) && (e.status || 'scheduled') !== 'cancelled',
    ).length;
    return { todayCount, thisWeek, upcoming: upcomingCount, total: events.length };
  }, [events]);

  const upcoming = useMemo(() => {
    const threshold = startOfDay(new Date());
    return eventsForCalendar
      .filter((e) => isAfter(e.start, threshold) && e.status !== 'cancelled')
      .slice(0, 6);
  }, [eventsForCalendar]);

  const typeOptions = useMemo(
    () => [
      { value: 'ALL', label: t('calendar.filter.allTypes') },
      { value: 'video', label: t('calendar.filter.video'), icon: <Video className="w-3.5 h-3.5" /> },
      { value: 'phone', label: t('calendar.filter.phone'), icon: <Phone className="w-3.5 h-3.5" /> },
      { value: 'onsite', label: t('calendar.filter.onsite'), icon: <Building2 className="w-3.5 h-3.5" /> },
      { value: 'technical', label: t('calendar.filter.technical'), icon: <Users className="w-3.5 h-3.5" /> },
      { value: 'panel', label: t('calendar.filter.panel'), icon: <Users className="w-3.5 h-3.5" /> },
    ],
    [t],
  );

  const statusOptions = useMemo(
    () => [
      { value: 'ALL', label: t('calendar.filter.allStatuses') },
      { value: 'scheduled', label: t('calendar.status.scheduled') },
      { value: 'confirmed', label: t('calendar.status.confirmed') },
      { value: 'completed', label: t('calendar.status.completed') },
      { value: 'cancelled', label: t('calendar.status.cancelled') },
      { value: 'no_show', label: t('calendar.status.noShow') },
    ],
    [t],
  );

  const openSchedule = (defaults?: ScheduleDefaults | null) => {
    setScheduleDefaults(defaults ?? null);
    setShowSchedule(true);
  };

  const handleEventDrop = async ({ id, start, end }: { id: string; start: Date; end: Date }) => {
    const res = await fetch('/api/calendar/events', {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, start: start.toISOString(), end: end.toISOString() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(t('calendar.rescheduleFailed'), data.error || t('calendar.rescheduleFailedDesc'));
      throw new Error(data.error || 'failed');
    }
    setEvents((prev) =>
      prev.map((e) =>
        e.id === id ? { ...e, start: start.toISOString(), end: end.toISOString() } : e,
      ),
    );
    toast.success(t('calendar.rescheduled'), t('calendar.rescheduledDesc'));
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-stone-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">{t('common.loading')}</span>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <div className="p-4 bg-red-50 rounded-2xl border border-red-100">
          <Shield className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-lg font-bold text-stone-900">{t('calendar.accessRestricted')}</h2>
        <p className="text-stone-500 text-sm max-w-sm">{t('calendar.accessRestrictedDesc')}</p>
      </div>
    );
  }

  return (
    <PageShell>
      <PageTour steps={tourSteps} storageKey="ats-calendar-tour-seen-v1" buttonLabel={t('calendar.guide')} />

      <div data-tour="cal-header">
        <PageHeader
          icon={CalendarIcon}
          title={t('calendar.interviewTitle')}
          subtitle={t('calendar.interviewSubtitle')}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border-2 border-stone-200 text-stone-700 text-sm font-semibold hover:border-brand-300 hover:bg-brand-50/50"
            >
              <RefreshCw className="w-4 h-4" />
              {t('common.refresh')}
            </button>
            {canSchedule && (
              <button
                type="button"
                onClick={() => openSchedule()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold shadow-sm shadow-brand-500/20 hover:bg-brand-700"
              >
                <Plus className="w-4 h-4" />
                {t('calendar.schedule')}
              </button>
            )}
          </div>
        </PageHeader>
      </div>

      <div data-tour="cal-stats" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: t('calendar.stat.today'),
            value: stats.todayCount,
            icon: Clock,
            color: 'text-brand-600 bg-brand-50 border-brand-100',
          },
          {
            label: t('calendar.stat.thisWeek'),
            value: stats.thisWeek,
            icon: CalendarDays,
            color: 'text-teal-700 bg-teal-50 border-teal-100',
          },
          {
            label: t('calendar.stat.upcoming'),
            value: stats.upcoming,
            icon: Video,
            color: 'text-violet-600 bg-violet-50 border-violet-100',
          },
          {
            label: t('calendar.stat.allEvents'),
            value: stats.total,
            icon: CalendarIcon,
            color: 'text-stone-600 bg-stone-50 border-stone-200',
          },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center gap-3 shadow-[var(--shadow-card)]"
          >
            <div className={`p-2.5 rounded-xl border ${s.color}`}>
              <s.icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-2xl font-bold text-stone-900 tabular-nums">{s.value}</p>
              <p className="text-xs text-stone-500 font-medium">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {loadError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {loadError}
        </div>
      )}

      <div data-tour="cal-upcoming" className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-[var(--shadow-card)]">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-stone-800">{t('calendar.upcomingInterviews')}</h2>
            <p className="text-xs text-stone-500 mt-0.5">{t('calendar.upcomingInterviewsDesc')}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:w-auto w-full">
            <div className="w-full sm:w-40">
              <PremiumSelect value={typeFilter} onChange={setTypeFilter} options={typeOptions} />
            </div>
            <div className="w-full sm:w-44">
              <PremiumSelect value={statusFilter} onChange={setStatusFilter} options={statusOptions} />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-pulse">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-stone-50 border border-stone-100" />
            ))}
          </div>
        ) : upcoming.length === 0 ? (
          <EmptyState
            icon={CalendarIcon}
            message={
              events.length === 0
                ? t('calendar.empty.noInterviews')
                : t('calendar.empty.noMatch')
            }
            subMessage={
              events.length === 0
                ? t('calendar.empty.scheduleHint')
                : t('calendar.empty.filterHint')
            }
            action={
              canSchedule && events.length === 0 ? (
                <button
                  type="button"
                  onClick={() => openSchedule()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
                >
                  <Plus className="w-4 h-4" />
                  {t('calendar.scheduleInterview')}
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {upcoming.map((e, i) => {
              const style = getTypeStyle(e.type || 'video');
              const Icon = style.icon;
              return (
                <motion.button
                  type="button"
                  key={e.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  onClick={() => setSelectedEvent(e)}
                  className={`flex items-center gap-3 p-4 rounded-xl border ${style.border} bg-white hover:bg-stone-50/80 transition-colors cursor-pointer text-left w-full`}
                >
                  <div
                    className={`w-11 h-11 rounded-xl ${style.bg} border ${style.border} flex items-center justify-center flex-shrink-0`}
                  >
                    <Icon className={`w-5 h-5 ${style.text}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${style.badge} mb-1`}
                    >
                      {e.type || 'interview'}
                    </span>
                    <p className="font-semibold text-stone-900 text-sm truncate">{e.title}</p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {format(e.start, 'EEE, MMM d')} · {format(e.start, 'h:mm a')}
                    </p>
                    {e.candidate && (
                      <p className="text-xs text-stone-400 truncate mt-0.5">{e.candidate}</p>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      {canSchedule && (
        <p className="text-xs text-stone-500 -mt-2 px-1">{t('calendar.tip.drag')}</p>
      )}

      <div data-tour="cal-board">
        <FullCalendarView
          events={eventsForCalendar}
          onEventClick={(ev) => setSelectedEvent(ev)}
          selectable={canSchedule}
          editable={canSchedule}
          onDateSelect={(range) => {
            if (!canSchedule) return;
            let start = range.start;
            let end = range.end;
            if (range.allDay) {
              start = new Date(start);
              start.setHours(10, 0, 0, 0);
              end = new Date(start.getTime() + 60 * 60 * 1000);
            }
            openSchedule({ start, end });
          }}
          onEventDrop={canSchedule ? handleEventDrop : undefined}
        />
      </div>

      <CalendarEventModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        canSchedule={canSchedule}
        onUpdated={(ev) => {
          setSelectedEvent(ev);
          setEvents((prev) =>
            prev.map((e) =>
              e.id === ev.id
                ? {
                    ...e,
                    status: ev.status,
                    title: ev.title,
                    type: ev.type || e.type,
                  }
                : e,
            ),
          );
        }}
        onDeleted={(id) => {
          setEvents((prev) => prev.filter((e) => e.id !== id));
          setSelectedEvent(null);
        }}
      />

      {canSchedule && (
        <ScheduleInterviewModal
          open={showSchedule}
          onClose={() => {
            setShowSchedule(false);
            setScheduleDefaults(null);
          }}
          defaults={scheduleDefaults}
          onCreated={(created: ScheduledEvent) => {
            const row: ApiEvent = {
              id: created.id,
              title: created.title,
              type: created.type,
              start: created.start,
              end: created.end,
              candidate: created.candidate,
              candidateId: created.candidateId,
              position: created.position,
              jobId: created.jobId,
              location: created.location,
              videoLink: created.videoLink,
              status: created.status,
            };
            setEvents((prev) =>
              [...prev, row].sort(
                (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime(),
              ),
            );
          }}
        />
      )}
    </PageShell>
  );
}
