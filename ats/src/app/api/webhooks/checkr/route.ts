import { createHmac, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireWebhookSecretOrDev } from '@/lib/webhook-secrets';

function verifyCheckrSignature(rawBody: string, signature: string, secret: string): boolean {
  try {
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
    const expectedBuf = Buffer.from(expected);
    const signatureBuf = Buffer.from(signature);
    if (expectedBuf.length !== signatureBuf.length) return false;
    return timingSafeEqual(expectedBuf, signatureBuf);
  } catch {
    return false;
  }
}

// POST /api/webhooks/checkr - Handle Checkr webhook events
// This endpoint receives real-time updates from Checkr when background check status changes

export async function POST(request: Request) {
  try {
    const secretCheck = requireWebhookSecretOrDev('CHECKR_WEBHOOK_SECRET');
    if (!secretCheck.ok) {
      return NextResponse.json({ error: secretCheck.error }, { status: secretCheck.status });
    }

    const webhookSecret = secretCheck.secret;
    const signature = request.headers.get('X-Checkr-Signature');

    const rawBody = await request.text();

    if (webhookSecret) {
      if (!signature || !verifyCheckrSignature(rawBody, signature, webhookSecret)) {
        return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
      }
    }

    const payload = JSON.parse(rawBody);
    const { type, data } = payload;

    // Checkr webhook received — processing silently

    // Handle different event types
    switch (type) {
      case 'report.completed':
        await handleReportCompleted(data);
        break;
        
      case 'report.clear':
        await handleReportClear(data);
        break;
        
      case 'report.consider':
        await handleReportConsider(data);
        break;
        
      case 'invitation.completed':
        await handleInvitationCompleted(data);
        break;
        
      case 'invitation.expired':
        await handleInvitationExpired(data);
        break;
        
      case 'candidate.created':
        await handleCandidateCreated(data);
        break;
        
      case 'report.dispute.created':
        await handleDisputeCreated(data);
        break;
        
      case 'report.dispute.resolved':
        await handleDisputeResolved(data);
        break;
        
      default:
        // Unhandled Checkr event type — silently ignore
    }

    // Always return 200 to acknowledge receipt
    return NextResponse.json({ 
      success: true, 
      received: true,
      eventType: type 
    });
  } catch (error) {
    console.error('Error processing Checkr webhook:', error);
    // Still return 200 to prevent Checkr from retrying
    return NextResponse.json({ 
      success: false, 
      error: 'Error processing webhook' 
    }, { status: 200 });
  }
}

// GET /api/webhooks/checkr - Verify webhook endpoint (for Checkr dashboard)
export async function GET(request: Request) {
  return NextResponse.json({ 
    status: 'active',
    message: 'Checkr webhook endpoint is ready',
    timestamp: new Date().toISOString(),
  });
}

// Event Handlers

async function handleReportCompleted(data: any) {
  const { id, candidate_id, status, adjudication, completed_at, package: pkg } = data;
  
  // Find background check by provider candidate ID
  const bgCheck = await prisma.backgroundCheck.findFirst({
    where: { providerCandidateId: candidate_id },
  });

  if (!bgCheck) {
    return;
  }

  await prisma.backgroundCheck.update({
    where: { id: bgCheck.id },
    data: {
      status: 'complete',
      completedAt: completed_at ? new Date(completed_at) : new Date(),
      resultSummary: adjudication,
      rawResults: {
        reportId: id,
        adjudication,
        package: pkg,
        completedAt: completed_at,
      },
    },
  });

  // Create notification for recruiters
  await createNotification({
    type: 'background_check_complete',
    candidateId: bgCheck.candidateId,
    message: `Background check completed for candidate. Status: ${adjudication || status}`,
    metadata: { checkId: bgCheck.id, reportId: id },
  });
}

async function handleReportClear(data: any) {
  const { id, candidate_id, completed_at } = data;
  
  const bgCheck = await prisma.backgroundCheck.findFirst({
    where: { providerCandidateId: candidate_id },
  });

  if (!bgCheck) return;

  await prisma.backgroundCheck.update({
    where: { id: bgCheck.id },
    data: {
      status: 'clear',
      completedAt: completed_at ? new Date(completed_at) : new Date(),
      resultSummary: 'clear',
      rawResults: {
        reportId: id,
        adjudication: 'clear',
        completedAt: completed_at,
      },
    },
  });

  await createNotification({
    type: 'background_check_clear',
    candidateId: bgCheck.candidateId,
    message: 'Background check cleared - candidate approved',
    metadata: { checkId: bgCheck.id },
  });
}

async function handleReportConsider(data: any) {
  const { id, candidate_id, report_items, completed_at } = data;
  
  const bgCheck = await prisma.backgroundCheck.findFirst({
    where: { providerCandidateId: candidate_id },
  });

  if (!bgCheck) return;

  await prisma.backgroundCheck.update({
    where: { id: bgCheck.id },
    data: {
      status: 'consider',
      completedAt: completed_at ? new Date(completed_at) : new Date(),
      resultSummary: 'consider',
      rawResults: {
        reportId: id,
        adjudication: 'consider',
        flags: report_items,
        completedAt: completed_at,
      },
    },
  });

  await createNotification({
    type: 'background_check_consider',
    candidateId: bgCheck.candidateId,
    message: 'Background check completed with items to review',
    priority: 'high',
    metadata: { checkId: bgCheck.id, flags: report_items },
  });
}

async function handleInvitationCompleted(data: any) {
  const { id, candidate_id } = data;
  
  const bgCheck = await prisma.backgroundCheck.findFirst({
    where: { providerInvitationId: id },
  });

  if (bgCheck) {
    await prisma.backgroundCheck.update({
      where: { id: bgCheck.id },
      data: {
        status: 'in_progress',
      },
    });
  }
}

async function handleInvitationExpired(data: any) {
  const { id } = data;
  
  const bgCheck = await prisma.backgroundCheck.findFirst({
    where: { providerInvitationId: id },
  });

  if (bgCheck) {
    await prisma.backgroundCheck.update({
      where: { id: bgCheck.id },
      data: {
        status: 'expired',
      },
    });
  }
}

async function handleCandidateCreated(data: any) {
  // Log new Checkr candidate creation
}

async function handleDisputeCreated(data: any) {
  const { report_id, candidate_id, reason } = data;
  
  const bgCheck = await prisma.backgroundCheck.findFirst({
    where: { providerCandidateId: candidate_id },
  });

  if (bgCheck) {
    await prisma.backgroundCheck.update({
      where: { id: bgCheck.id },
      data: {
        status: 'dispute',
        notes: `Dispute filed: ${reason}`,
      },
    });
  }
}

async function handleDisputeResolved(data: any) {
  const { report_id, candidate_id, resolution } = data;
  
  const bgCheck = await prisma.backgroundCheck.findFirst({
    where: { providerCandidateId: candidate_id },
  });

  if (bgCheck) {
    await prisma.backgroundCheck.update({
      where: { id: bgCheck.id },
      data: {
        status: resolution === 'upheld' ? 'consider' : 'clear',
        notes: `Dispute resolved: ${resolution}`,
      },
    });
  }
}

// Helper: Create notification
async function createNotification({
  type,
  candidateId,
  message,
  priority = 'medium',
  metadata,
}: {
  type: string;
  candidateId: string;
  message: string;
  priority?: string;
  metadata?: any;
}) {
  try {
    await prisma.notification.create({
      data: {
        type,
        title: 'Background Check Update',
        message,
        candidateId,
        priority,
        metadata,
        isRead: false,
      },
    });
  } catch (error) {
    console.error('Error creating notification:', error);
  }
}

