/**
 * Google Calendar Integration Client
 * Create events, check availability, sync interviews
 */

export interface GoogleCalendarCredentials {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
}

export interface CalendarEvent {
  id?: string;
  summary: string;
  description?: string;
  location?: string;
  start: {
    dateTime: string;  // ISO 8601
    timeZone?: string;
  };
  end: {
    dateTime: string;
    timeZone?: string;
  };
  attendees?: Array<{
    email: string;
    displayName?: string;
    optional?: boolean;
    responseStatus?: 'needsAction' | 'declined' | 'tentative' | 'accepted';
  }>;
  conferenceData?: {
    createRequest?: {
      requestId: string;
      conferenceSolutionKey: { type: 'hangoutsMeet' };
    };
    entryPoints?: Array<{
      entryPointType: string;
      uri: string;
      label?: string;
    }>;
  };
  reminders?: {
    useDefault: boolean;
    overrides?: Array<{ method: 'email' | 'popup'; minutes: number }>;
  };
  colorId?: string;
  visibility?: 'default' | 'public' | 'private' | 'confidential';
}

export interface FreeBusySlot {
  start: string;
  end: string;
}

export interface Calendar {
  id: string;
  summary: string;
  description?: string;
  timeZone?: string;
  primary?: boolean;
}

export class GoogleCalendarClient {
  private baseUrl = 'https://www.googleapis.com/calendar/v3';
  private credentials: GoogleCalendarCredentials;

  constructor(credentials: GoogleCalendarCredentials) {
    this.credentials = credentials;
  }

