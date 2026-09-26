'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import allLocales from '@fullcalendar/core/locales-all';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { useLocale } from '@/components/providers/LocaleProvider';
import type { CalendarEventData } from './CalendarEventModal';

export type FcEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  extendedProps?: {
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
};

interface FullCalendarClientProps {
  events: FcEvent[];
  onEventClick?: (event: CalendarEventData) => void;
  onDateSelect?: (range: { start: Date; end: Date; allDay: boolean }) => void;
  onEventDrop?: (payload: { id: string; start: Date; end: Date }) => void | Promise<void>;
  editable?: boolean;
  selectable?: boolean;
}

const EVENT_COLORS: Record<string, { accent: string }> = {
  interview: { accent: '#0d9488' },
  video: { accent: '#0d9488' },
  phone: { accent: '#d97706' },
  callback: { accent: '#d97706' },
  onsite: { accent: '#0284c7' },
  technical: { accent: '#7c3aed' },
  panel: { accent: '#7c3aed' },
  offer: { accent: '#059669' },
};

type ViewType = 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay';

function toEventData(info: {
  event: {
    id: string;
    title: string | null;
    start: Date | null;
    end: Date | null;
    extendedProps?: FcEvent['extendedProps'];
  };
}): CalendarEventData {
  const ep = info.event.extendedProps || {};
  return {
    id: info.event.id,
    title: info.event.title ?? '',
    start: info.event.start ?? new Date(),
    end: info.event.end ?? info.event.start ?? new Date(),
    type: ep.type,
    candidate: ep.candidate,
    candidateId: ep.candidateId,
    position: ep.position,
    jobId: ep.jobId,
    location: ep.location,
    videoLink: ep.videoLink,
    status: ep.status,
    agenda: ep.agenda,
  };
}

