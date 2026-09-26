import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, signSession, sessionCookieOptions, SESSION_COOKIE } from '@/lib/auth';

const TIMEZONE_RE = /^UTC([+-](?:1[0-4]|[0-9])(?::[0-5]\d)?)$/i;

function normalizeTimezone(raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  if (/^[A-Za-z_]+\/[A-Za-z_/\-+]+$/.test(t)) return t;
  const upper = t.toUpperCase().replace(/\s/g, '');
  if (upper === 'UTC' || upper === 'UTC+0' || upper === 'UTC-0' || upper === 'UTC±0') return 'UTC';
  if (TIMEZONE_RE.test(upper)) return upper;
  return null;
}

export type NotificationPrefs = {
  emailDigest: boolean;
  callbackReminders: boolean;
  candidateUpdates: boolean;
  weeklyDigest: boolean;
  interviewReminder: boolean;
  offerAlerts: boolean;
};

export type AppearancePrefs = {
  theme: 'light' | 'dark' | 'system';
  density: 'comfortable' | 'compact';
};

const DEFAULT_NOTIFS: NotificationPrefs = {
  emailDigest: false,
  callbackReminders: true,
  candidateUpdates: true,
  weeklyDigest: false,
  interviewReminder: true,
  offerAlerts: true,
};

const DEFAULT_APPEARANCE: AppearancePrefs = {
  theme: 'system',
  density: 'comfortable',
};

function digestFromNotifs(n: NotificationPrefs): string {
  if (n.emailDigest) return 'daily';
  if (n.weeklyDigest) return 'weekly';
  return 'none';
}

function notifsFromSettings(settings: {
  emailNotifications?: boolean;
  digestEmail?: string;
  preferences?: unknown;
} | null): NotificationPrefs {
  const prefs = (settings?.preferences && typeof settings.preferences === 'object'
    ? (settings.preferences as Record<string, unknown>).notifications
    : null) as Partial<NotificationPrefs> | null;

  if (prefs && typeof prefs === 'object') {
    return {
      emailDigest: !!prefs.emailDigest,
      callbackReminders: prefs.callbackReminders !== false,
      candidateUpdates: prefs.candidateUpdates !== false,
      weeklyDigest: !!prefs.weeklyDigest,
      interviewReminder: prefs.interviewReminder !== false,
      offerAlerts: prefs.offerAlerts !== false,
    };
  }

  const digest = settings?.digestEmail ?? 'daily';
  return {
    ...DEFAULT_NOTIFS,
    emailDigest: digest === 'daily',
    weeklyDigest: digest === 'weekly',
    candidateUpdates: settings?.emailNotifications !== false,
    offerAlerts: settings?.emailNotifications !== false,
  };
}

function appearanceFromSettings(settings: {
  theme?: string;
  preferences?: unknown;
} | null): AppearancePrefs {
  const prefs = (settings?.preferences && typeof settings.preferences === 'object'
    ? (settings.preferences as Record<string, unknown>).appearance
    : null) as Partial<AppearancePrefs> | null;

  const themeRaw = prefs?.theme || settings?.theme || 'system';
  const theme = (['light', 'dark', 'system'].includes(themeRaw) ? themeRaw : 'system') as AppearancePrefs['theme'];
  const density = prefs?.density === 'compact' ? 'compact' : 'comfortable';
  return { theme, density };
}

async function readUserSettings(userId: string) {
  try {
    return await (prisma as { userSettings: { findUnique: Function } }).userSettings.findUnique({
      where: { userId },
      select: {
        timezone: true,
        emailNotifications: true,
        pushNotifications: true,
        digestEmail: true,
        theme: true,
        language: true,
        preferences: true,
      },
    });
  } catch {
    try {
      return await (prisma as { userSettings: { findUnique: Function } }).userSettings.findUnique({
        where: { userId },
        select: {
          timezone: true,
          emailNotifications: true,
          pushNotifications: true,
          digestEmail: true,
          theme: true,
          language: true,
        },
      });
    } catch {
      return null;
    }
  }
}

/** GET /api/users/me — profile + preferences for current user only */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      avatar: true,
      mfaEnabled: true,
      organizationId: true,
      organization: {
        select: {
          name: true,
          subscription: { select: { plan: true } },
        },
      },
    },
  });
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const settings = await readUserSettings(session.id);
  const timezone = settings?.timezone || 'UTC';
  const notifications = notifsFromSettings(settings);
  const appearance = appearanceFromSettings(settings);

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      avatar: user.avatar,
      mfaEnabled: user.mfaEnabled,
      timezone,
      organizationId: user.organizationId,
      organizationName: user.organization?.name ?? null,
      plan: user.organization?.subscription?.plan ?? 'FREE',
      notifications,
      appearance,
    },
  });
}