  private async request(endpoint: string, options: RequestInit = {}): Promise<any> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.credentials.accessToken}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`Google Calendar API error: ${response.status} - ${error.error?.message || response.statusText}`);
    }

    return response.json();
  }

  /**
   * List user's calendars
   */
  async listCalendars(): Promise<Calendar[]> {
    const response = await this.request('/users/me/calendarList');
    return (response.items || []).map((cal: any) => ({
      id: cal.id,
      summary: cal.summary,
      description: cal.description,
      timeZone: cal.timeZone,
      primary: cal.primary,
    }));
  }

  /**
   * Get primary calendar
   */
  async getPrimaryCalendar(): Promise<Calendar> {
    const calendars = await this.listCalendars();
    const primary = calendars.find(c => c.primary);
    if (!primary) {
      throw new Error('No primary calendar found');
    }
    return primary;
  }

  /**
   * Create a calendar event (interview)
   */
  async createEvent(calendarId: string, event: CalendarEvent): Promise<CalendarEvent & { htmlLink: string; hangoutLink?: string }> {
    const response = await this.request(`/calendars/${encodeURIComponent(calendarId)}/events?conferenceDataVersion=1&sendUpdates=all`, {
      method: 'POST',
      body: JSON.stringify(event),
    });

    return {
      id: response.id,
      summary: response.summary,
      description: response.description,
      location: response.location,
      start: response.start,
      end: response.end,
      attendees: response.attendees,
      conferenceData: response.conferenceData,
      htmlLink: response.htmlLink,
      hangoutLink: response.hangoutLink || response.conferenceData?.entryPoints?.[0]?.uri,
    };
  }

  /**
   * Create an interview event with Google Meet
   */
  async createInterview(opts: {
    calendarId?: string;
    title: string;
    description?: string;
    candidateEmail: string;
    candidateName?: string;
    interviewerEmails: string[];
    startTime: Date;
    durationMinutes: number;
    timeZone?: string;
    createMeetLink?: boolean;
  }): Promise<CalendarEvent & { htmlLink: string; meetLink?: string }> {
    const calendarId = opts.calendarId || 'primary';
    const endTime = new Date(opts.startTime.getTime() + opts.durationMinutes * 60 * 1000);
    const timeZone = opts.timeZone || 'UTC';

    const event: CalendarEvent = {
      summary: opts.title,
      description: opts.description || `Interview with ${opts.candidateName || opts.candidateEmail}`,
      start: {
        dateTime: opts.startTime.toISOString(),
        timeZone,
      },
      end: {
        dateTime: endTime.toISOString(),
        timeZone,
      },
      attendees: [
        { email: opts.candidateEmail, displayName: opts.candidateName },
        ...opts.interviewerEmails.map(email => ({ email })),
      ],
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 60 },
          { method: 'popup', minutes: 15 },
        ],
      },
    };

    // Add Google Meet if requested
    if (opts.createMeetLink !== false) {
      event.conferenceData = {
        createRequest: {
          requestId: `interview-${Date.now()}`,
          conferenceSolutionKey: { type: 'hangoutsMeet' },
        },
      };
    }

    const created = await this.createEvent(calendarId, event);
    return {
      ...created,
      meetLink: created.hangoutLink,
    };
  }

  /**
   * Update an event
   */
  async updateEvent(calendarId: string, eventId: string, updates: Partial<CalendarEvent>): Promise<CalendarEvent> {
    const response = await this.request(`/calendars/${encodeURIComponent(calendarId)}/events/${eventId}?sendUpdates=all`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });

    return response;
  }

  /**
   * Delete/cancel an event
   */
  async deleteEvent(calendarId: string, eventId: string, sendCancellation = true): Promise<void> {
    await this.request(`/calendars/${encodeURIComponent(calendarId)}/events/${eventId}?sendUpdates=${sendCancellation ? 'all' : 'none'}`, {
      method: 'DELETE',
    });
  }

  /**
   * Get free/busy information for scheduling
   */
  async getFreeBusy(opts: {
    emails: string[];
    timeMin: Date;
    timeMax: Date;
    timeZone?: string;
  }): Promise<Record<string, FreeBusySlot[]>> {
    const response = await this.request('/freeBusy', {
      method: 'POST',
      body: JSON.stringify({
        timeMin: opts.timeMin.toISOString(),
        timeMax: opts.timeMax.toISOString(),
        timeZone: opts.timeZone || 'UTC',
        items: opts.emails.map(email => ({ id: email })),
      }),
    });

    const result: Record<string, FreeBusySlot[]> = {};
    for (const [email, data] of Object.entries(response.calendars || {})) {
      result[email] = ((data as any).busy || []).map((slot: any) => ({
        start: slot.start,
        end: slot.end,
      }));
    }
    return result;
  }

  /**
   * Find available time slots for scheduling
   */
  async findAvailableSlots(opts: {
    attendeeEmails: string[];
    startDate: Date;
    endDate: Date;
    durationMinutes: number;
    workingHoursStart?: number;  // 9 for 9 AM
    workingHoursEnd?: number;    // 17 for 5 PM
    timeZone?: string;
  }): Promise<Array<{ start: Date; end: Date }>> {
    const busyTimes = await this.getFreeBusy({
      emails: opts.attendeeEmails,
      timeMin: opts.startDate,
      timeMax: opts.endDate,
      timeZone: opts.timeZone,
    });

    // Merge all busy times
    const allBusy: Array<{ start: number; end: number }> = [];
    for (const slots of Object.values(busyTimes)) {
      for (const slot of slots) {
        allBusy.push({
          start: new Date(slot.start).getTime(),
          end: new Date(slot.end).getTime(),
        });
      }
    }
    allBusy.sort((a, b) => a.start - b.start);

    // Merge overlapping busy periods
    const mergedBusy: Array<{ start: number; end: number }> = [];
    for (const slot of allBusy) {
      if (mergedBusy.length === 0 || slot.start > mergedBusy[mergedBusy.length - 1].end) {
        mergedBusy.push(slot);
      } else {
        mergedBusy[mergedBusy.length - 1].end = Math.max(mergedBusy[mergedBusy.length - 1].end, slot.end);
      }
    }

    // Find available slots
    const available: Array<{ start: Date; end: Date }> = [];
    const durationMs = opts.durationMinutes * 60 * 1000;
    const workStart = opts.workingHoursStart ?? 9;
    const workEnd = opts.workingHoursEnd ?? 17;

    let current = new Date(opts.startDate);
    while (current < opts.endDate && available.length < 20) {
      const dayStart = new Date(current);
      dayStart.setHours(workStart, 0, 0, 0);
      const dayEnd = new Date(current);
      dayEnd.setHours(workEnd, 0, 0, 0);

      if (dayStart.getDay() !== 0 && dayStart.getDay() !== 6) {  // Skip weekends
        let slotStart = Math.max(dayStart.getTime(), current.getTime());
        
        while (slotStart + durationMs <= dayEnd.getTime()) {
          const slotEnd = slotStart + durationMs;
          const isBusy = mergedBusy.some(b => 
            (slotStart >= b.start && slotStart < b.end) ||
            (slotEnd > b.start && slotEnd <= b.end) ||
            (slotStart <= b.start && slotEnd >= b.end)
          );

          if (!isBusy) {
            available.push({
              start: new Date(slotStart),
              end: new Date(slotEnd),
            });
          }

          slotStart += 30 * 60 * 1000;  // Move by 30 minutes
        }
      }

      current.setDate(current.getDate() + 1);
      current.setHours(0, 0, 0, 0);
    }

    return available;
  }

  /**
   * List upcoming events
   */
  async listEvents(calendarId: string, opts?: {
    timeMin?: Date;
    timeMax?: Date;
    maxResults?: number;
    query?: string;
  }): Promise<CalendarEvent[]> {
    const params = new URLSearchParams();
    params.set('singleEvents', 'true');
    params.set('orderBy', 'startTime');
    if (opts?.timeMin) params.set('timeMin', opts.timeMin.toISOString());
    if (opts?.timeMax) params.set('timeMax', opts.timeMax.toISOString());
    if (opts?.maxResults) params.set('maxResults', String(opts.maxResults));
    if (opts?.query) params.set('q', opts.query);

    const response = await this.request(`/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`);
    return response.items || [];
  }
}

export default GoogleCalendarClient;