export default function FullCalendarClient({
  events,
  onEventClick,
  onDateSelect,
  onEventDrop,
  editable = false,
  selectable = false,
}: FullCalendarClientProps) {
  const { locale, t } = useLocale();
  const [isMobile, setIsMobile] = useState(false);
  const [currentView, setCurrentView] = useState<ViewType>('dayGridMonth');
  const [currentTitle, setCurrentTitle] = useState('');
  const calendarRef = useRef<FullCalendar>(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const api = calendarRef.current?.getApi();
      if (!api) return;
      if (isMobile) {
        api.changeView('timeGridWeek');
        setCurrentView('timeGridWeek');
      } else {
        api.changeView('dayGridMonth');
        setCurrentView('dayGridMonth');
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [isMobile]);

  const handleViewChange = useCallback((view: 'today' | ViewType) => {
    const api = calendarRef.current?.getApi();
    if (!api) return;
    if (view === 'today') {
      api.today();
      setCurrentView(api.view.type as ViewType);
    } else {
      api.changeView(view);
      setCurrentView(view);
    }
  }, []);

  const handleDatesSet = useCallback((arg: { view: { type: string; title: string } }) => {
    setCurrentView(arg.view.type as ViewType);
    setCurrentTitle(arg.view.title || '');
  }, []);

  return (
    <React.Fragment>
      {isMobile && (
        <div className="flex flex-col gap-2 py-3 px-2 border-b border-stone-200/80 bg-stone-50/50 rounded-t-xl">
          <div className="flex items-center justify-center gap-1">
            <button
              type="button"
              onClick={() => calendarRef.current?.getApi().prev()}
              className="p-2 rounded-lg hover:bg-stone-200/60 active:bg-stone-300/60 transition-colors touch-manipulation"
              aria-label={t('calendar.aria.prev')}
            >
              <ChevronLeft className="w-5 h-5 text-stone-600" />
            </button>
            <span className="text-sm font-semibold text-stone-800 min-w-[140px] text-center truncate">
              {currentTitle}
            </span>
            <button
              type="button"
              onClick={() => calendarRef.current?.getApi().next()}
              className="p-2 rounded-lg hover:bg-stone-200/60 active:bg-stone-300/60 transition-colors touch-manipulation"
              aria-label={t('calendar.aria.next')}
            >
              <ChevronRight className="w-5 h-5 text-stone-600" />
            </button>
          </div>
          <div className="flex rounded-xl bg-stone-200/60 p-1 gap-0.5 w-full overflow-hidden">
            {(['today', 'dayGridMonth', 'timeGridWeek', 'timeGridDay'] as const).map((view) => {
              const label =
                view === 'today'
                  ? t('calendar.view.today')
                  : view === 'dayGridMonth'
                    ? t('calendar.view.month')
                    : view === 'timeGridWeek'
                      ? t('calendar.view.week')
                      : t('calendar.view.day');
              const isActive = view !== 'today' && currentView === view;
              return (
                <button
                  key={view}
                  type="button"
                  onClick={() => handleViewChange(view)}
                  className={`flex-1 min-w-0 py-2.5 rounded-lg text-sm font-medium transition-all touch-manipulation ${
                    isActive ? 'bg-white text-brand-700 shadow-sm' : 'text-stone-600 hover:text-stone-800'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className={isMobile ? 'calendar-ats-mobile-toolbar' : ''}>
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          locales={allLocales}
          locale={locale}
          initialView={isMobile ? 'timeGridWeek' : 'dayGridMonth'}
          headerToolbar={
            isMobile
              ? false
              : {
                  left: 'prev,next today',
                  center: 'title',
                  right: 'dayGridMonth,timeGridWeek,timeGridDay',
                }
          }
          datesSet={handleDatesSet}
          events={events.map((e) => {
            const type = e.extendedProps?.type ?? 'interview';
            const cancelled = e.extendedProps?.status === 'cancelled';
            return {
              ...e,
              classNames: cancelled ? ['fc-event-cancelled'] : [],
              extendedProps: { ...e.extendedProps, type },
            };
          })}
          eventDisplay="block"
          height="auto"
          contentHeight={isMobile ? 340 : 520}
          firstDay={0}
          slotMinTime="07:00:00"
          slotMaxTime="21:00:00"
          nowIndicator
          dayMaxEvents={3}
          moreLinkClick="popover"
          selectable={selectable}
          selectMirror={selectable}
          editable={editable}
          eventStartEditable={editable}
          eventDurationEditable={editable}
          longPressDelay={250}
          select={(info) => {
            onDateSelect?.({ start: info.start, end: info.end, allDay: info.allDay });
            info.view.calendar.unselect();
          }}
          dateClick={(info) => {
            if (!selectable || !onDateSelect) return;
            if (info.view.type === 'dayGridMonth') {
              const start = new Date(info.date);
              start.setHours(10, 0, 0, 0);
              const end = new Date(start.getTime() + 60 * 60 * 1000);
              onDateSelect({ start, end, allDay: false });
            }
          }}
          eventDrop={async (info) => {
            if (!onEventDrop || !info.event.start) {
              info.revert();
              return;
            }
            try {
              await onEventDrop({
                id: info.event.id,
                start: info.event.start,
                end: info.event.end ?? new Date(info.event.start.getTime() + 60 * 60 * 1000),
              });
            } catch {
              info.revert();
            }
          }}
          eventResize={async (info) => {
            if (!onEventDrop || !info.event.start) {
              info.revert();
              return;
            }
            try {
              await onEventDrop({
                id: info.event.id,
                start: info.event.start,
                end: info.event.end ?? new Date(info.event.start.getTime() + 60 * 60 * 1000),
              });
            } catch {
              info.revert();
            }
          }}
          dayHeaderFormat={isMobile ? { weekday: 'short' } : { weekday: 'short' }}
          buttonText={{
            today: t('calendar.view.today'),
            month: t('calendar.view.month'),
            week: t('calendar.view.week'),
            day: t('calendar.view.day'),
          }}
          eventClick={(info) => {
            info.jsEvent.preventDefault();
            onEventClick?.(toEventData(info));
          }}
          eventClassNames={(arg) => {
            const type = arg.event.extendedProps?.type ?? 'interview';
            const cancelled = arg.event.extendedProps?.status === 'cancelled';
            return [`fc-event-type-${type}`, 'enterprise-event', cancelled ? 'fc-event-cancelled' : ''].filter(
              Boolean,
            );
          }}
          eventContent={(arg) => {
            const type = arg.event.extendedProps?.type ?? 'interview';
            const colors = EVENT_COLORS[type] ?? EVENT_COLORS.interview;
            const timeStr = arg.timeText ? `${arg.timeText} · ` : '';
            const candidate = arg.event.extendedProps?.candidate as string | undefined;
            return (
              <div
                className="enterprise-event-chip flex items-center gap-1.5 w-full min-h-[26px] px-2 py-1 rounded border-l-2 hover:opacity-90 transition-opacity cursor-pointer text-left"
                style={{ borderLeftColor: colors.accent }}
              >
                <span className="text-[11px] font-semibold text-stone-600 flex-shrink-0">{timeStr}</span>
                <span className="text-[11px] font-medium text-stone-800 truncate flex-1">
                  {arg.event.title}
                  {candidate ? ` · ${candidate}` : ''}
                </span>
                <ChevronRight className="w-3 h-3 text-stone-400 flex-shrink-0" />
              </div>
            );
          }}
        />
      </div>
    </React.Fragment>
  );
}
