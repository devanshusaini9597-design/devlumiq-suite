import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { expireOverdueAssignments, sendAssessmentReminders } from '@/lib/assessments';
import { purgeExpiredTranscripts } from '@/lib/transcript-retention';
import { notifyInterviewReminder } from '@/lib/push';
import { safeEqual } from '@/lib/webhook-auth';

/**
 * GET/POST /api/cron/retention
 * Auth: Authorization: Bearer CRON_SECRET or header x-cron-secret (never query string)
 *
 * Assessment expiry + reminders, transcript purge, interview push reminders.
 */
function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

function assertCronAuth(req: NextRequest): NextResponse | null {
  const secret = (process.env.CRON_SECRET || '').trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') {
      return null;
    }
    return NextResponse.json(
      { error: 'CRON_SECRET is not configured' },
      { status: 503 },
    );
  }

  const auth = req.headers.get('authorization') || '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  const headerSecret = (req.headers.get('x-cron-secret') || '').trim();

  if ((bearer && safeEqual(bearer, secret)) || (headerSecret && safeEqual(headerSecret, secret))) {
    return null;
  }
  return unauthorized();
}

async function run(req: NextRequest) {
  const authError = assertCronAuth(req);
  if (authError) return authError;

  let expired = 0;
  let reminders = 0;
  let transcriptsPurged = 0;
  let interviewPushReminders = 0;

  try {
    expired = await expireOverdueAssignments();
  } catch (e) {
    console.error('[cron/retention] expire assessments failed', e);
  }

  try {
    reminders = await sendAssessmentReminders(48);
  } catch (e) {
    console.error('[cron/retention] assessment reminders failed', e);
  }

  try {
    transcriptsPurged = await purgeExpiredTranscripts();
  } catch (e) {
    console.error('[cron/retention] transcript purge failed', e);
  }

  let softDeletesPurged = { candidates: 0, jobs: 0 };
  try {
    const { purgeExpiredSoftDeletes } = await import('@/lib/soft-delete');
    softDeletesPurged = await purgeExpiredSoftDeletes(30);
  } catch (e) {
    console.error('[cron/retention] soft-delete purge failed', e);
  }

  try {
    const now = new Date();
    const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
    const upcoming = await prisma.interviewEvent.findMany({
      where: {
        status: { in: ['scheduled', 'confirmed'] },
        start: { gte: now, lte: inOneHour },
      },
      include: {
        candidate: { select: { name: true, organizationId: true } },
      },
      take: 50,
    });

    for (const iv of upcoming) {
      try {
        const n = await notifyInterviewReminder({
          organizationId: iv.candidate?.organizationId ?? null,
          candidateName: iv.candidate?.name || 'Candidate',
          interviewTitle: iv.title,
          interviewId: iv.id,
          start: iv.start,
        });
        interviewPushReminders += n;
      } catch {
        /* push is optional */
      }
    }
  } catch (e) {
    console.error('[cron/retention] interview push reminders failed', e);
  }

  return NextResponse.json({
    ok: true,
    assessmentsExpired: expired,
    assessmentReminders: reminders,
    transcriptsPurged,
    softDeletesPurged,
    interviewPushReminders,
  });
}

export const GET = run;
export const POST = run;
