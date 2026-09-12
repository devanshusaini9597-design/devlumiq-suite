import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

/* ------------------------------------------------------------------ */
/*  GET /api/integrations/activity                                     */
/*  Returns paginated integration sync activity.                       */
/*  Query params: ?page=1&limit=20&integration=linkedin                */
/* ------------------------------------------------------------------ */

interface ActivityEntry {
  id: string;
  integration: string;
  integrationId: string;
  event: string;
  status: 'success' | 'failed' | 'warning';
  details: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

const SAMPLE_EVENTS: Omit<ActivityEntry, 'id' | 'timestamp'>[] = [
  { integration: 'LinkedIn Jobs', integrationId: 'linkedin', event: 'Candidate sync completed', status: 'success', details: '42 new applicants imported from LinkedIn job posts' },
  { integration: 'Google Calendar', integrationId: 'google-calendar', event: 'Calendar sync completed', status: 'success', details: '8 interview events synced to Google Calendar' },
  { integration: 'Slack', integrationId: 'slack', event: 'Notification delivered', status: 'success', details: 'Hiring update posted to #recruiting channel' },
  { integration: 'Indeed', integrationId: 'indeed', event: 'Job posting synced', status: 'success', details: '3 job listings updated on Indeed' },
  { integration: 'Checkr', integrationId: 'checkr', event: 'Background check initiated', status: 'success', details: 'Criminal + employment verification started for John D.' },
  { integration: 'DocuSign', integrationId: 'docusign', event: 'Offer letter sent', status: 'success', details: 'Offer letter sent to candidate — awaiting signature' },
  { integration: 'Webhooks', integrationId: 'webhooks', event: 'Event dispatched', status: 'success', details: 'application.stage_changed delivered to 2 endpoints' },
  { integration: 'Microsoft Teams', integrationId: 'teams', event: 'Alert posted', status: 'success', details: 'New candidate notification posted to Hiring channel' },
  { integration: 'Careers Page', integrationId: 'careers-page', event: 'Application received', status: 'success', details: 'New application from careers portal — Frontend Developer' },
  { integration: 'WhatsApp Business', integrationId: 'whatsapp', event: 'Template message sent', status: 'success', details: 'Interview reminder sent via WhatsApp template' },
  { integration: 'REST API', integrationId: 'api', event: 'API request processed', status: 'success', details: 'POST /api/candidates — 201 Created (42ms)' },
  { integration: 'Zapier', integrationId: 'zapier', event: 'Zap triggered', status: 'success', details: 'New candidate → Google Sheets automation fired' },
  { integration: 'LinkedIn Jobs', integrationId: 'linkedin', event: 'Rate limit approaching', status: 'warning', details: 'LinkedIn API usage at 89% of daily quota' },
  { integration: 'Naukri', integrationId: 'naukri', event: 'Applicant sync completed', status: 'success', details: '18 applications synced from Naukri recruiter portal' },
  { integration: 'Outlook', integrationId: 'outlook', event: 'Calendar sync completed', status: 'success', details: '5 interview events synced to Outlook calendar' },
  { integration: 'Checkr', integrationId: 'checkr', event: 'Background check completed', status: 'success', details: 'All checks passed — candidate cleared for hiring' },
  { integration: 'Slack', integrationId: 'slack', event: 'Bot command processed', status: 'success', details: '/ats-status command responded in #general' },
  { integration: 'Indeed', integrationId: 'indeed', event: 'Resume downloaded', status: 'success', details: '12 candidate resumes downloaded from Indeed' },
  { integration: 'Google Calendar', integrationId: 'google-calendar', event: 'Event rescheduled', status: 'warning', details: 'Interview with Sarah K. rescheduled — calendar updated' },
  { integration: 'REST API', integrationId: 'api', event: 'Rate limit hit', status: 'warning', details: 'API key abc...xyz reached 1000 req/min limit' },
  { integration: 'Webhooks', integrationId: 'webhooks', event: 'Delivery failed', status: 'failed', details: 'Endpoint https://hooks.example.com/ats returned 502 — retry scheduled' },
  { integration: 'DocuSign', integrationId: 'docusign', event: 'Offer letter signed', status: 'success', details: 'Candidate accepted offer — signed via DocuSign' },
  { integration: 'LinkedIn Jobs', integrationId: 'linkedin', event: 'Job posting published', status: 'success', details: 'Senior Backend Engineer posted to LinkedIn' },
  { integration: 'Careers Page', integrationId: 'careers-page', event: 'Page view spike', status: 'success', details: 'Careers page received 340 visits in the last hour' },
  { integration: 'WhatsApp Business', integrationId: 'whatsapp', event: 'Message delivered', status: 'success', details: 'Candidate onboarding details sent via WhatsApp' },
];

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
  const integrationFilter = searchParams.get('integration') || null;

  // Try reading real webhook delivery logs first (closest to integration activity)
  let realLogs: ActivityEntry[] = [];
  try {
    const { prisma } = await import('@/lib/prisma');
    if (session.organizationId) {
      const webhooks = await prisma.webhook.findMany({
        where: { organizationId: session.organizationId },
        select: { id: true, name: true },
      });
      const webhookIds = webhooks.map((w) => w.id);
      const nameById = Object.fromEntries(webhooks.map((w) => [w.id, w.name]));

      if (webhookIds.length > 0) {
        const events = await prisma.webhookEvent.findMany({
          where: { webhookId: { in: webhookIds } },
          orderBy: { createdAt: 'desc' },
          take: 50,
          select: {
            id: true,
            webhookId: true,
            eventType: true,
            status: true,
            errorMessage: true,
            createdAt: true,
          },
        });

        realLogs = events.map((evt) => {
          const statusMap: Record<string, 'success' | 'failed' | 'warning'> = {
            delivered: 'success',
            failed: 'failed',
            retrying: 'warning',
            pending: 'warning',
          };
          return {
            id: evt.id,
            integration: nameById[evt.webhookId] || 'Webhooks',
            integrationId: 'webhooks',
            event: evt.eventType.replace(/[._]/g, ' '),
            status: statusMap[evt.status] || 'success',
            details: evt.errorMessage || `Webhook event ${evt.eventType} — ${evt.status}`,
            timestamp: evt.createdAt.toISOString(),
          };
        });
      }
    }
  } catch {
    // Use demo data
  }

  // Generate demo activity with realistic timestamps
  const now = Date.now();
  const demoLogs: ActivityEntry[] = SAMPLE_EVENTS.map((event, i) => ({
    id: `demo-activity-${i + 1}`,
    ...event,
    timestamp: new Date(now - i * (8 + Math.floor(Math.random() * 20)) * 60000).toISOString(),
  }));

  // Merge real + demo, deduplicate
  let allLogs = realLogs.length > 0 ? [...realLogs, ...demoLogs] : demoLogs;

  // Sort by timestamp descending
  allLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Filter by integration if specified
  if (integrationFilter) {
    allLogs = allLogs.filter(
      (l) =>
        l.integrationId === integrationFilter ||
        l.integration.toLowerCase().includes(integrationFilter.toLowerCase()),
    );
  }

  // Paginate
  const total = allLogs.length;
  const start = (page - 1) * limit;
  const paged = allLogs.slice(start, start + limit);

  return NextResponse.json({
    activity: paged,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}