/** PATCH /api/users/me — update profile and/or preferences (own user only) */
export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: {
    name?: string;
    email?: string;
    timezone?: string;
    notifications?: Partial<NotificationPrefs>;
    appearance?: Partial<AppearancePrefs>;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const updatingProfile = body.name !== undefined || body.email !== undefined;
  const name = body.name !== undefined ? String(body.name).trim() : undefined;
  const email = body.email !== undefined ? String(body.email).trim().toLowerCase() : undefined;
  const timezoneRaw = body.timezone != null ? String(body.timezone).trim() : undefined;

  if (updatingProfile) {
    if (name !== undefined && !name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }
    if (email !== undefined) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailRegex.test(email)) {
        return NextResponse.json({ error: 'Valid email is required' }, { status: 400 });
      }
      if (email !== session.email) {
        const conflict = await prisma.user.findUnique({ where: { email } });
        if (conflict) {
          return NextResponse.json({ error: 'Email already in use by another account' }, { status: 409 });
        }
      }
    }
  }

  let timezone: string | undefined;
  if (timezoneRaw !== undefined) {
    const normalized = normalizeTimezone(timezoneRaw);
    if (!normalized) {
      return NextResponse.json({ error: 'Invalid timezone' }, { status: 400 });
    }
    timezone = normalized;
  }

  const existingSettings = await readUserSettings(session.id);
  const currentNotifs = notifsFromSettings(existingSettings);
  const currentAppearance = appearanceFromSettings(existingSettings);

  const nextNotifs: NotificationPrefs = body.notifications
    ? {
        emailDigest: body.notifications.emailDigest ?? currentNotifs.emailDigest,
        callbackReminders: body.notifications.callbackReminders ?? currentNotifs.callbackReminders,
        candidateUpdates: body.notifications.candidateUpdates ?? currentNotifs.candidateUpdates,
        weeklyDigest: body.notifications.weeklyDigest ?? currentNotifs.weeklyDigest,
        interviewReminder: body.notifications.interviewReminder ?? currentNotifs.interviewReminder,
        offerAlerts: body.notifications.offerAlerts ?? currentNotifs.offerAlerts,
      }
    : currentNotifs;

  const nextAppearance: AppearancePrefs = body.appearance
    ? {
        theme: (['light', 'dark', 'system'].includes(String(body.appearance.theme))
          ? body.appearance.theme
          : currentAppearance.theme) as AppearancePrefs['theme'],
        density: body.appearance.density === 'compact' ? 'compact' : body.appearance.density === 'comfortable' ? 'comfortable' : currentAppearance.density,
      }
    : currentAppearance;

  const userData: { name?: string; email?: string } = {};
  if (name !== undefined) userData.name = name;
  if (email !== undefined) userData.email = email;

  const updated = Object.keys(userData).length > 0
    ? await prisma.user.update({
        where: { id: session.id },
        data: userData,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          tokenVersion: true,
          createdAt: true,
          avatar: true,
          mfaEnabled: true,
          organizationId: true,
          organization: {
            select: {
              name: true,
              subscription: { select: { plan: true } },
            },
          },
        },
      })
    : await prisma.user.findUnique({
        where: { id: session.id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          tokenVersion: true,
          createdAt: true,
          avatar: true,
          mfaEnabled: true,
          organizationId: true,
          organization: {
            select: {
              name: true,
              subscription: { select: { plan: true } },
            },
          },
        },
      });

  if (!updated) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const preferencesPayload = {
    notifications: nextNotifs,
    appearance: nextAppearance,
  };

  const settingsUpdate: Record<string, unknown> = {
    digestEmail: digestFromNotifs(nextNotifs),
    emailNotifications:
      nextNotifs.candidateUpdates ||
      nextNotifs.offerAlerts ||
      nextNotifs.interviewReminder ||
      nextNotifs.callbackReminders,
    theme: nextAppearance.theme,
  };
  if (timezone) settingsUpdate.timezone = timezone;

  let savedTimezone = timezone || existingSettings?.timezone || 'UTC';

  try {
    const settings = await (prisma as { userSettings: { upsert: Function } }).userSettings.upsert({
      where: { userId: session.id },
      create: {
        userId: session.id,
        timezone: savedTimezone,
        ...settingsUpdate,
        preferences: preferencesPayload,
      },
      update: {
        ...settingsUpdate,
        preferences: preferencesPayload,
      },
      select: { timezone: true },
    });
    savedTimezone = settings.timezone || savedTimezone;
  } catch {
    // Column `preferences` may not exist yet — persist core columns only
    try {
      const settings = await (prisma as { userSettings: { upsert: Function } }).userSettings.upsert({
        where: { userId: session.id },
        create: { userId: session.id, timezone: savedTimezone, ...settingsUpdate },
        update: settingsUpdate,
        select: { timezone: true },
      });
      savedTimezone = settings.timezone || savedTimezone;
    } catch {
      if (timezone) savedTimezone = timezone;
    }
  }

  // Apply appearance to client via cookie hint (layout can read later)
  const response = NextResponse.json({
    user: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      createdAt: updated.createdAt,
      avatar: updated.avatar,
      mfaEnabled: updated.mfaEnabled,
      timezone: savedTimezone,
      organizationId: updated.organizationId,
      organizationName: updated.organization?.name ?? null,
      plan: updated.organization?.subscription?.plan ?? 'FREE',
      notifications: nextNotifs,
      appearance: nextAppearance,
    },
  });

  if (Object.keys(userData).length > 0) {
    const newToken = signSession({
      userId: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      organizationId: session.organizationId,
      tokenVersion: updated.tokenVersion,
    });
    response.cookies.set(SESSION_COOKIE, newToken, sessionCookieOptions());
  }

  response.cookies.set('ats_theme', nextAppearance.theme, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
  response.cookies.set('ats_density', nextAppearance.density, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });

  return response;
}
