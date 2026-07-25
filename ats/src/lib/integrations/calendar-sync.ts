/**
 * Google Calendar / Outlook event creation via IntegrationConfig tokens.
 * Stub-safe: returns { created: false } when provider is disabled or token missing.
 * Tokens are auto-refreshed via ensureFreshAccessToken.
 */
import { ensureFreshAccessToken } from '@/lib/integrations/token-refresh';

export interface CalendarEventInput {
  title: string;
  description?: string;
  start: Date | string;
  end?: Date | string | null;
  location?: string | null;
  attendees?: string[];
}

export type CalendarSyncResult = {
  created: boolean;
  provider?: string;
  externalId?: string;
  error?: string;
};

function toIso(d: Date | string): string {
  return new Date(d).toISOString();
}

/**
 * Create a Google Calendar event.
 * Endpoint: POST https://www.googleapis.com/calendar/v3/calendars/primary/events
 */
export async function createGoogleCalendarEvent(
  organizationId: string,
  event: CalendarEventInput,
): Promise<CalendarSyncResult> {
  try {
    const fresh = await ensureFreshAccessToken(organizationId, 'google_calendar');
    if ('error' in fresh) {
      return { created: false, provider: 'google_calendar', error: fresh.error };
    }

    const end = event.end || new Date(new Date(event.start).getTime() + 60 * 60 * 1000);
    const body = {
      summary: event.title,
      description: event.description || '',
      location: event.location || undefined,
      start: { dateTime: toIso(event.start) },
      end: { dateTime: toIso(end) },
      attendees: event.attendees?.map((email) => ({ email })),
    };

    const res = await fetch(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${fresh.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      },
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        created: false,
        provider: 'google_calendar',
        error: `HTTP ${res.status}: ${errText.slice(0, 200)}`,
      };
    }
    const data = (await res.json()) as { id?: string };
    return { created: true, provider: 'google_calendar', externalId: data.id };
  } catch (e) {
    return {
      created: false,
      provider: 'google_calendar',
      error: e instanceof Error ? e.message : 'google_calendar_error',
    };
  }
}

/**
 * Create an Outlook / Microsoft 365 calendar event via Graph.
 * Endpoint: POST https://graph.microsoft.com/v1.0/me/events
 */
export async function createOutlookCalendarEvent(
  organizationId: string,
  event: CalendarEventInput,
): Promise<CalendarSyncResult> {
  try {
    const fresh = await ensureFreshAccessToken(organizationId, 'outlook');
    if ('error' in fresh) {
      return { created: false, provider: 'outlook', error: fresh.error };
    }

    const end = event.end || new Date(new Date(event.start).getTime() + 60 * 60 * 1000);
    const body = {
      subject: event.title,
      body: {
        contentType: 'Text',
        content: event.description || '',
      },
      start: { dateTime: toIso(event.start).replace('Z', ''), timeZone: 'UTC' },
      end: { dateTime: toIso(end).replace('Z', ''), timeZone: 'UTC' },
      location: event.location ? { displayName: event.location } : undefined,
      attendees: event.attendees?.map((email) => ({
        emailAddress: { address: email },
        type: 'required',
      })),
    };

    const res = await fetch('https://graph.microsoft.com/v1.0/me/events', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${fresh.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        created: false,
        provider: 'outlook',
        error: `HTTP ${res.status}: ${errText.slice(0, 200)}`,
      };
    }
    const data = (await res.json()) as { id?: string };
    return { created: true, provider: 'outlook', externalId: data.id };
  } catch (e) {
    return {
      created: false,
      provider: 'outlook',
      error: e instanceof Error ? e.message : 'outlook_error',
    };
  }
}

/** Try Google then Outlook; first success wins. */
export async function syncCalendarEvent(
  organizationId: string,
  event: CalendarEventInput,
): Promise<CalendarSyncResult> {
  const google = await createGoogleCalendarEvent(organizationId, event);
  if (google.created) return google;
  const outlook = await createOutlookCalendarEvent(organizationId, event);
  if (outlook.created) return outlook;
  return google.error ? google : outlook;
}
