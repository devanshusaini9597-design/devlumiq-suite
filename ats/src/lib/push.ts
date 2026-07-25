/**
 * Web Push fan-out for recruiters (applications, interview reminders).
 * Uses Web Push API when VAPID keys are set (host or org BYOK); no-ops safely otherwise.
 */

import { prisma } from '@/lib/prisma';

export function pushConfigured(): boolean {
  return Boolean(process.env.VAPID_PRIVATE_KEY && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY);
}

export async function pushConfiguredForOrg(organizationId?: string | null): Promise<boolean> {
  const { resolveVapidDetails } = await import('@/lib/org-credentials');
  const details = await resolveVapidDetails(organizationId);
  return Boolean(details);
}

async function sendWebPush(
  sub: { endpoint: string; p256dh: string; auth: string },
  payload: { title: string; body: string; url?: string },
  organizationId?: string | null,
): Promise<boolean> {
  const { resolveVapidDetails } = await import('@/lib/org-credentials');
  const vapid = await resolveVapidDetails(organizationId);
  if (!vapid) return false;

  try {
    const webpush = await import('web-push');
    const wp = webpush.default ?? webpush;
    wp.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
    await wp.sendNotification(
      {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.p256dh, auth: sub.auth },
      },
      JSON.stringify(payload),
    );
    return true;
  } catch (e) {
    console.error('[push] send failed', e);
    return false;
  }
}

/** Notify all org users with push subscriptions */
export async function notifyOrgUsers(
  organizationId: string | null | undefined,
  payload: { title: string; body: string; url?: string },
): Promise<number> {
  if (!organizationId) return 0;
  if (!(await pushConfiguredForOrg(organizationId))) return 0;

  const users = await prisma.user.findMany({
    where: { organizationId, isActive: true },
    select: { id: true },
  });
  const userIds = users.map((u) => u.id);
  if (!userIds.length) return 0;

  const settings = await prisma.userSettings.findMany({
    where: { userId: { in: userIds }, pushNotifications: false },
    select: { userId: true },
  });
  const optedOut = new Set(settings.map((s) => s.userId));
  const eligible = userIds.filter((id) => !optedOut.has(id));

  const subs = await prisma.pushSubscription.findMany({
    where: { userId: { in: eligible } },
  });

  let sent = 0;
  for (const sub of subs) {
    const ok = await sendWebPush(sub, payload, organizationId);
    if (ok) sent++;
    else {
      await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
    }
  }
  return sent;
}

export async function notifyNewApplication(opts: {
  organizationId: string | null;
  candidateName: string;
  jobTitle: string;
  candidateId: string;
}) {
  return notifyOrgUsers(opts.organizationId, {
    title: 'New application',
    body: `${opts.candidateName} applied for ${opts.jobTitle}`,
    url: `/dashboard/candidates/${opts.candidateId}`,
  });
}

export async function notifyInterviewReminder(opts: {
  organizationId: string | null;
  candidateName: string;
  interviewTitle: string;
  interviewId: string;
  start: Date;
}) {
  return notifyOrgUsers(opts.organizationId, {
    title: 'Interview reminder',
    body: `${opts.interviewTitle} with ${opts.candidateName} at ${opts.start.toLocaleString()}`,
    url: `/dashboard/calendar`,
  });
}
