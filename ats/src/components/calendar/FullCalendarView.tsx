'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import type { CalendarEventData } from './CalendarEventModal';

const FullCalendarClient = dynamic(() => import('./FullCalendarClient'), {
  ssr: false,
  loading: () => (
    <div className="rounded-xl border border-stone-200 bg-white min-h-[360px] animate-pulse p-6">
      <div className="h-8 w-48 bg-stone-100 rounded-lg mb-4" />
      <div className="h-64 bg-stone-50 rounded-xl" />
    </div>
  ),
});

export type CalendarEvent = {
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

export default function FullCalendarView({
  events,
  onEventClick,
  onDateSelect,
  onEventDrop,
  editable = false,
  selectable = false,
}: {
  events: CalendarEvent[];
  onEventClick?: (event: CalendarEventData) => void;
  onDateSelect?: (range: { start: Date; end: Date; allDay: boolean }) => void;
  onEventDrop?: (payload: { id: string; start: Date; end: Date }) => void | Promise<void>;
  editable?: boolean;
  selectable?: boolean;
}) {
  const fcEvents = useMemo(
    () =>
      events.map((e) => ({
        id: e.id,
        title: e.title,
        start: e.start,
        end: e.end,
        extendedProps: {
          type: e.type ?? 'interview',
          candidate: e.candidate,
          candidateId: e.candidateId,
          position: e.position,
          jobId: e.jobId,
          location: e.location,
          videoLink: e.videoLink,
          status: e.status,
          agenda: e.agenda,
        },
      })),
    [events],
  );

  return (
    <div className="calendar-ats rounded-xl overflow-hidden min-h-[360px] xs:min-h-[400px] sm:min-h-[440px] md:min-h-[560px] w-full min-w-0 border border-stone-200 bg-white shadow-[var(--shadow-card)]">
      <FullCalendarClient
        events={fcEvents}
        onEventClick={onEventClick}
        onDateSelect={onDateSelect}
        onEventDrop={onEventDrop}
        editable={editable}
        selectable={selectable}
      />
    </div>
  );
}
