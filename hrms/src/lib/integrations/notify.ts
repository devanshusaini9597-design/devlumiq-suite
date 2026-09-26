/**
 * Slack / Teams notification helpers for HRMS (company-scoped BYOK).
 */
import { prisma } from '@/lib/prisma';
import { revealSecret } from '@/lib/company-credentials';
import { PRODUCT_MODULE_NAME } from '@/lib/product';

export type NotifyResult = { sent: boolean; provider?: string; error?: string };

async function loadConfig(companyId: string, provider: string) {
  return prisma.integrationConfig.findUnique({
    where: { companyId_provider: { companyId, provider } },
  });
}

export async function notifySlack(
  companyId: string,
  text: string,
  opts?: { channel?: string },
): Promise<NotifyResult> {
  try {
    const config = await loadConfig(companyId, 'slack');
    const token = revealSecret(config?.accessToken);
    if (!config?.enabled || !token) {
      return { sent: false, provider: 'slack' };
    }

    const meta = (config.metadata && typeof config.metadata === 'object'
      ? (config.metadata as Record<string, unknown>)
      : {}) as { channel?: string };
    const channel = opts?.channel || meta.channel || config.externalId;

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

    if (!channel) {
      return { sent: false, provider: 'slack', error: 'No Slack channel configured' };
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

export async function notifyTeams(
  companyId: string,
  text: string,
  opts?: { title?: string },
): Promise<NotifyResult> {
  try {
    const config = await loadConfig(companyId, 'teams');
    const webhookUrl = config?.webhookUrl;
    if (!config?.enabled || !webhookUrl) {
      return { sent: false, provider: 'teams' };
    }

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        '@type': 'MessageCard',
        '@context': 'http://schema.org/extensions',
        summary: opts?.title || 'HRMS notification',
        themeColor: '0076D7',
        title: opts?.title || PRODUCT_MODULE_NAME,
        text,
      }),
    });
    if (!res.ok) {
      return { sent: false, provider: 'teams', error: `HTTP ${res.status}` };
    }
    return { sent: true, provider: 'teams' };
  } catch (e) {
    return { sent: false, provider: 'teams', error: e instanceof Error ? e.message : 'teams_error' };
  }
}

/** Fire Slack + Teams for payroll / leave events (no-op when not connected). */
export async function notifyHrmsEvent(
  companyId: string,
  title: string,
  details: string,
): Promise<{ slack: NotifyResult; teams: NotifyResult }> {
  const text = `${title}\n${details}`;
  const [slack, teams] = await Promise.all([
    notifySlack(companyId, text),
    notifyTeams(companyId, text, { title }),
  ]);
  return { slack, teams };
}
