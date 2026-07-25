import { NextRequest, NextResponse } from 'next/server';
import { withPermission } from '@/lib/with-permission';
import { assertCandidateInOrg } from '@/lib/tenant-guards';
import { parseAndPersistResume } from '@/lib/resume-parse';
import { enqueueJob, hasAsyncQueue } from '@/lib/job-queue';

export const POST = withPermission(
  'USE_RESUME_PARSER',
  async (req: NextRequest, { params }: { params: Promise<{ id: string }> }, session) => {
    try {
      const { id } = await params;
      const check = await assertCandidateInOrg(id, session.organizationId);
      if (!check.ok) return check.response;

      const data = await req.json();
      // Prefer async when a durable queue is configured (avoids Vercel timeouts).
      // Callers can force sync with async=false / ?async=0.
      const forceSync = data.async === false || req.nextUrl.searchParams.get('async') === '0';
      const forceAsync = data.async === true || req.nextUrl.searchParams.get('async') === '1';
      const asyncMode = forceAsync || (hasAsyncQueue() && !forceSync);

      if (asyncMode) {
        const job = await enqueueJob({
          name: 'resume.parse',
          organizationId: session.organizationId!,
          data: {
            candidateId: id,
            organizationId: session.organizationId,
            rawText: data.rawText,
            fileName: data.fileName,
            fileUrl: data.fileUrl,
          },
        });
        return NextResponse.json({ queued: true, job }, { status: 202 });
      }

      const result = await parseAndPersistResume({
        candidateId: id,
        organizationId: session.organizationId!,
        rawText: data.rawText,
        fileName: data.fileName,
        fileUrl: data.fileUrl,
      });

      return NextResponse.json(result, { status: 201 });
    } catch {
      return NextResponse.json({ error: 'Failed to parse resume' }, { status: 500 });
    }
  },
);
