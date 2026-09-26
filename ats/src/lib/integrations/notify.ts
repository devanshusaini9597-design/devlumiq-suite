/**
 * Slack / Teams notification helpers.
 * Loads IntegrationConfig for the org; no-ops when not configured.
 * Tokens are stored encrypted (`enc:…`) — always reveal before calling Slack.
 */
import { prisma } from '@/lib/prisma';
import { revealSecret } from '@/lib/org-credentials';
import { PRODUCT_MODULE_NAME } from '@/lib/product';

export type NotifyResult = { sent: boolean; provider?: string; error?: string };

async function loadConfig(organizationId: string, provider: string) {
  return prisma.integrationConfig.findUnique({
    where: { organizationId_provider: { organizationId, provider } },
  });
}

/** Post a message to Slack via chat.postMessage (bot token in accessToken). */
export async function notifySlack(
  organizationId: string,
  text: string,
  opts?: { channel?: string },
): Promise<NotifyResult> {
  try {
    const config = await loadConfig(organizationId, 'slack');
    const token = revealSecret(config?.accessToken);
    if (!config?.enabled || !token) {
      return { sent: false, provider: 'slack' };
    }

    const meta = (config.metadata && typeof config.metadata === 'object'
      ? (config.metadata as Record<string, unknown>)
      : {}) as { channel?: string };
    const channel = opts?.channel || meta.channel || config.externalId;
    if (!channel && !config.webhookUrl) {
      return { sent: false, provider: 'slack', error: 'No Slack channel configured' };
    }

    // Prefer Incoming Webhook if present (simpler; no channel id needed)
    if (config.webhookUrl && !opts?.channel) {
      const wh = await fetch(config.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (!wh.ok) {
        return { sent: false, provider: 'slack', error: `Webhook HTTP ${wh.status}` };
      }
      return { sent: true, provider: 'slack' };
    }

    const res = await fetch('https://slack.com/api/chat.postMessage', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify({ channel, text }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      return { sent: false, provider: 'slack', error: data.error || `HTTP ${res.status}` };
    }
    return { sent: true, provider: 'slack' };
  } catch (e) {
    return { sent: false, provider: 'slack', error: e instanceof Error ? e.message : 'slack_error' };
  }
}

/** Post a message to Microsoft Teams via Incoming Webhook URL. */
export async function notifyTeams(
  organizationId: string,
  text: string,
  opts?: { title?: string },
): Promise<NotifyResult> {
  try {
    const config = await loadConfig(organizationId, 'teams');
    const webhookUrl = config?.webhookUrl;
    if (!config?.enabled || !webhookUrl) {
      return { sent: false, provider: 'teams' };
    }

    const body = {
      '@type': 'MessageCard',
      '@context': 'http://schema.org/extensions',
      summary: opts?.title || 'ATS notification',
      themeColor: '0076D7',
      title: opts?.title || PRODUCT_MODULE_NAME,
      text,
    };

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      return { sent: false, provider: 'teams', error: `HTTP ${res.status}` };
    }
    return { sent: true, provider: 'teams' };
  } catch (e) {
    return { sent: false, provider: 'teams', error: e instanceof Error ? e.message : 'teams_error' };
  }
}

/** Convenience: notify Slack (and optionally Teams) when an interview is scheduled. */
export async function notifyInterviewScheduled(
  organizationId: string,
  details: {
    candidateName: string;
    jobTitle?: string;
    start?: string | Date;
    location?: string | null;
  },
): Promise<{ slack: NotifyResult; teams: NotifyResult }> {
  const when = details.start
    ? new Date(details.start).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
    : 'TBD';
  const text = [
    `Interview scheduled: ${details.candidateName}`,
    details.jobTitle ? `Role: ${details.jobTitle}` : null,
    `When: ${when}`,
    details.location ? `Location: ${details.location}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const [slack, teams] = await Promise.all([
    notifySlack(organizationId, text),
    notifyTeams(organizationId, text, { title: 'Interview scheduled' }),
  ]);
  return { slack, teams };
}
